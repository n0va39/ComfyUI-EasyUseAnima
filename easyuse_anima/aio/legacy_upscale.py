from __future__ import annotations

from collections.abc import Callable
from copy import copy
from typing import Any

from .resshift_loader import load_local_resshift_model


def _usdu_flash_attention_error(error: Exception) -> RuntimeError | None:
    message = str(error).strip()
    normalized = message.lower().replace(" ", "").replace("-", "").replace("_", "")
    if "flashattention" not in normalized and "flashattn" not in normalized:
        return None
    original = message or type(error).__name__
    return RuntimeError(
        "[EasyUseAnima] AiO Upscale > USDU failed in an active FlashAttention "
        "backend. EasyUseAnima does not enable FlashAttention by default. Disable "
        "ComfyUI --use-flash-attention or an external KJNodes Patch Flash Attention "
        "model patch, or install a flash-attn build compatible with the active "
        "PyTorch/CUDA/GPU. If AiO SageAttention is enabled for the Upscale stage, "
        f"disable that stage scope and retry. Original error: {original}"
    )


def _usdu_tile_vae(vae, batch_size: int):
    # USDU sends independent tiles as BHWC. A temporal VAE would compress them
    # as frames of one video. Keep the flag local and share weights and patcher.
    if batch_size > 1 and getattr(vae, "latent_dim", None) == 3 and not vae.not_video:
        vae = copy(vae)
        vae.not_video = True
    return vae


