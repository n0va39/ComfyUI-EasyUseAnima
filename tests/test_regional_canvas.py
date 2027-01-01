from __future__ import annotations

import copy
import json
import unittest

from easyuse_anima.aio.first_pass_cache import _aio_first_pass_cache_key
from easyuse_anima.nodes.prompt_data_conditioning_adapter import _apply_prompt_data_conditioning
from easyuse_anima.nodes.regional_conditioning_adapter import _encode_regional_conditioning
from easyuse_anima.nodes.regional_map import EasyUseAnimaRegionalMap
from easyuse_anima.nodes.regional_nodes import EasyUseAnimaPromptStudioRegional
from easyuse_anima.prompt.data import _advanced_outputs_from_prompt_data
from easyuse_anima.prompt.regional import _normalize_regional_config
from easyuse_anima.prompt.regional_canvas import render_ids
from easyuse_anima.registration import NODE_CLASS_MAPPINGS


def rect(x=0, width=1):
    return {"type": "rect", "x": x, "y": 0, "width": width, "height": 1}


def layer(mid, shape=None, strokes=None, **extra):
    return dict(mask_id=mid, geometry=shape, strokes=strokes or [], **extra)


def build(layers, fields=None, **overrides):
    return EasyUseAnimaPromptStudioRegional().build(
        json.dumps(fields or [
            {"id": "scene", "text": "sky"},
            {"id": "shared", "text": "hat", "mask_ids": [9, 2]},
            {"id": "hair", "text": "red hair", "mask_ids": [9]},
            {"id": "negative", "pane": "negative", "text": "blurry"},
        ]),
        json.dumps({"version": 2, "masks": layers}),
        resolution_bucket="Custom", resolution_custom_width=128, resolution_custom_height=96,
        **overrides,
    )


def encode(data, strength=1):
    return _encode_regional_conditioning(
        data, "clip", strength, "mask bounds",
        encode_with_comfy_clip=lambda clip, text: [[text, {"kept": True}]],
    )


