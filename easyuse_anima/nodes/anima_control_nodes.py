"""ComfyUI adapters for native Anima LLLite control."""

from ..aio.anima_control import (
    CONTROL_STAGES,
    AnimaControl,
    AnimaControlHook,
    apply_anima_control,
)
from ..aio.hooks.contracts import EASYUSE_ANIMA_AIO_HOOK_TYPE


def _control_inputs():
    return {
        "model_patch": ("MODEL_PATCH",),
        "image": ("IMAGE",),
        "strength": ("FLOAT", {"default": 1.0, "min": -10.0, "max": 10.0, "step": 0.01}),
        "start_percent": ("FLOAT", {"default": 0.0, "min": 0.0, "max": 1.0, "step": 0.001}),
        "end_percent": ("FLOAT", {"default": 1.0, "min": 0.0, "max": 1.0, "step": 0.001}),
    }


class EasyAnimaControlApply:
    DESCRIPTION = (
        "Apply native Anima LLLite weights from ModelPatchLoader to a cloned MODEL. "
        "Use RGB for line art, pose or regional maps. Only 4-channel weights require a mask."
    )

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {"model": ("MODEL",), **_control_inputs()},
            "optional": {"mask": ("MASK",)},
        }

    RETURN_TYPES = ("MODEL",)
    RETURN_NAMES = ("model",)
    FUNCTION = "apply"
    CATEGORY = "EasyUse Anima/Model"

    def apply(self, model, model_patch, image, strength, start_percent, end_percent, mask=None):
        return (apply_anima_control(
            model, model_patch, image, strength=strength, start_percent=start_percent,
            end_percent=end_percent, mask=mask,
        ),)


class EasyAnimaControlHook:
    DESCRIPTION = (
        "Connect one RGB image and native Anima LLLite weights to AiO via aio_hook. "
        "Choose first pass, Highres or both. Only 4-channel weights require a mask."
    )

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {**_control_inputs(), "stage": (list(CONTROL_STAGES), {"default": "first_pass"})},
            "optional": {"mask": ("MASK",)},
        }

    RETURN_TYPES = (EASYUSE_ANIMA_AIO_HOOK_TYPE,)
    RETURN_NAMES = ("aio_hook",)
    FUNCTION = "build"
    CATEGORY = "EasyUse Anima/AiO/Extensions"

    def build(self, model_patch, image, strength, start_percent, end_percent, stage="first_pass", mask=None):
        control = AnimaControl(model_patch, image, strength, start_percent, end_percent, mask)
        return (AnimaControlHook(control, stage),)


__all__ = ("EasyAnimaControlApply", "EasyAnimaControlHook")
