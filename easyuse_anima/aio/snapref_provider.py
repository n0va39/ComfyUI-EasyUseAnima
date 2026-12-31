"""Map a normalized reference request to the installed ArcAnima nodes at execution time."""

from __future__ import annotations

import inspect
from types import MappingProxyType
from typing import Any

from ..infrastructure.comfy.wiring import resolve_comfy_host_helper
from .snapref import Reference, SnapRefRequest

_MODES = MappingProxyType({"char": "Character", "cs": "Character & Style", "style": "Style", "mix": "Mix"})
_MIX_SOCKETS = ("character", "character_2", "style", "style_2")


def _node(name: str) -> Any:
    lookup = resolve_comfy_host_helper("_find_comfy_node_mapping_class", lambda _: None)
    node = lookup(name)
    if node is None:
        if name == "SnapRefMossAdvanced":
            raise RuntimeError(
                "Missing SnapRefMossAdvanced. Install ArcAnima/SnapRef's comfyui_nodes/snapref_moss "
                "in custom_nodes/snapref_moss and restart ComfyUI, or disconnect the MOSS SnapRef hook."
            )
        raise RuntimeError(
            f"Missing {name}. Install ArcAnima/SnapRef for Anima in custom_nodes/snapref "
            "and restart ComfyUI, or disable Easy Anima SnapRef."
        )
    return node


def _input_files():
    # Do not pass arbitrary paths from workflow JSON to an image reader.
    return _node("LoadImage").INPUT_TYPES()["required"]["image"][0]


def image_changes(request: SnapRefRequest | None):
    """Follow the host's file change detection for uploads edited in place."""
    if request is None:
        return ()
    files = dict.fromkeys(ref.file for ref in request.references if ref.file)
    if not files:
        return ()
    available = _input_files()
    loader = _node("LoadImage")
    return tuple(loader.IS_CHANGED(name) if name in available else None for name in files)


def _image(ref: Reference):
    if ref.image is not None:
        return ref.image
    return _node("LoadImage")().load_image(ref.file)[0]


def _simple(request: SnapRefRequest):
    args: dict[str, Any] = {"mode": _MODES[request.mode]}
    for index, ref in enumerate(request.references, 1):
        suffix = "" if index == 1 else f"_{index}"
        args["reference" + suffix] = ref.file
        args["strength" + suffix] = ref.weight
    if request.mode == "mix":
        args["mix_roles"] = ",".join(ref.role for ref in request.references)
    return "SnapRefSimple", args


def _advanced(request: SnapRefRequest):
    if request.mode == "mix":
        raise ValueError("SnapRef: select the Mix panel to combine IMAGE sockets.")
    if any(ref.slot > 3 for ref in request.references):
        raise ValueError("SnapRef: use IMAGE 1–3 for Basic and Advanced, or use file references in Basic.")
    args = {"mode": request.mode, "ref_in_uncond": False, "ref_megapixels": 1.0, **request.advanced}
    for index, ref in enumerate(request.references, 1):
        args["image" if index == 1 else f"image_{index}"] = _image(ref)
        args[f"weight_{index}"] = ref.weight
    return "SnapRef", args


def _mix(request: SnapRefRequest):
    args: dict[str, Any] = {
        "character_mode": _MODES[request.mode],
        "character_strength": 0.0,
        "style_strength": 0.0,
    }
    for ref in request.references:
        args[_MIX_SOCKETS[ref.slot - 1]] = _image(ref)
        args["character_strength" if ref.slot <= 2 else "style_strength"] = ref.weight
    return "SnapRefMixSockets", args


def apply_snapref(request: SnapRefRequest, model, clip, vae):
    if any(ref.file for ref in request.references):
        available = _input_files()
        for ref in request.references:
            if ref.file and ref.file not in available:
                raise ValueError(f"SnapRef: reselect the missing input image in slot {ref.slot}.")

    if request.panel == "mix":
        node_id, args = _mix(request)
    elif request.panel == "basic" and all(ref.file for ref in request.references):
        node_id, args = _simple(request)
    else:
        node_id, args = _advanced(request)
    args.update(model=model, clip=clip, vae=vae, adapter=request.adapter, fidelity=request.fidelity)
    if request.two_characters:
        args["two_characters"] = True

    return _apply_provider(node_id, args, "loras")


def apply_moss_snapref(model, vae, image, mask, adapter, character_strength, style_strength, background):
    """Delegate the reference to the public IMAGE/MASK node, without loading the Anima pack."""
    both = character_strength > 0 and style_strength > 0
    args = {
        "model": model, "vae": vae, "image_1": image, "adapter": adapter, "background": background,
        "mode": "Character & Style" if both else ("Character" if character_strength else "Style"),
        "strength": 1.0 if both else max(character_strength, style_strength), "fidelity": 1.0,
    }
    if both:
        args.update(style_share=-1.0, character_strength=character_strength, style_strength=style_strength)
    if mask is not None:
        args["mask_1"] = mask
    return _apply_provider("SnapRefMossAdvanced", args, "snapref_moss")


def _apply_provider(node_id, args, folder):
    provider = _node(node_id)
    schema = provider.INPUT_TYPES()
    declared = {**schema.get("required", {}), **schema.get("optional", {})}
    missing = args.keys() - declared.keys()
    if missing or getattr(provider, "RETURN_TYPES", None) != ("MODEL",):
        detail = ", ".join(sorted(missing)) or "MODEL output"
        raise RuntimeError(f"Incompatible {node_id} ({detail}). Check the installed SnapRef node pack.")
    if args["adapter"] not in declared["adapter"][0]:
        raise ValueError(f"SnapRef: select an installed adapter from models/{folder} ({args['adapter']}).")
    # New widgets with defaults need no EasyUse change. Check the callable, not a version pin.
    apply = getattr(provider(), getattr(provider, "FUNCTION", ""), None)
    if not callable(apply):
        raise RuntimeError(f"Incompatible {node_id}: the registered function is unavailable.")
    try:
        inspect.signature(apply).bind(**args)
    except TypeError as exc:
        raise RuntimeError(f"Incompatible {node_id} inputs: {exc}") from exc
    result = apply(**args)
    if not isinstance(result, tuple) or len(result) != 1:
        raise RuntimeError(f"{node_id} did not return one MODEL.")
    return result[0]
