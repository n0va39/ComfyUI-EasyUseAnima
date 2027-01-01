"""AiO LoRA application, model patching, and variant lifecycle helpers."""

from __future__ import annotations

import inspect
import logging
from functools import partial
from typing import Any

from ..anima_29b.lora import _apply_anima_29b_aio_lora_stack
from ..common.serialization import _stable_change_key
from ..common.values import _as_bool, _as_float, _as_int
from ..infrastructure.comfy.invocation import (
    _call_with_supported_kwargs,
    _node_output_tuple,
)
from ..infrastructure.comfy.wiring import resolve_comfy_host_helper
from ..lora.prompt_syntax import _normalize_lora_stack as _normalize_aio_lora_stack
from .capabilities import SPECTRUM_MODEL_PATCHES, spectrum_model_patch_provider
from .detail_daemon import patch_detail_daemon, stage_detail_daemon
from .generation_lifecycle import StageModelPatchPlan
from .generation_migrations import (
    AIO_GENERATION_STAGE_IDS,
    AIO_MODEL_PATCH_ORDER_REVISION,
)
from .model_profiles import aio_model_profile
from .moss_features import apply_moss_slg, moss_slg_settings
from .optimization import optimization_provider, resolve_dave_mask
from .snapref import SNAPREF_HOOK_ID

logger = logging.getLogger("ComfyUI-EasyUseAnima")

_AIO_SAGE_ATTENTION_MODES = (
    "disabled",
    "auto",
    "sageattn_qk_int8_pv_fp16_cuda",
    "sageattn_qk_int8_pv_fp16_triton",
    "sageattn_qk_int8_pv_fp8_cuda",
    "sageattn_qk_int8_pv_fp8_cuda++",
    "sageattn3",
    "sageattn3_per_block_mean",
)


def _aio_safe_pag_in_stage(
    safe_pag_settings: object,
    stage_id: str,
) -> bool:
    if stage_id not in AIO_GENERATION_STAGE_IDS:
        raise ValueError(f"Unknown AiO sampling stage: {stage_id}")
    if not isinstance(safe_pag_settings, dict) or not _as_bool(
        safe_pag_settings.get("enabled"), False
    ):
        return False
    if "stage_scope" not in safe_pag_settings:
        return True
    stage_scope = safe_pag_settings.get("stage_scope")
    return isinstance(stage_scope, dict) and stage_scope.get(stage_id) is True


def _aio_sage_attention_mode(kj_settings: object) -> str:
    source = kj_settings if isinstance(kj_settings, dict) else {}
    mode = str(source.get("sage_attention") or "disabled")
    if mode not in _AIO_SAGE_ATTENTION_MODES:
        raise RuntimeError(
            f"[EasyUseAnima] Unsupported KJ SageAttention mode: {mode}"
        )
    return mode


def _aio_sage_attention_in_stage(
    kj_settings: object,
    stage_id: str,
) -> bool:
    if stage_id not in AIO_GENERATION_STAGE_IDS:
        raise ValueError(f"Unknown AiO sampling stage: {stage_id}")
    source = kj_settings if isinstance(kj_settings, dict) else {}
    if _aio_sage_attention_mode(source) == "disabled":
        return False
    if "sage_stage_scope" not in source:
        return True
    stage_scope = source.get("sage_stage_scope")
    return isinstance(stage_scope, dict) and stage_scope.get(stage_id) is True


def _aio_stage_kj_settings(
    kj_settings: dict[str, Any],
    stage_id: str,
) -> dict[str, Any]:
    sage_in_stage = _aio_sage_attention_in_stage(kj_settings, stage_id)
    stage_settings = dict(kj_settings)
    stage_settings.pop("sage_stage_scope", None)
    if sage_in_stage:
        stage_settings["sage_attention"] = _aio_sage_attention_mode(kj_settings)
    else:
        stage_settings["sage_attention"] = "disabled"
        stage_settings["sage_allow_compile"] = False
    return stage_settings


def _missing_host_helper(name: str):
    raise RuntimeError(
        f"[EasyUseAnima] AiO model preparation Comfy host helper is unavailable: {name}"
    )