class RegionalCanvasTests(unittest.TestCase):
    def test_wiring_keeps_legacy_slots_and_matches_consumer_types(self):
        studio = EasyUseAnimaPromptStudioRegional
        self.assertEqual(studio.RETURN_NAMES, (
            "metadata_prompt", "metadata_negative_prompt", "width", "height", "regional_prompt_data", "prompt_data",
        ))
        def check(source, slot, target, socket, group="required"):
            consumer = NODE_CLASS_MAPPINGS[target]
            self.assertEqual(source.RETURN_TYPES[slot], consumer.INPUT_TYPES()[group][socket][0])
        for consumer in ("EasyUseAnimaRegionalConditioning", "EasyUseAnimaRegionalMap"):
            check(studio, 4, consumer, "regional_prompt_data")
        for consumer in ("EasyUseAnimaInput", "EasyUseAnimaPromptDataConditioning"):
            check(studio, 5, consumer, "EASYUSE_ANIMA_PROMPT_DATA")
        check(NODE_CLASS_MAPPINGS["EasyUseAnimaInput"], 0, "EasyUseAnimaAIOGenerator", "easy_use_anima_input")
        for consumer in ("EasyAnimaControlHook", "EasyAnimaControlApply"):
            check(EasyUseAnimaRegionalMap, 0, consumer, "image")
        check(EasyUseAnimaRegionalMap, 1, "EasyUseAnimaInpaint", "mask")
        check(EasyUseAnimaRegionalMap, 1, "EasyUseAnimaAIOInpaint", "mask", "optional")

    def test_first_pass_cache_tracks_layer_order_paint_and_local_text(self):
        layers = [layer(9, rect(0, 0.5)), layer(2, rect(0.5, 0.5))]
        def key(masks, **fields):
            data = build(masks, **fields)["result"][5]
            return _aio_first_pass_cache_key(
                cache_scope="example", context={}, prompt_data=data, lora_stack=None, settings={},
                positive_prompt="sky", negative_prompt="blurry", quality_tags="", quality_neg="",
                use_anima_mod_guidance=False, use_negative_anima_mod_guidance=False, width=128, height=96,
            )
        baseline = key(layers)
        self.assertEqual(key(layers), baseline)
        self.assertNotEqual(key(layers[::-1]), baseline)
        self.assertNotEqual(key(layers, field_hair="purple hair"), baseline)
        layers[0]["strokes"].append({"size": 0.1, "points": [[0.1, 0.2]], "erase": True})
        self.assertNotEqual(key(layers), baseline)

    def test_studio_keeps_scene_separate_and_appends_one_native_output(self):
        layers = [layer(9, rect(0, 0.5)), layer(2, rect(0.5, 0.5))]
        result = build(layers, field_hair="blue hair")
        meta, _, w, h, data, native = result["result"]
        self.assertEqual((w, h), (128, 96))
        self.assertEqual(data["version"], 2)
        self.assertIn("blue hair", meta)
        self.assertEqual(_advanced_outputs_from_prompt_data(native)[:2], ("sky", "blurry"))
        self.assertEqual(native["regional"], data)
        self.assertEqual([f["id"] for f in native["fields"]], ["scene", "negative"])
        saved = result["ui"]["prompt_studio_regional"][0]
        self.assertEqual(saved["executed_texts"]["hair"], "blue hair")
        self.assertIn("red hair", saved["regional_fields"])
        self.assertEqual(json.loads(saved["regional_config"])["version"], 2)
        pos, neg = encode(data)
        self.assertEqual([p[0] for p in pos], ["sky", "sky, hat, blue hair", "sky, hat"])
        self.assertEqual(neg[0][0], "blurry")
        self.assertTrue(pos[0][1]["default"])
        self.assertTrue(pos[0][1]["kept"])
        self.assertNotIn("area", pos[1][1])
        self.assertTrue(((pos[1][1]["mask"] + pos[2][1]["mask"]) == 1).all())
        self.assertEqual(encode(data, 0)[0], [["sky", {"kept": True}]])

    def test_same_pixels_for_strokes_eraser_conditioning_and_map(self):
        brush = {"points": [[0.25, 0.5], [0.75, 0.5]], "size": 0.12}
        eraser = {"points": [[0.5, 0.5]], "size": 0.2, "erase": True}
        layers = [
            layer(9, None, [brush, eraser], color="#ff0000"),
            layer(2, rect(), color="#0000ff"),
        ]
        data = build(layers)["result"][4]
        self.assertIsNone(data["masks"][0]["geometry"])
        rgb, mask = EasyUseAnimaRegionalMap().render(data, mask_id=9)
        self.assertEqual(tuple(rgb.shape), (1, 96, 128, 3))
        self.assertEqual(tuple(mask.shape), (1, 96, 128))
        self.assertEqual(rgb[0, 48, 32].tolist(), [1, 0, 0])
        self.assertEqual(rgb[0, 48, 64].tolist(), [0, 0, 1])
        self.assertEqual(rgb[0, 12, 31].tolist(), [0, 0, 1])
        self.assertTrue(mask.equal(encode(data)[0][1][1]["mask"]))
        self.assertTrue(EasyUseAnimaRegionalMap().render(data)[1].all())
        flipped = build(layers[::-1])["result"][4]
        self.assertEqual(len(encode(flipped)[0]), 2)
        self.assertFalse(EasyUseAnimaRegionalMap().render(flipped, mask_id=9)[1].any())

    def test_blank_hidden_missing_and_duplicate_regions(self):
        data = build([layer(9), layer(2, rect(), enabled=False)])["result"][4]
        self.assertEqual(encode(data)[0], [["sky", {"kept": True}]])
        rgb, mask = EasyUseAnimaRegionalMap().render(data, "black")
        self.assertFalse(mask.any() or rgb.any())
        with self.assertRaisesRegex(ValueError, "does not exist"):
            EasyUseAnimaRegionalMap().render(data, mask_id=23)
        layers = [layer(9, rect(0, 0.5), color="#ffffff"), layer(2, rect(0.5, 0.5), color="#ffffff")]
        fields = [{"id": "same", "text": "hat", "mask_ids": [9, 2, 404]}]
        data = build(layers, fields)["result"][4]
        self.assertEqual(len(data["mask_prompts"]), 1)
        self.assertEqual(data["assignments"][0]["missing_mask_ids"], [404])
        self.assertTrue(encode(data)[0][1][1]["mask"].all())
        rgb = EasyUseAnimaRegionalMap().render(data)[0]
        self.assertFalse(rgb[0, 0, 0].equal(rgb[0, 0, -1]))
        self.assertFalse((rgb[0, 0, 0] == 1).all())

    def test_native_conditioning_preserves_options_and_resolution_override(self):
        data = build([layer(9, {**rect(), "type": "ellipse"})])["result"][5]
        data["outputs"]["width"] = 192
        def positive(clip, source, text, **kwargs):
            self.assertEqual(kwargs["artist_mix_mode"], "sequential")
            return [[(text, kwargs.get("positive_execution_suffix")), {}]]
        model, pos, neg, latent = _apply_prompt_data_conditioning(
            "model", "clip", data, "off", "off", "sequential",
            encode_prompt_data_positive_conditioning=positive,
            encode_with_comfy_clip=lambda clip, text: text,
            generate_empty_latent_with_comfy=lambda w, h: (w, h),
            apply_spectrum_anima_mod_guidance=self.fail,
        )
        self.assertEqual((model, neg, latent), ("model", "blurry", (192, 96)))
        self.assertEqual(pos[1][0], ("sky", "hat, red hair"))
        self.assertEqual(tuple(pos[1][1]["mask"].shape), (1, 96, 192))
        self.assertFalse(pos[1][1]["mask"][0, 0, 0])
        self.assertEqual(data["regional"]["canvas"]["width"], 128)

    def test_save_round_trip_and_resource_limits(self):
        stroke = {"points": [[0, 0], [1, 1]], "size": 0.1}
        config = {"version": 2, "masks": [layer(9, None, [stroke])]}
        saved = _normalize_regional_config(config)
        self.assertEqual(saved, _normalize_regional_config(json.dumps(saved)))
        for broken in [
            [layer(1), layer(1)], [layer(1, rect(0.5))], [layer(1, None, [stroke] * 1001)],
            [layer(1, None, [{**stroke, "points": [[0, float("nan")]]}])],
            [layer(1, None, [{**stroke, "points": [[1, 1]] * 100001}])],
            [layer(1, None, [{**stroke, "size": -1}])], [layer(1, None, [None])],
            [layer(i + 1) for i in range(65)],
        ]:
            with self.assertRaises(ValueError):
                _normalize_regional_config({**config, "masks": broken})
        for invalid in ["{", {"version": 3}, {"version": 2}]:
            with self.assertRaises(ValueError):
                _normalize_regional_config(invalid)
        too_large = copy.deepcopy(saved)
        too_large["canvas"]["width"] = 100000
        with self.assertRaisesRegex(ValueError, "megapixels"):
            render_ids(too_large)
