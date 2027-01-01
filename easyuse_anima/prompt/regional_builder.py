"""Regional Prompt Studio output, mask, and conditioning builders."""

from __future__ import annotations

import json
import re
from typing import Any, TypedDict

from ..common.values import _as_bool, _as_float, _as_int
from ..naia.resolution import _ratio_label
from ..settings.service import resolve_metadata_filter_words
from .advanced_fields import (
    _advanced_enabled_pane_fields,
    _correct_advanced_field_sequence,
)
from .contracts import RegionalField
from .fields import _filter_metadata_prompt, _join_prompt_tokens

REGIONAL_CONFIG_VERSION = 1
REGIONAL_PROMPT_DATA_TYPE = "EASYUSE_ANIMA_REGIONAL_PROMPT_DATA"
REGIONAL_PROMPT_DATA_SCHEMA = "easyuse_anima_prompt_studio_regional"
REGIONAL_PROMPT_BUNDLE_SCHEMA = "easyuse_anima_prompt_studio_regional_bundle"


def _normalize_mask_ids(value) -> list[int]:
    values = value if isinstance(value, (list, tuple, set)) else (value,)
    mask_ids: dict[int, None] = {}
    for item in values:
        parts = re.split(r"[,;\s]+", item.strip()) if isinstance(item, str) else (item,)
        for part in parts:
            mask_id = _as_int(part, 0)
            if mask_id > 0:
                mask_ids[mask_id] = None
    return list(mask_ids)


class _MaskGeometry(TypedDict):
    type: str
    x: float
    y: float
    width: float
    height: float


def _normalize_mask_geometry(value) -> _MaskGeometry:
    if not isinstance(value, dict):
        value = {}
    shape = str(value.get("type") or "rect").strip().lower()
    if shape not in {"rect", "ellipse"}:
        shape = "rect"
    x = max(0.0, min(0.99, _as_float(value.get("x"), 0.1)))
    y = max(0.0, min(0.99, _as_float(value.get("y"), 0.1)))
    width = max(0.01, min(1.0, _as_float(value.get("width"), 0.35)))
    height = max(0.01, min(1.0, _as_float(value.get("height"), 0.35)))
    if x + width > 1.0:
        width = max(0.01, 1.0 - x)
    if y + height > 1.0:
        height = max(0.01, 1.0 - y)
    return {
        "type": shape,
        "x": round(x, 6),
        "y": round(y, 6),
        "width": round(width, 6),
        "height": round(height, 6),
    }


def _regional_field_prompt(field: RegionalField, artist_overrides: str = "") -> str:
    return _correct_advanced_field_sequence(
        [field],
        include_quality=True,
        artist_overrides=artist_overrides,
        force_pin_triggers=True,
    )


def _regional_masks(payload: dict[str, Any]) -> list:
    masks = payload.get("masks")
    return masks if isinstance(masks, list) else []


def _regional_artist_prompt(fields: list[RegionalField]) -> str:
    return _join_prompt_tokens(
        *(str(field.get("text") or "") for field in fields if field.get("type") == "artist")
    )


def _mask_assignments(
    masks: list, enabled_mask_ids: set[int], mask_positive_fields: list[tuple[RegionalField, list[int]]],
    all_artist_prompt: str, *, canvas: bool,
):
    assignments: list[dict[str, Any]] = []
    mask_prompts: list[dict[str, Any]] = []
    for field, mask_ids in mask_positive_fields:
        field_id = str(field.get("id") or "")
        valid_mask_ids = [mask_id for mask_id in mask_ids if mask_id in enabled_mask_ids]
        missing_mask_ids = [mask_id for mask_id in mask_ids if mask_id not in enabled_mask_ids]
        assignments.append({
            "field_id": field_id,
            "mask_ids": mask_ids,
            "valid_mask_ids": valid_mask_ids,
            "missing_mask_ids": missing_mask_ids,
        })
        if canvas:
            continue
        mask_prompts.append({
            "field_id": field_id,
            "type": str(field.get("type") or "general"),
            "label": str(field.get("label") or ""),
            "text": str(field.get("text") or ""),
            "prompt": _regional_field_prompt(field, all_artist_prompt),
            "mask_ids": mask_ids,
            "valid_mask_ids": valid_mask_ids,
            "missing_mask_ids": missing_mask_ids,
        })

    if canvas:
        # A shared field is authored once. Compose it with each layer's own
        # fields before CLIP encoding so they cannot compete at the same pixel.
        groups: dict[str, dict[str, Any]] = {}
        for mask in masks:
            mid = mask["mask_id"]
            if mid not in enabled_mask_ids:
                continue
            local = [field for field, ids in mask_positive_fields if mid in ids and str(field.get("text", "")).strip()]
            if not local:
                continue
            text = _correct_advanced_field_sequence(
                local, include_quality=True, artist_overrides=_regional_artist_prompt(local), force_pin_triggers=True,
            )
            if text:
                group = groups.setdefault(text, {
                    "field_id": str(local[0]["id"]), "prompt": text, "valid_mask_ids": [],
                })
                group["valid_mask_ids"].append(mid)
        mask_prompts = list(groups.values())
    return assignments, mask_prompts