def _find_comfy_node_class(node_id: str):
    helper = resolve_comfy_host_helper(
        "_find_comfy_node_class",
        _missing_host_helper,
    )
    return helper(node_id)


def _require_custom_node_class(
    node_id: str,
    node_pack: str,
    install_hint: str,
):
    helper = resolve_comfy_host_helper(
        "_require_custom_node_class",
        _missing_host_helper,
    )
    return helper(node_id, node_pack, install_hint)


def _require_any_custom_node_class(
    node_ids: tuple[str, ...],
    node_pack: str,
    install_hint: str,
):
    helper = resolve_comfy_host_helper(
        "_require_any_custom_node_class",
        _missing_host_helper,
    )
    return helper(node_ids, node_pack, install_hint)


def _require_aio_sage_attention_class():
    sage_cls = _require_custom_node_class(
        "PathchSageAttentionKJ",
        "ComfyUI-KJNodes",
        "Repository: https://github.com/kijai/ComfyUI-KJNodes",
    )
    input_types = getattr(sage_cls, "INPUT_TYPES", None)
    patch = getattr(sage_cls, "patch", None)
    if not callable(input_types) or not callable(patch):
        raise RuntimeError(
            "[EasyUseAnima] PathchSageAttentionKJ input or patch contract drifted."
        )
    try:
        inputs = input_types()
        if not isinstance(inputs, dict):
            raise TypeError("INPUT_TYPES must return an object")
        required = inputs.get("required", {})
        optional = inputs.get("optional", {})
        modes = tuple(required["sage_attention"][0])
        parameters = tuple(inspect.signature(patch).parameters)
    except (AttributeError, KeyError, TypeError, ValueError):
        raise RuntimeError(
            "[EasyUseAnima] PathchSageAttentionKJ input or patch contract drifted."
        ) from None
    if (
        "model" not in required
        or "allow_compile" not in optional
        or modes != _AIO_SAGE_ATTENTION_MODES
        or parameters != ("self", "model", "sage_attention", "allow_compile")
    ):
        raise RuntimeError(
            "[EasyUseAnima] PathchSageAttentionKJ input or patch contract drifted."
        )
    return sage_cls


def _patch_model_sampling_aura_flow(model, aura_settings: dict[str, Any]):
    aura_cls = _find_comfy_node_class("ModelSamplingAuraFlow")
    if aura_cls is None:
        raise RuntimeError(
            "[EasyUseAnima] Missing required core node 'ModelSamplingAuraFlow'. "
            "Use a ComfyUI build that includes ModelSamplingAuraFlow, then restart ComfyUI."
        )
    patcher = aura_cls()
    patch = getattr(patcher, "patch_aura", None)
    if patch is None:
        raise RuntimeError("[EasyUseAnima] ModelSamplingAuraFlow does not expose patch_aura().")
    result = patch(
        model,
        _as_float(aura_settings.get("shift"), 3.0),
    )
    values = _node_output_tuple(result)
    if not values:
        raise RuntimeError("[EasyUseAnima] ModelSamplingAuraFlow returned no MODEL.")
    return values[0]


def _patch_aio_model_sampling(model, settings: dict[str, Any], family: str):
    profile = aio_model_profile(family)
    if profile.sampling_node == "ModelSamplingAuraFlow":
        return _patch_model_sampling_aura_flow(model, settings)
    sampling_cls = _find_comfy_node_class(profile.sampling_node)
    if sampling_cls is None:
        raise RuntimeError(f"[EasyUseAnima] Missing required core node '{profile.sampling_node}'.")
    shift = _as_float(settings.get("shift"), profile.shift)
    # Equal endpoints preserve the explicit Krea2 mu at every resolution.
    values = _node_output_tuple(sampling_cls().patch(
        model, max_shift=shift, base_shift=shift, width=1024, height=1024,
    ))
    if not values:
        raise RuntimeError(f"[EasyUseAnima] {profile.sampling_node} returned no MODEL.")
    return values[0]


