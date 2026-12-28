"""Feature policy and reviewed provider contracts, independent of model defaults."""

from __future__ import annotations

import inspect
from typing import Any

from ..infrastructure.comfy.wiring import resolve_comfy_host_helper
from .optimization import (
    OPTIMIZATION_PROVIDERS,
    optimization_manifest,
    optimization_provider,
)

CAPABILITY_CONTRACT_VERSION = 1
SAMPLING_STAGES = ("sampler", "highres", "detailer", "upscale")
_COMMON_FEATURES = (
    "highres", "detailer", "upscale", "sage_attention", "fp16_accumulation",
    "artist_mix", "aio_hook",
)
_ANIMA_FEATURES = (
    *_COMMON_FEATURES, "mod_guidance", "negpip", "dave", "safe_pag",
    "torch_compile", "spectrum", "dit_corrections",
)
_MODEL_FEATURES = {
    "anima": _ANIMA_FEATURES,
    "moss_image": (*_COMMON_FEATURES, "negpip", "dave", "torch_compile"),
    "krea2": (*_COMMON_FEATURES, "torch_compile"),
}

# AiO owns the reviewed model/stage mapping for the public MODEL patch nodes.
SPECTRUM_MODEL_PATCHES = {
    "moss_image": {
        "node_id": "SpectrumMossModelPatch",
        "stages": SAMPLING_STAGES,
        "reason_prefix": "moss_model_patch",
    },
    "krea2": {
        "node_id": "SpectrumKrea2ModelPatch",
        "stages": SAMPLING_STAGES,
        "reason_prefix": "krea2_model_patch",
    },
}
_SPECTRUM_PATCH_INPUT_TYPES = {
    "model": "MODEL", "steps": "INT", "window_size": "FLOAT", "flex_window": "FLOAT",
    "warmup_steps": "INT", "tail_actual_steps": "INT", "blend_w": "FLOAT",
    "cheby_degree": "INT", "ridge_lambda": "FLOAT", "history_size": "INT",
    "enabled": "BOOLEAN", "one_sampler_only": "BOOLEAN", "verbose": "BOOLEAN",
    "compat_policy": ("legacy", "conservative", "strict"),
}
SPECTRUM_PATCH_INPUTS = tuple(_SPECTRUM_PATCH_INPUT_TYPES)


def _find_provider(node_id: str):
    lookup = resolve_comfy_host_helper("_find_comfy_node_class", lambda _name: None)
    return lookup(node_id)


def spectrum_model_patch_provider(family: str, node_lookup=None):
    """Return the public node ID, validated MODEL patch, and availability."""
    spec = SPECTRUM_MODEL_PATCHES.get(family)
    if spec is None:
        return "", None, "unsupported"
    lookup = node_lookup or _find_provider
    node_id = spec["node_id"]
    provider, status = _validate_spectrum_model_patch(lookup(node_id))
    return node_id, provider, status


def _spectrum_patch_inputs(node):
    inputs = node.INPUT_TYPES()
    return {**inputs.get("required", {}), **inputs.get("optional", {})}


def _validate_spectrum_model_patch(node):
    if node is None:
        return None, "missing_dependency"
    if getattr(node, "RETURN_TYPES", None) != ("MODEL",) or getattr(node, "FUNCTION", None) != "patch":
        return None, "incompatible"
    patch = getattr(node, "patch", None)
    if not callable(patch):
        return None, "incompatible"
    try:
        inputs = _spectrum_patch_inputs(node)
        for name, expected in _SPECTRUM_PATCH_INPUT_TYPES.items():
            field = inputs[name]
            if not isinstance(field, (list, tuple)) or not field:
                return None, "incompatible"
            actual = field[0]
            if isinstance(expected, tuple):
                if not isinstance(actual, (list, tuple)) or not all(value in actual for value in expected):
                    return None, "incompatible"
            elif actual != expected:
                return None, "incompatible"
        signature = inspect.signature(patch)
        # Explicit inputs are required: **kwargs alone is not an ABI guarantee.
        if not all(
            name in signature.parameters and signature.parameters[name].kind in (
                inspect.Parameter.POSITIONAL_OR_KEYWORD, inspect.Parameter.KEYWORD_ONLY,
            )
            for name in SPECTRUM_PATCH_INPUTS
        ):
            return None, "incompatible"
        signature.bind(None, **dict.fromkeys(SPECTRUM_PATCH_INPUTS))
    except (AttributeError, KeyError, TypeError, ValueError):
        return None, "incompatible"
    return node, "available"


def aio_feature_support(
    family: str, feature: str, stage: str = "sampler", *, node_lookup=None,
) -> dict[str, Any]:
    """Return install-dependent support without mutating any saved settings."""
    supported = feature in _MODEL_FEATURES.get(family, ()) and stage in SAMPLING_STAGES
    result = {
        "supported": supported,
        "status": "available" if supported else "unsupported",
        "stages": list(SAMPLING_STAGES) if feature in _MODEL_FEATURES.get(family, ()) else [],
        "provider": "",
        "adapter": "",
        "reason_code": "" if supported else "model_feature_unsupported",
    }
    if supported and feature in OPTIMIZATION_PROVIDERS:
        providers = [
            (provider_id, node_id, optimization_provider(
                family, feature, provider_id, node_lookup or _find_provider,
            )[1])
            for provider_id, node_id, models in OPTIMIZATION_PROVIDERS[feature]
            if family in models
        ]
        # The feature is available if any supported provider can be selected.
        # Execution still validates the user's selected provider independently.
        provider_id, node_id, status = next(
            (item for item in providers if item[2] == "available"),
            next((item for item in providers if item[2] == "incompatible"), providers[0]),
        )
        supported = status == "available" and stage in SAMPLING_STAGES
        result.update(
            supported=supported, status=status,
            stages=list(SAMPLING_STAGES) if status == "available" else [],
            provider=("ComfyUI-Anima-DAVE" if feature == "dave" else
                      "ComfyUI-KJNodes" if provider_id == "kj" else "ComfyUI-Anima-BlockCompile"),
            adapter=node_id,
            reason_code="" if supported else f"{feature}_provider_{status}",
        )
    if family in SPECTRUM_MODEL_PATCHES and feature == "spectrum":
        node_id, node, status = spectrum_model_patch_provider(family, node_lookup)
        spec = SPECTRUM_MODEL_PATCHES[family]
        reason_prefix = spec["reason_prefix"]
        stages = list(spec["stages"]) if node is not None else []
        supported = status == "available" and stage in stages
        result.update(
            supported=supported,
            status="unsupported" if status == "available" and not supported else status,
            stages=stages,
            provider="ComfyUI-Spectrum-KSampler",
            adapter=node_id,
            reason_code=(
                "" if supported else
                "stage_not_supported" if status == "available" else
                f"{reason_prefix}_missing" if status == "missing_dependency" else
                f"{reason_prefix}_incompatible"
            ),
        )
    return result


def aio_capability_manifest(family: str, *, node_lookup=None) -> dict[str, Any]:
    return {
        "contract_version": CAPABILITY_CONTRACT_VERSION,
        "model_family": family,
        "optimization_providers": optimization_manifest(family, node_lookup or _find_provider),
        "features": {
            feature: aio_feature_support(family, feature, node_lookup=node_lookup)
            for feature in _ANIMA_FEATURES
        },
    }


__all__ = ()
