"""CFG cutoff node contracts and stage scope without requiring a running host."""

from __future__ import annotations

import copy
import sys
import unittest
from types import SimpleNamespace
from unittest.mock import Mock, patch

from easyuse_anima.aio.generation_pipeline import GenerationRequest, GenerationState, ResourceBundle
from easyuse_anima.aio.hooks import (
    AioHookPoint, AioHookRun, AioStage, AioStagePhase, aio_hook_change_token, prepare_aio_hook,
)
from easyuse_anima.nodes.cfg_cutoff_nodes import EasyUseCfgCutoff, EasyUseCfgCutoffHook
from easyuse_anima.registration import NODE_CLASS_MAPPINGS


class Model:
    def __init__(self, family="anima"):
        self.model = SimpleNamespace(model_config=SimpleNamespace(unet_config={"image_model": family}))
        self.wrappers = {("sample", "other"): ["existing"]}

    def get_wrappers(self, kind, key):
        return self.wrappers.get((kind, key), [])

    def add_wrapper_with_key(self, kind, key, function):
        self.wrappers.setdefault((kind, key), []).append(function)


class CfgCutoffTests(unittest.TestCase):
    def setUp(self):
        self.override = Mock(side_effect=lambda model, **kwargs: [copy.deepcopy(model)])
        modules = patch.dict(sys.modules, {
            "comfy.patcher_extension": SimpleNamespace(WrappersMP=SimpleNamespace(SAMPLER_SAMPLE="sample")),
            "comfy_extras.nodes_custom_sampler": SimpleNamespace(CFGOverride=SimpleNamespace(execute=self.override)),
        })
        modules.start()
        self.addCleanup(modules.stop)

    def test_public_nodes_have_only_one_setting(self):
        for cls, names, result in (
            (EasyUseCfgCutoff, ["model", "cutoff"], "MODEL"),
            (EasyUseCfgCutoffHook, ["cutoff"], "EASYUSE_ANIMA_AIO_HOOK"),
        ):
            self.assertIs(NODE_CLASS_MAPPINGS[cls.__name__], cls)
            self.assertEqual(cls.RETURN_TYPES, (result,))
            fields = cls.INPUT_TYPES()["required"]
            self.assertEqual(list(fields), names)
            kind, config = fields["cutoff"]
            self.assertEqual(kind, "FLOAT")
            self.assertEqual((config["default"], config["min"], config["max"]), (0.75, 0, 1))

    def test_delegate_exact_sigma_interval_and_preserve_other_wrappers(self):
        for family in ("anima", "moss_image"):
            original = Model(family)
            for cutoff in (0, 0.75, 0.999):
                patched, = EasyUseCfgCutoff().patch(original, cutoff)
                self.override.assert_called_with(model=original, cfg=1, start_percent=cutoff, end_percent=1)
                self.assertIsNot(patched, original)
                self.assertEqual(patched.get_wrappers("sample", "other"), ["existing"])
                with self.assertRaisesRegex(ValueError, "already applied"):
                    EasyUseCfgCutoff().patch(patched, 0.3)
                self.assertIs(EasyUseCfgCutoff().patch(patched, 1)[0], patched)
            self.assertEqual(len(original.wrappers), 1)
        self.assertEqual(self.override.call_count, 6)

    def test_guider_guard_forwards_args_and_rejects_dual_cfg(self):
        model, = EasyUseCfgCutoff().patch(Model())
        guard, = model.get_wrappers("sample", "easyuse_anima.cfg_cutoff")
        executor = Mock(return_value="sampled")
        scalar = SimpleNamespace(cfg=4.5)
        self.assertEqual(guard(executor, scalar, "sigmas", callback=None), "sampled")
        executor.assert_called_once_with(scalar, "sigmas", callback=None)
        for guider in (object(), SimpleNamespace(cfg=[4]), SimpleNamespace(cfg=1, cfg1=2, cfg2=3)):
            with self.assertRaisesRegex(ValueError, "scalar CFG"):
                guard(executor, guider)
        self.assertEqual(executor.call_count, 1)

    def test_inactive_path_needs_no_core_and_no_first_pass_callback(self):
        model = Model()
        with patch.dict(sys.modules, {"comfy_extras.nodes_custom_sampler": None}):
            self.assertIs(EasyUseCfgCutoff().patch(model, 1)[0], model)
            hook, = EasyUseCfgCutoffHook().build(1)
            self.assertEqual(prepare_aio_hook(hook), ())
            self.assertEqual(aio_hook_change_token(hook), aio_hook_change_token(None))
            with self.assertRaisesRegex(RuntimeError, "CFG Override"):
                EasyUseCfgCutoff().patch(model)
        self.override.assert_not_called()

    def test_hook_is_stage_local_and_has_stable_setting_fingerprint(self):
        hook, = EasyUseCfgCutoffHook().build()
        stable, token = aio_hook_change_token(hook)
        self.assertTrue(stable)
        self.assertNotEqual(token, aio_hook_change_token(EasyUseCfgCutoffHook().build(0.5)[0])[1])
        self.assertEqual(hook.describe().points, {AioHookPoint(AioStage.FIRST_PASS, AioStagePhase.BEFORE)})
        for family in ("anima", "moss_image", "krea2"):
            model = Model(family)
            event = SimpleNamespace(state=SimpleNamespace(model=model),
                                    request=SimpleNamespace(settings={"model_family": family}))
            session = hook.create_session(None)
            if family == "krea2":
                with self.assertRaisesRegex(ValueError, "generator"):
                    session.before_stage(event)
                continue
            change = session.before_stage(event)
            self.override.assert_called_with(model=model, cfg=1.0, start_percent=0.75, end_percent=1.0)
            self.assertEqual(change.metadata, {"cutoff": 0.75, "cfg": 1.0})
            self.assertIsNot(change.model, model)
            self.assertIsNone(session.after_stage(event))
            session.close()

    def test_hook_runtime_skips_highres_and_leaves_the_request_unchanged(self):
        model = Model("moss_image")
        request = GenerationRequest(
            config=SimpleNamespace(mode="txt2img", to_dict=lambda: {"model_family": "moss_image"}),
            resources=ResourceBundle(None, None, None, model, None, None, ()),
            workflow=SimpleNamespace(unique_id="1"), prompts=None, conditioning=None,
        )
        state = GenerationState(None, None, 64, 48)
        hook, = EasyUseCfgCutoffHook().build(0.6)
        with AioHookRun(prepare_aio_hook(hook), request, state, "test", None) as run:
            for stage in ("first_pass", "highres", "detailer", "upscale"):
                target = SimpleNamespace(name=stage, validate=Mock(), run=Mock())
                result = run.run_stage(target, request, state, {})
                if stage == "first_pass":
                    self.assertIsNot(result.resources.model, model)
                else:
                    self.assertIs(result.resources.model, model)
        self.assertEqual(state.extensions["hook_data"]["easyuse_anima.cfg_cutoff#0"], {"cutoff": 0.6, "cfg": 1.0})
        self.assertIs(request.resources.model, model)
        self.override.assert_called_once()

    def test_invalid_settings_and_models_fail_before_patch(self):
        for bad in (-0.1, 1.01, float("inf"), float("nan"), None, True, "0.75"):
            with self.subTest(cutoff=bad):
                with self.assertRaisesRegex(ValueError, "finite"):
                    EasyUseCfgCutoff().patch(Model(), bad)
                with self.assertRaisesRegex(ValueError, "finite"):
                    EasyUseCfgCutoffHook().build(bad)
        for model in (Model("krea2"), Model("other"), object()):
            with self.assertRaisesRegex(ValueError, "Anima or MOSS"):
                EasyUseCfgCutoff().patch(model)
        self.override.assert_not_called()