def _apply_aio_kj_non_compile_patches(model, kj_settings: dict[str, Any]):
    sage_attention = _aio_sage_attention_mode(kj_settings)
    sage_cls = (
        _require_aio_sage_attention_class()
        if sage_attention != "disabled"
        else None
    )
    patched = model
    if kj_settings.get("fp16_accumulation"):
        torch_settings_cls = _require_custom_node_class(
            "ModelPatchTorchSettings",
            "ComfyUI-KJNodes",
            "Repository: https://github.com/kijai/ComfyUI-KJNodes",
        )
        values = _node_output_tuple(torch_settings_cls().patch(patched, True))
        if not values:
            raise RuntimeError("[EasyUseAnima] ModelPatchTorchSettings returned no MODEL.")
        patched = values[0]

    if sage_cls is not None:
        values = _node_output_tuple(
            sage_cls().patch(
                patched,
                sage_attention,
                _as_bool(kj_settings.get("sage_allow_compile"), False),
            )
        )
        if not values:
            raise RuntimeError("[EasyUseAnima] PathchSageAttentionKJ returned no MODEL.")
        patched = values[0]

    return patched


def _apply_aio_kj_torch_compile_patch(model, kj_settings: dict[str, Any]):
    compile_settings = kj_settings.get("torch_compile", {})
    if isinstance(compile_settings, dict) and compile_settings.get("enabled"):
        provider_id = str(compile_settings.get("provider") or "kj")
        config = getattr(getattr(getattr(model, "model", None), "model_config", None), "unet_config", {})
        family = config.get("image_model", "anima") if isinstance(config, dict) else "anima"
        compile_cls, status = optimization_provider(
            family, "torch_compile", provider_id, _find_comfy_node_class,
        )
        if compile_cls is None:
            raise RuntimeError(f"[EasyUseAnima] Compile provider '{provider_id}' is {status} for {family}.")
        if provider_id != "kj":
            values = _node_output_tuple(compile_cls().patch(model=model))
            if len(values) != 1:
                raise RuntimeError(f"[EasyUseAnima] Compile provider '{provider_id}' must return one MODEL.")
            if values[0] is model:
                logger.warning("[EasyUseAnima] %s did not apply compilation; check the provider's environment diagnostics.", provider_id)
            return values[0]
        values = _node_output_tuple(
            compile_cls().patch(
                model=model,
                backend=str(compile_settings.get("backend") or "inductor"),
                fullgraph=_as_bool(compile_settings.get("fullgraph"), False),
                mode=str(compile_settings.get("mode") or "default"),
                dynamic=str(compile_settings.get("dynamic") or "auto"),
                dynamo_cache_size_limit=_as_int(compile_settings.get("dynamo_cache_size_limit"), 64),
                compile_transformer_blocks_only=_as_bool(
                    compile_settings.get("compile_transformer_blocks_only"), True
                ),
                debug_compile_keys=_as_bool(compile_settings.get("debug_compile_keys"), False),
                disable_dynamic_vram=_as_bool(compile_settings.get("disable_dynamic_vram"), False),
            )
        )
        if len(values) != 1:
            raise RuntimeError("[EasyUseAnima] TorchCompileModelAdvanced must return one MODEL.")
        return values[0]
    return model


def _apply_aio_kj_model_patches(model, kj_settings: dict[str, Any]):
    patched = _apply_aio_kj_non_compile_patches(model, kj_settings)
    return _apply_aio_kj_torch_compile_patch(patched, kj_settings)


def _stage_model_planner(prepared_hooks, *, inpaint_source=None):
    snapref_stages = frozenset(
        point.stage.value
        for hook in prepared_hooks if hook.hook_id == SNAPREF_HOOK_ID
        for point in hook.points
    )
    return partial(_aio_stage_model_patch_plan, snapref_stages=snapref_stages, inpaint_source=inpaint_source)


