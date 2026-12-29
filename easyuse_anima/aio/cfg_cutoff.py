"""Use ComfyUI's sigma-based CFG Override on Anima and MOSS models."""

from __future__ import annotations

from dataclasses import dataclass

from .hooks.contracts import (
    AioHookDescriptor, AioHookPatch, AioHookPoint, AioHookSessionBase, AioStage,
    AioStagePhase, combine_aio_hooks,
)

_KEY = "easyuse_anima.cfg_cutoff"
_FAMILIES = ("anima", "moss_image")


def _validate(cutoff):
    if type(cutoff) not in (float, int) or not 0 <= cutoff <= 1:
        raise ValueError("CFG Cutoff must be a finite number from 0 to 1.")


def _check_guider(executor, guider, *args, **kwargs):
    # DualCFG inherits a scalar cfg but actually uses cfg1 and cfg2 instead.
    if (not isinstance(getattr(guider, "cfg", None), (float, int))
            or hasattr(guider, "cfg1") and hasattr(guider, "cfg2")):
        raise ValueError("CFG Cutoff requires a guider with one scalar CFG. Use KSampler or CFGGuider.")
    return executor(guider, *args, **kwargs)


def patch_cfg_cutoff(model, cutoff):
    _validate(cutoff)
    if cutoff == 1:
        return model
    config = getattr(getattr(getattr(model, "model", None), "model_config", None), "unet_config", None)
    if not isinstance(config, dict) or config.get("image_model") not in _FAMILIES:
        raise ValueError("CFG Cutoff requires an Anima or MOSS-Image MODEL.")
    try:
        from comfy.patcher_extension import WrappersMP  # type: ignore
        from comfy_extras.nodes_custom_sampler import CFGOverride  # type: ignore
    except ImportError as exc:
        raise RuntimeError("CFG Cutoff requires ComfyUI with the built-in CFG Override node.") from exc

    if model.get_wrappers(WrappersMP.SAMPLER_SAMPLE, _KEY):
        raise ValueError("CFG Cutoff is already applied. Connect only one active cutoff per model.")
    patched = CFGOverride.execute(model=model, cfg=1.0, start_percent=cutoff, end_percent=1.0)[0]
    patched.add_wrapper_with_key(WrappersMP.SAMPLER_SAMPLE, _KEY, _check_guider)
    return patched


def cfg_cutoff_hook(cutoff):
    _validate(cutoff)
    # A registered first-pass callback would bypass AiO's first-pass cache.
    return combine_aio_hooks() if cutoff == 1 else _CutoffHook(cutoff)


@dataclass(frozen=True)
class _CutoffHook:
    cutoff: float

    def describe(self):
        return AioHookDescriptor(
            hook_id=_KEY, hook_version="1.0.0",
            points=frozenset({AioHookPoint(AioStage.FIRST_PASS, AioStagePhase.BEFORE)}),
            fingerprint={"cutoff": self.cutoff},
        )

    def create_session(self, context):
        return _CutoffSession(self.cutoff)


class _CutoffSession(AioHookSessionBase):
    def __init__(self, cutoff):
        self.cutoff = cutoff

    def before_stage(self, event):
        if event.request.settings.get("model_family", "anima") not in _FAMILIES:
            raise ValueError("CFG Cutoff Hook requires the Anima or MOSS-Image generator.")
        return AioHookPatch(
            model=patch_cfg_cutoff(event.state.model, self.cutoff),
            metadata={"cutoff": self.cutoff, "cfg": 1.0},
        )
