"""Regression coverage for the built-in guider patch and its two entry points."""

from __future__ import annotations

import copy
import sys
import unittest
from types import SimpleNamespace
from unittest.mock import patch

import torch

from easyuse_anima.aio import detail_daemon as dd
from easyuse_anima.aio.first_pass_cache import _aio_first_pass_model_patch_plan
from easyuse_anima.aio.generation_normalization import _normalize_aio_generation_settings
from easyuse_anima.aio.model_preparation import _aio_stage_model_patch_plan, _apply_aio_stage_model_patch_plan
from easyuse_anima.nodes.detail_daemon_nodes import EasyUseDetailDaemon
from easyuse_anima.registration import NODE_CLASS_MAPPINGS
from tests.test_aio_schema_contract import _deterministic_capabilities


class _Model:
    def __init__(self):
        self.wrappers = {("predict", "other"): [object()]}

    def clone(self):
        return copy.deepcopy(self)

    def remove_wrappers_with_key(self, kind, key):
        self.wrappers.pop((kind, key), None)

    def add_wrapper_with_key(self, kind, key, fn):
        self.wrappers.setdefault((kind, key), []).append(fn)


def _curve(amount=0.1, override=0.0, bias=0.5):
    return dd._DetailDaemon(amount, 0.2, 0.8, bias, override)


def _predict(settings, schedule, points, cfg):
    guider = SimpleNamespace(cfg=cfg)
    sentinel = object()
    options = {"existing": sentinel}
    extra = {"model_options": options, "seed": 7}

    def observe(x, t, model_options, seed):
        assert x is sentinel and model_options["existing"] is sentinel and seed == 7
        return t

    def sample(current, sigmas, args):
        assert current is guider and sigmas is schedule
        return dd._predict(observe, sentinel, points, **args)

    actual = settings.sample(sample, guider, schedule, extra)
    assert extra["model_options"] is options and len(options) == 1
    return actual


