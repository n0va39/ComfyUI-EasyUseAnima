from __future__ import annotations

import json
import sys
import unittest
from types import SimpleNamespace
from unittest.mock import Mock, patch

from easyuse_anima.aio import prompt_enhancement as pe
from easyuse_anima.aio.input_context import _easy_use_anima_input_signature
from easyuse_anima.nodes import moss_prompt_nodes
from easyuse_anima.prompt import artist_mix_conditioning
from easyuse_anima.prompt.data import _advanced_outputs_from_prompt_data
from easyuse_anima.registration import NODE_CLASS_MAPPINGS


class MossPromptStudioTests(unittest.TestCase):
    def setUp(self):
        self.node = NODE_CLASS_MAPPINGS["EasyUseMossPromptStudio"]()

    def test_empty_canvas_preserves_caption_and_negative_without_tag_lookup(self):
        scene = 'A poster says "RED,BLUE".\n#01'
        with patch.object(moss_prompt_nodes, "_load_prompt_knowledge_base") as kb:
            data, *values = self.node.build(scene, "lowres", "caption", 1152, 768, "[]")
            kb.assert_not_called()
        self.assertEqual(values, [scene, "lowres", 1152, 768])
        self.assertEqual(_advanced_outputs_from_prompt_data(data), (
            scene, "lowres", "", "", False, False, scene, "lowres", 1152, 768,
        ))
        with self.assertRaisesRegex(ValueError, "multiples of 16"):
            self.node.build(scene, "", "caption", 1153, 768, "[]")

    def test_only_scene_tags_are_ordered_and_layout_reaches_clip_literally(self):
        boxes = [{"x": 0.1, "y": 0.2, "width": 0.4, "height": 0.3,
                  "type": "text", "text": "파랑,빨강.\n#01"}]
        layout = json.dumps({"items": boxes}, ensure_ascii=False, separators=(",", ":"))
        with (
            patch.object(moss_prompt_nodes, "_load_prompt_knowledge_base", return_value=None),
            patch.object(moss_prompt_nodes, "_layout_prompt", return_value=layout) as compose,
        ):
            data, positive, *_ = self.node.build("1girl, @ink, best_quality", "", "tags", 768, 1152, json.dumps(boxes))
        compose.assert_called_once_with("best quality, @ink, 1girl", boxes, 768, 1152)
        self.assertEqual(_advanced_outputs_from_prompt_data(data)[0], layout)
        encode = artist_mix_conditioning._encode_prompt_data_positive_conditioning
        with patch.object(artist_mix_conditioning, "_encode_with_comfy_clip") as clip:
            encode("clip", data, positive)
            clip.assert_called_once_with("clip", layout)
            with self.assertRaisesRegex(ValueError, "NegPip Turbo"):
                encode("clip", data, positive, positive_execution_suffix="(noise:-1)")
            clip.assert_called_once()

    def test_layout_matches_native_box_types_and_uses_the_current_resolution(self):
        regions = [
            dict(x=0.25, y=0.5, width=0.125, height=0.25, type=kind, desc="ink")
            for kind in ("character", "text", "object", "character")
        ]
        regions[1].update(text="A,B", palette=["#00FF00"])
        elements = Mock(return_value=["native elements"])
        layout = Mock(return_value=SimpleNamespace(result=("native layout",)))
        modules = {
            "comfy_extras.nodes_bounding_boxes": SimpleNamespace(build_elements=elements),
            "comfy_extras.nodes_moss_image": SimpleNamespace(
                MOSSImageLayoutPrompt=SimpleNamespace(execute=layout),
            ),
        }
        with patch.dict(sys.modules, modules):
            for w, h in ((1152, 768), (768, 1152)):
                data, positive, *_ = self.node.build("poster", "", "caption", w, h, json.dumps(regions))
                layout.assert_called_with("poster", ["native elements"], w, h, "1,4")
                self.assertEqual(positive, "native layout")
                self.assertEqual(_advanced_outputs_from_prompt_data(data)[-2:], (w, h))
        self.assertEqual(elements.call_args.args[0][1], {**regions[1], "w": 0.125, "h": 0.25})