def _aio_stage_model_patch_plan(
    settings: dict[str, Any],
    stage_id: str,
    *,
    snapref_stages: frozenset[str] = frozenset(),
    inpaint_source: str | None = None,
) -> StageModelPatchPlan:
    # Inherit the source's DAVE, Detail Daemon and KJ settings. Reference
    # conflicts depend on the pass actually running, not the captured pass.
    sampling_stage = stage_id
    if stage_id == "inpaint" and inpaint_source is not None:
        stage_id = inpaint_source
    if stage_id not in AIO_GENERATION_STAGE_IDS:
        raise ValueError(f"Unknown AiO sampling stage: {stage_id}")
    model_patches = settings.get("model_patches", {})
    if not isinstance(model_patches, dict):
        model_patches = {}
    aura_settings = model_patches.get("aura_flow", {})
    if not isinstance(aura_settings, dict):
        aura_settings = {}
    dave_settings = model_patches.get("dave", {})
    if not isinstance(dave_settings, dict):
        dave_settings = {}
    safe_pag_settings = model_patches.get("safe_pag", {})
    if not isinstance(safe_pag_settings, dict):
        safe_pag_settings = {}
    kj_settings = model_patches.get("kj", {})
    if not isinstance(kj_settings, dict):
        kj_settings = {}

    dave_enabled = _as_bool(dave_settings.get("enabled"), False)
    stage_scope = dave_settings.get("stage_scope")
    dave_in_stage = dave_enabled and (
        _as_bool(stage_scope.get(stage_id), True)
        if isinstance(stage_scope, dict)
        else True
    )
    compile_settings = kj_settings.get("torch_compile", {})
    compile_enabled = (
        isinstance(compile_settings, dict)
        and _as_bool(compile_settings.get("enabled"), False)
    )
    safe_pag_in_stage = _aio_safe_pag_in_stage(safe_pag_settings, stage_id)
    # SnapRef can split out the extra PAG row without its positive reference.
    # Compare like conditions only. Resolve this before sharing stage variants.
    if safe_pag_in_stage and sampling_stage in snapref_stages:
        safe_pag_in_stage = False
        logger.warning(
            "Skipping AiO Safe PAG for %s because SnapRef is active in this stage.", sampling_stage
        )
    fp16_enabled = _as_bool(kj_settings.get("fp16_accumulation"), False)
    stage_kj_settings = _aio_stage_kj_settings(kj_settings, stage_id)
    sage_enabled = stage_kj_settings["sage_attention"] != "disabled"
    compile_before_dave = dave_in_stage and compile_enabled

    family = settings.get("model_family", "anima")
    patch_ids = ["flux" if aio_model_profile(family).sampling_node == "ModelSamplingFlux" else "aura_flow"]
    if compile_before_dave:
        patch_ids.append("kj.torch_compile")
    if dave_in_stage:
        patch_ids.append("dave")
    if safe_pag_in_stage:
        patch_ids.append("safe_pag")
    if fp16_enabled:
        patch_ids.append("kj.fp16_accumulation")
    if sage_enabled:
        patch_ids.append("kj.sage_attention")
    if compile_enabled and not compile_before_dave:
        patch_ids.append("kj.torch_compile")

    payload = {
        "order_revision": AIO_MODEL_PATCH_ORDER_REVISION,
        "aura_flow": dict(aura_settings),
        "dave": dict(dave_settings) if dave_in_stage else None,
        "safe_pag": dict(safe_pag_settings) if safe_pag_in_stage else None,
        "kj": stage_kj_settings,
        "compile_before_dave": compile_before_dave,
    }
    if family != "anima":
        payload["model_family"] = family
    slg = moss_slg_settings(settings, stage_id)
    if slg is not None:
        payload["moss_slg"] = slg
        patch_ids.append("moss.slg")
    detail = stage_detail_daemon(model_patches, stage_id)
    if detail is not None:
        payload["detail_daemon"] = detail
        patch_ids.append("detail_daemon")
    return StageModelPatchPlan(
        signature=_stable_change_key(payload),
        patch_ids=tuple(patch_ids),
        payload=payload,
    )


