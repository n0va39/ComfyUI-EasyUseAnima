"""Reference selection and settings owned by EasyUse, independent of the node pack."""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from types import MappingProxyType
from typing import Any

from .generation_migrations import AIO_GENERATION_STAGE_IDS

_SLOTS = MappingProxyType({"basic": 8, "advanced": 3, "mix": 4})


@dataclass(frozen=True)
class Reference:
    slot: int
    role: str
    weight: float
    file: str
    image: Any = field(repr=False, compare=False)


@dataclass(frozen=True)
class SnapRefRequest:
    adapter: str
    panel: str
    mode: str
    stages: tuple[str, ...]
    references: tuple[Reference, ...]
    fidelity: float
    two_characters: bool
    advanced: dict[str, Any]

    def metadata(self) -> dict:
        # The workflow holds input filenames and links. Keep tensors out of generation metadata.
        return {
            "adapter": self.adapter, "panel": self.panel, "mode": self.mode,
            "selected_stages": list(self.stages),
            "references": [
                {"slot": ref.slot, "role": ref.role, "weight": ref.weight,
                 "source": "file" if ref.file else "socket"}
                for ref in self.references
            ],
            "fidelity": self.fidelity, "two_characters": self.two_characters,
            "advanced": self.advanced,
        }


def _choice(settings, key, default, choices):
    value = settings.get(key, default)
    if value not in choices:
        raise ValueError(f"SnapRef: invalid {key}. Choose from {', '.join(choices)}.")
    return value


def _number(settings, key, default, low, high):
    value = float(settings.get(key, default))
    if not low <= value <= high:
        raise ValueError(f"SnapRef: {key} must be between {low} and {high}.")
    return value


def _advanced(settings) -> dict:
    return {
        "ref_megapixels": _number(settings, "ref_megapixels", 1, 0.25, 2),
        "ref_caption": str(settings.get("ref_caption", "")),
        "strength": _number(settings, "strength", 0, -3, 3),
        "ref_in_uncond": bool(settings.get("ref_in_uncond", False)),
        "use_batch": bool(settings.get("use_batch", False)),
        "multi_layout": _choice(settings, "multi_layout", "separate", ("separate", "stitch")),
        "ref_guidance_on": bool(settings.get("ref_guidance_on", False)),
        "ref_guidance": _number(settings, "ref_guidance", 4.5, 0, 15),
        "correction": _choice(settings, "correction", "apg", ("apg", "rescale", "none")),
        "ref_end": _number(settings, "ref_end", 1, 0, 1),
    }


def _rows(settings, panel):
    rows = settings.get("references", [])
    if not isinstance(rows, list) or len(rows) > 8:
        raise ValueError("SnapRef accepts up to eight reference slots.")
    return rows[:_SLOTS[panel]]


def _selection(settings_json):
    settings = json.loads(settings_json)
    if not isinstance(settings, dict):
        raise ValueError("SnapRef settings must be a JSON object.")
    if not settings.get("enabled", True):
        return None
    scope = settings.get("stage_scope", {})
    if not isinstance(scope, dict):
        raise ValueError("SnapRef stage_scope must be an object.")
    stages = tuple(
        stage for stage in AIO_GENERATION_STAGE_IDS
        if scope.get(stage, stage in ("first_pass", "highres"))
    )
    if not stages:
        return None
    panel = _choice(settings, "panel", "basic", _SLOTS)
    return settings, panel, _rows(settings, panel), stages


def upload_filenames(settings_json: str) -> tuple[str, ...]:
    # ComfyUI evaluates IS_CHANGED before the upstream IMAGE tensors are available.
    selection = _selection(settings_json)
    if not selection:
        return ()
    _, _, rows, _ = selection
    return tuple(r["file"] for r in rows if isinstance(r, dict) and r.get("file"))


def _references(settings, images, panel, mode, rows) -> tuple[Reference, ...]:
    refs = []
    for index in range(_SLOTS[panel]):
        row = rows[index] if index < len(rows) else {}
        if not isinstance(row, dict):
            raise ValueError(f"SnapRef: invalid reference slot {index + 1}.")
        image = images[index] if index < len(images) else None
        file = row.get("file", "") if image is None else ""
        if image is None and not file:
            continue
        if not isinstance(file, str):
            raise ValueError("SnapRef requires an input image filename.")
        if panel == "mix":
            role = mode if index < 2 else "style"
            key = "character_strength" if index < 2 else "style_strength"
            weight = _number(settings, key, 1, 0, 2)
        else:
            role = mode
            if mode == "mix":
                role = _choice(row, "role", "style" if index else "char", ("char", "cs", "style"))
            weight = _number(row, "weight", 1, 0, 2)
        refs.append(Reference(index + 1, role, weight, file, image))
    if not refs:
        raise ValueError("SnapRef: upload a reference image or connect an IMAGE input.")
    return tuple(ref for ref in refs if ref.weight > 0)


def parse_snapref(settings_json: str, images: tuple) -> SnapRefRequest | None:
    selection = _selection(settings_json)
    if not selection:
        return None
    settings, panel, rows, stages = selection
    if panel == "mix":
        mode = _choice(settings, "character_mode", "char", ("char", "cs"))
    elif panel == "advanced":
        mode = _choice(settings, "advanced_mode", "char", ("char", "cs", "style"))
    else:
        mode = _choice(settings, "mode", "char", ("char", "cs", "style", "mix"))
    refs = _references(settings, images, panel, mode, rows)
    if not refs:
        return None  # Linear weights at zero disable every reference.
    two_characters = bool(settings.get("two_characters", False)) and mode != "style"
    advanced = _advanced(settings) if panel == "advanced" else {}
    if two_characters and advanced:
        # SnapRef's duo branch encodes one image per person. Keep the saved layout for single mode.
        advanced["multi_layout"] = "separate"
    return SnapRefRequest(
        adapter=str(settings.get("adapter", "snapref_v3.safetensors")),
        panel=panel,
        mode=mode,
        stages=stages,
        references=refs,
        fidelity=_number(settings, "fidelity", 1, 0, 1),
        two_characters=two_characters,
        advanced=advanced,
    )