class MossAdvancedTests(unittest.TestCase):
    def setUp(self):
        self.node = NODE_CLASS_MAPPINGS["EasyUseMossPromptStudioAdvanced"]()

    @staticmethod
    def field(text, *targets, pane="positive", **extra):
        return dict(text=text, targets=targets, pane=pane, **extra)

    def build(self, fields, boxes):
        return self.node.build(1040, 768, json.dumps(boxes), json.dumps(fields))

    def test_shared_targets_keep_field_order_and_do_not_route_by_label_or_box_number(self):
        boxes = [dict(id="right", name="same", type="object"), dict(id="left", name="same", type="character")]
        fields = [
            self.field("In the rain.", "scene"),
            self.field("A, B", "left", "right", label="unused"),
            self.field("This is disabled", "right", enabled=False),
            self.field("red coat", "left"),
            self.field("unassigned"),
            self.field("noise", "scene", pane="negative"),
        ]
        with patch.object(moss_prompt_nodes, "_layout_prompt", return_value="layout") as compose:
            data, pos, neg, w, h = self.build(fields, boxes)
            compose.assert_called_once_with("In the rain.", [
                {**boxes[0], "desc": "A, B"}, {**boxes[1], "desc": "A, B\nred coat"},
            ], 1040, 768)
            self.assertEqual((pos, neg, w, h), ("layout", "noise", 1040, 768))
            self.assertEqual(_advanced_outputs_from_prompt_data(data)[:2], (pos, neg))
            with patch.object(artist_mix_conditioning, "_encode_with_comfy_clip") as clip:
                artist_mix_conditioning._encode_prompt_data_positive_conditioning("clip", data, pos)
                clip.assert_called_once_with("clip", pos)
            self.build(fields, boxes[:1])
            self.assertEqual(compose.call_args.args[1], [{**boxes[0], "desc": "A, B"}])

    def test_box_negative_omits_letters_and_palette_and_tags_are_corrected_once(self):
        boxes = [dict(id="a", type="text", text="A,B\nC", palette=["#ffaa00"])]
        fields = [
            self.field("1girl, @ink, best_quality", "scene", "a", format="tags"),
            self.field("blur, noise", "a", pane="negative"),
        ]
        with (
            patch.object(moss_prompt_nodes, "_load_prompt_knowledge_base", return_value=None),
            patch.object(moss_prompt_nodes, "correct_prompt", wraps=moss_prompt_nodes.correct_prompt) as correct,
            patch.object(moss_prompt_nodes, "_layout_prompt", side_effect=["pos", "neg"]) as compose,
        ):
            data, pos, neg, *_ = self.build(fields, boxes)
        self.assertTrue(data["moss_layout"])
        self.assertEqual((pos, neg), ("pos", "neg"))
        correct.assert_called_once()
        caption = "best quality, @ink, 1girl"
        self.assertEqual(compose.call_args_list[0].args[:2], (caption, [{**boxes[0], "desc": caption}]))
        self.assertEqual(compose.call_args_list[1].args[:2], ("", [dict(id="a", type="text", desc="blur, noise")]))

    def test_no_targets_does_not_leak_into_scene_or_empty_boxes(self):
        fields = [self.field("not assigned"), self.field("original, text\nunchanged", "scene")]
        data, pos, neg, *_ = self.build(fields, [dict(type="object", id="a")])
        self.assertFalse(data["moss_layout"])
        self.assertEqual((pos, neg), ("original, text\nunchanged", ""))


