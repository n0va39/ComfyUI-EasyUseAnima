"""Run-local inpainting, with an explicit CPU checkpoint between two queue jobs."""
from __future__ import annotations

import json
import secrets
from collections import OrderedDict
from collections.abc import Callable
from dataclasses import dataclass
from threading import RLock
from typing import Any, ClassVar, TypeVar, cast

from ..common.serialization import _stable_change_key
from .first_pass_cache import _aio_cache_pair_size_bytes, _clone_aio_cache_value

_MAX_BYTES = 512 * 1024 * 1024
_MAX_SOURCES = 4
_T = TypeVar("_T")


def _copy_source(value: _T) -> _T:
    """Copy tensors to CPU while preserving the source container structure."""
    return cast(_T, _clone_aio_cache_value(value))


@dataclass(frozen=True, slots=True)
class EditPlan:
    editor_id: str
    mode: str
    edit_prompt: str
    snapshot: str
    image: Any
    mask: Any
    options: dict


@dataclass(frozen=True, slots=True)
class _Source:
    stage: str
    owner: tuple[str, str]
    signature: str
    seed: int
    image: Any
    latent: Any
    metadata: dict
    size: int


_sources: OrderedDict[str, _Source] = OrderedDict()
_lock = RLock()


def _remember(source):
    if source.size <= 0 or source.size > _MAX_BYTES:
        raise ValueError("This image exceeds the 512 MiB edit buffer. Save it and use external mode.")
    token = secrets.token_hex(24)
    with _lock:
        while _sources and (len(_sources) >= _MAX_SOURCES or
                            sum(item.size for item in _sources.values()) + source.size > _MAX_BYTES):
            _sources.popitem(last=False)
        _sources[token] = source
    return token


def _strokes_mask(strokes, width, height):
    """Rasterize only bounded, source-pixel brush strokes. No paths or URLs are read."""
    import numpy as np
    import torch  # pyright: ignore[reportMissingImports]
    from PIL import Image, ImageDraw

    if not isinstance(strokes, list) or not 1 <= len(strokes) <= 1000:
        raise ValueError("Paint an area in the mask editor or connect a MASK.")
    image = Image.new("L", (width, height))
    draw = ImageDraw.Draw(image)
    remaining = 20000
    for stroke in strokes:
        if not isinstance(stroke, dict):
            raise ValueError("Invalid brush stroke.")
        points, size, erase = stroke.get("points"), stroke.get("size"), stroke.get("erase", False)
        if (not isinstance(points, list) or not 1 <= len(points) <= remaining
                or not isinstance(size, (int, float)) or isinstance(size, bool)
                or not 1 <= size <= 512 or type(erase) is not bool):
            raise ValueError("Invalid brush size or too many stroke points. Redraw the mask.")
        remaining -= len(points)
        xy = []
        for pair in points:
            if (not isinstance(pair, list) or len(pair) != 2 or
                    any(type(v) not in (int, float) for v in pair) or
                    not (0 <= pair[0] <= width and 0 <= pair[1] <= height)):
                raise ValueError("Mask stroke is outside the captured image.")
            xy.append((min(width - 1, int(pair[0])), min(height - 1, int(pair[1]))))
        color = 0 if erase else 255
        px = round(size)
        if len(xy) > 1:
            draw.line(xy, fill=color, width=px, joint="curve")
        for x, y in (xy[0], xy[-1]):
            if px == 1:
                draw.point((x, y), fill=color)
            else:
                left, top = x - px // 2, y - px // 2
                draw.ellipse((left, top, left + px - 1, top + px - 1), fill=color)
    return torch.from_numpy(np.array(image, dtype=np.float32)).unsqueeze(0) / 255


