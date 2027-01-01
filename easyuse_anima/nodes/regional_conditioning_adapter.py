"""Execution adapter for Regional Prompt Studio conditioning."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from ..prompt.fields import _join_prompt_tokens
from ..prompt.regional import _parse_json_object
from ..prompt.regional_canvas import region_positive

_EncodeWithComfyClip = Callable[..., Any]


def _encode_regional_conditioning(
    regional_prompt_data: str | dict,
    clip: Any,
    mask_strength: float,
    set_cond_area: str,
    *,
    encode_with_comfy_clip: _EncodeWithComfyClip,
):
    payload = _parse_json_object(regional_prompt_data)
    positive_prompt = str(payload.get("global_prompt") or payload.get("positive_prompt") or "")
    negative_prompt = str(payload.get("negative_prompt") or "")

    positive = list(encode_with_comfy_clip(clip, positive_prompt))
    negative = encode_with_comfy_clip(clip, negative_prompt)

    def encode_region(text):
        if payload.get("version") == 2:
            text = _join_prompt_tokens(positive_prompt, text)
        return encode_with_comfy_clip(clip, text)

    return region_positive(
        payload, positive, encode_region, mask_strength, use_mask_bounds=set_cond_area != "default",
    ), negative


__all__ = ()
