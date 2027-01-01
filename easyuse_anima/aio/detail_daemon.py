"""Detail Daemon for the ComfyUI guider, shared by AiO and the MODEL node.

Based on the sigma adjustment described by muerrilla and Jonseed. The solver
and inpaint mask keep their own sigma. No sampler replacement or global hooks.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any

_KEY = "easyuse_anima.detail_daemon"


def stage_detail_daemon(patches: dict[str, Any], stage: str) -> dict[str, float] | None:
    config = patches.get("detail_daemon")
    if not isinstance(config, dict) or not config.get("enabled"):
        return None
    if not config.get("stage_scope", {}).get(stage, stage == "first_pass"):
        return None
    if not config["detail_amount"] or config["start_percent"] >= config["end_percent"]:
        return None
    return {key: float(config[key]) for key in (
        "detail_amount", "start_percent", "end_percent", "bias", "cfg_scale_override",
    )}


@dataclass(frozen=True)
class _DetailDaemon:
    detail_amount: float
    start_percent: float
    end_percent: float
    bias: float
    cfg_scale_override: float

    def _envelope(self, steps: int) -> list[float]:
        # The final sigma is the solver destination, never a prediction step.
        last = steps - 1
        start = round(self.start_percent * last)
        end = round(self.end_percent * last)
        peak = round((self.start_percent + self.bias * (self.end_percent - self.start_percent)) * last)
        weights = [0.0] * steps
        if end <= start:
            return weights
        for i in range(start, end + 1):
            distance = (peak - i) / (peak - start) if i < peak else (i - peak) / max(1, end - peak)
            weights[i] = 0.5 * (1.0 + math.cos(math.pi * distance))
        return weights

    def sample(self, executor, guider, sigmas, extra_args, *args, **kwargs):
        import torch  # pyright: ignore[reportMissingImports]

        cfg = self.cfg_scale_override or getattr(guider, "cfg", 1.0)
        if not isinstance(cfg, (int, float)):
            cfg = 1.0
        if len(sigmas) < 3 or not cfg:
            return executor(guider, sigmas, extra_args, *args, **kwargs)
        # Allocate once per sampling call, including each crop or tile. Never
        # retain tensors on the MODEL or share the curve between parallel runs.
        levels = sigmas[:-1].float()
        amount = max(-0.2, min(0.2, self.detail_amount * cfg * 0.1))
        offsets = levels.new_tensor([amount * w for w in self._envelope(len(levels))])
        # A rising model sigma can reset a forecast cache or repeat a DCW step.
        # Limit the whole curve only when a steep edge would reverse two steps.
        shifts = offsets * levels
        drop = shifts[:-1] - shifts[1:]
        spacing = levels[:-1] - levels[1:]
        limit = torch.where(drop > 0, 0.99 * spacing / drop.clamp_min(1e-20), 1.0)
        offsets = offsets * limit.amin().clamp(0, 1)
        options = {**extra_args["model_options"], _KEY: (-levels, offsets)}
        return executor(guider, sigmas, {**extra_args, "model_options": options}, *args, **kwargs)


def _predict(executor, x, timestep, model_options, seed):
    import torch  # pyright: ignore[reportMissingImports]

    curve = model_options.get(_KEY)
    if curve is None:
        return executor(x, timestep, model_options, seed)
    # Interpolate substeps in sigma space, without synchronizing CUDA or
    # counting invocations (some solvers call the guider twice per step).
    grid, offsets = curve
    point = -timestep.float()
    right = torch.searchsorted(grid, point.contiguous()).clamp(1, grid.numel() - 1)
    left = right - 1
    fraction = ((point - grid[left]) / (grid[right] - grid[left]).clamp_min(1e-20)).clamp(0, 1)
    change = torch.lerp(offsets[left], offsets[right], fraction)
    inside = (point >= grid[0]) & (point <= grid[-1]) & (timestep > 0)
    adjusted = torch.where(inside, timestep * (1.0 - change).to(timestep.dtype), timestep)
    return executor(x, adjusted, model_options, seed)


def patch_detail_daemon(model, *, detail_amount: float, start_percent: float,
                        end_percent: float, bias: float, cfg_scale_override: float):
    if not all(math.isfinite(v) for v in (detail_amount, start_percent, end_percent, bias, cfg_scale_override)):
        raise ValueError("Detail Daemon requires finite settings.")
    if not detail_amount or start_percent >= end_percent:
        return model

    from comfy.patcher_extension import WrappersMP  # type: ignore

    settings = _DetailDaemon(detail_amount, start_percent, end_percent, bias, cfg_scale_override)
    patched = model.clone()
    # Replacing our own key avoids accidental stacking, preserving other packs.
    for kind, wrapper in ((WrappersMP.SAMPLER_SAMPLE, settings.sample), (WrappersMP.PREDICT_NOISE, _predict)):
        patched.remove_wrappers_with_key(kind, _KEY)
        patched.add_wrapper_with_key(kind, _KEY, wrapper)
    return patched