def run_aio_usdu_upscale_stage(
    model,
    clip,
    vae,
    positive,
    negative,
    image,
    sampler_settings: dict[str, Any],
    upscale_settings: dict[str, Any],
    quality_tags: str = "",
    quality_neg: str = "",
    prompt_data: str | dict | None = None,
    exclude_positive_quality: bool = False,
    exclude_negative_quality: bool = False,
    negpip_mode: str = "off",
    *,
    logger: Any,
    usdu_prompt_full: str,
    require_custom_node_class: Callable[..., Any],
    load_upscale_model: Callable[..., Any],
    stage_sampler_settings: Callable[..., dict[str, Any]],
    as_bool: Callable[..., bool],
    as_float: Callable[..., float],
    as_int: Callable[..., int],
    usdu_tile_plan: Callable[..., dict[str, Any]],
    usdu_conditioning: Callable[..., tuple[Any, Any]],
    apply_model_patches: Callable[..., Any],
    resolve_runtime_seed: Callable[..., int],
    cleanup_model: Callable[..., None],
    node_output_tuple: Callable[..., tuple[Any, ...]],
    image_tensor_size: Callable[..., tuple[int, int]],
    prompt_data_json_safe: Callable[..., Any],
) -> tuple[Any, dict[str, Any]]:
    usdu_settings = upscale_settings.get("usdu", {})
    if not isinstance(usdu_settings, dict):
        usdu_settings = {}
    usdu_cls = require_custom_node_class(
        "UltimateSDUpscale",
        "ComfyUI_UltimateSDUpscale",
        "Required for AiO Generator final Upscale > USDU.",
    )
    upscale_model = load_upscale_model(str(usdu_settings.get("upscale_model_name") or ""))
    batch_size = as_int(usdu_settings.get("batch_size"), 1)
    stage_sampler = stage_sampler_settings(
        sampler_settings,
        upscale_settings,
        scheduler_default="simple",
    )
    scale_by = as_float(upscale_settings.get("scale_by"), 2.0)
    tile_plan = usdu_tile_plan(image, scale_by, usdu_settings)
    tile_width = int(tile_plan["tile_width"])
    tile_height = int(tile_plan["tile_height"])
    if tile_plan.get("auto"):
        logger.info(
            "[EasyUseAnima][AiO] USDU auto tile: input=%sx%s scale_by=%.3g expected=%sx%s target/min/max=%s/%s/%s resolved_tile=%sx%s",
            tile_plan.get("input_width"),
            tile_plan.get("input_height"),
            scale_by,
            tile_plan.get("target_width"),
            tile_plan.get("target_height"),
            tile_plan.get("preferred"),
            tile_plan.get("min"),
            tile_plan.get("max"),
            tile_width,
            tile_height,
        )
    else:
        logger.info(
            "[EasyUseAnima][AiO] USDU manual tile: input=%sx%s scale_by=%.3g expected=%sx%s tile=%sx%s",
            tile_plan.get("input_width"),
            tile_plan.get("input_height"),
            scale_by,
            tile_plan.get("target_width"),
            tile_plan.get("target_height"),
            tile_width,
            tile_height,
        )
    sampler_args = {
        "steps": as_int(stage_sampler.get("steps"), 20),
        "denoise": as_float(stage_sampler.get("denoise"), 0.2),
        "cfg": as_float(stage_sampler.get("cfg"), 8.0),
        "sampler_name": str(stage_sampler.get("sampler_name") or "euler"),
        "scheduler": str(stage_sampler.get("scheduler") or "simple"),
    }
    logger.info(
        "[EasyUseAnima][AiO] USDU sampler: steps=%(steps)s denoise=%(denoise).3f "
        "cfg=%(cfg).3g sampler=%(sampler_name)s scheduler=%(scheduler)s",
        sampler_args,
    )
    usdu_positive, usdu_negative = usdu_conditioning(
        clip,
        positive,
        negative,
        usdu_settings,
        quality_tags,
        quality_neg,
        prompt_data,
        exclude_positive_quality,
        exclude_negative_quality,
        negpip_mode,
    )
    stage_model = apply_model_patches(model, clip, usdu_positive, stage_sampler)
    try:
        result = usdu_cls().upscale(
            image=image,
            model=stage_model,
            positive=usdu_positive,
            negative=usdu_negative,
            vae=_usdu_tile_vae(vae, batch_size),
            upscale_by=scale_by,
            seed=resolve_runtime_seed(stage_sampler.get("seed")),
            **sampler_args,
            upscale_model=upscale_model,
            mode_type=str(usdu_settings.get("mode_type") or "Linear"),
            tile_width=tile_width,
            tile_height=tile_height,
            mask_blur=as_int(usdu_settings.get("mask_blur"), 8),
            tile_padding=as_int(usdu_settings.get("tile_padding"), 32),
            seam_fix_mode=str(usdu_settings.get("seam_fix_mode") or "None"),
            seam_fix_denoise=as_float(usdu_settings.get("seam_fix_denoise"), 1.0),
            seam_fix_mask_blur=as_int(usdu_settings.get("seam_fix_mask_blur"), 8),
            seam_fix_width=as_int(usdu_settings.get("seam_fix_width"), 64),
            seam_fix_padding=as_int(usdu_settings.get("seam_fix_padding"), 16),
            force_uniform_tiles=as_bool(usdu_settings.get("force_uniform_tiles"), True),
            tiled_decode=as_bool(usdu_settings.get("tiled_decode"), False),
            batch_size=batch_size,
        )
    except Exception as error:
        diagnostic = _usdu_flash_attention_error(error)
        if diagnostic is None:
            raise
        # Keep the upstream exception available to ComfyUI's traceback renderer.
        raise diagnostic from error
    finally:
        cleanup_model(stage_model, model)
    values = node_output_tuple(result)
    if not values:
        raise RuntimeError("[EasyUseAnima] UltimateSDUpscale returned no IMAGE.")
    output = values[0]
    width, height = image_tensor_size(output, 0, 0)
    return output, {
        "enabled": True,
        "backend": "usdu",
        "width": int(width),
        "height": int(height),
        "scale_by": scale_by,
        "tile_width": int(tile_width),
        "tile_height": int(tile_height),
        "tile_auto": bool(tile_plan.get("auto")),
        "tile_target_width": int(tile_plan.get("target_width") or 0),
        "tile_target_height": int(tile_plan.get("target_height") or 0),
        "prompt_mode": str(usdu_settings.get("prompt_mode") or usdu_prompt_full),
        "sampler": prompt_data_json_safe(stage_sampler),
    }


def run_aio_resshift_upscale_stage(
    image,
    sampler_settings: dict[str, Any],
    upscale_settings: dict[str, Any],
    quality_tags: str = "",
    quality_neg: str = "",
    prompt_data: str | dict | None = None,
    exclude_positive_quality: bool = False,
    exclude_negative_quality: bool = False,
    *,
    require_custom_node_class: Callable[..., Any],
    node_output_tuple: Callable[..., tuple[Any, ...]],
    resolve_runtime_seed: Callable[..., int],
    as_int: Callable[..., int],
    image_tensor_size: Callable[..., tuple[int, int]],
    cleanup_model: Callable[..., None],
) -> tuple[Any, dict[str, Any]]:
    resshift_settings = upscale_settings.get("resshift", {})
    if not isinstance(resshift_settings, dict):
        resshift_settings = {}
    loader_cls = require_custom_node_class(
        "ResShiftLoader", "ComfyUI-Distilled-ResShift",
        "Required for AiO Generator final Upscale > ResShift.",
    )
    upscale_cls = require_custom_node_class(
        "ResShiftUpscale", "ComfyUI-Distilled-ResShift",
        "Required for AiO Generator final Upscale > ResShift.",
    )
    upscale = getattr(upscale_cls(), "upscale", None)
    if not callable(upscale):
        raise RuntimeError("[EasyUseAnima] ResShiftUpscale does not expose upscale().")
    model = load_local_resshift_model(loader_cls, resshift_settings)
    try:
        values = node_output_tuple(upscale(
            model, image, resolve_runtime_seed(sampler_settings.get("seed")),
            as_int(resshift_settings.get("chop"), 512),
            as_int(resshift_settings.get("overlap"), 64),
            as_int(resshift_settings.get("tile_batch"), 4),
        ))
        if not values:
            raise RuntimeError("[EasyUseAnima] ResShiftUpscale returned no IMAGE.")
        output = values[0]
        width, height = image_tensor_size(output, 0, 0)
        return output, {
            "enabled": True, "backend": "resshift", "width": int(width),
            "height": int(height), "scale": str(resshift_settings.get("scale") or "x2"),
        }
    finally:
        cleanup_model(model.patcher)


