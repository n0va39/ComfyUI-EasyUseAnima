"""ComfyUI adapters for the AiO input context."""

from __future__ import annotations

import json

from ..aio.capabilities import aio_capability_manifest
from ..aio.generation_defaults import (
    AIO_GENERATION_DEFAULT_SETTINGS,
    AIO_SPECIAL_SEEDS,
)
from ..aio.generation_normalization import _normalize_aio_generation_settings
from ..aio.hooks import EASYUSE_ANIMA_AIO_HOOK_TYPE, aio_hook_change_token
from ..aio.input_context import (
    _easy_use_anima_input_signature as _easy_use_anima_input_signature,
)
from ..aio.input_context import (
    _require_easy_use_anima_input as _require_easy_use_anima_input,
)
from ..aio.input_defaults import (
    AIO_INPUT_DEFAULT_SETTINGS,
    ANIMA_DEFAULT_CLIP_CANDIDATES,
    ANIMA_DEFAULT_DIFFUSION_MODEL_CANDIDATES,
    ANIMA_DEFAULT_VAE_CANDIDATES,
    EASY_USE_ANIMA_INPUT_SCHEMA,
    EASY_USE_ANIMA_INPUT_SETTINGS_VERSION,
)
from ..aio.legacy_generation import _run_aio_generation_pipeline
from ..aio.model_profiles import aio_execution_settings, aio_model_defaults
from ..aio.resources import (
    _comfy_clip_loader_types,
    _comfy_diffusion_model_names,
    _comfy_text_encoder_names,
    _comfy_vae_names,
    _normalize_aio_input_settings,
    _preferred_clip_type_default,
    _preferred_name_default,
)
from ..aio.sampling import _resolve_aio_runtime_seed
from ..common.serialization import _stable_change_key
from ..lora.prompt_syntax import _lora_stack_signature
from ..prompt.data import (
    PROMPT_DATA_TYPE,
    _copy_prompt_data_for_update,
    _normalize_prompt_data,
    _prompt_data_json_safe,
)
from ..seed.reservation import SEED_CONTROL_FIXED
from .seed_adapters import aio_seed_execution
from .anima_edit_nodes import ANIMA_EDIT

EASY_USE_ANIMA_INPUT_TYPE = "EASY_USE_ANIMA_INPUT"


def _aio_input_settings_json() -> str:
    return json.dumps(
        AIO_INPUT_DEFAULT_SETTINGS,
        ensure_ascii=False,
        separators=(",", ":"),
    )


def _aio_generation_settings_json(family: str = "anima") -> str:
    return json.dumps(
        (
            AIO_GENERATION_DEFAULT_SETTINGS if family == "anima"
            else aio_model_defaults(AIO_GENERATION_DEFAULT_SETTINGS, family)
        ),
        ensure_ascii=False,
        separators=(",", ":"),
    )


