"""Model-aware public optimization-node contracts; providers own execution."""

from __future__ import annotations

import inspect
from collections.abc import Mapping

from ..infrastructure.comfy.wiring import resolve_comfy_host_helper

TORCH_COMPILE_DEFAULTS = {
    "enabled": False, "provider": "kj", "backend": "inductor", "fullgraph": False,
    "mode": "default", "dynamic": "auto", "compile_transformer_blocks_only": True,
    "dynamo_cache_size_limit": 64, "debug_compile_keys": False, "disable_dynamic_vram": False,
}
TORCH_COMPILE_NODE_ID = "TorchCompileModelAdvanced"
_KJ_COMPILE_INPUTS = (
    "model", "backend", "fullgraph", "mode", "dynamic", "dynamo_cache_size_limit",
    "compile_transformer_blocks_only", "debug_compile_keys", "disable_dynamic_vram",
)
OPTIMIZATION_PROVIDERS = {
    "torch_compile": (
        ("kj", TORCH_COMPILE_NODE_ID, ("anima", "moss_image", "krea2")),
        ("anima_block_compile", "AnimaBlockCompile", ("anima",)),
    ),
    "dave": (("anima_dave", "AnimaDAVE", ("anima", "moss_image")),),
}


def inspect_kj_torch_compile_contract(node):
    """Inspect the public contract for AiO's named call without running the node."""
    result = {
        "compatible": False, "input_compatible": False, "signature_compatible": False,
        "node_schema_compatible": False, "inspection_error": False, "inputs": {},
    }
    try:
        result["node_schema_compatible"] = (
            getattr(node, "RETURN_TYPES", None) == ("MODEL",)
            and getattr(node, "FUNCTION", None) == "patch"
        )
        schema = node.INPUT_TYPES()
        required = schema.get("required", {}) if isinstance(schema, Mapping) else {}
        optional = schema.get("optional", {}) if isinstance(schema, Mapping) else {}
        if isinstance(required, Mapping) and isinstance(optional, Mapping):
            inputs = {**required, **optional}
            result["inputs"] = inputs
            result["input_compatible"] = (
                all(name in required for name in _KJ_COMPILE_INPUTS[:-1])
                and "disable_dynamic_vram" in inputs
                and all(name in _KJ_COMPILE_INPUTS for name in required)
            )
        patch = getattr(node, "patch", None)
        if callable(patch):
            try:
                signature = inspect.signature(patch)
                signature.bind(None, **dict.fromkeys(_KJ_COMPILE_INPUTS))
                result["signature_compatible"] = all(
                    name in signature.parameters for name in _KJ_COMPILE_INPUTS
                )
            except (TypeError, ValueError):
                pass
        result["compatible"] = all(result[name] for name in (
            "node_schema_compatible", "input_compatible", "signature_compatible",
        ))
    except Exception:
        # Provider inspection errors may contain local paths or other private data.
        result["inspection_error"] = True
        result["inputs"] = {}
    return result


def optimization_provider(family, feature, provider_id, node_lookup=None):
    spec = next((item for item in OPTIMIZATION_PROVIDERS.get(feature, ())
                 if item[0] == provider_id), None)
    if spec is None or family not in spec[2]:
        return None, "unsupported"
    lookup = node_lookup or resolve_comfy_host_helper("_find_comfy_node_class", lambda _name: None)
    node = lookup(spec[1])
    if node is None:
        return None, "missing_dependency"
    if feature == "torch_compile" and provider_id == "kj":
        if not inspect_kj_torch_compile_contract(node)["compatible"]:
            return None, "incompatible"
        return node, "available"
    if getattr(node, "RETURN_TYPES", None) != ("MODEL",) or getattr(node, "FUNCTION", None) != "patch":
        return None, "incompatible"
    try:
        inputs = node.INPUT_TYPES()
        required = inputs.get("required", {})
        parameters = inspect.signature(node.patch).parameters
        if feature == "dave":
            names = ("model", "mask", "strength", "tau")
            masks = required["mask"][0]
            if family == "moss_image" and "moss_dave_alpha.npz" not in masks:
                return None, "incompatible"
        else:
            names = ("model",)
        if not all(name in parameters and name in required for name in names):
            return None, "incompatible"
        inspect.signature(node.patch).bind(None, **dict.fromkeys(names))
    except (AttributeError, KeyError, TypeError, ValueError):
        return None, "incompatible"
    return node, "available"


def optimization_manifest(family, node_lookup):
    return {
        feature: [
            {"id": provider_id, "node_id": node_id, "models": list(models),
             "status": optimization_provider(family, feature, provider_id, node_lookup)[1]}
            for provider_id, node_id, models in providers
        ]
        for feature, providers in OPTIMIZATION_PROVIDERS.items()
    }


def resolve_dave_mask(node, family, mask):
    """Use model-specific upstream masks without rewriting saved explicit masks."""
    selected = str(mask or "auto")
    if selected == "auto":
        masks = node.INPUT_TYPES()["required"]["mask"][0]
        if "auto" not in masks:
            selected = "moss_dave_alpha.npz" if family == "moss_image" else "dave_alpha.npz"
    if family == "moss_image" and selected == "dave_alpha.npz":
        raise ValueError("[EasyUseAnima] MOSS DAVE requires auto or a MOSS mask; the saved Anima mask is incompatible.")
    return selected

__all__ = ()
