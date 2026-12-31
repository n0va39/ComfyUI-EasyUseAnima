"""Optional SnapRef references for Anima and MOSS-Image sampling."""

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
from ..aio.snapref import SNAPREF_HOOK_ID, SnapRefRequest, parse_snapref
from ..aio.snapref_provider import apply_moss_snapref, apply_snapref, image_changes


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
        if any(key.startswith(SNAPREF_HOOK_ID + "#") and stage in data for key, data in applied.items()):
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
            hook_id=SNAPREF_HOOK_ID, hook_version="1.1.0",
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


@dataclass(frozen=True)
class _MossRefHook:
    image: object = field(repr=False)
    mask: object = field(repr=False)
    adapter: str
    character_strength: float
    style_strength: float
    background: str

    def describe(self):
        return AioHookDescriptor(
            hook_id="easyuse_anima.moss_snapref", hook_version="1.0.0",
            points=frozenset({AioHookPoint(AioStage.FIRST_PASS, AioStagePhase.BEFORE)}),
            fingerprint=None,
        )

    def create_session(self, context):
        return _MossRefSession(self)


@dataclass
class _MossRefSession(AioHookSessionBase):
    ref: _MossRefHook

    def before_stage(self, event):
        if event.request.settings.get("model_family") != "moss_image":
            raise ValueError("MOSS SnapRef requires AiO Generator (MOSS) with MOSS-Image Base.")
        if event.state.model is None or event.state.vae is None:
            raise ValueError("MOSS SnapRef needs the first pass MODEL and VAE.")
        ref = self.ref
        model = apply_moss_snapref(
            event.state.model, event.state.vae, ref.image, ref.mask, ref.adapter,
            ref.character_strength, ref.style_strength, ref.background,
        )
        return AioHookPatch(model=model, metadata={
            "adapter": ref.adapter, "character_strength": ref.character_strength,
            "style_strength": ref.style_strength, "background": ref.background,
        })


_MOSS_ADAPTERS = ("snapref_moss_v4.safetensors", "snapref_moss_v4_fp8.safetensors")


def _moss_adapter_choices():
    # Prefer an installed adapter on new nodes. Keep both values for saved workflows.
    try:
        import folder_paths  # type: ignore

        installed = folder_paths.get_filename_list("snapref_moss")
    except (ImportError, AttributeError, KeyError):
        installed = ()
    return sorted(_MOSS_ADAPTERS, key=lambda name: name not in installed)


class EasyMossSnapRefHook:
    DESCRIPTION = (
        "Connect one reference to the MOSS-Image Base first pass. Requires SnapRef Moss v4. "
        "Set both strengths to zero to skip the reference. Use the external Advanced node outside AiO."
    )
    RETURN_TYPES = (EASYUSE_ANIMA_AIO_HOOK_TYPE,)
    RETURN_NAMES = ("aio_hook",)
    CATEGORY = "EasyUse Anima/AiO/Extensions"
    FUNCTION = "build"

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "image": ("IMAGE", {"lazy": True, "tooltip": "Use one reference image."}),
                "adapter": (_moss_adapter_choices(), {"tooltip": "Install the selected file in models/snapref_moss."}),
                "character_strength": ("FLOAT", {"default": 1.0, "min": 0.0, "max": 2.0, "step": 0.05}),
                "style_strength": ("FLOAT", {"default": 0.0, "min": 0.0, "max": 2.0, "step": 0.05}),
                "background": (["keep", "auto", "remove"], {
                    "tooltip": "Character only. Keep the background, try to remove it or require removal."
                }),
            },
            "optional": {"mask": ("MASK", {"lazy": True, "tooltip": "White excludes reference pixels."})},
        }

    def check_lazy_status(self, character_strength, style_strength, **inputs):
        if character_strength == style_strength == 0:
            return []
        return [name for name in ("image", "mask") if name in inputs and inputs[name] is None]

    def build(self, adapter, character_strength, style_strength, background, image=None, mask=None):
        if not (0 <= character_strength <= 2 and 0 <= style_strength <= 2):
            raise ValueError("Set MOSS SnapRef character and style strength between 0 and 2.")
        if character_strength == style_strength == 0:
            return (None,)
        if adapter not in _MOSS_ADAPTERS or background not in ("keep", "auto", "remove"):
            raise ValueError("Choose a SnapRef Moss v4 adapter and background mode.")
        if image is None or image.shape[0] != 1 or (mask is not None and mask.shape[0] != 1):
            raise ValueError("Use a single MOSS reference image and at most one mask.")
        return (_MossRefHook(image, mask, adapter, character_strength, style_strength, background),)


__all__ = ("EasyAnimaSnapRefHook", "EasyMossSnapRefHook")
