"""Standalone and first-pass AiO adapters for CFG Cutoff."""

from ..aio.cfg_cutoff import cfg_cutoff_hook, patch_cfg_cutoff
from ..aio.hooks.contracts import EASYUSE_ANIMA_AIO_HOOK_TYPE


def _cutoff_input():
    return ("FLOAT", {
        "default": 0.75, "min": 0.0, "max": 1.0, "step": 0.001,
        "tooltip": "Switch to CFG 1 from this point on the model's sigma schedule. 0 applies throughout, 1 bypasses.",
    })


class EasyUseCfgCutoff:
    CATEGORY = "EasyUse Anima/Model Patches"
    RETURN_TYPES = ("MODEL",)
    RETURN_NAMES = ("model",)
    FUNCTION = "patch"
    DESCRIPTION = (
        "Set CFG to 1 late in sampling with Anima or MOSS-Image. Use a single-CFG guider. "
        "This can change details and reduce negative prompt influence."
    )

    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {"model": ("MODEL",), "cutoff": _cutoff_input()}}

    def patch(self, model, cutoff=0.75):
        return (patch_cfg_cutoff(model, cutoff),)


class EasyUseCfgCutoffHook:
    CATEGORY = "EasyUse Anima/AiO/Extensions"
    RETURN_TYPES = (EASYUSE_ANIMA_AIO_HOOK_TYPE,)
    RETURN_NAMES = ("aio_hook",)
    FUNCTION = "build"
    DESCRIPTION = (
        "Connect to aio_hook on Anima or MOSS-Image to switch to CFG 1 in the first pass only. "
        "Later stages keep their own CFG."
    )

    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {"cutoff": _cutoff_input()}}

    def build(self, cutoff=0.75):
        return (cfg_cutoff_hook(cutoff),)


__all__ = ("EasyUseCfgCutoff", "EasyUseCfgCutoffHook")
