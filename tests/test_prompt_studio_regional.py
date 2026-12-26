from __future__ import annotations

import json
import unittest
from typing import get_type_hints
from unittest.mock import patch

from easyuse_anima.nodes import regional_nodes
from easyuse_anima.prompt import regional as regional_service
from easyuse_anima.prompt import regional_builder
from easyuse_anima.prompt.contracts import PromptField, RegionalField
from easyuse_anima.seed.compatibility import WILDCARD_RESERVED_NEXT_SEED_INPUT
from tests.comfy_host_fakes import patch_comfy_helper
from easyuse_anima.nodes.regional_nodes import (
    EasyUseAnimaRegionalConditioning,
    EasyUseAnimaPromptStudioRegional,
)


class PromptStudioRegionalTests(unittest.TestCase):
    def test_regional_field_contract_preserves_normalized_and_default_shapes(self):
        shared_keys = {"id", "pane", "type", "label", "text", "height", "enabled"}
        self.assertEqual(PromptField.__required_keys__, frozenset(shared_keys))
        self.assertEqual(
            RegionalField.__required_keys__,
            frozenset({*shared_keys, "mask_ids"}),
        )
        self.assertEqual(
            RegionalField.__optional_keys__,
            frozenset({"pin", "collapsed"}),
        )
        self.assertEqual(
            get_type_hints(regional_service._normalize_regional_fields)["return"],
            list[RegionalField],
        )
        self.assertEqual(
            get_type_hints(regional_service._build_regional_outputs)["fields"],
            list[RegionalField],
        )

        normalized = regional_service._normalize_regional_fields([
            {
                "id": "masked_general",
                "pane": "positive",
                "type": "general",
                "label": "Masked prompt",
                "text": "red dress",
                "height": 120,
                "enabled": True,
                "pin": False,
                "collapsed": True,
                "mask_ids": [1],
                "future_key": "ignored",
            }
        ])
        self.assertEqual(
            list(normalized[0]),
            [
                "id",
                "pane",
                "type",
                "label",
                "text",
                "height",
                "enabled",
                "pin",
                "collapsed",
                "mask_ids",
            ],
        )

        fallback = regional_service._normalize_regional_fields([None])
        self.assertNotIn("collapsed", fallback[0])
        self.assertNotIn("pin", fallback[0])
        self.assertIn("mask_ids", fallback[0])

    def test_regional_exports_are_canonical_identities(self):
        self.assertIs(
            EasyUseAnimaPromptStudioRegional,
            regional_nodes.EasyUseAnimaPromptStudioRegional,
        )
        self.assertIs(
            EasyUseAnimaRegionalConditioning,
            regional_nodes.EasyUseAnimaRegionalConditioning,
        )
        self.assertEqual(
            regional_service._normalize_regional_fields.__module__,
            regional_service.__name__,
        )
        self.assertIs(
            regional_service._build_regional_outputs,
            regional_builder._build_regional_outputs,
        )

    def test_defaults_return_global_prompts_and_regional_payload(self):
        result = EasyUseAnimaPromptStudioRegional().build(
            "",
            "",
            resolution_bucket="Custom",
            resolution_size="",
            resolution_custom_width=896,
            resolution_custom_height=1152,
        )

        self.assertIn("masterpiece", result["result"][0])
        self.assertEqual(result["result"][1], "")
        self.assertEqual(result["result"][2], 896)
        self.assertEqual(result["result"][3], 1152)

        regional_data = result["result"][4]
        self.assertEqual(regional_data["canvas"]["width"], 896)
        self.assertEqual(regional_data["canvas"]["height"], 1152)
        self.assertEqual(regional_data["mask_authoring"]["storage_space"], "normalized_canvas")
        self.assertEqual(regional_data["masks"], [])
        self.assertFalse(regional_data["regional_enabled"])
        self.assertIn("global_prompt", regional_data)
        self.assertIn("model_patch_data", regional_data)

    def test_mask_scoped_positive_field_stays_out_of_global_positive_prompt(self):
        fields = [
            {
                "id": "global_quality",
                "pane": "positive",
                "type": "quality",
                "label": "Quality",
                "text": "masterpiece",
                "enabled": True,
            },
            {
                "id": "masked_general",
                "pane": "positive",
                "type": "general",
                "label": "Masked prompt",
                "text": "red dress",
                "enabled": True,
                "mask_ids": [1],
            },
            {
                "id": "negative_general",
                "pane": "negative",
                "type": "general",
                "label": "Negative",
                "text": "bad hands",
                "enabled": True,
            },
        ]
        config = {
            "next_mask_id": 2,
            "masks": [
                {
                    "mask_id": 1,
                    "label": "Mask 1",
                    "name": "face",
                    "color": "#22c55e",
                    "enabled": True,
                    "geometry": {"type": "rect", "x": 0.1, "y": 0.2, "width": 0.3, "height": 0.4},
                }
            ],
        }

        result = EasyUseAnimaPromptStudioRegional().build(
            json.dumps(fields),
            json.dumps(config),
        )

        self.assertEqual(result["result"][0], "masterpiece, red dress")
        self.assertEqual(result["result"][1], "bad hands")

        regional_data = result["result"][4]
        self.assertEqual(regional_data["global_prompt"], "masterpiece")
        self.assertNotIn("red dress", regional_data["global_prompt"])
        self.assertEqual(regional_data["negative_prompt"], "bad hands")
        self.assertTrue(regional_data["regional_enabled"])
        self.assertEqual(regional_data["mask_prompts"][0]["field_id"], "masked_general")
        self.assertEqual(regional_data["mask_prompts"][0]["prompt"], "red dress")
        self.assertEqual(regional_data["mask_prompts"][0]["valid_mask_ids"], [1])

        model_patch_data = regional_data["model_patch_data"]
        self.assertTrue(model_patch_data["regional_attention"]["enabled"])
        self.assertEqual(model_patch_data["regional_attention"]["assignments"][0]["mask_ids"], [1])

    def test_all_selected_masks_survive_save_and_affect_the_change_key(self):
        node = EasyUseAnimaPromptStudioRegional()
        config = json.dumps({"masks": [
            {"mask_id": 1}, {"mask_id": 2}, {"mask_id": 3, "enabled": False},
        ]})

        def fields(ids):
            return json.dumps([{"id": "red", "pane": "positive", "type": "general",
                                "text": "red dress", "mask_ids": ids}])

        self.assertNotEqual(node.IS_CHANGED(fields([1]), config), node.IS_CHANGED(fields([1, 2]), config))
        self.assertEqual(node.IS_CHANGED(fields([1, 2]), config), node.IS_CHANGED(fields("1, 2"), config))
        result = node.build(fields([2, 3, 1, 2, 8]), config)
        saved = result["ui"]["prompt_studio_regional"][0]["regional_fields"]
        self.assertEqual(json.loads(saved)[0]["mask_ids"], [2, 3, 1, 8])
        reopened = node.build(saved, config)["result"][4]
        self.assertEqual(reopened["assignments"], [{
            "field_id": "red", "mask_ids": [2, 3, 1, 8],
            "valid_mask_ids": [2, 1], "missing_mask_ids": [3, 8],
        }])
        self.assertEqual(reopened["mask_prompts"][0]["valid_mask_ids"], [2, 1])

    def test_build_mirrors_regional_state_into_workflow_metadata(self):
        fields = [
            {
                "id": "masked_general",
                "pane": "positive",
                "type": "general",
                "label": "Masked prompt",
                "text": "blue eyes",
                "enabled": True,
                "mask_ids": [1],
            }
        ]
        config = {
            "next_mask_id": 2,
            "masks": [
                {
                    "mask_id": 1,
                    "label": "Mask 1",
                    "name": "eyes",
                    "color": "#3b82f6",
                    "enabled": True,
                    "geometry": {"type": "rect", "x": 0.25, "y": 0.25, "width": 0.25, "height": 0.25},
                }
            ],
        }
        workflow_prompt = {"42": {"inputs": {}}}
        extra_pnginfo = {
            "workflow": {
                "nodes": [
                    {
                        "id": 42,
                        "type": "EasyUseAnimaPromptStudioRegional",
                        "widgets_values": [],
                        "properties": {},
                    }
                ]
            }
        }

        result = EasyUseAnimaPromptStudioRegional().build(
            json.dumps(fields),
            json.dumps(config),
            workflow_prompt=workflow_prompt,
            extra_pnginfo=extra_pnginfo,
            unique_id=42,
        )

        payload = result["ui"]["prompt_studio_regional"][0]
        workflow_node = extra_pnginfo["workflow"]["nodes"][0]
        self.assertEqual(workflow_prompt["42"]["inputs"]["regional_fields"], payload["regional_fields"])
        self.assertEqual(workflow_prompt["42"]["inputs"]["regional_config"], payload["regional_config"])
        self.assertEqual(workflow_node["widgets_values"][0], payload["regional_fields"])
        self.assertEqual(workflow_node["widgets_values"][1], payload["regional_config"])
        self.assertEqual(
            workflow_node["properties"][regional_service.REGIONAL_FIELDS_WORKFLOW_PROPERTY],
            payload["regional_fields"],
        )
        self.assertEqual(
            workflow_node["properties"][regional_service.REGIONAL_CONFIG_WORKFLOW_PROPERTY],
            payload["regional_config"],
        )

    def test_regional_conditioning_encodes_global_negative_and_masked_positive(self):
        try:
            import torch  # noqa: F401
        except ImportError:
            self.skipTest("torch is required for regional mask generation")

        payload = {
            "canvas": {"width": 64, "height": 48},
            "global_prompt": "masterpiece",
            "negative_prompt": "bad hands",
            "regional_enabled": True,
            "masks": [
                {
                    "mask_id": 1,
                    "label": "Mask 1",
                    "enabled": True,
                    "geometry": {"type": "rect", "x": 0.25, "y": 0.25, "width": 0.5, "height": 0.5},
                }
            ],
            "mask_prompts": [
                {
                    "field_id": "masked_general",
                    "prompt": "red dress",
                    "valid_mask_ids": [1],
                }
            ],
        }
        with patch_comfy_helper(
            regional_nodes,
            "_encode_with_comfy_clip",
            lambda clip, text: [[f"cond:{text}", {"encoded_text": text}]],
        ):
            positive, negative = EasyUseAnimaRegionalConditioning().encode(
                payload,
                clip=object(),
                mask_strength=0.75,
                set_cond_area="mask bounds",
            )

        self.assertEqual(positive[0][1]["encoded_text"], "masterpiece")
        self.assertEqual(positive[1][1]["encoded_text"], "red dress")
        self.assertEqual(tuple(positive[1][1]["mask"].shape), (1, 48, 64))
        self.assertEqual(positive[1][1]["mask_strength"], 0.75)
        self.assertFalse(positive[1][1]["set_area_to_bounds"])
        self.assertEqual(positive[1][1]["area"], (3, 4, 2, 2))
        self.assertEqual(negative[0][1]["encoded_text"], "bad hands")

    def test_conditioning_unions_masks_and_skips_fields_without_active_regions(self):
        try:
            import torch
        except ImportError:
            self.skipTest("torch is required for regional mask generation")

        masks = [
            {"mask_id": 1, "geometry": {"x": 0, "y": 0, "width": 0.25, "height": 1}},
            {"mask_id": 2, "geometry": {"type": "ellipse", "x": 0.75, "y": 0, "width": 0.25, "height": 1}},
            {"mask_id": 3, "enabled": False},
        ]
        fields = [
            {"id": "both", "pane": "positive", "type": "general", "text": "sun", "mask_ids": [1, 2]},
            {"id": "off", "pane": "positive", "type": "general", "text": "moon", "mask_ids": [3, 9]},
        ]
        data = EasyUseAnimaPromptStudioRegional().build(
            json.dumps(fields), json.dumps({"masks": masks}),
            resolution_bucket="Custom", resolution_custom_width=64, resolution_custom_height=32,
        )["result"][4]
        with patch_comfy_helper(regional_nodes, "_encode_with_comfy_clip", lambda clip, text: [[text, {}]]):
            positive, _ = EasyUseAnimaRegionalConditioning().encode(data, object(), 1.0, "mask bounds")
        self.assertEqual([item[0] for item in positive], ["", "sun"])
        metadata = positive[1][1]
        self.assertEqual(metadata["easyuse_anima_region"]["mask_ids"], [1, 2])
        self.assertEqual(metadata["area"], (4, 8, 0, 0))
        mask = metadata["mask"]
        self.assertEqual(mask.dtype, torch.float32)
        self.assertEqual(mask[0, 16, [0, 32, 56]].tolist(), [1, 0, 1])
        self.assertEqual(mask[0, 0, 48].item(), 0)

    def test_mask_bounds_include_all_planes_and_ignore_empty_masks(self):
        try:
            import torch
        except ImportError:
            self.skipTest("torch is required for regional mask generation")

        bounds = regional_builder._regional_mask_bounds_area
        masks = torch.zeros((2, 32, 64))
        self.assertIsNone(bounds(masks))
        masks[0, 8, 16] = -0.5
        masks[1, 23, 47] = 0.25
        self.assertEqual(bounds(masks), (2, 4, 1, 2))
        self.assertEqual(bounds(masks[0]), (1, 1, 1, 2))

    def test_regional_prompt_data_uses_dedicated_socket_type(self):
        regional_input = EasyUseAnimaRegionalConditioning.INPUT_TYPES()["required"]["regional_prompt_data"]

        self.assertEqual(
            EasyUseAnimaPromptStudioRegional.RETURN_TYPES[4],
            regional_service.REGIONAL_PROMPT_DATA_TYPE,
        )
        self.assertEqual(regional_input[0], regional_service.REGIONAL_PROMPT_DATA_TYPE)
        self.assertTrue(regional_input[1]["forceInput"])

    def test_field_socket_overrides_masked_prompt_without_saving(self):
        fields = [
            {
                "id": "masked_general",
                "pane": "positive",
                "type": "general",
                "label": "Masked Prompt",
                "text": "red hair girl",
                "enabled": True,
                "mask_ids": [1],
            }
        ]
        config = {
            "next_mask_id": 2,
            "masks": [
                {
                    "mask_id": 1,
                    "label": "Mask 1",
                    "name": "left",
                    "color": "#ef4444",
                    "enabled": True,
                    "geometry": {"type": "rect", "x": 0.0, "y": 0.0, "width": 0.5, "height": 1.0},
                }
            ],
        }

        result = EasyUseAnimaPromptStudioRegional().build(
            json.dumps(fields),
            json.dumps(config),
            field_masked_general="blue hair girl",
        )

        self.assertIn("blue hair girl", result["result"][0])
        regional_data = result["result"][4]
        self.assertEqual(regional_data["mask_prompts"][0]["prompt"], "blue hair girl")
        saved = json.loads(result["ui"]["prompt_studio_regional"][0]["regional_fields"])
        self.assertEqual(saved[0]["text"], "red hair girl")
        self.assertEqual(
            result["ui"]["prompt_studio_regional"][0]["field_inputs"],
            {"field_masked_general": "blue hair girl"},
        )

    def test_build_ignores_retired_browser_seed_and_scrubs_token(self):
        reservation_key = WILDCARD_RESERVED_NEXT_SEED_INPUT
        reservation = json.dumps({
            "version": 1,
            "current_seed": 2,
            "next_seed": 3,
            "mode": "sequential",
            "control": "increment",
        })
        workflow_prompt = {
            "42": {
                "inputs": {
                    "wildcard_mode": "순차",
                    "wildcard_seed": 2,
                    "wildcard_seed_after_generate": "increment",
                    reservation_key: reservation,
                }
            }
        }
        extra_pnginfo = {
            "workflow": {
                "nodes": [{
                    "id": 42,
                    "type": "EasyUseAnimaPromptStudioRegional",
                    "widgets_values": [
                        "[]",
                        "{}",
                        "1024",
                        "1024 * 1024 (1:1)",
                        1024,
                        1024,
                        "순차",
                        2,
                        "increment",
                    ],
                    "properties": {},
                }]
            }
        }

        with patch.object(
            regional_nodes,
            "next_seed",
            return_value=3,
        ) as fallback_next_seed:
            result = EasyUseAnimaPromptStudioRegional().build(
                "",
                "",
                wildcard_mode="순차",
                wildcard_seed=2,
                wildcard_seed_after_generate="increment",
                workflow_prompt=workflow_prompt,
                extra_pnginfo=extra_pnginfo,
                unique_id="42",
                **{reservation_key: reservation},
            )

        fallback_next_seed.assert_called_once_with(2, "increment")
        payload = result["ui"]["prompt_studio_regional"][0]
        self.assertEqual(payload["wildcard_seed"], 3)
        self.assertNotIn(reservation_key, payload["field_inputs"])
        self.assertNotIn(reservation_key, workflow_prompt["42"]["inputs"])
        self.assertEqual(extra_pnginfo["workflow"]["nodes"][0]["widgets_values"][7], 2)

    def test_invalid_reserved_queue_seed_scrubs_token_and_uses_fallback(self):
        reservation_key = WILDCARD_RESERVED_NEXT_SEED_INPUT
        mismatched_reservation = json.dumps({
            "version": 1,
            "current_seed": 2,
            "next_seed": 47,
            "mode": "populate",
            "control": "randomize",
        })
        workflow_prompt = {
            "42": {"inputs": {reservation_key: mismatched_reservation}}
        }

        with patch.object(
            regional_nodes,
            "next_seed",
            return_value=3,
        ) as fallback_next_seed:
            result = EasyUseAnimaPromptStudioRegional().build(
                "",
                "",
                wildcard_mode="순차",
                wildcard_seed=2,
                wildcard_seed_after_generate="increment",
                workflow_prompt=workflow_prompt,
                unique_id="42",
                **{reservation_key: mismatched_reservation},
            )

        fallback_next_seed.assert_called_once_with(2, "increment")
        payload = result["ui"]["prompt_studio_regional"][0]
        self.assertEqual(payload["wildcard_seed"], 3)
        self.assertNotIn(reservation_key, payload["field_inputs"])
        self.assertNotIn(reservation_key, workflow_prompt["42"]["inputs"])


if __name__ == "__main__":
    unittest.main()