class EasyUseAnimaInput:
    """Bundle prompt data and resource loader settings for the AiO generator."""

    DESCRIPTION = (
        "Receives EASYUSE_ANIMA_PROMPT_DATA and selected ANIMA resource names, then returns "
        "one dedicated easy use anima input context. The context stores only serializable "
        "prompt/resource data; the AiO Generator loads MODEL, CLIP, and VAE at execution "
        "time so model patches and Torch compile do not live inside a custom dict socket."
    )
    OUTPUT_TOOLTIPS = (
        "Dedicated context containing prompt data, resource metadata, and versioned loader settings.",
    )

    @classmethod
    def INPUT_TYPES(cls):
        unet_names = _comfy_diffusion_model_names()
        vae_names = _comfy_vae_names()
        clip_names = _comfy_text_encoder_names()
        clip_types = _comfy_clip_loader_types()
        return {
            "required": {
                PROMPT_DATA_TYPE: (PROMPT_DATA_TYPE, {
                    "forceInput": True,
                    "tooltip": "Prompt data from Anima, MOSS or Krea2 Prompt Studio, optionally via PE Settings.",
                }),
                "unet_name": (unet_names, {
                    "default": _preferred_name_default(
                        unet_names,
                        ANIMA_DEFAULT_DIFFUSION_MODEL_CANDIDATES,
                    ),
                    "tooltip": "ANIMA diffusion model loaded with ComfyUI UNETLoader.",
                }),
                "vae_name": (vae_names, {
                    "default": _preferred_name_default(
                        vae_names,
                        ANIMA_DEFAULT_VAE_CANDIDATES,
                    ),
                    "tooltip": "VAE loaded with ComfyUI VAELoader.",
                }),
                "clip_name": (clip_names, {
                    "default": _preferred_name_default(
                        clip_names,
                        ANIMA_DEFAULT_CLIP_CANDIDATES,
                    ),
                    "tooltip": "Text encoder loaded with ComfyUI CLIPLoader.",
                }),
                "clip_type": (clip_types, {
                    "default": _preferred_clip_type_default(clip_types),
                    "tooltip": "ComfyUI CLIPLoader type. Core ANIMA uses qwen_image.",
                }),
                "input_settings": ("STRING", {
                    "multiline": True,
                    "default": _aio_input_settings_json(),
                    "hidden": True,
                    "tooltip": "Hidden versioned JSON storage for future resource settings. Kept serialized for workflow compatibility.",
                }),
            },
        }

    RETURN_TYPES = (EASY_USE_ANIMA_INPUT_TYPE,)
    RETURN_NAMES = ("easy use anima input",)
    FUNCTION = "build"
    CATEGORY = "EasyUse Anima/AiO"

    @classmethod
    def IS_CHANGED(
        cls,
        EASYUSE_ANIMA_PROMPT_DATA: str | dict | None = None,
        unet_name: str = "",
        vae_name: str = "",
        clip_name: str = "",
        clip_type: str = "",
        input_settings: str | dict | None = None,
        **kwargs,
    ):
        return _stable_change_key({
            "mode": "easy_use_anima_input",
            "prompt_data": _prompt_data_json_safe(
                _normalize_prompt_data(
                    EASYUSE_ANIMA_PROMPT_DATA
                )
            ),
            "unet_name": str(unet_name or ""),
            "vae_name": str(vae_name or ""),
            "clip_name": str(clip_name or ""),
            "clip_type": str(clip_type or ""),
            "input_settings": _normalize_aio_input_settings(
                input_settings
            ),
        })

    def build(
        self,
        EASYUSE_ANIMA_PROMPT_DATA: str | dict,
        unet_name: str,
        vae_name: str,
        clip_name: str,
        clip_type: str = "qwen_image",
        input_settings: str | dict | None = None,
    ):
        settings = _normalize_aio_input_settings(input_settings)
        prompt_data = _copy_prompt_data_for_update(
            EASYUSE_ANIMA_PROMPT_DATA
        )
        resources = settings.get("resources", {})
        resource_info = {
            "loader_mode": "split",
            "unet_name": str(unet_name),
            "vae_name": str(vae_name),
            "clip_name": str(clip_name),
            "clip_type": str(clip_type or "qwen_image"),
            "unet_weight_dtype": str(resources.get("unet_weight_dtype") or "default"),
            "clip_device": str(resources.get("clip_device") or "default"),
        }
        prompt_data["easy_use_anima_input"] = {
            "schema": EASY_USE_ANIMA_INPUT_SCHEMA,
            "version": EASY_USE_ANIMA_INPUT_SETTINGS_VERSION,
            "resource_info": dict(resource_info),
        }
        return ({
            "schema": EASY_USE_ANIMA_INPUT_SCHEMA,
            "version": EASY_USE_ANIMA_INPUT_SETTINGS_VERSION,
            "prompt_data": prompt_data,
            "resource_info": resource_info,
            "input_settings": settings,
        },)