class AnimaEdit:
    """A selected edit is independent from the first-pass reuse cache."""

    def __init__(self, plan, owner, settings):
        if not isinstance(plan, EditPlan) or settings.get("model_family", "anima") != "anima":
            raise ValueError("Connect Anima AiO Inpaint to the Anima generator.")
        self.plan = plan
        self.owner = (str(owner or ""), plan.editor_id)
        self.capture = plan.mode in ("capture_first_pass", "capture_highres")
        self.source = None
        self.data = {}
        self.stage = "highres" if plan.mode == "capture_highres" else "first_pass"
        if plan.mode == "external":
            if plan.image is None or plan.mask is None:
                raise ValueError("External inpainting requires IMAGE and MASK. Use Load Image and Mask Editor.")
            return
        if not isinstance(plan.snapshot, str) or len(plan.snapshot) > 2_000_000:
            raise ValueError("Invalid edit snapshot. Capture a new preview.")
        if plan.snapshot:
            try:
                self.data = json.loads(plan.snapshot)
            except (ValueError, RecursionError) as exc:
                raise ValueError("Invalid mask data. Capture a new preview.") from exc
            if not isinstance(self.data, dict):
                raise ValueError("Invalid mask data. Capture a new preview.")
        if not self.capture:
            if plan.mode not in ("inpaint", "continue"):
                raise ValueError("Unknown Anima AiO Inpaint mode.")
            token = self.data.get("id")
            with _lock:
                source = _sources.get(token) if isinstance(token, str) else None
            if not source or source.owner != self.owner or source.stage != self.data.get("stage"):
                raise ValueError("This edit source expired or belongs to another node. Capture a new preview.")
            self.source = source
            self.stage = source.stage
            height, width = source.image.shape[1:3]
            if self.data.get("width") != width or self.data.get("height") != height:
                raise ValueError("The captured source size changed. Capture a new preview.")
            if plan.mode == "inpaint" and plan.mask is not None and self.data.get("strokes"):
                raise ValueError("Use either brush strokes or an external MASK. Disconnect MASK or clear the brush.")
            if settings["sampler"].get("seed_after_generate") != "fixed":
                settings["sampler"]["seed"] = source.seed
        if self.stage == "highres" and not settings["highres"].get("enabled"):
            raise ValueError("Enable Highres to capture or resume a Highres image.")

    def bind(self, key, settings):
        self.signature = _stable_change_key({
            "first_pass": key,
            "highres": settings["highres"] if self.stage == "highres" else None,
            "patches": settings["model_patches"] if self.stage == "highres" else None,
        })
        if self.source and self.source.signature != self.signature:
            raise ValueError("Source settings changed. Restore the original settings or capture a new preview.")

    def finish_capture(self, state, seed, save_preview):
        if len(state.image) != 1:
            raise ValueError("Capture one generated image at a time.")
        size = _aio_cache_pair_size_bytes(state.latent, state.image)
        if size <= 0 or size > _MAX_BYTES:
            raise ValueError("This image exceeds the edit buffer. Save it and use external mode.")
        previews = save_preview(state.image, "inpaint")
        if not previews:
            raise ValueError("Could not create the inpaint preview.")
        token = _remember(_Source(
            self.stage, self.owner, self.signature, int(seed),
            _copy_source(state.image), _copy_source(state.latent), _copy_source(state.metadata), size,
        ))
        key = self.data.get("capture_key")
        payload = {
            "editor_id": self.plan.editor_id, "id": token, "stage": self.stage,
            "width": state.width, "height": state.height, "preview": previews[0],
            "capture_key": key if isinstance(key, str) and len(key) <= 96 else "",
        }
        metadata = {"stage": self.stage, "status": "captured", "seed": seed,
                    "width": state.width, "height": state.height}
        return {"ui": {"images": previews, "easyuse_anima_edit": [payload], "status": ["captured"]},
                "result": (state.image, state.latent, json.dumps(metadata))}

    def restore(self, state):
        """Expose the actual edit source and size before any inpaint hook runs."""
        plan = self.plan
        if self.source:
            image = _copy_source(self.source.image)
            state.metadata.update(_copy_source(self.source.metadata))
        else:
            image = plan.image
            state.metadata["first_pass"] = {"skipped": True}
        state.height, state.width = map(int, image.shape[1:3])
        state.image = image
        meta: dict[str, Any] = {"mode": plan.mode, "source": self.stage if self.source else "external"}
        if plan.mode == "continue":
            if self.source is None:
                raise ValueError("Capture a preview before continuing.")
            state.latent = _copy_source(self.source.latent)
        state.metadata["inpaint"] = meta


@dataclass(frozen=True, slots=True)
class AnimaInpaintStage:
    name: ClassVar[str] = "inpaint"
    edit: AnimaEdit
    encode_image: Callable
    encode_text: Callable

    def validate(self, request, capabilities):
        if self.edit.plan.mode not in ("external", "inpaint") or request.resources.model is None:
            raise ValueError("Inpaint requires a masked edit and an Anima MODEL.")

    def run(self, request, state):
        from .anima_inpaint import inpaint_anima

        plan = self.edit.plan
        mask = plan.mask
        if mask is None:
            mask = _strokes_mask(self.edit.data.get("strokes"), state.width, state.height)
        prompt = plan.edit_prompt.strip()
        positive = self.encode_text(request.resources.clip, prompt) if prompt else request.conditioning.positive
        state.image, _ = inpaint_anima(
            request.resources.model, request.resources.vae, positive, request.conditioning.negative,
            state.image, mask, **plan.options,
        )
        state.latent = self.encode_image(request.resources.vae, state.image)
        state.metadata["inpaint"].update({
            "positive": prompt or request.prompts.positive_prompt,
            "negative": request.prompts.negative_prompt,
            "lllite": plan.options.get("model_patch") is not None,
            "settings": {k: v for k, v in plan.options.items() if k != "model_patch"},
            "mask_source": "input" if plan.mask is not None else "brush",
        })
