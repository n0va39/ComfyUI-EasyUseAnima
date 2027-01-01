"""Render the same visible layers for prompt masks, layout maps and inpainting."""

from __future__ import annotations

import math
from typing import Any

from ..common.values import _as_float
from .regional_builder import (
    _conditioning_set_values,
    _normalize_mask_geometry,
    _normalize_mask_ids,
    _regional_mask_bounds_area,
    _regional_payload_canvas,
    _regional_union_mask_for_ids,
)


def validate_layers(layers):
    if not isinstance(layers, list) or len(layers) > 64:
        raise ValueError("A regional canvas supports up to 64 layers.")
    ids = set()
    strokes_left, points_left = 1000, 100000
    for layer in layers:
        mid = layer.get("mask_id") if isinstance(layer, dict) else None
        if type(mid) is not int or not 0 < mid <= 2**53 - 1 or mid in ids:
            raise ValueError("Regional layers need unique positive integer IDs.")
        ids.add(mid)
        geometry = layer.get("geometry")
        if geometry is not None and (
            not isinstance(geometry, dict) or geometry.get("type") not in ("rect", "ellipse")
            or not all(_unit(geometry.get(k)) for k in ("x", "y", "width", "height"))
            or not geometry["width"] or not geometry["height"]
            or geometry["x"] + geometry["width"] > 1.000001
            or geometry["y"] + geometry["height"] > 1.000001
        ):
            raise ValueError("Invalid regional shape. Restore the canvas or redraw this layer.")
        strokes = layer.get("strokes", [])
        if not isinstance(strokes, list) or len(strokes) > strokes_left:
            raise ValueError("Invalid regional strokes or too many strokes (max 1000).")
        strokes_left -= len(strokes)
        for stroke in strokes:
            points = stroke.get("points") if isinstance(stroke, dict) else None
            if (not isinstance(points, list) or not 0 < len(points) <= points_left
                    or not _unit(stroke.get("size")) or not stroke["size"]
                    or type(stroke.get("erase", False)) is not bool):
                raise ValueError("Invalid regional brush data or too many points (max 100000).")
            points_left -= len(points)
            for point in points:
                if not isinstance(point, list) or len(point) != 2 or not all(map(_unit, point)):
                    raise ValueError("Regional brush coordinates must be between 0 and 1.")


def _unit(value):
    return type(value) in (int, float) and 0 <= value <= 1 and math.isfinite(value)


def render_ids(payload):
    """Return a compact index plane. Zero is background. Position 0 is topmost."""
    import numpy as np
    from PIL import Image, ImageDraw

    width, height = _regional_payload_canvas(payload)
    layers = payload.get("masks", [])
    if payload.get("version") == 2:
        validate_layers(layers)
    if width * height > 16 * 1024**2 or max(width, height) > 8192 or len(layers) > 64:
        raise ValueError("Use up to 64 layers and 16 megapixels for regional rendering.")
    plane = np.zeros((height, width), dtype=np.uint8)
    for index, layer in reversed(list(enumerate(layers, start=1))):
        if not layer.get("enabled", True):
            continue
        mask = Image.new("L", (width, height))
        draw = ImageDraw.Draw(mask)
        if layer.get("geometry") is not None:
            g = _normalize_mask_geometry(layer["geometry"])
            x, y = round(width * g["x"]), round(height * g["y"])
            x1 = max(x, round(width * (g["x"] + g["width"])) - 1)
            y1 = max(y, round(height * (g["y"] + g["height"])) - 1)
            shape = draw.ellipse if g["type"] == "ellipse" else draw.rectangle
            shape((x, y, x1, y1), fill=1)
        if payload.get("version") == 2:
            for stroke in layer.get("strokes", []):
                diameter = max(1, round(stroke["size"] * min(width, height)))
                radius = (diameter - 1) / 2
                points = [(min(width - 1, round(x * width)), min(height - 1, round(y * height)))
                          for x, y in stroke["points"]]
                fill = 0 if stroke.get("erase") else 1
                if len(points) > 1:
                    draw.line(points, fill=fill, width=diameter, joint="curve")
                for x, y in (points[0], points[-1]):
                    if diameter == 1:
                        draw.point((x, y), fill=fill)
                    else:
                        draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=fill)
        plane[np.asarray(mask) != 0] = index
    return plane


def region_positive(payload: dict[str, Any], global_positive, encode_region, strength=1.0, *, use_mask_bounds=True):
    """Keep legacy additive conditioning. New canvases allocate remaining weight to the scene."""
    if not payload.get("regional_enabled") or (payload.get("version") == 2 and strength == 0):
        return global_positive

    entries = payload.get("mask_prompts")
    if not isinstance(entries, list):
        return global_positive
    width, height = _regional_payload_canvas(payload)
    canvas = payload.get("version") == 2
    positive = list(global_positive)
    if canvas:
        import numpy as np
        import torch  # type: ignore[import-not-found]

        plane = render_ids(payload)
        indices = {m["mask_id"]: i for i, m in enumerate(payload["masks"], 1)}
        occupied = set(np.unique(plane).tolist())
        positive = _conditioning_set_values(positive, {"default": True})
    count = 0
    for entry in entries:
        if not isinstance(entry, dict):
            continue
        ids = _normalize_mask_ids(entry.get("valid_mask_ids", entry.get("mask_ids")))
        text = str(entry.get("prompt") or entry.get("text") or "").strip()
        if not ids or not text:
            continue
        if canvas:
            selected = [indices[mid] for mid in ids if indices.get(mid) in occupied]
            if not selected:
                continue
            if (count + 1) * width * height * 4 > 512 * 1024**2:
                raise ValueError("Regional masks exceed 512 MiB. Reduce resolution or combine layers.")
            mask = torch.from_numpy(np.isin(plane, selected)).float().unsqueeze(0)
        else:
            mask = _regional_union_mask_for_ids(payload, ids, width, height)
        values = {
            "mask": mask, "mask_strength": _as_float(strength, 1.0), "set_area_to_bounds": False,
            "easyuse_anima_region": {"field_id": str(entry.get("field_id") or ""), "mask_ids": ids},
        }
        if not canvas and use_mask_bounds:
            area = _regional_mask_bounds_area(mask, width, height)
            if area is not None:
                values["area"] = area
        positive.extend(_conditioning_set_values(encode_region(text), values))
        count += 1
    return positive if count else global_positive
