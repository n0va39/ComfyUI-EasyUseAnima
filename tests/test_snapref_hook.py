"""SnapRef sampling stages with disposable ComfyUI providers, no model downloads."""

import json
import unittest
from types import SimpleNamespace
from dataclasses import replace
from unittest.mock import patch

from easyuse_anima.aio import snapref_provider as provider
from easyuse_anima.aio import model_preparation
from easyuse_anima.aio.generation_pipeline import GenerationState
from easyuse_anima.aio.hooks import (
    AioHookExecutionError, AioHookRun, aio_hook_change_token, combine_aio_hooks, prepare_aio_hook,
)
from easyuse_anima.nodes.snapref_nodes import EasyAnimaSnapRefHook, EasyMossSnapRefHook
from easyuse_anima.registration import NODE_CLASS_MAPPINGS
from tests.test_aio_hook_runtime import _FirstPassStage, _sampling_request


class Loader:
    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {"image": ([f"{i}.png" for i in range(8)],)}}

    @classmethod
    def IS_CHANGED(cls, filename):
        return "digest:" + filename

    def load_image(self, filename):
        return (f"pixels:{filename}", None)


class SnapRefTests(unittest.TestCase):
    def setUp(self):
        self.calls = []
        self.providers = {
            "LoadImage": Loader,
            "SnapRefSimple": self.fake("simple", "reference mode strength", "mix_roles " + " ".join(
                f"reference_{i} strength_{i}" for i in range(2, 9)
            )),
            "SnapRef": self.fake("advanced", "image mode ref_in_uncond ref_megapixels",
                "weight_1 image_2 weight_2 image_3 weight_3 ref_caption strength use_batch "
                "multi_layout ref_guidance_on ref_guidance correction ref_end"),
            "SnapRefMixSockets": self.fake("mix", "character_mode character_strength style_strength",
                "character character_2 style style_2"),
        }
        host = patch.object(provider, "resolve_comfy_host_helper", return_value=self.providers.get)
        self.lookup = host.start()
        self.addCleanup(host.stop)

    def fake(self, name, required, optional):
        calls = self.calls

        class Provider:
            RETURN_TYPES = ("MODEL",)
            FUNCTION = "apply"

            @classmethod
            def INPUT_TYPES(cls):
                return {
                    "required": {
                        "adapter": (["snapref_v3.safetensors", "snapref_new.safetensors"],),
                        **dict.fromkeys(("model clip vae " + required).split(), ()),
                    },
                    "optional": dict.fromkeys(("two_characters fidelity " + optional).split(), ()),
                }

            def apply(self, **kwargs):
                calls.append((name, kwargs))
                return ("patched",)

        return Provider

    def build(self, inputs=None, **settings):
        return EasyAnimaSnapRefHook().build(json.dumps(settings), **(inputs or {}))[0]

    def sample(self, *args, **kwargs):
        hook = self.build(*args, **kwargs)
        self.assertEqual(aio_hook_change_token(hook), (False, None))
        request = _sampling_request()
        state = GenerationState(None, None, 64, 96)
        with AioHookRun(prepare_aio_hook(hook), request, state, "test", None) as run:
            result = run.run_stage(_FirstPassStage([]), request, state, {})
        self.assertEqual(request.resources.model, "sample-model")
        self.assertEqual(result.resources.model, "patched")
        name, params = self.calls[-1]
        self.assertEqual((params["model"], params["clip"], params["vae"]), ("sample-model", "clip", "vae"))
        data = state.extensions["hook_data"]["easyuse_anima.snapref#0"]
        self.assertNotIn("pixels:", json.dumps(data))
        return name, params, data

    def test_moss_prefers_installed_fp8_while_retaining_saved_fp32_choice(self):
        fp8 = "snapref_moss_v4_fp8.safetensors"
        paths = SimpleNamespace(get_filename_list=lambda key: [fp8] if key == "snapref_moss" else [])
        with patch.dict("sys.modules", {"folder_paths": paths}):
            choices = EasyMossSnapRefHook.INPUT_TYPES()["required"]["adapter"][0]
        self.assertEqual(choices, [fp8, "snapref_moss_v4.safetensors"])

    def test_moss_delegates_to_the_image_node_with_no_clip_or_saved_pixels(self):
        name = "SnapRefMossAdvanced"
        adapter = "snapref_moss_v4_fp8.safetensors"
        image = SimpleNamespace(shape=(1, 96, 64, 3))
        mask = SimpleNamespace(shape=(1, 96, 64))
        node = EasyMossSnapRefHook()
        self.assertEqual(node.check_lazy_status(0, 0, image=None, mask=None), [])
        self.assertEqual(node.build(adapter, 0, 0, "keep"), (None,))
        self.assertEqual(node.check_lazy_status(1, 0, image=None), ["image"])
        with self.assertRaisesRegex(ValueError, "single MOSS"):
            node.build(adapter, 1, 0, "keep", SimpleNamespace(shape=(2, 96, 64, 3)))

        calls = self.calls

        class MossProvider:
            RETURN_TYPES = ("MODEL",)
            FUNCTION = "apply"

            @classmethod
            def INPUT_TYPES(cls):
                return {"required": {"adapter": ([adapter],), **dict.fromkeys(
                    "model vae image_1 strength fidelity background".split(), ()
                )}, "optional": dict.fromkeys(
                    "mask_1 mode style_share character_strength style_strength".split(), ()
                )}

            def apply(self, model, vae, image_1, **kw):
                calls.append((model, vae, image_1, kw))
                return ("reference-model",)

        request = _sampling_request()
        moss = replace(request, config=replace(request.config, model_family="moss_image"))

        def sample(req, hook):
            state = GenerationState(None, None, 64, 96)
            with AioHookRun(prepare_aio_hook(hook), req, state, "test", None) as run:
                actual = run.run_stage(_FirstPassStage([]), req, state, {})
            self.assertEqual(actual.resources.model, "reference-model")
            self.assertNotIn("image_1", json.dumps(state.extensions["hook_data"]))

        hook, = node.build(adapter, 1.2, 0.3, "keep", image, mask)
        self.assertEqual(aio_hook_change_token(hook), (False, None))
        with self.assertRaisesRegex(AioHookExecutionError, "MOSS-Image Base"):
            sample(request, hook)
        with self.assertRaisesRegex(AioHookExecutionError, "SnapRefMossAdvanced"):
            sample(moss, hook)
        self.providers[name] = MossProvider
        sample(moss, hook)
        model, vae, received, args = calls[-1]
        self.assertEqual((model, vae), ("sample-model", "vae"))
        self.assertIs(received, image)
        self.assertIs(args["mask_1"], mask)
        self.assertEqual(args["mode"], "Character & Style")
        self.assertEqual((args["style_share"], args["character_strength"], args["style_strength"]), (-1, 1.2, 0.3))
        for char, style, mode in [(0.7, 0, "Character"), (0, 0.6, "Style")]:
            sample(moss, node.build(adapter, char, style, "keep", image)[0])
            self.assertEqual(calls[-1][-1]["mode"], mode)
            self.assertEqual(calls[-1][-1]["strength"], char or style)

    def test_disabled_and_zero_weights_do_not_resolve_provider(self):
        self.assertIs(NODE_CLASS_MAPPINGS["EasyAnimaSnapRefHook"], EasyAnimaSnapRefHook)
        self.assertIsNone(self.build(enabled=False))
        self.assertIsNone(self.build(references=[{"file": "old.png", "weight": 0}]))
        self.assertIsNone(self.build({"image_3": object()}, panel="mix", style_strength=0))
        self.assertEqual(EasyAnimaSnapRefHook.IS_CHANGED('{"enabled":false}'), ())
        node = EasyAnimaSnapRefHook()
        for settings in (
            {"enabled": False}, {"stage_scope": {"first_pass": False, "highres": False}},
            {"references": [{"file": "0.png", "weight": 0}]},
        ):
            config = json.dumps(settings)
            self.assertEqual(node.check_lazy_status(config, image_1=None), [])
            self.assertEqual(node.IS_CHANGED(config), ())
            self.assertEqual(node.build(config, image_1=None), (None,))
        self.lookup.assert_not_called()

    def test_pending_sockets_follow_panel_and_strength_before_images_arrive(self):
        node = EasyAnimaSnapRefHook()
        pending = dict.fromkeys(("image_1", "image_2", "image_3", "image_4"))
        advanced = json.dumps({"panel": "advanced", "references": [{"file": "0.png"}, {"weight": 0}]})
        self.assertEqual(node.check_lazy_status(advanced, **pending), ["image_1", "image_3"])
        self.assertEqual(node.check_lazy_status(advanced, **{**pending, "image_1": object()}), ["image_3"])
        self.assertEqual(node.IS_CHANGED(advanced, **pending), ())
        mix = json.dumps({"panel": "mix", "character_strength": 0, "references": [
            {"file": "1.png"}, {}, {"file": "2.png", "weight": 0},
        ]})
        self.assertEqual(node.check_lazy_status(mix, image_2=None, image_4=None), ["image_4"])
        self.assertEqual(node.IS_CHANGED(mix, image_2=None, image_4=None), ("digest:2.png",))

    def test_hashes_only_unique_active_uploads_without_merging_their_roles(self):
        rows = [{"file": "0.png"}, {"file": "0.png"}, {"file": "1.png", "weight": 0}]
        config = json.dumps({"mode": "mix", "references": rows})
        with patch.object(Loader, "IS_CHANGED", wraps=Loader.IS_CHANGED) as digest:
            self.assertEqual(EasyAnimaSnapRefHook.IS_CHANGED(config), ("digest:0.png",))
            digest.assert_called_once_with("0.png")
        _, args, _ = self.sample(mode="mix", references=rows)
        self.assertEqual((args["reference"], args["reference_2"], args["mix_roles"]),
                         ("0.png", "0.png", "char,style"))

    def test_snapref_takes_priority_only_in_its_own_sampling_stages(self):
        settings = {"model_patches": {"safe_pag": {"enabled": True}}}
        first = self.build({"image_1": object()}, stage_scope={"highres": False})
        detail = self.build({"image_1": object()}, stage_scope={
            "first_pass": False, "highres": False, "detailer": True,
        })
        chain = combine_aio_hooks(first, detail)
        plan = model_preparation._stage_model_planner(prepare_aio_hook(chain))
        with self.assertLogs("ComfyUI-EasyUseAnima", "WARNING") as messages:
            plans = {stage: plan(settings, stage) for stage in ("first_pass", "highres", "detailer", "upscale")}
        self.assertEqual(len(messages.output), 2)
        for stage in ("first_pass", "detailer"):
            self.assertNotIn("safe_pag", plans[stage].patch_ids)
            self.assertIsNone(plans[stage].payload["safe_pag"])
            self.assertIn(stage, " ".join(messages.output))
        for stage in ("highres", "upscale"):
            self.assertIn("safe_pag", plans[stage].patch_ids)
        self.assertEqual(plans["first_pass"].signature, plans["detailer"].signature)
        self.assertNotEqual(plans["first_pass"].signature, plans["highres"].signature)
        self.assertEqual(settings["model_patches"]["safe_pag"], {"enabled": True})
        disabled = self.build(enabled=False)
        ordinary = model_preparation._stage_model_planner(prepare_aio_hook(disabled))
        self.assertIn("safe_pag", ordinary(settings, "first_pass").patch_ids)
        with self.assertNoLogs("ComfyUI-EasyUseAnima", "WARNING"):
            self.assertEqual(plans["first_pass"].signature, plan({}, "first_pass").signature)

    def test_inpaint_uses_source_patches_and_its_own_reference_selection(self):
        settings = {"model_patches": {
            "safe_pag": {"enabled": True},
            "dave": {"enabled": True, "stage_scope": {"first_pass": True, "highres": False}},
        }}
        for source in ("first_pass", "highres"):
            for enabled in (True, False):
                with self.subTest(source=source, reference=enabled):
                    hook = self.build({"image_1": object()}, stage_scope={
                        "first_pass": not enabled, "highres": not enabled, "inpaint": enabled,
                    })
                    plan = model_preparation._stage_model_planner(prepare_aio_hook(hook), inpaint_source=source)
                    patch_ids = plan(settings, "inpaint").patch_ids
                    self.assertEqual("safe_pag" in patch_ids, not enabled)
                    self.assertEqual("dave" in patch_ids, source == "first_pass")

    def test_stage_defaults_partial_selection_and_all_off(self):
        source = {"image_1": object()}
        default = self.build(source)
        self.assertEqual({p.stage.value for p in default.describe().points},
                         {"first_pass", "inpaint", "highres", "detailer", "upscale"})
        paint = self.build(source, stage_scope={"first_pass": False, "highres": False, "inpaint": True})
        self.assertEqual({p.stage.value for p in paint.describe().points}, {"inpaint"})
        edited = self.build(source, stage_scope={"highres": False, "detailer": True})
        self.assertEqual({p.stage.value for p in edited.describe().points}, {"first_pass", "detailer"})
        self.assertIsNone(self.build(stage_scope={"first_pass": False, "highres": False}))
        self.lookup.assert_not_called()

    def test_reuse_is_limited_to_matching_model_clip_vae_in_one_session(self):
        hook = self.build({"image_1": object()})
        request = _sampling_request()
        for field in ("model", "clip", "vae", None):
            with self.subTest(field=field):
                state = GenerationState(None, None, 64, 96)
                second = request
                if field:
                    second = replace(request, resources=replace(request.resources, **{field: object()}))
                before = len(self.calls)
                with AioHookRun(prepare_aio_hook(hook), request, state, "test", None) as run:
                    run.run_stage(_FirstPassStage([]), request, state, {})
                    highres = _FirstPassStage([])
                    highres.name = "highres"
                    result = run.run_stage(highres, second, state, {})
                self.assertEqual(result.resources.model, "patched")
                self.assertEqual(len(self.calls) - before, 2 if field else 1)
                data = state.extensions["hook_data"]["easyuse_anima.snapref#0"]
                self.assertEqual(data["first_pass"], "applied")
                self.assertEqual(data["highres"], "applied" if field else "reused")

    def test_basic_mix_with_eight_ordered_file_roles(self):
        rows = [{"file": f"{i}.png", "weight": 0.5, "role": "style" if i else "cs"} for i in range(8)]
        name, args, data = self.sample(mode="mix", references=rows, fidelity=0, adapter="snapref_new.safetensors")
        self.assertEqual(name, "simple")
        self.assertEqual(args["mode"], "Mix")
        self.assertEqual(args["mix_roles"], "cs" + ",style" * 7)
        self.assertEqual((args["reference"], args["reference_8"], args["strength_8"]), ("0.png", "7.png", 0.5))
        self.assertEqual(len(data["references"]), 8)
        self.assertEqual(args["fidelity"], 0)
        self.assertEqual(args["adapter"], "snapref_new.safetensors")

    def test_basic_skips_disabled_slot_and_keeps_role(self):
        name, args, _ = self.sample(references=[{"file": "gone.png", "weight": 0}, {"file": "1.png"}],
                                    mode="cs", two_characters=True)
        self.assertEqual((name, args["reference"], args["mode"]), ("simple", "1.png", "Character & Style"))
        self.assertTrue(args["two_characters"])

    def test_basic_socket_uses_same_linear_scale_as_file(self):
        tensor = object()
        name, args, _ = self.sample({"image_1": tensor}, references=[{"file": "missing.png", "weight": 0.3}])
        self.assertEqual(name, "advanced")
        self.assertIs(args["image"], tensor)
        self.assertEqual((args["mode"], args["weight_1"]), ("char", 0.3))

    def test_advanced_inactive_fields_and_socket_priority(self):
        refs = [{"file": "0.png"}, {"file": "bad.png", "weight": 2}, {}, {"file": "unused.png"}]
        tensor = object()
        name, args, data = self.sample(
            {"image_2": tensor, "image_4": object()}, panel="advanced", mode="mix", advanced_mode="style",
            references=refs, use_batch=True, multi_layout="stitch", strength=-0.7,
            ref_guidance_on=True, ref_guidance=0, correction="rescale", ref_end=0.65,
            ref_caption="portrait", ref_megapixels=0.75,
        )
        self.assertEqual((name, args["mode"], args["image"]), ("advanced", "style", "pixels:0.png"))
        self.assertIs(args["image_2"], tensor)
        self.assertNotIn("image_3", args)
        self.assertEqual([r["source"] for r in data["references"]], ["file", "socket"])
        self.assertEqual((args["weight_2"], args["strength"], args["ref_guidance"]), (2, -0.7, 0))
        self.assertEqual((args["ref_caption"], args["multi_layout"], args["ref_end"]), ("portrait", "stitch", 0.65))
        self.assertTrue(args["use_batch"] and args["ref_guidance_on"])

    def test_duo_keeps_each_person_separate_and_preserves_single_and_style_layouts(self):
        refs = [{"file": "0.png", "weight": 0.5}, {"file": "1.png", "weight": 1.25}]
        for mode, duo, layout in (
            ("char", True, "separate"), ("cs", True, "separate"),
            ("char", False, "stitch"), ("style", True, "stitch"),
        ):
            with self.subTest(mode=mode, duo=duo):
                _, args, data = self.sample(
                    panel="advanced", advanced_mode=mode, references=refs,
                    two_characters=duo, multi_layout="stitch",
                )
                self.assertEqual(args["multi_layout"], layout)
                self.assertEqual(data["advanced"]["multi_layout"], layout)
                self.assertEqual(args.get("two_characters", False), layout == "separate")
                self.assertEqual((args["weight_1"], args["weight_2"]), (0.5, 1.25))

    def test_combined_references_warn_only_on_an_executed_overlap(self):
        first = self.build({"image_1": object()}, stage_scope={"highres": False})
        for overlap in (False, True):
            second = self.build({"image_2": object()}, stage_scope={"first_pass": overlap})
            hooks = prepare_aio_hook(combine_aio_hooks(first, second))
            request = _sampling_request()
            state = GenerationState(None, None, 64, 96)
            logger = "easyuse_anima.nodes.snapref_nodes"
            self.calls.clear()
            with AioHookRun(hooks, request, state, "test", None) as run:
                with self.assertLogs(logger) if overlap else self.assertNoLogs(logger):
                    run.run_stage(_FirstPassStage([]), request, state, {})
                highres = _FirstPassStage([])
                highres.name = "highres"
                with self.assertNoLogs(logger):
                    run.run_stage(highres, request, state, {})
            self.assertEqual(len(self.calls), 3 if overlap else 2)

    def test_mix_group_strengths_and_second_inputs(self):
        first, second = object(), object()
        name, args, _ = self.sample(
            {"image_2": first, "image_4": second}, panel="mix", character_mode="cs",
            references=[{"file": "2.png", "weight": 0}, {}, {"file": "1.png"}],
            character_strength=1.6, style_strength=0.4, two_characters=True,
        )
        self.assertEqual(name, "mix")
        self.assertEqual((args["character"], args["style"]), ("pixels:2.png", "pixels:1.png"))
        self.assertEqual((args["character_2"], args["style_2"]), (first, second))
        self.assertEqual((args["character_strength"], args["style_strength"]), (1.6, 0.4))
        self.assertEqual(args["character_mode"], "Character & Style")

    def test_missing_or_incompatible_selected_provider(self):
        del self.providers["SnapRefSimple"]
        with self.assertRaisesRegex(AioHookExecutionError, "Missing SnapRefSimple"):
            self.sample(references=[{"file": "0.png"}])
        self.sample({"image_1": object()}, panel="advanced")
        self.providers["SnapRef"].RETURN_TYPES = ("IMAGE",)
        with self.assertRaisesRegex(AioHookExecutionError, "MODEL output"):
            self.sample({"image_1": object()}, panel="advanced")

    def test_future_widget_with_callable_default_needs_no_version_pin(self):
        advanced = self.providers["SnapRef"]
        schema = advanced.INPUT_TYPES()
        schema["required"]["feature"] = ("BOOLEAN", {"default": False})
        with patch.object(advanced, "INPUT_TYPES", return_value=schema):
            self.sample({"image_1": object()}, panel="advanced")
            with patch.object(advanced, "apply", lambda self, feature, **kw: ("wrong",)):
                with self.assertRaisesRegex(AioHookExecutionError, "feature"):
                    self.sample({"image_1": object()}, panel="advanced")

    def test_input_names_never_reach_file_reader_unchecked(self):
        settings = {"references": [{"file": "../outside.png"}, {"file": "0.png"}]}
        self.assertEqual(EasyAnimaSnapRefHook.IS_CHANGED(json.dumps(settings)), (None, "digest:0.png"))
        with self.assertRaisesRegex(AioHookExecutionError, "slot 1"):
            self.sample(**settings)
        with self.assertRaisesRegex(AioHookExecutionError, "models/loras"):
            self.sample({"image_1": object()}, adapter="../outside.safetensors")
        self.assertFalse(self.calls)

    def test_no_silent_fallback_for_invalid_inputs(self):
        with self.assertRaisesRegex(ValueError, "upload"):
            self.build()
        with self.assertRaisesRegex(ValueError, "IMAGE"):
            self.build({"image_1": None}, references=[{"file": "0.png"}])
        with self.assertRaisesRegex(ValueError, "fidelity"):
            self.build({"image_1": object()}, fidelity=1.1)
        with self.assertRaisesRegex(AioHookExecutionError, "Mix panel"):
            self.sample({"image_1": object()}, mode="mix")
        with self.assertRaisesRegex(AioHookExecutionError, "IMAGE 1"):
            self.sample({"image_4": object()})
        self.assertFalse(self.calls)