def _build_regional_outputs(
    fields: list[RegionalField],
    config: dict[str, Any],
    width: int,
    height: int,
) -> tuple[str, str, str, str, dict[str, Any]]:
    positive_fields = _advanced_enabled_pane_fields(fields, "positive")
    negative_fields = _advanced_enabled_pane_fields(fields, "negative")
    global_positive_fields: list[RegionalField] = []
    mask_positive_fields: list[tuple[RegionalField, list[int]]] = []
    for field in positive_fields:
        mask_ids = _normalize_mask_ids(field.get("mask_ids"))
        if mask_ids:
            mask_positive_fields.append((field, mask_ids))
        else:
            global_positive_fields.append(field)

    global_artist_prompt = _regional_artist_prompt(global_positive_fields)
    positive_prompt = _correct_advanced_field_sequence(
        global_positive_fields,
        include_quality=True,
        artist_overrides=global_artist_prompt,
        force_pin_triggers=True,
    )
    negative_prompt = _correct_advanced_field_sequence(
        negative_fields,
        include_quality=True,
        artist_overrides=_regional_artist_prompt(negative_fields),
    )
    all_artist_prompt = global_artist_prompt
    metadata_prompt = positive_prompt
    if mask_positive_fields:
        all_artist_prompt = _regional_artist_prompt(positive_fields)
        metadata_prompt = _correct_advanced_field_sequence(
            positive_fields,
            include_quality=True,
            artist_overrides=all_artist_prompt,
            force_pin_triggers=True,
        )

    filter_words = resolve_metadata_filter_words()
    metadata_prompt = _filter_metadata_prompt(metadata_prompt, filter_words)
    metadata_negative_prompt = _filter_metadata_prompt(negative_prompt, filter_words)

    masks = _regional_masks(config)
    enabled_mask_ids = {
        _as_int(mask.get("mask_id"), 0)
        for mask in masks
        if isinstance(mask, dict) and _as_bool(mask.get("enabled"), True)
    }
    version = config.get("version", REGIONAL_CONFIG_VERSION)
    assignments, mask_prompts = _mask_assignments(
        masks, enabled_mask_ids, mask_positive_fields, all_artist_prompt, canvas=version == 2,
    )
    regional_enabled = any(entry["valid_mask_ids"] for entry in mask_prompts)
    regional_prompt_data = {
        **config,
        "version": version,
        "schema": REGIONAL_PROMPT_BUNDLE_SCHEMA,
        "canvas": {
            "width": int(width),
            "height": int(height),
            "aspect_ratio": _ratio_label(width, height),
            "source": "resolution_fields",
        },
        "global_prompt": positive_prompt,
        "negative_prompt": negative_prompt,
        "metadata_prompt": metadata_prompt,
        "metadata_negative_prompt": metadata_negative_prompt,
        "masks": masks,
        "regional_enabled": regional_enabled,
        "mask_prompts": mask_prompts,
        "assignments": assignments,
    }
    model_patch_data = {
        "version": version,
        "regional_attention": {
            "enabled": regional_enabled,
            "assignments": assignments,
            "masks": [
                {
                    "mask_id": mask.get("mask_id"),
                    "label": mask.get("label"),
                    "name": mask.get("name"),
                    "enabled": _as_bool(mask.get("enabled"), True),
                }
                for mask in masks
                if isinstance(mask, dict)
            ],
        },
        "layout_control": {
            "canvas": regional_prompt_data["canvas"],
        },
        "global_mod_guidance": {},
        "artist_mix": config.get("artist_mix") if isinstance(config.get("artist_mix"), dict) else {},
        "compatibility": {
            "schema": REGIONAL_PROMPT_DATA_SCHEMA,
            "version": version,
            "mask_scoped_prompts": True,
        },
    }
    regional_prompt_data["model_patch_data"] = model_patch_data
    return (
        positive_prompt,
        negative_prompt,
        metadata_prompt,
        metadata_negative_prompt,
        regional_prompt_data,
    )


