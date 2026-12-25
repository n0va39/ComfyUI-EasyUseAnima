"""One optional SnapRef node for the Anima AiO first pass."""

from __future__ import annotations

from dataclasses import dataclass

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


@dataclass(frozen=True)
class _SnapRefSession(AioHookSessionBase):
    request: SnapRefRequest

    def before_stage(self, event):
        if event.request.settings.get("model_family", "anima") != "anima":
            raise ValueError("Easy Anima SnapRef requires AiO Generator (Anima).")
        state = event.state
        if state.model is None or state.clip is None or state.vae is None:
            raise RuntimeError("SnapRef requires the current first-pass MODEL, CLIP and VAE.")
        model = apply_snapref(self.request, state.model, state.clip, state.vae)
        return AioHookPatch(model=model, metadata=self.request.metadata())


@dataclass(frozen=True)
class _SnapRefHook:
    request: SnapRefRequest

    def describe(self):
        return AioHookDescriptor(
            hook_id="easyuse_anima.snapref", hook_version="1.0.0",
            points=frozenset({AioHookPoint(AioStage.FIRST_PASS, AioStagePhase.BEFORE)}),
            # References may be live image tensors. Do not reuse the shared first-pass result.
            fingerprint=None,
        )

    def create_session(self, context):
        return _SnapRefSession(self.request)


class EasyAnimaSnapRefHook:
    DESCRIPTION = (
        "Apply character or style references to the first pass of AiO Generator (Anima). "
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
                f"image_{i}": ("IMAGE", {"tooltip": f"Overrides upload {i}. In Mix, inputs 1–2 are characters and 3–4 are styles."})
                for i in range(1, 5)
            },
        }

    @classmethod
    def IS_CHANGED(cls, settings_json, **kwargs):
        return image_changes(settings_json)

    def build(self, settings_json, image_1=None, image_2=None, image_3=None, image_4=None):
        request = parse_snapref(settings_json, (image_1, image_2, image_3, image_4))
        return (_SnapRefHook(request) if request else None,)


__all__ = ("EasyAnimaSnapRefHook",)