class EasyUseAnimaAIOGenerator:
    """Draft all-in-one generator that consumes one easy use anima input context."""

    DESCRIPTION = (
        "Consumes the dedicated easy use anima input context and runs the base txt2img "
        "generation path: prompt-data conditioning, optional Mod Guidance model patch, "
        "KSampler, VAE decode, and optional image saving. Generation options are stored in "
        "one versioned JSON field for future-compatible popup settings."
    )
    OUTPUT_TOOLTIPS = (
        "Decoded generated image.",
        "Sampled latent image.",
        "JSON metadata summary for debugging or downstream integration.",
    )
    MODEL_FAMILY = "anima"

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "easy_use_anima_input": (
                    EASY_USE_ANIMA_INPUT_TYPE,
                    {
                        "forceInput": True,
                        "tooltip": "Context from Easy Use Anima Input.",
                    },
                ),
                "generation_settings": (
                    "STRING",
                    {
                        "multiline": True,
                        "default": _aio_generation_settings_json(cls.MODEL_FAMILY),
                        "aio_capabilities": aio_capability_manifest(cls.MODEL_FAMILY),
                        "hidden": True,
                        "tooltip": "Hidden versioned JSON storage for popup generation settings. Keep this field serialized.",
                    },
                ),
            },
            "hidden": {
                "workflow_prompt": "PROMPT",
                "extra_pnginfo": "EXTRA_PNGINFO",
                "unique_id": "UNIQUE_ID",
            },
            "optional": {
                "lora_stack": (
                    "LORA_STACK",
                    {
                        "forceInput": True,
                        "tooltip": "Optional LoRA stack applied to MODEL and CLIP before conditioning and sampling.",
                    },
                ),
                "aio_hook": (
                    EASYUSE_ANIMA_AIO_HOOK_TYPE,
                    {
                        "forceInput": True,
                        "tooltip": "Optional explicit AiO extension hook. See docs/extensions/aio-hooks.en.md.",
                    },
                ),
                **({"reference_image": ("IMAGE", {
                    "tooltip": "Experimental. One visual reference for the Krea2 caption.",
                })} if cls.MODEL_FAMILY == "krea2" else {}),
                **({
                    "line_art": ("IMAGE", {
                        "tooltip": "Experimental. White lines on black, with the SFT line art control LoRA.",
                    }),
                    "color_map": ("IMAGE", {
                        "tooltip": "Experimental. Flat region IDs with the MOSS color/depth control adapter.",
                    }),
                } if cls.MODEL_FAMILY == "moss_image" else {}),
                **({"inpaint": (ANIMA_EDIT, {
                    "forceInput": True,
                    "tooltip": "Connect Anima AiO Inpaint to edit an image or capture an intermediate pass.",
                })} if cls.MODEL_FAMILY == "anima" else {}),
            },
        }

    RETURN_TYPES = ("IMAGE", "LATENT", "STRING")
    RETURN_NAMES = ("image", "latent", "metadata_json")
    FUNCTION = "generate"
    OUTPUT_NODE = True
    CATEGORY = "EasyUse Anima/AiO"

    @classmethod
    def IS_CHANGED(
        cls,
        easy_use_anima_input=None,
        lora_stack=None,
        generation_settings: str | dict | None = None,
        aio_hook=None,
        inpaint=None,
        **kwargs,
    ):
        if inpaint is not None or any(kwargs.get(name) is not None for name in ("reference_image", "line_art", "color_map")):
            return float("nan")
        settings = _normalize_aio_generation_settings(
            generation_settings, model_family=cls.MODEL_FAMILY,
        )
        sampler = settings.get("sampler", {})
        if (
            sampler.get("seed") in AIO_SPECIAL_SEEDS
            or sampler.get("seed_after_generate") != SEED_CONTROL_FIXED
        ):
            return float("nan")
        payload = {
            "mode": "easy_use_anima_generator",
            "input": _easy_use_anima_input_signature(easy_use_anima_input),
            "lora_stack": _lora_stack_signature(lora_stack),
            "generation_settings": aio_execution_settings(settings),
        }
        if aio_hook is not None:
            hook_is_stable, hook_change_token = aio_hook_change_token(aio_hook)
            if not hook_is_stable:
                return float("nan")
            payload["aio_hook"] = hook_change_token
        return _stable_change_key(payload)

    def generate(
        self,
        easy_use_anima_input,
        generation_settings: str | dict | None = None,
        lora_stack=None,
        workflow_prompt=None,
        extra_pnginfo=None,
        unique_id=None,
        aio_hook=None,
        inpaint=None,
        reference_image=None,
        line_art=None,
        color_map=None,
    ):
        if line_art is not None and color_map is not None:
            raise ValueError("Connect either a line drawing or a color map for one MOSS pass.")
        visual = None
        if color_map is not None:
            visual = ("moss_regions", color_map)
        elif line_art is not None:
            visual = ("moss_lineart", line_art)
        elif reference_image is not None:
            visual = ("krea2_context", reference_image)
        context = _require_easy_use_anima_input(easy_use_anima_input)
        settings = _normalize_aio_generation_settings(
            generation_settings, model_family=self.MODEL_FAMILY,
        )
        sampler = settings["sampler"]
        with aio_seed_execution(
            unique_id=unique_id,
            extra_pnginfo=extra_pnginfo,
            normalized_seed=sampler["seed"],
            after_generate=sampler.get(
                "seed_after_generate",
                SEED_CONTROL_FIXED,
            ),
            fallback_execution_seed=lambda: _resolve_aio_runtime_seed(
                sampler["seed"]
            ),
        ) as seed_execution:
            sampler["seed"] = seed_execution.execution_seed
            output = _run_aio_generation_pipeline(
                self,
                context,
                settings,
                lora_stack,
                workflow_prompt,
                extra_pnginfo,
                unique_id,
                aio_hook,
                **({"inpaint": inpaint} if inpaint is not None else {}),
                **({"visual": visual} if visual is not None else {}),
            )
            payload_factory = getattr(seed_execution, "ui_payload", None)
            seed_payload = (
                payload_factory() if callable(payload_factory) else None
            )
            if seed_payload is not None:
                output["ui"]["easyuse_anima_aio_seed"] = [seed_payload]
            return output


