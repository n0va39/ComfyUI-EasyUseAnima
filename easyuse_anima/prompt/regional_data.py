"""Regional Studio's Advanced v2 bridge. The scene is encoded separately from the regions."""

from __future__ import annotations

from .advanced_builder import _build_advanced_prompt_data
from .data import _advanced_outputs_from_prompt_data
from .fields import _join_prompt_tokens
from .regional_canvas import region_positive


def regional_outputs(payload, fields, saved, inputs, resolution, wildcard, updates):
    width, height = payload["canvas"]["width"], payload["canvas"]["height"]
    # Only unassigned fields belong to the global input and artist branches.
    scene = _build_advanced_prompt_data(
        (payload["global_prompt"], payload["negative_prompt"], "", "", False, False,
         payload["metadata_prompt"], payload["metadata_negative_prompt"], width, height),
        [f for f in fields if not f["mask_ids"]], [f for f in saved if not f["mask_ids"]],
        inputs, *resolution, *wildcard, wildcard_updates=updates,
        pin_trigger_tags_to_front=True,
    )
    scene["source"] = "EasyUseAnimaPromptStudioRegional"
    if payload["regional_enabled"]:
        scene["regional"] = payload
    return (payload["metadata_prompt"], payload["metadata_negative_prompt"], width, height, payload, scene)


def encode_regional_prompt_data(data, global_positive, encode_scene, encode_local, suffix=""):
    """Use the Advanced execution suffix so artist branches retain the same local attributes."""
    payload = data.get("regional")
    if not payload:
        return global_positive
    if not isinstance(payload, dict):
        raise ValueError("Invalid Anima regional prompt data.")
    width, height = _advanced_outputs_from_prompt_data(data)[-2:]
    payload = {**payload, "canvas": {"width": width, "height": height}}

    def encode(text):
        if payload.get("version") == 2:
            return encode_scene(positive_execution_suffix=_join_prompt_tokens(text, suffix))
        return encode_local(_join_prompt_tokens(text, suffix))

    return region_positive(payload, global_positive, encode)
