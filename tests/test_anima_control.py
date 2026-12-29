from __future__ import annotations

import unittest
from types import SimpleNamespace
from unittest.mock import Mock, patch

import torch

from easyuse_anima.aio import anima_control
from easyuse_anima.aio.generation_pipeline import GenerationRequest, GenerationState, ResourceBundle
from easyuse_anima.aio.hooks import AioHookRun, aio_hook_change_token, combine_aio_hooks, prepare_aio_hook
from easyuse_anima.nodes.anima_control_nodes import EasyAnimaControlApply, EasyAnimaControlHook


class Weights:
    model_dim = 2048
    block_count = 28

    def __init__(self, channels):
        self.cond_in_channels = channels


class InputPatch:
    def __init__(self, model_patch):
        self.model_patch = model_patch


def model_with(*patches):
    config = {"image_model": "anima", "model_channels": 2048, "num_blocks": 28}
    return SimpleNamespace(
        model=SimpleNamespace(model_config=SimpleNamespace(unet_config=config)),
        model_options={"transformer_options": {"patches": {"post_input": list(patches)}}},
    )


def patches_of(model):
    return model.model_options["transformer_options"]["patches"]["post_input"]


class ControlTests(unittest.TestCase):
    def setUp(self):
        core = Mock()
        core.return_value.apply_patch.side_effect = lambda model, weights, *args, **kwargs: (
            model_with(*patches_of(model), InputPatch(weights)),
        )
        self.apply = core.return_value.apply_patch
        adapter = patch.object(anima_control, "_core", return_value=(Weights, InputPatch, core))
        adapter.start()
        self.addCleanup(adapter.stop)
        self.model = model_with()
        self.rgb = SimpleNamespace(model=Weights(3))
        self.inpaint = SimpleNamespace(model=Weights(4))
        self.image = torch.zeros(1, 48, 64, 3)
        self.mask = torch.ones(1, 48, 64)

    def test_standalone_and_inpaint_chain_and_duplicate(self):
        model, = EasyAnimaControlApply().apply(self.model, self.rgb, self.image, -1, 0, 0.75)
        self.apply.assert_called_once_with(self.model, self.rgb, self.image, -1, 0, 0.75, mask=None)
        result = anima_control.apply_anima_control(model, self.inpaint, self.image, mask=self.mask)
        self.apply.assert_called_with(model, self.inpaint, self.image, 1, 0, 1, mask=self.mask)
        self.assertEqual([p.model_patch for p in patches_of(result)], [self.rgb, self.inpaint])
        self.assertEqual(patches_of(self.model), [])
        with self.assertRaisesRegex(ValueError, "already applied"):
            anima_control.apply_anima_control(result, SimpleNamespace(model=self.rgb.model), self.image)
        self.assertIs(anima_control.apply_anima_control(result, self.rgb, self.image, strength=0), result)
        self.assertEqual(self.apply.call_count, 2)

    def test_invalid_controls_fail_before_native_apply(self):
        for options in (
            {"strength": float("nan")}, {"strength": -11}, {"strength": 11},
            {"start_percent": -0.01}, {"end_percent": 1.01}, {"end_percent": float("inf")},
            {"start_percent": 0.5, "end_percent": 0.5}, {"start_percent": 0.6, "end_percent": 0.5},
            {"mask": self.mask},
        ):
            with self.subTest(keys=list(options)), self.assertRaises(ValueError):
                anima_control.apply_anima_control(self.model, self.rgb, self.image, **options)
        for image in (self.image[0], self.image[:0], self.image[:, :0], self.image[..., :1]):
            with self.assertRaisesRegex(ValueError, "RGB"):
                anima_control.apply_anima_control(self.model, self.rgb, image)
        for mask in (None, self.mask[0], self.mask[:, :32], self.mask.repeat(2, 1, 1), self.image):
            with self.assertRaisesRegex(ValueError, "MASK"):
                anima_control.apply_anima_control(self.model, self.inpaint, self.image, mask=mask)
        with self.assertRaisesRegex(ValueError, "MODEL_PATCH"):
            anima_control.apply_anima_control(self.model, object(), self.image)
        for key, bad in (("image_model", "other"), ("num_blocks", 12), ("model_channels", 1024)):
            model = model_with()
            model.model.model_config.unet_config[key] = bad
            with self.assertRaisesRegex(ValueError, "Anima MODEL"):
                anima_control.apply_anima_control(model, self.rgb, self.image)
        self.apply.assert_not_called()

    def test_batches_and_hook_validation(self):
        images = self.image.repeat(2, 1, 1, 1)
        for mask in (self.mask, self.mask.repeat(2, 1, 1).unsqueeze(1)):
            anima_control.apply_anima_control(self.model, self.inpaint, images, mask=mask)
        self.assertEqual(self.apply.call_count, 2)
        with self.assertRaisesRegex(ValueError, "single"):
            EasyAnimaControlHook().build(self.rgb, images, 1, 0, 1)
        with self.assertRaisesRegex(ValueError, "stage"):
            EasyAnimaControlHook().build(self.rgb, self.image, 1, 0, 1, "detailer")

    def test_real_hook_chain_scoped_to_sampling_stages(self):
        first, = EasyAnimaControlHook().build(self.rgb, self.image, 1, 0, 1)
        both, = EasyAnimaControlHook().build(self.inpaint, self.image, 0.7, 0, 1, "both", self.mask)
        chain = combine_aio_hooks(first, both)
        self.assertEqual(aio_hook_change_token(chain), (False, None))
        state = GenerationState(None, None, 64, 48)
        request = GenerationRequest(
            config=SimpleNamespace(mode="test", to_dict=lambda: {"model_family": "anima"}),
            resources=ResourceBundle(None, None, None, self.model, None, None, ()),
            workflow=SimpleNamespace(unique_id="1"), prompts=None, conditioning=None,
        )
        with AioHookRun(prepare_aio_hook(chain), request, state, "test", None) as run:
            for name, expected in (("first_pass", [self.rgb, self.inpaint]), ("highres", [self.inpaint]),
                                   ("detailer", []), ("upscale", [])):
                stage = SimpleNamespace(name=name, validate=Mock(), run=Mock())
                result = run.run_stage(stage, request, state, {})
                self.assertEqual([p.model_patch for p in patches_of(result.resources.model)], expected)
            skipped = run.run_stage(SimpleNamespace(name="highres", validate=Mock(), run=Mock()),
                                    request, state, {}, dispatch_hooks=False)
            self.assertIs(skipped.resources.model, self.model)
        self.assertEqual(patches_of(self.model), [])
        self.assertEqual(self.apply.call_count, 3)
