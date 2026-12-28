from __future__ import annotations

import sys
import types
import unittest
from unittest.mock import Mock, patch

from easyuse_anima.aio import model_preparation
from tests.comfy_host_fakes import patch_comfy_helper


class AIOModelPreparationMoveTests(unittest.TestCase):
    def test_lora_normalization_and_application_preserve_order_and_identity(self):
        stack = {
            "__value__": [
                {"name": "style/foo.safetensors", "strength": "0.8", "clip_strength": "0.6"},
                ("skip.safetensors", 0, 0),
                {"lora_name": "bar.safetensors", "model_strength": 1.2, "strengthTwo": 0.7},
                {"name": "None", "strength": 1.0},
            ]
        }
        self.assertEqual(
            model_preparation._normalize_aio_lora_stack(stack),
            [
                ("style\\foo.safetensors", 0.8, 0.6),
                ("skip.safetensors", 0.0, 0.0),
                ("bar.safetensors", 1.2, 0.7),
            ],
        )

        calls: list[tuple[object, ...]] = []

        class LoraLoader:
            def load_lora(self, model, clip, name, model_strength, clip_strength):
                calls.append((model, clip, name, model_strength, clip_strength))
                return f"{model}>{name}", f"{clip}>{name}"

        with patch_comfy_helper(
            model_preparation,
            "_find_comfy_node_class",
            return_value=LoraLoader,
        ):
            model, clip, applied = model_preparation._apply_aio_lora_stack(
                "model", "clip", stack
            )

        self.assertEqual(model, "model>style\\foo.safetensors>bar.safetensors")
        self.assertEqual(clip, "clip>style\\foo.safetensors>bar.safetensors")
        self.assertEqual([item[2] for item in calls], ["style\\foo.safetensors", "bar.safetensors"])
        self.assertEqual([item["name"] for item in applied], ["style\\foo.safetensors", "bar.safetensors"])

        original_model = object()
        original_clip = object()
        result_model, result_clip, applied = model_preparation._apply_aio_lora_stack(
            original_model, original_clip, []
        )
        self.assertIs(result_model, original_model)
        self.assertIs(result_clip, original_clip)
        self.assertEqual(applied, [])

    def test_anima_29b_lora_hook_claims_stack_before_core_loader(self):
        hook_result = ("anima-29b-model", "anima-29b-clip", [{"name": "legacy"}])
        with (
            patch.object(
                model_preparation,
                "_apply_anima_29b_aio_lora_stack",
                return_value=hook_result,
            ) as apply_hook,
            patch_comfy_helper(
                model_preparation,
                "_find_comfy_node_class",
                side_effect=AssertionError("core LoraLoader must not run"),
            ),
        ):
            result = model_preparation._apply_aio_lora_stack(
                "model",
                "clip",
                [("legacy.safetensors", 0.8, 0.6)],
            )

        self.assertEqual(result, hook_result)
        apply_hook.assert_called_once_with(
            "model",
            "clip",
            [("legacy.safetensors", 0.8, 0.6)],
        )

    def test_model_patch_aggregate_uses_canonical_subcalls_in_order(self):
        trace: list[tuple[str, object]] = []
        replacement_dave = Mock(
            side_effect=lambda model, _settings: trace.append(("dave", model)) or "dave"
        )

        def apply_aura(model, _settings):
            trace.append(("aura", model))
            model_preparation._apply_aio_anima_dave_patch = replacement_dave
            return "aura"

        stale_dave = Mock(return_value="stale")

        def apply_safe_pag(model, _settings):
            trace.append(("safe_pag", model))
            return "safe_pag"

        def apply_kj(model, _settings):
            trace.append(("kj", model))
            return "kj"

        with (
            patch.object(
                model_preparation,
                "_patch_model_sampling_aura_flow",
                side_effect=apply_aura,
            ),
            patch.object(
                model_preparation,
                "_apply_aio_anima_dave_patch",
                stale_dave,
            ),
            patch.object(
                model_preparation,
                "_apply_aio_safe_pag_patch",
                side_effect=apply_safe_pag,
            ),
            patch.object(
                model_preparation,
                "_apply_aio_kj_model_patches",
                side_effect=apply_kj,
            ),
        ):
            result = model_preparation._apply_aio_model_patches(
                "base",
                {
                    "model_patches": {
                        "aura_flow": {"shift": 3.0},
                        "dave": {"enabled": True},
                        "safe_pag": {"enabled": True},
                        "kj": {"fp16_accumulation": True},
                    }
                },
            )

        self.assertEqual(result, "kj")
        self.assertEqual(
            trace,
            [
                ("aura", "base"),
                ("dave", "aura"),
                ("safe_pag", "dave"),
                ("kj", "safe_pag"),
            ],
        )
        stale_dave.assert_not_called()

    def test_stage_plan_scopes_dave_and_preserves_legacy_all_stage_signature(self):
        first_only = {
            "model_patches": {
                "aura_flow": {"shift": 3.0},
                "dave": {
                    "enabled": True,
                    "mask": "mask.npz",
                    "strength": 0.3,
                    "tau": 0.1,
                    "stage_scope": {
                        "first_pass": True,
                        "highres": False,
                        "detailer": False,
                        "upscale": False,
                    },
                },
                "safe_pag": {"enabled": False},
                "kj": {"torch_compile": {"enabled": False}},
            }
        }
        first_plan = model_preparation._aio_stage_model_patch_plan(
            first_only,
            "first_pass",
        )
        highres_plan = model_preparation._aio_stage_model_patch_plan(
            first_only,
            "highres",
        )

        self.assertEqual(first_plan.patch_ids, ("aura_flow", "dave"))
        self.assertEqual(highres_plan.patch_ids, ("aura_flow",))
        self.assertNotEqual(first_plan.signature, highres_plan.signature)

        legacy = {
            "model_patches": {
                **first_only["model_patches"],
                "dave": {
                    key: value
                    for key, value in first_only["model_patches"]["dave"].items()
                    if key != "stage_scope"
                },
            }
        }
        legacy_signatures = {
            model_preparation._aio_stage_model_patch_plan(legacy, stage_id).signature
            for stage_id in ("first_pass", "highres", "detailer", "upscale")
        }
        self.assertEqual(len(legacy_signatures), 1)
        with self.assertRaisesRegex(ValueError, "Unknown AiO sampling stage"):
            model_preparation._aio_stage_model_patch_plan(first_only, "save")

    def test_safe_pag_and_sage_scopes_are_stage_local_while_other_kj_patches_remain_run_wide(self):
        settings = {
            "model_patches": {
                "dave": {"enabled": False},
                "safe_pag": {
                    "enabled": True,
                    "stage_scope": {
                        "first_pass": True,
                        "highres": False,
                        "detailer": False,
                        "upscale": False,
                    },
                },
                "kj": {
                    "fp16_accumulation": True,
                    "sage_attention": "auto",
                    "sage_stage_scope": {
                        "first_pass": True,
                        "highres": False,
                        "detailer": False,
                        "upscale": False,
                    },
                    "torch_compile": {
                        "enabled": True,
                        "stage_scope": {
                            "first_pass": True,
                            "highres": False,
                            "detailer": False,
                            "upscale": False,
                        },
                    },
                },
            }
        }
        first_pass_patch_ids = (
            "aura_flow",
            "safe_pag",
            "kj.fp16_accumulation",
            "kj.sage_attention",
            "kj.torch_compile",
        )
        later_stage_patch_ids = (
            "aura_flow",
            "kj.fp16_accumulation",
            "kj.torch_compile",
        )

        plans = {
            stage_id: model_preparation._aio_stage_model_patch_plan(settings, stage_id)
            for stage_id in ("first_pass", "highres", "detailer", "upscale")
        }

        self.assertEqual(
            {stage_id: plan.patch_ids for stage_id, plan in plans.items()},
            {
                "first_pass": first_pass_patch_ids,
                "highres": later_stage_patch_ids,
                "detailer": later_stage_patch_ids,
                "upscale": later_stage_patch_ids,
            },
        )
        self.assertEqual(
            len({plan.signature for plan in plans.values()}),
            2,
            "Safe PAG and Sage scope must split selected and unselected variants",
        )
        self.assertEqual(
            len(
                {
                    plans[stage_id].signature
                    for stage_id in ("highres", "detailer", "upscale")
                }
            ),
            1,
            "FP16 and Torch Compile must remain run-wide",
        )
        self.assertEqual(plans["first_pass"].payload["kj"]["sage_attention"], "auto")
        self.assertEqual(plans["highres"].payload["kj"]["sage_attention"], "disabled")
        self.assertTrue(plans["highres"].payload["kj"]["fp16_accumulation"])
        self.assertTrue(plans["highres"].payload["kj"]["torch_compile"]["enabled"])
        self.assertNotIn("sage_stage_scope", plans["first_pass"].payload["kj"])

    def test_safe_pag_missing_scope_is_legacy_all_stage_and_malformed_fails_closed(self):
        legacy = {
            "model_patches": {
                "safe_pag": {"enabled": True},
            }
        }
        self.assertTrue(
            all(
                "safe_pag"
                in model_preparation._aio_stage_model_patch_plan(
                    legacy,
                    stage_id,
                ).patch_ids
                for stage_id in ("first_pass", "highres", "detailer", "upscale")
            )
        )

        malformed = {
            "model_patches": {
                "safe_pag": {"enabled": True, "stage_scope": "all"},
            }
        }
        self.assertTrue(
            all(
                "safe_pag"
                not in model_preparation._aio_stage_model_patch_plan(
                    malformed,
                    stage_id,
                ).patch_ids
                for stage_id in ("first_pass", "highres", "detailer", "upscale")
            )
        )

    def test_sage_missing_scope_is_legacy_all_stage_and_malformed_fails_closed(self):
        legacy = {
            "model_patches": {
                "kj": {"sage_attention": "auto"},
            }
        }
        self.assertTrue(
            all(
                "kj.sage_attention"
                in model_preparation._aio_stage_model_patch_plan(
                    legacy,
                    stage_id,
                ).patch_ids
                for stage_id in ("first_pass", "highres", "detailer", "upscale")
            )
        )

        malformed = {
            "model_patches": {
                "kj": {
                    "sage_attention": "auto",
                    "sage_stage_scope": "all",
                },
            }
        }
        self.assertTrue(
            all(
                "kj.sage_attention"
                not in model_preparation._aio_stage_model_patch_plan(
                    malformed,
                    stage_id,
                ).patch_ids
                for stage_id in ("first_pass", "highres", "detailer", "upscale")
            )
        )

    def test_sage_unknown_mode_and_node_contract_drift_fail_before_patch(self):
        with patch_comfy_helper(
            model_preparation,
            "_require_custom_node_class",
        ) as require_node:
            with self.assertRaisesRegex(RuntimeError, "Unsupported KJ SageAttention"):
                model_preparation._apply_aio_kj_non_compile_patches(
                    "base",
                    {"sage_attention": "future-mode"},
                )
        require_node.assert_not_called()

        class DriftedSageAttention:
            @classmethod
            def INPUT_TYPES(cls):
                return {
                    "required": {
                        "model": ("MODEL",),
                        "sage_attention": (list(model_preparation._AIO_SAGE_ATTENTION_MODES),),
                    },
                    "optional": {},
                }

            def patch(self, model, sage_attention, allow_compile):
                raise AssertionError("drifted Sage patch must not run")

        with patch_comfy_helper(
            model_preparation,
            "_require_custom_node_class",
            return_value=DriftedSageAttention,
        ):
            with self.assertRaisesRegex(RuntimeError, "contract drifted"):
                model_preparation._apply_aio_kj_non_compile_patches(
                    "base",
                    {"sage_attention": "auto"},
                )

    def test_stage_plan_moves_only_compile_before_dave_in_the_patch_chain(self):
        trace: list[tuple[str, object]] = []

        def apply_aura(model, _settings):
            trace.append(("aura", model))
            return "aura"

        def apply_kj_compile(model, _settings):
            trace.append(("compile", model))
            return "compile"

        def apply_kj_non_compile(model, _settings):
            trace.append(("kj", model))
            return "kj"

        def apply_dave(model, _settings):
            trace.append(("dave", model))
            return "dave"

        def apply_safe(model, _settings):
            trace.append(("safe", model))
            return "safe"

        settings = {
            "model_patches": {
                "aura_flow": {"shift": 3.0},
                "dave": {
                    "enabled": True,
                    "stage_scope": {"first_pass": True},
                },
                "safe_pag": {"enabled": True},
                "kj": {
                    "fp16_accumulation": True,
                    "sage_attention": "auto",
                    "torch_compile": {"enabled": True},
                },
            }
        }
        plan = model_preparation._aio_stage_model_patch_plan(
            settings,
            "first_pass",
        )
        with (
            patch.object(
                model_preparation,
                "_patch_model_sampling_aura_flow",
                side_effect=apply_aura,
            ),
            patch.object(
                model_preparation,
                "_apply_aio_kj_torch_compile_patch",
                side_effect=apply_kj_compile,
            ),
            patch.object(
                model_preparation,
                "_apply_aio_kj_non_compile_patches",
                side_effect=apply_kj_non_compile,
            ),
            patch.object(
                model_preparation,
                "_apply_aio_anima_dave_patch",
                side_effect=apply_dave,
            ),
            patch.object(
                model_preparation,
                "_apply_aio_safe_pag_patch",
                side_effect=apply_safe,
            ),
        ):
            result = model_preparation._apply_aio_stage_model_patch_plan(
                "base",
                plan,
            )

        self.assertEqual(
            plan.patch_ids,
            (
                "aura_flow",
                "kj.torch_compile",
                "dave",
                "safe_pag",
                "kj.fp16_accumulation",
                "kj.sage_attention",
            ),
        )
        self.assertEqual(result, "kj")
        self.assertEqual(
            trace,
            [
                ("aura", "base"),
                ("compile", "aura"),
                ("dave", "compile"),
                ("safe", "dave"),
                ("kj", "safe"),
            ],
        )

    def test_dave_disabled_stage_does_not_call_dave_adapter(self):
        settings = {
            "model_patches": {
                "dave": {
                    "enabled": True,
                    "stage_scope": {"highres": False},
                },
            }
        }
        plan = model_preparation._aio_stage_model_patch_plan(settings, "highres")
        with (
            patch.object(
                model_preparation,
                "_patch_model_sampling_aura_flow",
                return_value="aura",
            ),
            patch.object(
                model_preparation,
                "_apply_aio_anima_dave_patch",
            ) as apply_dave,
            patch.object(
                model_preparation,
                "_apply_aio_kj_model_patches",
                side_effect=lambda model, _settings: model,
            ),
        ):
            self.assertEqual(
                model_preparation._apply_aio_stage_model_patch_plan("base", plan),
                "aura",
            )
        apply_dave.assert_not_called()

    def test_safe_pag_disabled_stage_does_not_call_safe_pag_adapter(self):
        settings = {
            "model_patches": {
                "safe_pag": {
                    "enabled": True,
                    "stage_scope": {"highres": False},
                },
            }
        }
        plan = model_preparation._aio_stage_model_patch_plan(settings, "highres")
        with (
            patch.object(
                model_preparation,
                "_patch_model_sampling_aura_flow",
                return_value="aura",
            ),
            patch.object(
                model_preparation,
                "_apply_aio_safe_pag_patch",
            ) as apply_safe_pag,
            patch.object(
                model_preparation,
                "_apply_aio_kj_model_patches",
                side_effect=lambda model, _settings: model,
            ),
        ):
            self.assertEqual(
                model_preparation._apply_aio_stage_model_patch_plan("base", plan),
                "aura",
            )
        apply_safe_pag.assert_not_called()

    def test_sage_disabled_stage_skips_lookup_but_preserves_fp16_and_compile(self):
        calls: list[str] = []

        class TorchSettings:
            def patch(self, model, enabled):
                calls.append("ModelPatchTorchSettings")
                return (f"{model}>fp16",)

        class TorchCompile:
            RETURN_TYPES = ("MODEL",)
            FUNCTION = "patch"

            @classmethod
            def INPUT_TYPES(cls):
                return {"required": {name: ("CONTROL",) for name in (
                    "model", "backend", "fullgraph", "mode", "dynamic", "dynamo_cache_size_limit",
                    "compile_transformer_blocks_only", "debug_compile_keys",
                )}, "optional": {"disable_dynamic_vram": ("BOOLEAN",)}}

            def patch(self, model, backend, fullgraph, mode, dynamic, dynamo_cache_size_limit,
                      compile_transformer_blocks_only, debug_compile_keys, disable_dynamic_vram=False):
                calls.append("TorchCompileModelAdvanced")
                return (f"{model}>compile",)

        def require_node(node_id, *_args):
            if node_id == "PathchSageAttentionKJ":
                raise AssertionError("unselected Sage stage must not perform lookup")
            return {
                "ModelPatchTorchSettings": TorchSettings,
                "TorchCompileModelAdvanced": TorchCompile,
            }[node_id]

        settings = {
            "model_patches": {
                "kj": {
                    "fp16_accumulation": True,
                    "sage_attention": "auto",
                    "sage_allow_compile": True,
                    "sage_stage_scope": {
                        "first_pass": True,
                        "highres": False,
                        "detailer": False,
                        "upscale": False,
                    },
                    "torch_compile": {"enabled": True},
                },
            }
        }
        plan = model_preparation._aio_stage_model_patch_plan(settings, "highres")
        with (
            patch.object(
                model_preparation,
                "_patch_model_sampling_aura_flow",
                side_effect=lambda model, _settings: model,
            ),
            patch_comfy_helper(
                model_preparation,
                "_require_custom_node_class",
                side_effect=require_node,
            ),
        ):
            result = model_preparation._apply_aio_stage_model_patch_plan(
                "base",
                plan,
            )

        self.assertEqual(result, "base>fp16>compile")
        self.assertEqual(
            calls,
            ["ModelPatchTorchSettings", "TorchCompileModelAdvanced"],
        )
        self.assertEqual(
            plan.patch_ids,
            ("aura_flow", "kj.fp16_accumulation", "kj.torch_compile"),
        )

    def test_kj_patch_chain_preserves_fp16_sage_compile_order_and_arguments(self):
        calls: list[tuple[object, ...]] = []

        class TorchSettings:
            def patch(self, *args):
                calls.append(("fp16", *args))
                return ("fp16",)

        class SageAttention:
            @classmethod
            def INPUT_TYPES(cls):
                return {
                    "required": {
                        "model": ("MODEL",),
                        "sage_attention": (list(model_preparation._AIO_SAGE_ATTENTION_MODES),),
                    },
                    "optional": {"allow_compile": ("BOOLEAN",)},
                }

            def patch(self, model, sage_attention, allow_compile):
                calls.append(("sage", model, sage_attention, allow_compile))
                return ("sage",)

        class TorchCompile:
            RETURN_TYPES = ("MODEL",)
            FUNCTION = "patch"

            @classmethod
            def INPUT_TYPES(cls):
                return {"required": {name: ("CONTROL",) for name in (
                    "model", "backend", "fullgraph", "mode", "dynamic", "dynamo_cache_size_limit",
                    "compile_transformer_blocks_only", "debug_compile_keys",
                )}, "optional": {"disable_dynamic_vram": ("BOOLEAN",)}}

            def patch(self, model, backend, fullgraph, mode, dynamic, dynamo_cache_size_limit,
                      compile_transformer_blocks_only, debug_compile_keys, disable_dynamic_vram=False):
                calls.append(("compile", model, backend, fullgraph, mode, dynamic, dynamo_cache_size_limit,
                              compile_transformer_blocks_only, debug_compile_keys, disable_dynamic_vram))
                return ("compile",)

        classes = {
            "ModelPatchTorchSettings": TorchSettings,
            "PathchSageAttentionKJ": SageAttention,
            "TorchCompileModelAdvanced": TorchCompile,
        }
        with patch_comfy_helper(
            model_preparation,
            "_require_custom_node_class",
            side_effect=lambda node_id: classes[node_id],
        ):
            result = model_preparation._apply_aio_kj_model_patches(
                "base",
                {
                    "fp16_accumulation": True,
                    "sage_attention": "auto",
                    "sage_allow_compile": True,
                    "torch_compile": {
                        "enabled": True,
                        "backend": "inductor",
                        "fullgraph": True,
                        "mode": "reduce-overhead",
                        "dynamic": "false",
                        "dynamo_cache_size_limit": 32,
                        "compile_transformer_blocks_only": False,
                        "debug_compile_keys": True,
                        "disable_dynamic_vram": True,
                    },
                },
            )

        self.assertEqual(result, "compile")
        self.assertEqual(calls[0], ("fp16", "base", True))
        self.assertEqual(calls[1], ("sage", "fp16", "auto", True))
        self.assertEqual(
            calls[2],
            (
                "compile",
                "sage",
                "inductor",
                True,
                "reduce-overhead",
                "false",
                32,
                False,
                True,
                True,
            ),
        )

    def test_ephemeral_cleanup_preserves_identity_detach_and_unload_fallback(self):
        class DetachableModel:
            def __init__(self, *, fail: bool = False):
                self.fail = fail
                self.calls: list[bool] = []

            def detach(self, *, unpatch_all: bool):
                self.calls.append(unpatch_all)
                if self.fail:
                    raise RuntimeError("detach failed")

        base_model = object()
        detachable = DetachableModel()
        failing = DetachableModel(fail=True)
        unload = Mock()
        comfy = types.ModuleType("comfy")
        comfy.__path__ = []
        model_management = types.ModuleType("comfy.model_management")
        model_management.unload_model_and_clones = unload
        comfy.model_management = model_management

        with (
            patch.dict(
                sys.modules,
                {"comfy": comfy, "comfy.model_management": model_management},
            ),
            patch.object(model_preparation.logger, "debug") as debug,
        ):
            model_preparation._cleanup_aio_ephemeral_model(None, base_model)
            model_preparation._cleanup_aio_ephemeral_model(base_model, base_model)
            model_preparation._cleanup_aio_ephemeral_model(detachable, base_model)
            model_preparation._cleanup_aio_ephemeral_model(failing, base_model)

        self.assertEqual(detachable.calls, [False])
        self.assertEqual(failing.calls, [False])
        unload.assert_called_once_with(failing, unload_additional_models=True)
        debug.assert_called_once()
        self.assertIn("failed to detach ephemeral AiO model clone", debug.call_args.args[0])

    def test_ephemeral_cleanup_swallows_unload_failure_after_debug_logging(self):
        model = object()
        unload = Mock(side_effect=RuntimeError("unload failed"))
        comfy = types.ModuleType("comfy")
        comfy.__path__ = []
        model_management = types.ModuleType("comfy.model_management")
        model_management.unload_model_and_clones = unload
        comfy.model_management = model_management
        with (
            patch.dict(
                sys.modules,
                {"comfy": comfy, "comfy.model_management": model_management},
            ),
            patch.object(model_preparation.logger, "debug") as debug,
        ):
            model_preparation._cleanup_aio_ephemeral_model(model)

        debug.assert_called_once()
        self.assertIn("failed to unload ephemeral AiO model clone", debug.call_args.args[0])

    def test_spectrum_aggregate_uses_canonical_subcalls_in_order(self):
        trace: list[tuple[str, object]] = []
        replacement_forecast = Mock(
            side_effect=lambda model, _settings: trace.append(("forecast", model))
            or "forecast"
        )

        def apply_correction(model, _clip, _positive, _settings):
            trace.append(("correction", model))
            model_preparation._apply_aio_spectrum_forecast_patch_for_comfy_sampler = (
                replacement_forecast
            )
            return "corrected"

        stale_forecast = Mock(return_value="stale")
        with (
            patch.object(
                model_preparation,
                "_apply_aio_spectrum_correction_patch_for_comfy_sampler",
                side_effect=apply_correction,
            ),
            patch.object(
                model_preparation,
                "_apply_aio_spectrum_forecast_patch_for_comfy_sampler",
                stale_forecast,
            ),
        ):
            result = (
                model_preparation._apply_aio_spectrum_model_patches_for_comfy_sampler(
                    "base", "clip", "positive", {}
                )
            )

        self.assertEqual(result, "forecast")
        self.assertEqual(trace, [("correction", "base"), ("forecast", "corrected")])
        stale_forecast.assert_not_called()

    def test_disabled_spectrum_variants_preserve_model_identity(self):
        model = object()
        with (
            patch_comfy_helper(
                model_preparation,
                "_require_custom_node_class",
            ) as require_correction,
            patch_comfy_helper(
                model_preparation,
                "_require_any_custom_node_class",
            ) as require_forecast,
        ):
            self.assertIs(
                model_preparation._apply_aio_spectrum_correction_patch_for_comfy_sampler(
                    model, "clip", "positive", {"dit_corrections": []}
                ),
                model,
            )
            self.assertIs(
                model_preparation._apply_aio_spectrum_forecast_patch_for_comfy_sampler(
                    model, {"spectrum": {"enabled": False}}
                ),
                model,
            )

        require_correction.assert_not_called()
        require_forecast.assert_not_called()


if __name__ == "__main__":
    unittest.main()