class DetailDaemonTests(unittest.TestCase):
    def test_sigma_only_changes_during_selected_interval_and_interpolates_substeps(self):
        levels = torch.linspace(1.0, 0.0, 12)
        sample = levels.clone()
        original = sample.clone()
        out = _predict(_curve(), levels, sample, 4.5)
        self.assertTrue(torch.equal(sample, original))
        self.assertTrue(torch.equal(out[:3], original[:3]))
        self.assertTrue(torch.equal(out[8:], original[8:]))
        self.assertAlmostEqual(out[5].item(), sample[5].item() * 0.955, places=6)
        between = (levels[4:5] + levels[5:6]) * 0.5
        expected = between * (1.0 - 0.045 * 0.875)
        torch.testing.assert_close(_predict(_curve(), levels, between, 4.5), expected)
        # Repeated out-of-order calls use the actual sigma, never a running index.
        torch.testing.assert_close(_predict(_curve(), levels, sample.flip(0), 4.5), out.flip(0))

    def test_reuse_across_models_and_crops_has_no_state(self):
        for steps, cfg, amount, expected in [(28, 4.5, 0.10, 0.045), (25, 2.5, 0.10, 0.025), (8, 1, 0.25, 0.025)]:
            with self.subTest(steps=steps):
                schedule = torch.linspace(1.0, 0.0, steps + 1)
                result = _predict(_curve(amount), schedule, schedule, cfg)
                self.assertAlmostEqual(float((1 - result[:-1] / schedule[:-1]).max()), expected, places=6)
                fixed = _predict(_curve(amount, cfg), schedule, schedule, 12.0)
                torch.testing.assert_close(result, fixed)
                inverse = _predict(_curve(-amount), schedule, schedule, cfg)
                torch.testing.assert_close((inverse + result) * 0.5, schedule)

    def test_short_repeated_and_extreme_schedules_are_safe(self):
        short = torch.tensor([1.0, 0.0])
        self.assertIs(_predict(_curve(), short, short, 4.0), short)
        levels = torch.tensor([1., .95, .9, .899, .898, .897, .896, .895, .894, .893, .892, 0.])
        for amount in (-1, 1):
            out = _predict(_curve(amount), levels, levels, 20)
            self.assertTrue(torch.all(out.diff() < 0))
            self.assertEqual(out[-1], 0)
        levels[6] = levels[5]
        self.assertTrue(torch.isfinite(_predict(_curve(), levels, levels, 4)).all())

    def test_model_cloned_replace_own_key_and_preserve_other_patches(self):
        base = _Model()
        self.assertIs(NODE_CLASS_MAPPINGS["EasyUseDetailDaemon"], EasyUseDetailDaemon)
        node = EasyUseDetailDaemon()
        self.assertIs(node.patch(base, detail_amount=0.0)[0], base)
        self.assertIs(node.patch(base, start_percent=0.9)[0], base)
        with self.assertRaises(ValueError):
            node.patch(base, detail_amount=float("nan"))
        types = SimpleNamespace(SAMPLER_SAMPLE="sample", PREDICT_NOISE="predict")
        with patch.dict(sys.modules, {"comfy.patcher_extension": SimpleNamespace(WrappersMP=types)}):
            first = node.patch(base)[0]
            second = node.patch(first, detail_amount=0.25)[0]
        self.assertEqual(len(base.wrappers), 1)
        self.assertIn(("predict", "other"), second.wrappers)
        self.assertEqual(len(second.wrappers[("predict", dd._KEY)]), 1)
        self.assertEqual(first.wrappers[("sample", dd._KEY)][0].__self__.detail_amount, 0.1)
        self.assertEqual(second.wrappers[("sample", dd._KEY)][0].__self__.detail_amount, 0.25)

    def test_family_defaults_saved_overrides_and_unknown_fields(self):
        with _deterministic_capabilities():
            for family, amount in (("anima", 0.1), ("moss_image", 0.1), ("krea2", 0.25)):
                settings = _normalize_aio_generation_settings({}, model_family=family)
                detail = settings["model_patches"]["detail_daemon"]
                self.assertFalse(detail["enabled"])
                self.assertEqual(detail["detail_amount"], amount)
                self.assertEqual([k for k, on in detail["stage_scope"].items() if on], ["first_pass"])
                detail.update(enabled=True, detail_amount=0.0, bias=9, extra="kept")
                saved = _normalize_aio_generation_settings(settings, model_family=family)
                value = saved["model_patches"]["detail_daemon"]
                self.assertEqual((value["detail_amount"], value["bias"], value["extra"]), (0.0, 1.0, "kept"))

    def test_aio_and_standalone_patch_match_without_leaking_to_other_stages(self):
        def model_sigmas(model, levels):
            sample, = model.wrappers[("sample", dd._KEY)]
            predict, = model.wrappers[("predict", dd._KEY)]

            def observe(guider, sigmas, args):
                return predict(lambda x, t, opts, seed: t, None, sigmas, args["model_options"], 7)

            return sample(observe, SimpleNamespace(cfg=4.5), levels, {"model_options": {}})

        types = SimpleNamespace(SAMPLER_SAMPLE="sample", PREDICT_NOISE="predict")
        with (
            _deterministic_capabilities(),
            patch.dict(sys.modules, {"comfy.patcher_extension": SimpleNamespace(WrappersMP=types)}),
            patch("easyuse_anima.aio.model_preparation._patch_aio_model_sampling", side_effect=lambda model, *_: model),
        ):
            for family, amount in (("anima", 0.1), ("moss_image", 0.1), ("krea2", 0.25)):
                with self.subTest(family=family):
                    settings = _normalize_aio_generation_settings({}, model_family=family)
                    config = settings["model_patches"]["detail_daemon"]
                    config.update(enabled=True, start_percent=0.1, end_percent=0.9, bias=0.3, cfg_scale_override=2.0)
                    config["stage_scope"].update(first_pass=False, highres=True)
                    base = _Model()
                    standalone, = EasyUseDetailDaemon().patch(base, amount, 0.1, 0.9, 0.3, 2.0)
                    for stage in ("first_pass", "highres", "detailer", "upscale"):
                        plan = _aio_stage_model_patch_plan(settings, stage)
                        model = _apply_aio_stage_model_patch_plan(base, plan)
                        if stage != "highres":
                            self.assertIs(model, base)
                            continue
                        levels = torch.linspace(1, 0, settings["sampler"]["steps"] + 1)
                        adjusted = model_sigmas(model, levels)
                        self.assertFalse(torch.equal(adjusted, levels))
                        self.assertTrue(torch.equal(adjusted, model_sigmas(standalone, levels)))
                    self.assertNotIn(("sample", dd._KEY), base.wrappers)

    def test_stage_signatures_and_cache_only_include_active_parameters(self):
        with _deterministic_capabilities():
            settings = _normalize_aio_generation_settings({})
        patches = settings["model_patches"]
        detail = patches["detail_daemon"]
        original = _aio_first_pass_model_patch_plan(patches)
        initial = _aio_stage_model_patch_plan(settings, "first_pass")
        detail.update(enabled=True, stage_scope={"highres": True, "first_pass": False})
        self.assertEqual(_aio_first_pass_model_patch_plan(patches), original)
        self.assertEqual(_aio_stage_model_patch_plan(settings, "first_pass").signature, initial.signature)
        self.assertIn("detail_daemon", _aio_stage_model_patch_plan(settings, "highres").patch_ids)
        for stage in ("detailer", "upscale"):
            self.assertNotIn("detail_daemon", _aio_stage_model_patch_plan(settings, stage).patch_ids)
        detail["stage_scope"]["first_pass"] = True
        first = _aio_first_pass_model_patch_plan(patches)
        self.assertNotEqual(first, original)
        detail["stage_scope"]["upscale"] = True
        self.assertEqual(_aio_first_pass_model_patch_plan(patches), first)
        detail["bias"] = 0.25
        self.assertNotEqual(_aio_first_pass_model_patch_plan(patches), first)
        detail["detail_amount"] = 0.0
        self.assertEqual(_aio_first_pass_model_patch_plan(patches), original)
