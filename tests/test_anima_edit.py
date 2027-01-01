from __future__ import annotations

import json
import unittest
from types import SimpleNamespace
from unittest.mock import Mock, patch

import torch

from easyuse_anima.aio import anima_edit as edit
from easyuse_anima.aio.generation_pipeline import GenerationState
from easyuse_anima.aio.hooks import AioHookRun, prepare_aio_hook
from easyuse_anima.nodes.anima_edit_nodes import EasyUseAnimaAIOInpaint
from easyuse_anima.nodes.snapref_nodes import EasyAnimaSnapRefHook
from tests.test_aio_hook_runtime import _sampling_request


class AnimaEditTests(unittest.TestCase):
    def setUp(self):
        self.sources = patch.object(edit, "_sources", edit.OrderedDict())
        self.sources.start()
        self.addCleanup(self.sources.stop)
        self.settings = {
            "sampler": {"seed": 123, "seed_after_generate": "fixed"},
            "highres": {"enabled": True, "scale": 2}, "model_patches": {},
        }
        self.state = GenerationState({"samples": torch.rand(1, 16, 4, 8)}, torch.rand(1, 32, 64, 3), 64, 32)
        self.editor = EasyUseAnimaAIOInpaint()
        self.request = SimpleNamespace(
            prompts=SimpleNamespace(positive_prompt="base", negative_prompt="negative"),
            conditioning=SimpleNamespace(positive="pos", negative="neg"),
            resources=SimpleNamespace(model="model", clip="clip", vae="vae"),
        )

    def plan(self, mode, data=None, key="first", owner="gen", **options):
        args = self.editor.build(mode, snapshot=json.dumps(data or {}), unique_id="editor", **options)
        value = edit.AnimaEdit(args[0], owner, self.settings)
        value.bind(key, self.settings)
        return value

    def capture(self, stage="first_pass"):
        capture = self.plan("capture_" + stage, {"capture_key": "this-graph"})
        output = capture.finish_capture(self.state, 123, lambda *args: [{"filename": "capture.webp", "type": "temp"}])
        return output["ui"]["easyuse_anima_edit"][0]

    def test_resume_pins_original_and_never_mutates_prior_edits(self):
        data = self.capture()
        self.assertEqual(data["capture_key"], "this-graph")
        self.assertNotIn("samples", json.dumps(data))
        prev = self.state.image.clone()
        self.state.image.zero_()
        skip = self.plan("continue", data)
        skip.restore(self.state)
        torch.testing.assert_close(self.state.image, prev)
        self.state.image.zero_()
        skip.restore(self.state)
        torch.testing.assert_close(self.state.image, prev)
        self.assertEqual(self.state.metadata["inpaint"]["source"], "first_pass")

    def test_expiry_owner_size_stage_and_prompt_fail_closed(self):
        data = self.capture()
        for override in ({"id": "other"}, {"width": 65}, {"stage": "highres"}):
            with self.subTest(override=override), self.assertRaises(ValueError):
                self.plan("inpaint", {**data, **override})
        with self.assertRaises(ValueError):
            self.plan("inpaint", data, owner="other")
        with self.assertRaises(ValueError):
            self.plan("continue", data, key="changed")
        with patch.object(edit, "_MAX_SOURCES", 1):
            self.capture()
            with self.assertRaisesRegex(ValueError, "expired"):
                self.plan("continue", data)

    def test_highres_changes_only_invalidate_post_highres_sources(self):
        first = self.capture()
        second = self.capture("highres")
        self.settings["highres"]["scale"] = 3
        self.plan("continue", first)
        with self.assertRaisesRegex(ValueError, "settings"):
            self.plan("continue", second)
        self.settings["highres"]["enabled"] = False
        with self.assertRaisesRegex(ValueError, "Highres"):
            self.plan("capture_highres")

    def test_edit_uses_separate_positive_and_keeps_studio(self):
        data = self.capture()
        data["strokes"] = [{"size": 6, "points": [[3, 4], [40, 29]], "erase": False}]
        painter = self.plan("inpaint", data, edit_prompt="coat", seed=22)
        with patch("easyuse_anima.aio.anima_inpaint.inpaint_anima", return_value=(self.state.image, None)) as op:
            encoder = Mock(return_value="edited")
            painter.restore(self.state)
            edit.AnimaInpaintStage(painter, lambda *_: "latent", encoder).run(self.request, self.state)
        encoder.assert_called_once_with("clip", "coat")
        args = op.call_args.args
        self.assertEqual(args[:4], ("model", "vae", "edited", "neg"))
        self.assertEqual(args[5][0, 4, 3].item(), 1)
        self.assertEqual(self.state.latent, "latent")
        self.assertEqual(self.request.prompts.positive_prompt, "base")
        self.assertEqual(self.state.metadata["inpaint"]["settings"]["seed"], 22)
        with self.assertRaisesRegex(ValueError, "either"):
            self.plan("inpaint", data, mask=torch.ones(1, 32, 64))

    def test_mask_bounds_eraser_and_no_empty_external_input(self):
        strokes = [{"size": 6, "points": [[10, 10]]}, {"size": 1, "points": [[10, 10]], "erase": True}]
        mask = edit._strokes_mask(strokes, 16, 20)
        self.assertEqual(mask[0, 10, 10].item(), 0)
        self.assertEqual(mask[0, 11, 10].item(), 1)
        for bad in ([], [{"size": 1, "points": [[-2, 5]]}], [{"size": 513, "points": [[0, 0]]}]):
            with self.assertRaises(ValueError):
                edit._strokes_mask(bad, 16, 20)
        with self.assertRaisesRegex(ValueError, "IMAGE"):
            self.plan("external")

    def test_snapref_model_reaches_external_and_captured_edits_with_lllite(self):
        request = _sampling_request()
        hook, = EasyAnimaSnapRefHook().build("{}", image_1=object())
        for source in ("external", "first_pass", "highres"):
            with self.subTest(source=source):
                weights = object()
                params = dict(mask=torch.ones(1, 32, 64), model_patch=weights)
                if source == "external":
                    painter = self.plan("external", image=self.state.image, **params)
                else:
                    painter = self.plan("inpaint", self.capture(source), **params)
                state = GenerationState(None, None, 128, 128)
                painter.restore(state)
                self.assertEqual((state.width, state.height), (64, 32))
                stage = edit.AnimaInpaintStage(painter, lambda *_: "edited", Mock())
                with (
                    patch("easyuse_anima.nodes.snapref_nodes.apply_snapref", return_value="reference") as ref,
                    patch("easyuse_anima.aio.anima_inpaint.inpaint_anima", return_value=(state.image, None)) as paint,
                    AioHookRun(prepare_aio_hook(hook), request, state, "edit", None) as run,
                ):
                    run.run_stage(stage, request, state, {})
                ref.assert_called_once()
                self.assertEqual(paint.call_args.args[0], "reference")
                self.assertIs(paint.call_args.kwargs["model_patch"], weights)
                self.assertEqual(state.extensions["hook_data"]["easyuse_anima.snapref#0"]["inpaint"], "applied")
                self.assertEqual(request.resources.model, "sample-model")

    def test_external_patch_is_excluded_from_metadata(self):
        plan = self.plan("external", image=self.state.image, mask=torch.ones(1, 32, 64), model_patch=object())
        with patch("easyuse_anima.aio.anima_inpaint.inpaint_anima", return_value=(self.state.image, None)):
            plan.restore(self.state)
            edit.AnimaInpaintStage(plan, lambda *_: "latent", Mock()).run(self.request, self.state)
        self.assertTrue(self.state.metadata["inpaint"]["lllite"])
        self.assertNotIn("model_patch", json.dumps(self.state.metadata))