def _apply_aio_stage_model_patch_plan(model, plan: StageModelPatchPlan):
    payload = plan.payload
    if not isinstance(payload, dict):
        raise TypeError("AiO stage MODEL patch plan payload must be an object")
    aura_settings = payload.get("aura_flow", {})
    dave_settings = payload.get("dave")
    safe_pag_settings = payload.get("safe_pag", {})
    kj_settings = payload.get("kj", {})
    if not isinstance(aura_settings, dict):
        aura_settings = {}
    if not isinstance(safe_pag_settings, dict):
        safe_pag_settings = {}
    if not isinstance(kj_settings, dict):
        kj_settings = {}

    patched = _patch_aio_model_sampling(
        model,
        aura_settings,
        payload.get("model_family", "anima"),
    )
    compile_before_dave = bool(payload.get("compile_before_dave"))
    if compile_before_dave:
        patched = _apply_aio_kj_torch_compile_patch(patched, kj_settings)
    if isinstance(dave_settings, dict):
        patched = _apply_aio_anima_dave_patch(patched, dave_settings)
    if _as_bool(
        safe_pag_settings.get("enabled"), False
    ):
        patched = _apply_aio_safe_pag_patch(patched, safe_pag_settings)
    if compile_before_dave:
        patched = _apply_aio_kj_non_compile_patches(patched, kj_settings)
    else:
        patched = _apply_aio_kj_model_patches(patched, kj_settings)
    if payload.get("moss_slg") is not None:
        patched = apply_moss_slg(patched, payload["moss_slg"], node_lookup=_find_comfy_node_class)
    if "detail_daemon" in payload:
        patched = patch_detail_daemon(patched, **payload["detail_daemon"])
    return patched


def _apply_aio_model_patches(model, settings: dict[str, Any]):
    plan = _aio_stage_model_patch_plan(settings, "first_pass")
    return _apply_aio_stage_model_patch_plan(model, plan)


def _apply_aio_lora_stack(model, clip, lora_stack):
    entries = _normalize_aio_lora_stack(lora_stack)
    if not entries:
        return model, clip, []

    model_specific_result = _apply_anima_29b_aio_lora_stack(model, clip, entries)
    if model_specific_result is not None:
        return model_specific_result

    loader_cls = _find_comfy_node_class("LoraLoader")
    if loader_cls is None:
        raise RuntimeError("[EasyUseAnima] Could not find ComfyUI core LoraLoader.")
    loader = loader_cls()
    load_lora = getattr(loader, "load_lora", None)
    if load_lora is None:
        raise RuntimeError("[EasyUseAnima] LoraLoader does not expose load_lora().")

    patched_model = model
    patched_clip = clip
    applied: list[dict[str, Any]] = []
    for name, model_strength, clip_strength in entries:
        if model_strength == 0 and clip_strength == 0:
            continue
        values = _node_output_tuple(
            load_lora(patched_model, patched_clip, name, model_strength, clip_strength)
        )
        if len(values) < 2:
            raise RuntimeError("[EasyUseAnima] LoraLoader returned no MODEL/CLIP pair.")
        patched_model, patched_clip = values[0], values[1]
        applied.append(
            {
                "name": name,
                "strength_model": model_strength,
                "strength_clip": clip_strength,
            }
        )
    return patched_model, patched_clip, applied


def _apply_aio_anima_dave_patch(model, dave_settings: dict[str, Any]):
    dave_cls = _require_custom_node_class(
        "AnimaDAVE",
        "ComfyUI-Anima-DAVE",
        "Repository: https://github.com/sorryhyun/ComfyUI-Anima-DAVE",
    )
    if not isinstance(dave_settings, dict):
        dave_settings = {}
    patcher = dave_cls()
    patch = getattr(patcher, "patch", None)
    if patch is None:
        raise RuntimeError("[EasyUseAnima] AnimaDAVE does not expose patch().")
    config = getattr(getattr(getattr(model, "model", None), "model_config", None), "unet_config", {})
    family = config.get("image_model", "anima") if isinstance(config, dict) else "anima"
    result = patch(
        model,
        resolve_dave_mask(dave_cls, family, dave_settings.get("mask")),
        _as_float(dave_settings.get("strength"), 0.30),
        _as_float(dave_settings.get("tau"), 0.06),
    )
    values = _node_output_tuple(result)
    if not values:
        raise RuntimeError("[EasyUseAnima] AnimaDAVE returned no MODEL.")
    return values[0]