class EasyUseMossAIOGenerator(EasyUseAnimaAIOGenerator):
    """Fixed native MOSS adapter over the shared AiO execution lifecycle."""

    MODEL_FAMILY = "moss_image"
    DESCRIPTION = (
        "MOSS txt2img with core ComfyUI KSampler. Use Easy Use Anima Input with "
        "native MOSS-Image, Qwen3.5 9B, CLIP type moss_image and FLUX.2 VAE. "
        "Supports Highres, SAM3 Detailer, USDU/ResShift and AiO hooks. Advanced "
        "Options > MOSS settings provides SLG, text prompt enhancement and Layout "
        "JSON; Optimization provides attention and compile settings. DAVE requires "
        "a provider with a MOSS mask; Spectrum requires a compatible MOSS model-patch "
        "provider. Compile compatibility depends on the checkpoint and runtime. "
        "Artist Mix and NegPip depend on prompt mode; NegPip also requires "
        "native-MOSS ComfyUI-ppm support."
    )


class EasyUseKrea2AIOGenerator(EasyUseAnimaAIOGenerator):
    """Fixed Krea2 adapter over the shared AiO execution lifecycle."""

    MODEL_FAMILY = "krea2"
    DESCRIPTION = (
        "Krea2 txt2img with core ComfyUI KSampler. Defaults target Turbo: "
        "8 steps, CFG 1, Euler/simple, native Flux shift 1.15. Use Easy Use Anima "
        "Input with Krea2, Qwen3-VL 4B, CLIP type krea2 and Qwen Image VAE. "
        "RAW/custom checkpoints require their own recommended sampling settings. "
        "Supports Highres, SAM3 Detailer, USDU/ResShift, Artist Mix and AiO hooks. "
        "Advanced Options > Optimization provides attention and compile settings. "
        "Spectrum requires a compatible Krea2 model-patch provider. DAVE, Safe PAG, "
        "Mod Guidance and NegPip are unavailable for Krea2."
    )


__all__ = (
    "EasyUseAnimaInput", "EasyUseAnimaAIOGenerator",
    "EasyUseMossAIOGenerator", "EasyUseKrea2AIOGenerator",
)