def _parse_json_object(value: str | dict | None) -> dict[str, Any]:
    if isinstance(value, dict):
        return value
    if isinstance(value, str):
        try:
            parsed = json.loads(value or "{}")
        except json.JSONDecodeError as exc:
            raise ValueError("[EasyUseAnima] regional_prompt_data is not valid JSON.") from exc
        if isinstance(parsed, dict):
            return parsed
    return {}


def _regional_payload_canvas(payload: dict[str, Any]) -> tuple[int, int]:
    canvas = payload.get("canvas")
    if not isinstance(canvas, dict):
        canvas = {}
    width = max(8, _as_int(canvas.get("width"), 1024))
    height = max(8, _as_int(canvas.get("height"), 1024))
    return width, height


def _conditioning_set_values(conditioning, values: dict[str, Any]) -> list:
    out = []
    for item in conditioning or []:
        if isinstance(item, (list, tuple)) and len(item) >= 2 and isinstance(item[1], dict):
            metadata = dict(item[1])
            metadata.update(values)
            out.append([item[0], metadata])
        else:
            out.append(item)
    return out


def _regional_union_mask_for_ids(
    payload: dict[str, Any],
    mask_ids: list[int],
    width: int,
    height: int,
):
    try:
        import torch  # type: ignore
    except Exception as exc:
        raise RuntimeError("[EasyUseAnima] torch is required to convert regional masks to conditioning.") from exc

    selected_ids = set(mask_ids)
    mask_tensor = torch.zeros((height, width), dtype=torch.float32)
    for mask in _regional_masks(payload):
        if not isinstance(mask, dict) or not _as_bool(mask.get("enabled"), True):
            continue
        mask_id = _as_int(mask.get("mask_id"), 0)
        if mask_id not in selected_ids:
            continue
        geometry = _normalize_mask_geometry(mask.get("geometry"))
        x0 = max(0, min(width - 1, int(round(geometry["x"] * width))))
        y0 = max(0, min(height - 1, int(round(geometry["y"] * height))))
        x1 = max(x0 + 1, min(width, int(round((geometry["x"] + geometry["width"]) * width))))
        y1 = max(y0 + 1, min(height, int(round((geometry["y"] + geometry["height"]) * height))))
        if geometry["type"] == "ellipse":
            yy = torch.arange(y0, y1, dtype=torch.float32).unsqueeze(1)
            xx = torch.arange(x0, x1, dtype=torch.float32).unsqueeze(0)
            cx = (x0 + x1 - 1) / 2.0
            cy = (y0 + y1 - 1) / 2.0
            rx = max(0.5, (x1 - x0) / 2.0)
            ry = max(0.5, (y1 - y0) / 2.0)
            ellipse = (((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2) <= 1.0
            region = mask_tensor[y0:y1, x0:x1]
            torch.maximum(region, ellipse, out=region)
        else:
            mask_tensor[y0:y1, x0:x1] = 1.0
    return mask_tensor.unsqueeze(0)


def _regional_mask_bounds_area(
    mask,
    canvas_width: int | None = None,
    canvas_height: int | None = None,
) -> tuple | None:
    try:
        import torch  # type: ignore
    except Exception:
        return None

    if not hasattr(mask, "shape") or len(mask.shape) not in (2, 3) or mask.numel() == 0:
        return None
    # Reduce to occupied rows and columns instead of allocating a coordinate per pixel.
    occupied = mask != 0
    if occupied.ndim == 3:
        occupied = occupied[0] if occupied.shape[0] == 1 else occupied.any(dim=0)
    rows = torch.where(occupied.any(dim=1))[0]
    if rows.numel() == 0:
        return None
    columns = torch.where(occupied.any(dim=0))[0]
    height = max(1, int(canvas_height or occupied.shape[-2]))
    width = max(1, int(canvas_width or occupied.shape[-1]))
    y0, y1 = int(rows[0].item()), int(rows[-1].item())
    x0, x1 = int(columns[0].item()), int(columns[-1].item())
    latent_height = max(1, height // 8)
    latent_width = max(1, width // 8)
    area_y = max(0, min(latent_height - 1, round(y0 / height * latent_height)))
    area_x = max(0, min(latent_width - 1, round(x0 / width * latent_width)))
    area_height = max(1, round((y1 - y0 + 1) / height * latent_height))
    area_width = max(1, round((x1 - x0 + 1) / width * latent_width))
    area_height = min(area_height, latent_height - area_y)
    area_width = min(area_width, latent_width - area_x)
    return (
        area_height,
        area_width,
        area_y,
        area_x,
    )


__all__ = ()