def _apply_aio_safe_pag_patch(model, safe_pag_settings: dict[str, Any]):
    from .safe_pag import NativeSafePAG

    if not isinstance(safe_pag_settings, dict):
        safe_pag_settings = {}
    result = NativeSafePAG().patch(
        model,
        _as_float(safe_pag_settings.get("scale"), 4.0),
        str(safe_pag_settings.get("block_indices") or "18"),
        _as_float(safe_pag_settings.get("perturbation_strength"), 0.75),
        str(safe_pag_settings.get("head_indices") or ""),
        _as_float(safe_pag_settings.get("start_percent"), 0.0),
        _as_float(safe_pag_settings.get("end_percent"), 0.7),
        _as_float(safe_pag_settings.get("rescale"), 0.2),
        str(safe_pag_settings.get("rescale_mode") or "full"),
    )
    values = _node_output_tuple(result)
    if not values:
        raise RuntimeError("[EasyUseAnima] AnimaSafePAG returned no MODEL.")
    return values[0]


def _cleanup_aio_ephemeral_model(model, base_model=None) -> None:
    if model is None or model is base_model:
        return
    detach = getattr(model, "detach", None)
    if callable(detach):
        try:
            detach(unpatch_all=False)
            return
        except Exception as exc:
            logger.debug(
                "[EasyUseAnima] failed to detach ephemeral AiO model clone: %s", exc
            )
    try:
        import comfy.model_management as model_management  # type: ignore

        unload = getattr(model_management, "unload_model_and_clones", None)
        if callable(unload):
            unload(model, unload_additional_models=True)
            return
    except Exception as exc:
        logger.debug(
            "[EasyUseAnima] failed to unload ephemeral AiO model clone: %s", exc
        )


def _apply_aio_spectrum_correction_patch_for_comfy_sampler(
    model,
    clip,
    positive,
    sampler_settings: dict[str, Any],
):
    corrections = sampler_settings.get("dit_corrections", {})
    if not isinstance(corrections, dict) or not _as_bool(
        corrections.get("enabled"), False
    ):
        return model
    patch_cls = _require_custom_node_class(
        "DiTCFGFSGPatch",
        "ComfyUI-Spectrum-KSampler",
        "Repository: https://github.com/sorryhyun/ComfyUI-Spectrum-KSampler",
    )
    use_smc = _as_bool(corrections.get("smc_cfg"), False)
    use_cfgpp = _as_bool(corrections.get("cfgpp"), False)
    use_fsg = _as_bool(corrections.get("fsg"), False)
    values = _node_output_tuple(
        patch_cls().patch(
            model,
            True,
            str(corrections.get("dcw_mode") or "off"),
            _as_float(corrections.get("dcw_lambda"), 0.01),
            str(corrections.get("dcw_band_mask") or "LL"),
            str(corrections.get("dcw_calibrator") or "(auto-download default)"),
            use_smc,
            _as_float(corrections.get("adaptive_smc_alpha"), 0.0)
            if use_smc
            else 0.0,
            _as_float(corrections.get("smc_cfg_lambda"), 6.0)
            if use_smc
            else 0.0,
            use_cfgpp,
            _as_float(corrections.get("cfgpp_lambda"), 0.0)
            if use_cfgpp
            else 0.0,
            use_fsg,
            _as_float(corrections.get("fsg_band_lo"), 0.59),
            _as_float(corrections.get("fsg_band_hi"), 0.75),
            _as_int(corrections.get("fsg_k"), 3),
            _as_float(corrections.get("fsg_d_sigma"), 0.1),
            _as_float(corrections.get("fsg_gamma"), 0.0),
            _as_bool(corrections.get("replace_existing_cfg"), False),
            steps=_as_int(sampler_settings.get("steps"), 28),
            cfg=_as_float(sampler_settings.get("cfg"), 5.0),
            sampler_name=str(
                sampler_settings.get("sampler_name") or "euler_ancestral"
            ),
            scheduler=str(sampler_settings.get("scheduler") or "normal"),
            denoise=_as_float(sampler_settings.get("denoise"), 1.0),
            clip=clip,
            positive=positive,
        )
    )
    if not values:
        raise RuntimeError("[EasyUseAnima] DiTCFGFSGPatch returned no MODEL.")
    return values[0]


