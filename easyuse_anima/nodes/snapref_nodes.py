"""Optional SnapRef references for selected Anima sampling stages."""

from __future__ import annotations

import logging
from collections.abc import Mapping
from dataclasses import dataclass, field
from typing import cast

from ..aio.hooks import (
    EASYUSE_ANIMA_AIO_HOOK_TYPE,
    AioHookDescriptor,
    AioHookPatch,
    AioHookPoint,
    AioHookSessionBase,
    AioStage,
    AioStagePhase,
)
from ..aio.snapref import SnapRefRequest, parse_snapref
from ..aio.snapref_provider import apply_snapref, image_changes

_HOOK_ID = "easyuse_anima.snapref"


@dataclass
class _SnapRefSession(AioHookSessionBase):
    request: SnapRefRequest
    _variants: list[tuple[object, object, object, object]] = field(default_factory=list, init=False)

    def before_stage(self, event):
        if event.request.settings.get("model_family", "anima") != "anima":
            raise ValueError("Easy Anima SnapRef requires AiO Generator (Anima).")
        state = event.state
        if state.model is None or state.clip is None or state.vae is None:
            raise RuntimeError("SnapRef requires the current sampling stage's MODEL, CLIP and VAE.")
        # The stage resolver can share a model or supply a different patch stack.
        # Reuse only an exact input triple in this run, never a previous stage's output.
        stage = event.stage.value
        applied = cast(Mapping[str, Mapping[str, object]], state.extension_metadata["hook_data"])
        if any(key.startswith(_HOOK_ID + "#") and stage in data for key, data in applied.items()):
            logging.getLogger(__name__).warning(
                "SnapRef references can replace each other at %s. Use Mix or select different stages.", stage,
            )
        for source, clip, vae, patched in self._variants:
            if source is state.model and clip is state.clip and vae is state.vae:
                return AioHookPatch(model=patched, metadata={stage: "reused"})
        model = apply_snapref(self.request, state.model, state.clip, state.vae)
        metadata = self.request.metadata() if not self._variants else {}
        self._variants.append((state.model, state.clip, state.vae, model))
        return AioHookPatch(model=model, metadata={**metadata, stage: "applied"})

    def close(self):
        self._variants.clear()


@dataclass(frozen=True)
class _SnapRefHook:
    request: SnapRefRequest

    def describe(self):
        return AioHookDescriptor(
            hook_id=_HOOK_ID, hook_version="1.1.0",
            points=frozenset(
                AioHookPoint(AioStage(stage), AioStagePhase.BEFORE)
                for stage in self.request.stages
            ),
            # References may be live image tensors. Do not reuse the shared first-pass result.
            fingerprint=None,
        )

    def create_session(self, context):
        return _SnapRefSession(self.request)


class EasyAnimaSnapRefHook:
    DESCRIPTION = (
        "Apply character or style references to selected Anima sampling stages. "
        "Connect aio_hook. Enabled references require the Anima SnapRef node pack and adapter."
    )
    RETURN_TYPES = (EASYUSE_ANIMA_AIO_HOOK_TYPE,)
    RETURN_NAMES = ("aio_hook",)
    FUNCTION = "build"
    CATEGORY = "EasyUse Anima/AiO/Extensions"

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "settings_json": ("STRING", {"default": "{}", "tooltip": "SnapRef panel settings and input filenames."}),
            },
            "optional": {
                f"image_{i}": ("IMAGE", {
                    "lazy": True,
                    "tooltip": f"Overrides upload {i}. In Mix, inputs 1–2 are characters and 3–4 are styles.",
                })
                for i in range(1, 5)
            },
        }

    @classmethod
    def IS_CHANGED(cls, settings_json, **images):
        return image_changes(parse_snapref(settings_json, images, require_input=False))

    def check_lazy_status(self, settings_json, **images):
        request = parse_snapref(settings_json, images, require_input=False)
        if request is None:
            return []
        return [
            f"image_{ref.slot}" for ref in request.references
            if not ref.file and ref.image is None
        ]

    def build(self, settings_json, **images):
        request = parse_snapref(settings_json, images)
        return (_SnapRefHook(request) if request else None,)


__all__ = ("EasyAnimaSnapRefHook",)
