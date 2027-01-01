"""Stage-local Anima LLLite control using ComfyUI's native MODEL_PATCH implementation."""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite
from typing import Any

import torch  # pyright: ignore[reportMissingImports]

from .hooks.contracts import (
    AioHookDescriptor,
    AioHookPatch,
    AioHookPoint,
    AioHookSessionBase,
    AioStage,
    AioStagePhase,
)

CONTROL_STAGES = {
    "first_pass": (AioStage.FIRST_PASS,),
    "highres": (AioStage.HIGHRES,),
    "both": (AioStage.FIRST_PASS, AioStage.HIGHRES),
}


def _core():
    try:
        from comfy.ldm.anima.lllite import (  # pyright: ignore[reportMissingImports]
            AnimaLLLite,
            AnimaLLLitePatch,
        )
        from comfy_extras.nodes_model_patch import (  # pyright: ignore[reportMissingImports]
            AnimaLLLiteApply,
        )
    except ImportError as exc:
        raise RuntimeError("Anima Control requires ComfyUI with built-in AnimaLLLiteApply.") from exc
    return AnimaLLLite, AnimaLLLitePatch, AnimaLLLiteApply


@dataclass(frozen=True, slots=True, eq=False)
class AnimaControl:
    model_patch: Any
    image: torch.Tensor
    strength: float
    start_percent: float
    end_percent: float
    mask: torch.Tensor | None = None

    def __post_init__(self):
        for name, value, low, high in (
            ("strength", self.strength, -10, 10),
            ("start_percent", self.start_percent, 0, 1),
            ("end_percent", self.end_percent, 0, 1),
        ):
            if type(value) not in (int, float) or not isfinite(value) or not low <= value <= high:
                raise ValueError(f"Anima Control {name} must be between {low} and {high}.")
        if self.start_percent >= self.end_percent:
            raise ValueError("Anima Control requires start_percent < end_percent.")
        image = self.image
        if not isinstance(image, torch.Tensor) or image.ndim != 4 or image.shape[-1] != 3 or min(image.shape) < 1:
            raise ValueError("Anima Control requires a non-empty RGB IMAGE [B,H,W,3].")
        lllite, _, _ = _core()
        weights = getattr(self.model_patch, "model", None)
        if weights is None or not isinstance(weights, lllite) or weights.cond_in_channels not in (3, 4):
            raise ValueError("Load a 3- or 4-channel Anima LLLite MODEL_PATCH with ModelPatchLoader.")
        mask = self.mask
        if weights.cond_in_channels == 3:
            if mask is not None:
                raise ValueError("3-channel Anima LLLite uses only RGB. Disconnect mask or use a 4-channel patch.")
            return
        if mask is None or not isinstance(mask, torch.Tensor) or not (
            mask.ndim == 3 or (mask.ndim == 4 and mask.shape[1] == 1)
        ):
            raise ValueError("4-channel Anima LLLite requires a MASK [B,H,W] or [B,1,H,W].")
        if mask.shape[-2:] != image.shape[1:3] or mask.shape[0] not in (1, image.shape[0]):
            raise ValueError("MASK resolution must match IMAGE, with batch size 1 or the IMAGE batch size.")

    def apply(self, model):
        config = getattr(getattr(getattr(model, "model", None), "model_config", None), "unet_config", {})
        if config.get("image_model") != "anima":
            raise ValueError("Anima Control requires an Anima MODEL.")
        weights = self.model_patch.model
        if config.get("model_channels") != weights.model_dim or config.get("num_blocks", 0) < weights.block_count:
            raise ValueError("LLLite dimensions or block indices do not match the selected Anima MODEL.")
        if self.strength == 0:
            return model
        _, patch_type, apply_type = _core()
        patches = model.model_options.get("transformer_options", {}).get("patches", {})
        for existing in patches.get("post_input", ()):
            if isinstance(existing, patch_type) and existing.model_patch.model is weights:
                raise ValueError("These Anima LLLite weights are already applied to this MODEL.")
        return apply_type().apply_patch(
            model, self.model_patch, self.image, self.strength, self.start_percent, self.end_percent,
            mask=self.mask,
        )[0]


def apply_anima_control(model, model_patch, image, *, strength=1.0, start_percent=0.0, end_percent=1.0, mask=None):
    return AnimaControl(model_patch, image, strength, start_percent, end_percent, mask).apply(model)


@dataclass(frozen=True, slots=True, eq=False)
class AnimaControlHook:
    control: AnimaControl
    stage: str

    def __post_init__(self):
        if self.stage not in CONTROL_STAGES:
            raise ValueError("Anima Control stage must be first_pass, highres or both.")
        if self.control.image.shape[0] != 1:
            raise ValueError("Anima AiO Control requires a single control image.")

    def describe(self):
        return AioHookDescriptor(
            hook_id="easyuse_anima.control", hook_version="1.0.0",
            points=frozenset(AioHookPoint(stage, AioStagePhase.BEFORE) for stage in CONTROL_STAGES[self.stage]),
            fingerprint=None,  # Image and MODEL_PATCH are runtime objects.
        )

    def create_session(self, context):
        return _ControlSession(self.control)


class _ControlSession(AioHookSessionBase):
    def __init__(self, control):
        self.control = control

    def before_stage(self, event):
        if event.request.settings.get("model_family", "anima") != "anima":
            raise ValueError("Anima Control Hook requires the Anima generator.")
        control = self.control
        height, width = control.image.shape[1:3]
        return AioHookPatch(
            model=control.apply(event.state.model),
            metadata={event.stage.value: {
                "channels": control.model_patch.model.cond_in_channels,
                "width": width, "height": height, "strength": control.strength,
                "start_percent": control.start_percent, "end_percent": control.end_percent,
            }},
        )