def _apply_aio_spectrum_forecast_patch_for_comfy_sampler(
    model,
    sampler_settings: dict[str, Any],
):
    spectrum = sampler_settings.get("spectrum", {})
    if not isinstance(spectrum, dict) or not _as_bool(
        spectrum.get("enabled"), False
    ):
        return model
    config = getattr(getattr(getattr(model, "model", None), "model_config", None), "unet_config", {})
    family = config.get("image_model", "anima") if isinstance(config, dict) else "anima"
    if family in SPECTRUM_MODEL_PATCHES:
        node_id, patch_cls, status = spectrum_model_patch_provider(family, _find_comfy_node_class)
        if patch_cls is None:
            raise RuntimeError(
                f"[EasyUseAnima] Spectrum Model Patch ({family}) is {status}: {node_id}. "
                "Update ComfyUI-Spectrum-KSampler to a build with this public MODEL patch node."
            )
    elif family not in ("anima", None):
        raise ValueError(f"[EasyUseAnima] {family} Spectrum forecasting is not supported.")
    else:
        node_id, patch_cls = _require_any_custom_node_class(
            ("DiTSpectrumPatchAdvanced", "DiTSpectrumPatch"),
            "ComfyUI-Spectrum-KSampler",
            "Repository: https://github.com/sorryhyun/ComfyUI-Spectrum-KSampler",
        )
    patcher = patch_cls()
    patch = getattr(patcher, "patch", None)
    if patch is None:
        raise RuntimeError(f"[EasyUseAnima] {node_id} does not expose patch().")
    patch_kwargs = {
        "model": model,
        "steps": _as_int(sampler_settings.get("steps"), 28),
        "window_size": _as_float(spectrum.get("window_size"), 2.0),
        "flex_window": _as_float(spectrum.get("flex_window"), 0.25),
        "warmup_steps": _as_int(spectrum.get("warmup_steps"), 6),
        "tail_actual_steps": _as_int(spectrum.get("tail_actual_steps"), 3),
        "blend_w": _as_float(spectrum.get("blend_w"), 0.3),
        "cheby_degree": _as_int(spectrum.get("cheby_degree"), 3),
        "ridge_lambda": _as_float(spectrum.get("ridge_lambda"), 0.1),
        "history_size": _as_int(spectrum.get("history_size"), 100),
        "enabled": True,
        "one_sampler_only": _as_bool(spectrum.get("one_sampler_only"), False),
        "verbose": _as_bool(spectrum.get("verbose"), False),
        "compat_policy": str(spectrum.get("compat_policy") or "conservative"),
    }
    values = _node_output_tuple(
        _call_with_supported_kwargs(
            patch,
            (),
            patch_kwargs,
            f"{node_id}.patch()",
        )
    )
    if not values:
        raise RuntimeError(f"[EasyUseAnima] {node_id} returned no MODEL.")
    if family in SPECTRUM_MODEL_PATCHES and len(values) != 1:
        raise RuntimeError(f"[EasyUseAnima] {node_id} must return exactly one MODEL.")
    return values[0]


def _apply_aio_spectrum_model_patches_for_comfy_sampler(
    model,
    clip,
    positive,
    sampler_settings: dict[str, Any],
):
    patched = _apply_aio_spectrum_correction_patch_for_comfy_sampler(
        model,
        clip,
        positive,
        sampler_settings,
    )
    return _apply_aio_spectrum_forecast_patch_for_comfy_sampler(
        patched,
        sampler_settings,
    )


__all__ = ()
