import json
import os
import sys
import tempfile
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from easyuse_anima.lora import metadata as lora_metadata
from easyuse_anima.lora.metadata import (
    _lora_combo_values,
    _lora_manager_trigger_words_from_metadata,
)
from easyuse_anima.nodes import lora_nodes
from easyuse_anima.nodes.lora_nodes import EasyUseAnimaLoraPreset


def unwrap_result(response):
    return response["result"]


def unwrap_ui(response):
    return response["ui"]["lora_preset_profile"][0]


class LoraPresetTests(unittest.TestCase):
    def test_trigger_toggle_preserves_stack_style_and_legacy_defaults(self):
        rows = [
            {"name": "legacy.safetensors", "strength": 0.7},
            {"name": "silent.safetensors", "strength": 0.5, "use_trigger_words": False},
            {"name": "disabled.safetensors", "on": False},
        ]
        with (
            patch.object(lora_nodes, "_lora_trigger_words", side_effect=lambda name, path=None: [name + "_word"]),
            patch.object(lora_nodes, "_lora_model_path", side_effect=lambda name: name),
        ):
            result = unwrap_result(EasyUseAnimaLoraPreset().build(
                style_prompt="style", profile_index=1, profile_count=1,
                loras=json.dumps(rows), lora_stack=[("upstream.safetensors", 1, 1)],
            ))
        self.assertEqual(result[0], "style")
        self.assertEqual(len(result[1]), 3)
        self.assertEqual(result[2], "upstream.safetensors_word, legacy.safetensors_word")
        self.assertIn("silent:0.5", result[3])

    def test_all_triggers_off_keeps_lora_and_outputs_empty_string(self):
        with (
            patch.object(lora_nodes, "_lora_trigger_words", return_value=["word"]) as lookup,
            patch.object(lora_nodes, "_lora_model_path", return_value="foo.safetensors"),
        ):
            result = unwrap_result(EasyUseAnimaLoraPreset().build(
                style_prompt="", profile_index=1,
                profile_data=json.dumps({"1": {"loras": [
                    {"name": "foo.safetensors", "use_trigger_words": False},
                ]}}),
            ))
        self.assertEqual(result[1], [("foo.safetensors", 1.0, 1.0)])
        self.assertEqual(result[2], "")
        lookup.assert_not_called()

    def test_lora_combo_values_always_include_none_first(self):
        folder_paths = SimpleNamespace(
            get_filename_list=lambda _category: [
                "style/foo.safetensors",
                "None",
                "style/bar.safetensors",
            ]
        )

        with patch.dict(sys.modules, {"folder_paths": folder_paths}):
            values = _lora_combo_values()

        self.assertEqual(values[0], "None")
        self.assertEqual(values.count("None"), 1)
        self.assertIn("style/foo.safetensors", values)
        self.assertIn("style/bar.safetensors", values)

    def test_build_wraps_profile_index_and_outputs_enabled_loras(self):
        profile_data = {
            "1": {"name": "One", "style_prompt": "style one", "loras": []},
            "2": {
                "name": "Two",
                "style_prompt": "@artist",
                "loras": [
                    {"name": "style/foo.safetensors", "on": True, "strength": 0.75},
                    {"name": "style/off.safetensors", "on": False, "strength": 1.0},
                ],
            },
        }

        with (
            patch.object(lora_nodes, "_lora_trigger_words", lambda name, path: [f"{name}_trigger"]),
            patch.object(lora_nodes, "_apply_lora_syntax_format", lambda name: name.replace(".safetensors", "")),
        ):
            response = EasyUseAnimaLoraPreset().build(
                style_prompt="fallback",
                profile_index=4,
                profile_count=2,
                lora_name="None",
                loras="[]",
                profile_data=json.dumps(profile_data),
            )

        result = unwrap_result(response)
        self.assertEqual(result[0], "@artist")
        self.assertEqual(result[1], [(os.path.join("style", "foo.safetensors"), 0.75, 0.75)])
        self.assertEqual(result[2], "style/foo.safetensors_trigger")
        self.assertEqual(result[3], "<lora:style/foo:0.75>")
        self.assertEqual(result[4], 2)
        self.assertEqual(unwrap_ui(response)["profile_index"], 2)

    def test_build_accepts_active_and_clip_strength_aliases(self):
        loras = [
            {"name": "foo.safetensors", "active": True, "strength": 1.0, "clipStrength": 0.5},
        ]

        with (
            patch.object(lora_nodes, "_lora_trigger_words", return_value=[]),
            patch.object(lora_nodes, "_apply_lora_syntax_format", lambda name: "foo"),
        ):
            response = EasyUseAnimaLoraPreset().build(
                style_prompt="style",
                profile_index=1,
                profile_count=1,
                lora_name="None",
                loras=json.dumps(loras),
                profile_data="{}",
            )

        result = unwrap_result(response)
        self.assertEqual(result[1], [("foo.safetensors", 1.0, 0.5)])
        self.assertEqual(result[3], "<lora:foo:1:0.5>")

    def test_build_accepts_dict_profile_and_wrapped_lora_value(self):
        profile_data = {
            "1": {"style_prompt": "dict style"},
        }
        wrapped_loras = {
            "__value__": [
                {"name": "foo.safetensors", "on": True, "strength": 0.25},
            ],
        }

        with (
            patch.object(lora_nodes, "_lora_trigger_words", return_value=[]),
            patch.object(lora_nodes, "_lora_model_path", return_value="foo.safetensors"),
        ):
            response = EasyUseAnimaLoraPreset().build(
                style_prompt="fallback",
                profile_index=1,
                profile_count=1,
                loras=wrapped_loras,
                profile_data=profile_data,
            )

        result = unwrap_result(response)
        self.assertEqual(result[0], "dict style")
        self.assertEqual(result[1], [("foo.safetensors", 0.25, 0.25)])

    def test_build_merges_existing_stack_and_preserves_trigger_order(self):
        loras = [
            {"name": "new.safetensors", "on": True, "strength": 0.5},
            {"name": "new.safetensors", "on": True, "strength": 0.5},
        ]

        def triggers(name, path=None):
            if name == "folder/existing.safetensors":
                return ["@existing"]
            return ["@new"]

        with (
            patch.object(lora_nodes, "_lora_trigger_words", side_effect=triggers),
            patch.object(lora_nodes, "_lora_model_path", return_value="new.safetensors"),
        ):
            response = EasyUseAnimaLoraPreset().build(
                style_prompt="style",
                profile_index=1,
                loras=json.dumps(loras),
                profile_data="{}",
                lora_stack=[("folder/existing.safetensors", 0.8, 0.7)],
            )

        result = unwrap_result(response)
        self.assertEqual(
            result[1],
            [("folder/existing.safetensors", 0.8, 0.7), ("new.safetensors", 0.5, 0.5)],
        )
        self.assertEqual(result[2], "@existing, @new")
        self.assertEqual(result[3], "<lora:new:0.5>")

    def test_metadata_trigger_word_dedupe_is_case_insensitive_and_ordered(self):
        metadata = {
            "trainedWords": ["@First", "@second", "@FIRST"],
            "civitai": {"activation_text": "@third, @Second"},
        }

        self.assertEqual(
            _lora_manager_trigger_words_from_metadata(metadata),
            ["@First", "@second", "@third"],
        )

    def test_chained_stack_reads_subdirectory_metadata_without_basename_collisions(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            def write_lora(relative_name, trigger):
                lora_path = os.path.join(temp_dir, relative_name)
                os.makedirs(os.path.dirname(lora_path), exist_ok=True)
                with open(lora_path, "wb"):
                    pass
                metadata_path = os.path.splitext(lora_path)[0] + ".metadata.json"
                with open(metadata_path, "w", encoding="utf-8") as handle:
                    json.dump({"trainedWords": [trigger]}, handle)

            resolved = []

            def get_full_path(_category, name):
                resolved.append(name.replace("\\", "/"))
                path = os.path.join(temp_dir, name.replace("\\", os.sep).replace("/", os.sep))
                return path if os.path.isfile(path) else None

            write_lora("style/foo.safetensors", "@style")
            write_lora("other/foo.safetensors", "@other")
            folder_paths = SimpleNamespace(
                get_full_path=get_full_path,
                get_folder_paths=lambda _category: [temp_dir],
            )
            with patch.dict(sys.modules, {"folder_paths": folder_paths, "py.utils.utils": None}):
                direct = unwrap_result(EasyUseAnimaLoraPreset().build(
                    style_prompt="",
                    profile_index=1,
                    loras=json.dumps([
                        {"name": "style/foo.safetensors", "strength": 0.8, "strengthTwo": 0.7},
                        {"name": "other/foo.safetensors", "strength": 0.4, "strengthTwo": 0.3},
                    ]),
                ))
                self.assertEqual(direct[2], "@style, @other")
                self.assertEqual(resolved, ["style/foo.safetensors", "other/foo.safetensors"])
                short_name = unwrap_result(EasyUseAnimaLoraPreset().build(
                    style_prompt="", profile_index=1, lora_stack=[("style/foo", 0.8, 0.7)],
                ))
                self.assertEqual(short_name[2], "@style")
                for root_collision in (False, True):
                    with self.subTest(root_collision=root_collision):
                        if root_collision:
                            write_lora("foo.safetensors", "@root")
                        chained = unwrap_result(EasyUseAnimaLoraPreset().build(
                            style_prompt="",
                            profile_index=1,
                            lora_stack=direct[1],
                        ))
                        self.assertEqual(chained[1], direct[1])
                        self.assertEqual(chained[2], "@style, @other")

    def test_metadata_trigger_word_keys_follow_root_patch_and_restore_defaults(self):
        metadata = {
            "custom_words": "@custom",
            "trainedWords": "@default",
        }

        with patch.object(lora_metadata, "_TRIGGER_WORD_KEYS", ("custom_words",)):
            self.assertEqual(
                _lora_manager_trigger_words_from_metadata(metadata),
                ["@custom"],
            )

        self.assertEqual(
            _lora_manager_trigger_words_from_metadata(metadata),
            ["@default"],
        )

    def test_is_changed_is_stable_across_keyword_order(self):
        first = EasyUseAnimaLoraPreset.IS_CHANGED(profile_index=1, style_prompt="style")
        second = EasyUseAnimaLoraPreset.IS_CHANGED(style_prompt="style", profile_index=1)

        self.assertEqual(first, second)

    def test_build_outputs_relative_lora_stack_paths_for_absolute_inputs(self):
        loras_root = os.path.join("D:\\", "ComfyUI", "ComfyUI_main", "models", "loras")
        absolute_lora = os.path.join(loras_root, "style", "foo.safetensors")
        loras = [
            {"name": absolute_lora, "on": True, "strength": 0.8},
        ]

        with (
            patch.object(lora_nodes, "_lora_trigger_words", return_value=[]),
            patch.object(lora_nodes, "_apply_lora_syntax_format", lambda name: "foo"),
        ):
            response = EasyUseAnimaLoraPreset().build(
                style_prompt="style",
                profile_index=1,
                profile_count=1,
                lora_name="None",
                loras=json.dumps(loras),
                profile_data="{}",
            )

        result = unwrap_result(response)
        self.assertEqual(result[1], [(os.path.join("style", "foo.safetensors"), 0.8, 0.8)])

    def test_build_accepts_missing_internal_profile_count(self):
        response = EasyUseAnimaLoraPreset().build(
            style_prompt="style",
            profile_index=1,
            profile_count=None,
            lora_name="None",
            loras="[]",
            profile_data="{}",
        )

        result = unwrap_result(response)
        self.assertEqual(result[0], "style")
        self.assertEqual(result[4], 1)
        self.assertEqual(unwrap_ui(response)["profile_index"], 1)

    def test_build_ignores_legacy_hidden_lora_name_widget(self):
        response = EasyUseAnimaLoraPreset().build(
            style_prompt="style",
            profile_index=1,
            profile_count=1,
            lora_name="ANIMA_merge\\anima_SN0VA_Mix_BASE.safetensors",
            loras="[]",
            profile_data=json.dumps({"1": {"style_prompt": "style", "loras": []}}),
        )

        result = unwrap_result(response)
        self.assertEqual(result[1], [])
        self.assertEqual(result[2], "")
        self.assertEqual(result[3], "")

    def test_build_reports_missing_profile_lora_names(self):
        loras = [
            {"name": "style/missing_lora.safetensors", "on": True, "strength": 1.0, "use_trigger_words": False},
            {"name": "style/disabled_missing.safetensors", "on": False, "strength": 1.0},
            {
                "name": "D:/ComfyUI/ComfyUI_main/models/loras/style/missing_abs.safetensors",
                "on": True,
                "strength": 0.5,
            },
        ]

        with patch.object(lora_nodes, "_lora_model_path", return_value=None):
            with self.assertLogs("ComfyUI-EasyUseAnima", level="ERROR") as logs:
                with self.assertRaises(RuntimeError) as raised:
                    EasyUseAnimaLoraPreset().build(
                        style_prompt="style",
                        profile_index=1,
                        profile_count=1,
                        lora_name="None",
                        loras=json.dumps(loras),
                        profile_data="{}",
                    )

        message = str(raised.exception)
        self.assertIn("LoRA Preset profile 1", message)
        self.assertIn("missing_lora.safetensors", message)
        self.assertIn("missing_abs.safetensors", message)
        self.assertIn("input: D:/ComfyUI/ComfyUI_main/models/loras/style/missing_abs.safetensors", message)
        self.assertNotIn("disabled_missing.safetensors", message)
        self.assertIn("missing_abs.safetensors", "\n".join(logs.output))

    def test_build_corrects_style_prompt_output(self):
        with patch.object(lora_nodes, "_correct_style_prompt", lambda prompt: f"corrected: {prompt}"):
            response = EasyUseAnimaLoraPreset().build(
                style_prompt="@artist, style",
                profile_index=1,
                profile_count=1,
                lora_name="None",
                loras="[]",
                profile_data="{}",
            )

        result = unwrap_result(response)
        self.assertEqual(result[0], "corrected: @artist, style")

    def test_build_reads_lora_manager_metadata_trigger_words(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            lora_path = os.path.join(temp_dir, "foo.safetensors")
            metadata_path = os.path.join(temp_dir, "foo.metadata.json")
            with open(metadata_path, "w", encoding="utf-8") as handle:
                json.dump({"civitai": {"trainedWords": ["@foo", "@bar"]}}, handle)

            loras = [{"name": "style/foo.safetensors", "on": True, "strength": 1.0}]
            with (
                patch.object(lora_nodes, "_lora_model_path", return_value=lora_path),
                patch.object(lora_nodes, "_apply_lora_syntax_format", lambda name: "foo"),
            ):
                response = EasyUseAnimaLoraPreset().build(
                    style_prompt="style",
                    profile_index=1,
                    profile_count=1,
                    lora_name="None",
                    loras=json.dumps(loras),
                    profile_data="{}",
                )

        result = unwrap_result(response)
        self.assertEqual(result[2], "@foo, @bar")


if __name__ == "__main__":
    unittest.main()