def run_aio_rtx_vsr_upscale_stage(
    image,
    upscale_settings: dict[str, Any],
    *,
    require_custom_node_class: Callable[..., Any],
    node_output_tuple: Callable[..., tuple[Any, ...]],
) -> tuple[Any, dict[str, Any]]:
    """Send the decoded batch to the installed VFX pack's V3 node."""
    node = require_custom_node_class(
        "RTXVideoSuperResolution",
        "ComfyUI Nvidia VFX Nodes",
        "AiO RTX Video Super Resolution requires NVIDIA RTX, CUDA PyTorch "
        "(cu130 or later) and nvidia-vfx >= 0.2.",
    )
    execute = getattr(node, "execute", None)
    if not callable(execute):
        raise RuntimeError("[EasyUseAnima] RTXVideoSuperResolution does not expose V3 execute().")
    rtx = upscale_settings["rtx_vsr"]
    scale = upscale_settings["scale_by"]
    # V3 DynamicCombo takes a nested mapping when calling execute directly.
    options = {key: rtx[key] for key in ("quality", "strength", "image_encoding")}
    result = execute(
        images=image,
        resize_type={"resize_type": "scale by multiplier", "scale": scale},
        **options,
    )
    values = node_output_tuple(result)
    shape = getattr(values[0], "shape", ()) if len(values) == 1 else ()
    if (
        len(shape) != 4 or shape[0] != image.shape[0] or shape[3] != image.shape[3]
        or shape[1] <= 0 or shape[2] <= 0
    ):
        raise RuntimeError("[EasyUseAnima] RTXVideoSuperResolution returned an invalid IMAGE batch.")
    # The SDK node rounds dimensions to multiples of eight.
    return values[0], {
        "enabled": True, "backend": "rtx_vsr",
        "width": int(shape[2]), "height": int(shape[1]),
        "scale_by": scale, **options,
    }


def run_aio_upscale_stage(
    model,
    clip,
    vae,
    positive,
    negative,
    image,
    sampler_settings: dict[str, Any],
    upscale_settings: dict[str, Any],
    quality_tags: str = "",
    quality_neg: str = "",
    prompt_data: str | dict | None = None,
    exclude_positive_quality: bool = False,
    exclude_negative_quality: bool = False,
    negpip_mode: str = "off",
    *,
    as_bool: Callable[..., bool],
    run_usdu_upscale_stage: Callable[..., tuple[Any, dict[str, Any]]],
    run_resshift_upscale_stage: Callable[..., tuple[Any, dict[str, Any]]],
    run_rtx_vsr_upscale_stage: Callable[..., tuple[Any, dict[str, Any]]],
) -> tuple[Any, dict[str, Any]]:
    if not as_bool(upscale_settings.get("enabled"), False):
        return image, {"enabled": False}
    backend = str(upscale_settings.get("backend") or "usdu")
    if backend == "usdu":
        output, metadata = run_usdu_upscale_stage(
            model,
            clip,
            vae,
            positive,
            negative,
            image,
            sampler_settings,
            upscale_settings,
            quality_tags,
            quality_neg,
            prompt_data,
            exclude_positive_quality,
            exclude_negative_quality,
            negpip_mode,
        )
    elif backend == "resshift":
        output, metadata = run_resshift_upscale_stage(
            image,
            sampler_settings,
            upscale_settings,
            quality_tags,
            quality_neg,
            prompt_data,
            exclude_positive_quality,
            exclude_negative_quality,
        )
    elif backend == "rtx_vsr":
        output, metadata = run_rtx_vsr_upscale_stage(image, upscale_settings)
    else:
        raise RuntimeError(
            f"[EasyUseAnima] Unsupported final upscale backend: {backend}"
        )
    return output, metadata


__all__ = ()