class DeferredEnhancerTests(unittest.TestCase):
    def setUp(self):
        self.generator = SimpleNamespace()
        self.loader = Mock(return_value=(object(), object(), object()))
        self.source = NODE_CLASS_MAPPINGS["EasyUseKrea2PromptStudio"]()
        self.config = NODE_CLASS_MAPPINGS["EasyUsePromptEnhancerSettings"]()
        self.context = {"resource_info": {"clip_name": "test.safetensors", "clip_type": "krea2"}}

    @staticmethod
    def field(text, field_id="a", pane="positive", **kw):
        return {"id": field_id, "text": text, "pe": True, "targets": ["scene"], "pane": pane, **kw}

    def run_pe(self, data, family="krea2"):
        return pe.enhance_prompt_data(self.generator, self.context, family, data, self.loader)

    def test_unselected_disabled_blank_and_wrong_family_never_invoke_clip(self):
        fields = [self.field("keep", pe=False), self.field("hidden", enabled=False),
                  self.field("  "), self.field("orphan", targets=["lost"])]
        data, positive, *_ = self.source.build(768, 512, json.dumps(fields))
        self.assertEqual(positive, "keep")
        self.assertNotIn("pe_request", data)
        self.assertNotIn("regions", self.source.INPUT_TYPES()["required"])
        self.assertIs(self.config.configure(data, True, "style", 3, 50, .5)[0], data)
        self.assertIs(self.run_pe(data)[0], data)
        chosen = self.source.build(768, 512, json.dumps([self.field("clouds")]))[0]
        off = self.config.configure(chosen, False, "style", 3, 50, .5)[0]
        self.assertIs(self.run_pe(off)[0], off)
        self.assertIs(self.run_pe(chosen, "anima")[0], chosen)
        with self.assertRaisesRegex(ValueError, "matching Prompt Studio"):
            self.run_pe(chosen, "moss_image")
        self.loader.assert_not_called()

    def test_krea_settings_defer_and_keep_original_and_negative_isolated(self):
        fields = [self.field("clouds"), self.field("clouds", "b", pe=False),
                  self.field("noise", "c", "negative")]
        raw, positive, negative, *_ = self.source.build(768, 512, json.dumps(fields))
        self.assertEqual((positive, negative), ("clouds\nclouds", "noise"))
        before = json.dumps(raw)
        data = self.config.configure(raw, True, "More detail", 0, 96, 0.0)[0]
        self.assertNotEqual(_easy_use_anima_input_signature(dict(prompt_data=raw)),
                            _easy_use_anima_input_signature(dict(prompt_data=data)))
        execute = Mock(side_effect=[SimpleNamespace(result=("Blue sky.", "thinking", object())),
                                    SimpleNamespace(result=("Color noise.", "", object()))])
        module = SimpleNamespace(TextGenerateV2=SimpleNamespace(execute=execute))
        with patch.dict(sys.modules, {"comfy_extras.nodes_textgen": module}):
            result, resources = self.run_pe(data)
        self.assertIs(resources, self.loader.return_value)
        self.loader.assert_called_once()
        self.assertEqual(json.dumps(raw), before)
        self.assertEqual(_advanced_outputs_from_prompt_data(result)[:2], ("Blue sky.\nclouds", "Color noise."))
        self.assertEqual(result["metadata_prompt"], "Blue sky.\nclouds")
        self.assertEqual(result["metadata_negative_prompt"], "Color noise.")
        self.assertNotIn("thinking", json.dumps(result))
        first, second = [call.kwargs for call in execute.call_args_list]
        self.assertIs(first["clip"], resources[1])
        self.assertTrue(first["prompt"].startswith("More detail"))
        self.assertIn("negative", second["prompt"])
        self.assertEqual(first["max_length"], 96)
        self.assertEqual(first["sampling_mode"]["seed"], 0)
        self.assertEqual(first["sampling_mode"]["sampling_mode"], "off")
        self.assertFalse(first["thinking"])

    def test_one_shared_field_runs_once_and_preserves_layout_identity(self):
        boxes = [dict(id="empty", type="object"), dict(id="a", type="text", text="NOVA 07"),
                 dict(id="b", type="character")]
        fields = [self.field("same", "one", targets=["scene", "a", "b"]),
                  self.field("same", "two", pe=False, targets=["a"]),
                  self.field("fog", "n", "negative", pe=False)]
        layout = {"summary": {"caption": "same"}, "items": [
            {"caption": "same\nsame", "text": "NOVA 07", "bbox": [1, 2, 3, 4], "palette": ["#abcdef"]},
            {"caption": "same", "label": "character"},
        ]}
        with patch.object(moss_prompt_nodes, "_layout_prompt", return_value=json.dumps(layout)):
            data = moss_prompt_nodes.EasyUseMossPromptStudioAdvanced().build(
                768, 512, json.dumps(boxes), json.dumps(fields))[0]
        with patch.object(pe, "_generate", return_value="rewritten") as generate:
            out, _ = self.run_pe(data, "moss_image")
        generate.assert_called_once()
        self.assertEqual(json.loads(data["positive_prompt"]), layout)
        layout["summary"]["caption"] = "rewritten"
        layout["items"][0]["caption"] = "rewritten\nsame"
        layout["items"][1]["caption"] = "rewritten"
        self.assertEqual(json.loads(out["positive_prompt"]), layout)
        self.assertEqual(out["negative_prompt"], "fog")

    def test_basic_scene_and_box_pe_only_send_selected_captions(self):
        boxes = [{"type": "text", "desc": "blue sign", "text": "ABC", "pe": True}]
        native = json.dumps({"summary": {"caption": "road"}, "items": [{"caption": "blue sign", "text": "ABC"}]})
        with patch.object(moss_prompt_nodes, "_layout_prompt", return_value=native):
            data = moss_prompt_nodes.EasyUseMossPromptStudio().build(
                "road", "lowres", "caption", 768, 512, json.dumps(boxes), pe_prompt=True)[0]
        execute = Mock(side_effect=[SimpleNamespace(result=(x,)) for x in ("wet road", "dark blue sign")])
        module = SimpleNamespace(TextGenerateV2=SimpleNamespace(execute=execute))
        with patch.dict(sys.modules, {"comfy_extras.nodes_textgen": module}):
            result, _ = self.run_pe(data, "moss_image")
        self.assertEqual(execute.call_count, 2)
        kwargs = execute.call_args.kwargs
        self.assertIn("region", kwargs["prompt"])
        self.assertNotIn("ABC", kwargs["prompt"])
        self.assertEqual(kwargs["system_prompt"], pe.DEFAULT_INSTRUCTION)
        self.assertEqual(json.loads(result["positive_prompt"])["items"][0],
                         {"caption": "dark blue sign", "text": "ABC"})

    def test_combine_checked_fields_once_per_pane_at_first_selection(self):
        fields = [
            self.field("ink", "style", pe=False),
            self.field("train", "place"),
            self.field("blur", "bad", "negative"),
            self.field("  Miku  ", "character", pe=False),
            self.field("flowers", "subject"),
            self.field("noise", "bad2", "negative"),
            self.field("watermark", "fixed", "negative", pe=False),
        ]
        raw, positive, negative, *_ = self.source.build(768, 512, json.dumps(fields))
        self.assertEqual(positive, "ink\ntrain\n  Miku  \nflowers")
        self.assertEqual(negative, "blur\nnoise\nwatermark")
        execute = Mock(side_effect=[SimpleNamespace(result=(s,)) for s in ("A train full of flowers.", "blur, noise")])
        module = SimpleNamespace(TextGenerateV2=SimpleNamespace(execute=execute))
        with patch.dict(sys.modules, {"comfy_extras.nodes_textgen": module}):
            out, _ = self.run_pe(raw)
        pos, neg = [call.kwargs["prompt"] for call in execute.call_args_list]
        self.assertTrue(pos.endswith("train\nflowers"))
        self.assertNotIn("Miku", pos)
        self.assertNotIn("blur", pos)
        self.assertTrue(neg.endswith("blur\nnoise"))
        self.assertNotIn("watermark", neg)
        self.assertNotIn("train", neg)
        self.assertEqual(_advanced_outputs_from_prompt_data(out)[:2],
                         ("ink\nA train full of flowers.\n  Miku  ", "blur, noise\nwatermark"))
        self.assertEqual(out["prompt_enhancement"]["fields"][0]["field_ids"], ["place", "subject"])
        self.assertEqual(raw["positive_prompt"], positive)
        self.assertEqual(raw["negative_prompt"], negative)

    def test_moss_groups_follow_targets_and_keep_other_boxes_when_one_falls_back(self):
        boxes = [dict(id="a", type="character"), dict(id="b", type="text", text="ABC")]
        fields = [
            self.field("rain", "shared", targets=["scene", "a", "b"]),
            self.field("station", "scene"),
            self.field("Miku", "fixed", targets=["a"], pe=False),
            self.field("(coat:1.2)", "costume", targets=["a"]),
            self.field("sign", "sign", targets=["b"]),
        ]
        layout = {"summary": {"caption": "rain\nstation"}, "items": [
            {"caption": "rain\nMiku\n(coat:1.2)", "bbox": [0, 1, 2, 3]},
            {"caption": "rain\nsign", "text": "ABC", "palette": ["#abcdef"]},
        ]}
        with patch.object(moss_prompt_nodes, "_layout_prompt", return_value=json.dumps(layout)):
            raw = moss_prompt_nodes.EasyUseMossPromptStudioAdvanced().build(
                768, 512, json.dumps(boxes), json.dumps(fields))[0]
        with patch.object(pe, "_generate", side_effect=["Rainy station.", "coat", "Wet sign."]) as generate, \
                self.assertLogs(level="WARNING"):
            out, _ = self.run_pe(raw, "moss_image")
        self.assertEqual([(c.args[-1]["region"], c.args[-1]["text"]) for c in generate.call_args_list],
                         [(False, "rain\nstation"), (True, "rain\n(coat:1.2)"), (True, "rain\nsign")])
        layout["summary"]["caption"] = "Rainy station."
        layout["items"][1]["caption"] = "Wet sign."
        self.assertEqual(json.loads(out["positive_prompt"]), layout)
        self.assertEqual(out["prompt_enhancement"]["fields"][1]["fallback"], "protected_syntax_changed")

    def test_caption_cache_ignores_image_seed_but_tracks_instruction_clip_and_input(self):
        def fields(text, instruction="", seed=0):
            raw = self.source.build(768, 512, json.dumps([self.field("sky"), self.field(text, "b")]))[0]
            return self.config.configure(raw, True, instruction, seed, 96, .3)[0]

        with patch.object(pe, "_generate", return_value="new") as generate:
            first, _ = self.run_pe(fields("a"))
            self.context["seed"] = 20
            second, resources = self.run_pe(fields("a"))
            self.assertEqual(first, second)
            self.assertIsNone(resources)
            self.assertEqual(generate.call_count, 1)
            self.run_pe(fields("b"))
            self.assertEqual(generate.call_count, 2)
            self.run_pe(fields("b", "new instruction"))
            self.run_pe(fields("b", "new instruction", 45))
            self.context["resource_info"]["clip_name"] = "different"
            self.run_pe(fields("b", "new instruction", 45))
            self.assertEqual(generate.call_count, 5)
            self.assertEqual(self.loader.call_count, 5)

    def test_fixed_edits_reuse_generated_text_but_a_single_multiline_field_is_a_distinct_request(self):
        def build(fixed, *selected):
            fields = [self.field(fixed, "fixed", pe=False)]
            fields += [self.field(text, str(i)) for i, text in enumerate(selected)]
            return self.source.build(768, 512, json.dumps(fields))[0]

        with patch.object(pe, "_generate", side_effect=["combined", "single"]) as generate:
            self.run_pe(build("a", "sky", "clouds"))
            out, resources = self.run_pe(build("b", "sky", "clouds"))
            self.assertIsNone(resources)
            self.assertEqual(out["positive_prompt"], "b\ncombined")
            out, _ = self.run_pe(build("b", "sky\nclouds"))
            self.assertEqual(out["positive_prompt"], "b\nsingle")
        self.assertEqual(generate.call_count, 2)

    def test_missing_literals_or_empty_model_response_keeps_that_original(self):
        text = 'a (red umbrella:1.35) and "NOVA 07"'
        fields = [self.field(text), self.field("fixed", "f", pe=False), self.field("rain", "b"),
                  self.field("fog", "c", "negative")]
        data = self.source.build(768, 512, json.dumps(fields))[0]
        with patch.object(pe, "_generate", side_effect=["lost the constraints", ""]), self.assertLogs(level="WARNING"):
            result, _ = self.run_pe(data)
        self.assertEqual(result["positive_prompt"], text + "\nfixed\nrain")
        self.assertEqual(result["negative_prompt"], "fog")
        self.assertEqual([r["fallback"] for r in result["prompt_enhancement"]["fields"]],
                         ["protected_syntax_changed", "empty_response"])
