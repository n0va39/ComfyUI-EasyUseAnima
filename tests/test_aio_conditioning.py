from __future__ import annotations

import copy
import sys
import unittest
from types import SimpleNamespace
from typing import get_type_hints
from unittest.mock import Mock, patch

import torch

from easyuse_anima.aio import conditioning, first_pass_cache, generation_normalization
from easyuse_anima.aio import moss_encoding as moss
from easyuse_anima.aio.generation_defaults import (
    AIO_USDU_PROMPT_FULL,
    AIO_USDU_PROMPT_NO_GENERAL,
)
from easyuse_anima.aio.generation_settings import AIOGenerationConfig, MossEncodingConfig
from easyuse_anima.nodes.moss_encoding_nodes import EasyUseMossL32TextEncode, EasyUseMossPromptWeight
from easyuse_anima.prompt.contracts import AdvancedField
from tests.comfy_host_fakes import patch_comfy_helper


class ReferenceConditioningTests(unittest.TestCase):
    def test_moss_inline_caption_preserves_style_and_turbo_suffix(self):
        data = {"artist": {"handling": "separate", "positive_prompt_without_artist": "blue scarf",
                           "positive_prompt": "cel shading"}}
        encode = Mock()
        conditioning.encode_generation_pair(
            "clip", "vae", data, "blue scarf", ("blue scarf, (fog:-1)", "", "(fog:-1)"),
            {"model_family": "moss_image", "artist_mix": {"mode": "off"}}, None, None, encode, Mock(),
        )
        text = encode.call_args_list[0].args[1]
        for part in ("blue scarf", "cel shading", "(fog:-1)"):
            self.assertEqual(text.count(part), 1)
        literal = 'A sign reads "red,  blue"\n#2'
        conditioning.encode_generation_pair(
            "clip", "vae", {}, literal, (literal + ", (fog:-1)", "", "(fog:-1)"),
            {"model_family": "moss_image", "artist_mix": {"mode": "off"}}, None, None, encode, Mock(),
        )
        self.assertEqual(encode.call_args_list[2].args[1], literal + ", (fog:-1)")

    def test_caption_references_restore_separated_styles_once_and_keep_literal_text(self):
        data = {"artist": {"handling": "separate", "positive_prompt_without_artist": "blue scarf",
                           "positive_prompt": "cel shading"}}
        for family, kind, fn in (("krea2", "krea2_context", "krea_reference_context"),
                                 ("moss_image", "moss_lineart", "moss_lineart_pair")):
            for mode in ("off", "prompt", "prompt_data"):
                settings = {"model_family": family, "artist_mix": {"mode": mode}}
                for caption in ("blue scarf", 'A sign reads "red,  blue"\n#2'):
                    with self.subTest(kind=kind, mode=mode, caption=caption), patch.object(conditioning, fn) as enc:
                        conditioning.encode_generation_pair(
                            "clip", "vae", data, caption, (caption, "", ""), settings,
                            None, (kind, object()), Mock(), Mock(),
                        )
                        text = enc.call_args.args[1 if family == "krea2" else 2]
                        if caption == "blue scarf":
                            self.assertEqual(text.count("cel shading"), 1)
                            self.assertIn(caption, text)
                        else:
                            self.assertEqual(text, caption)

    def test_visual_inputs_are_optional_and_specific_to_each_generator(self):
        from easyuse_anima.nodes.aio_nodes import (
            EasyUseAnimaAIOGenerator, EasyUseKrea2AIOGenerator, EasyUseMossAIOGenerator,
        )
        sockets = {"reference_image", "line_art", "color_map"}
        for generator, expected in (
            (EasyUseAnimaAIOGenerator, set()), (EasyUseKrea2AIOGenerator, {"reference_image"}),
            (EasyUseMossAIOGenerator, {"line_art", "color_map"}),
        ):
            self.assertEqual(sockets.intersection(generator.INPUT_TYPES()["optional"]), expected)
        with self.assertRaisesRegex(ValueError, "either"):
            EasyUseMossAIOGenerator().generate(None, "{}", line_art=object(), color_map=object())

    def test_moss_requires_single_matching_image_and_model_strength(self):
        validate = conditioning.validate_visual_input
        settings = generation_normalization._normalize_aio_generation_settings("{}", model_family="moss_image")
        image = torch.zeros(1, 32, 64, 3)
        visual = ("moss_lineart", image)
        stack = [("control.safetensors", 1.0, 0.0)]
        validate(visual, settings, None, 64, 32, stack)
        for picture, width, encoding, loras in (
            (image.repeat(2, 1, 1, 1), 64, None, stack), (image, 48, None, stack),
            (image, 64, object(), stack), (image, 64, None, [("control.safetensors", 0.0, 1.0)]),
        ):
            with self.assertRaises(ValueError):
                validate(("moss_lineart", picture), settings, encoding, width, 32, loras)

    def test_switching_between_moss_base_sft_and_reference_inputs(self):
        settings = generation_normalization._normalize_aio_generation_settings("{}", model_family="moss_image")
        base = {"resource_info": {"unet_name": "moss/moss_image_base_int8_convrot.safetensors"}}
        sft = {"resource_info": {"unet_name": "moss/moss_image_sft_int8_convrot.safetensors"}}
        snap = SimpleNamespace(hook_id="easyuse_anima.moss_snapref")
        check = conditioning.validate_visual_connections
        check(settings, base, [snap], None, None)
        check(settings, sft, [], ("moss_lineart", object()), None)
        with self.assertRaisesRegex(ValueError, "MOSS-Image Base"):
            check(settings, sft, [snap], None, None)
        with self.assertRaisesRegex(ValueError, "SFT"):
            check(settings, base, [], ("moss_lineart", object()), None)
        with self.assertRaisesRegex(ValueError, "separate"):
            check(settings, base, [snap], ("moss_regions", object()), None)
        image = torch.zeros(1, 64, 64, 3)
        with self.assertRaisesRegex(ValueError, "other MOSS control"):
            conditioning.validate_visual_input(("moss_lineart", image), settings, None, 64, 64, [
                ("moss/moss_image_color_depth_control.safetensors", 1.0, 0.0),
            ])

    def test_region_map_adds_to_the_encoded_pair_and_keeps_the_l32_adapter(self):
        settings = generation_normalization._normalize_aio_generation_settings("{}", model_family="moss_image")
        image = torch.zeros(1, 64, 64, 3)
        stack = [("moss_image_color_depth_control.safetensors", 1.0, 0)]
        options = object()
        visual = ("moss_regions", image)
        conditioning.validate_visual_input(visual, settings, options, 64, 64, stack)
        host = Mock(return_value=("with regions", "negative with regions"))
        module = SimpleNamespace(MOSSImageControl=SimpleNamespace(execute=host))
        text = Mock(side_effect=["L32 positive", "plain negative"])
        with patch.dict(sys.modules, {"comfy_extras.nodes_moss_image": module}):
            pair = conditioning.encode_generation_pair(
                "clip", "vae", {}, "train", ("train", "blur", ""), settings, options, visual, text, None,
            )
        self.assertIsInstance(text.call_args_list[0].args[0], moss.MossPositiveCLIP)
        self.assertEqual(text.call_args_list[1].args, ("clip", "blur"))
        self.assertEqual(host.call_args.kwargs["positive"], "L32 positive")
        self.assertEqual(host.call_args.kwargs["negative"], "plain negative")
        self.assertEqual(pair, ("with regions", "negative with regions"))

    def test_external_image_edit_skips_first_pass_but_capture_still_accepts_control(self):
        check = conditioning.validate_visual_connections
        control = SimpleNamespace(
            hook_id="easyuse_anima.control", points=[SimpleNamespace(stage=SimpleNamespace(value="first_pass"))],
        )
        edit = SimpleNamespace(plan=SimpleNamespace(mode="external"))
        with self.assertRaisesRegex(ValueError, "model_patch"):
            check({"model_family": "anima"}, {}, [control], None, edit)
        edit.plan.mode = "capture_first_pass"
        check({"model_family": "anima"}, {}, [control], None, edit)

    def test_lineart_uses_both_prompts_and_same_rgb(self):
        host = Mock(side_effect=[("positive",), ("negative",)])
        module = SimpleNamespace(TextEncodeMOSSImageEdit=SimpleNamespace(execute=host))
        with patch.dict(sys.modules, {"comfy_extras.nodes_moss_image": module}):
            result = conditioning.moss_lineart_pair("clip", "vae", "blue", "blur", torch.zeros(1, 32, 64, 4))
        self.assertEqual(result, ("positive", "negative"))
        self.assertEqual([call.kwargs["prompt"] for call in host.call_args_list], ["blue", "blur"])
        first, second = [call.kwargs["images"]["image_1"] for call in host.call_args_list]
        self.assertIs(first, second)
        self.assertEqual(first.shape[-1], 3)
        self.assertEqual(host.call_args.kwargs["edit_format"], "ai-toolkit")

    def test_krea_removes_reference_tokens_and_slices_attention_mask(self):
        ids = [151644, 872, 198, 151652, {"type": "image"}, 151653, 11, 12]
        clip = Mock()
        clip.tokenize.return_value = {"qwen3vl_4b": [[(token, 1) for token in ids]]}
        mask = torch.arange(8).view(1, 8)
        clip.encode_from_tokens_scheduled.return_value = [[torch.ones(1, 8, 30720), {"attention_mask": mask}]]
        modules = {
            "comfy.text_encoders.krea2": SimpleNamespace(KREA2_TEMPLATE="{}"),
            "comfy.text_encoders.qwen_vl": SimpleNamespace(smart_resize=lambda *args: (64, 64)),
        }
        with patch.dict(sys.modules, modules):
            image = torch.ones(1, 64, 64, 3)
            (value, info), = conditioning.krea_reference_context(clip, "train", image)
            self.assertEqual(value.shape, (1, 2, 30720))
            self.assertEqual(info["attention_mask"].tolist(), [[6, 7]])
            self.assertEqual(mask.size(1), 8)
            with self.assertRaisesRegex(ValueError, "chat control"):
                conditioning.krea_reference_context(clip, "<|image_pad|>", image)


class AIOConditioningMoveTests(unittest.TestCase):
    def test_prompt_data_fields_use_canonical_advanced_field_contract(self):
        self.assertEqual(
            get_type_hints(conditioning._aio_prompt_data_fields_for_usdu)["return"],
            list[AdvancedField],
        )

    def test_conditioning_symbols_are_owned_by_the_canonical_module(self):
        for name in (
            "_aio_prompt_data_fields_for_usdu",
            "_aio_usdu_prompt_without_general",
            "_aio_usdu_conditioning",
        ):
            with self.subTest(name=name):
                self.assertEqual(getattr(conditioning, name).__module__, conditioning.__name__)

    def test_full_mode_preserves_original_conditioning_identity(self):
        positive = object()
        negative = object()
        with patch_comfy_helper(conditioning, "_encode_with_comfy_clip") as encode:
            result = conditioning._aio_usdu_conditioning(
                "clip",
                positive,
                negative,
                {"prompt_mode": AIO_USDU_PROMPT_FULL},
                "quality",
                "negative quality",
            )

        self.assertIs(result[0], positive)
        self.assertIs(result[1], negative)
        encode.assert_not_called()

    def test_no_general_mode_preserves_prompt_filtering_and_encode_order(self):
        prompt_data = {
            "pin_trigger_tags_to_front": True,
            "fields": [
                {
                    "id": "positive-general",
                    "type": "general",
                    "pane": "positive",
                    "enabled": True,
                    "text": "general prompt",
                },
                {
                    "id": "positive-trigger",
                    "type": "trigger",
                    "pane": "positive",
                    "enabled": True,
                    "text": "trigger prompt",
                },
                {
                    "id": "positive-quality",
                    "type": "quality",
                    "pane": "positive",
                    "enabled": True,
                    "text": "best quality",
                },
                {
                    "id": "negative-quality",
                    "type": "quality",
                    "pane": "negative",
                    "enabled": True,
                    "text": "bad anatomy",
                },
            ],
        }
        encoded: list[str] = []

        def encode(_clip, text):
            encoded.append(text)
            return f"encoded:{text}"

        with patch_comfy_helper(
            conditioning,
            "_encode_with_comfy_clip",
            side_effect=encode,
        ):
            result = conditioning._aio_usdu_conditioning(
                "clip",
                "original-positive",
                "original-negative",
                {"prompt_mode": AIO_USDU_PROMPT_NO_GENERAL},
                "fallback quality",
                "fallback negative",
                prompt_data=prompt_data,
            )

        self.assertEqual(
            result,
            (f"encoded:{encoded[0]}", f"encoded:{encoded[1]}"),
        )
        self.assertEqual(len(encoded), 2)
        self.assertNotIn("general prompt", encoded[0])
        self.assertIn("trigger prompt", encoded[0])
        self.assertIn("best quality", encoded[0])
        self.assertIn("bad anatomy", encoded[1])

    def test_no_general_turbo_reencodes_derived_positive_and_neutral_negative(self):
        prompt_data = {
            "fields": [
                {
                    "id": "positive-trigger",
                    "type": "trigger",
                    "pane": "positive",
                    "enabled": True,
                    "text": "detail subject",
                },
                {
                    "id": "negative-quality",
                    "type": "quality",
                    "pane": "negative",
                    "enabled": True,
                    "text": "bad anatomy",
                },
            ],
        }
        clip = object()
        calls: list[tuple[object, str]] = []

        def encode(source_clip, text):
            calls.append((source_clip, text))
            return {"prompt": text}

        with patch_comfy_helper(
            conditioning,
            "_encode_with_comfy_clip",
            side_effect=encode,
        ):
            result = conditioning._aio_usdu_conditioning(
                clip,
                "original-positive",
                "original-negative",
                {"prompt_mode": AIO_USDU_PROMPT_NO_GENERAL},
                "",
                "",
                prompt_data=prompt_data,
                negpip_mode="turbo",
            )

        self.assertEqual(
            calls,
            [
                (clip, "detail subject, (bad anatomy:-1)"),
                (clip, ""),
            ],
        )
        self.assertEqual(
            result,
            ({"prompt": calls[0][1]}, {"prompt": calls[1][1]}),
        )

    def test_no_general_fallback_respects_quality_exclusion_and_call_time_lookup(self):
        calls: list[tuple[str, str]] = []
        replacement_encode = Mock(
            side_effect=lambda _clip, text: calls.append(("replacement", text))
            or f"replacement:{text}"
        )

        def first_encode(_clip, text):
            calls.append(("first", text))
            encode.side_effect = replacement_encode
            return f"first:{text}"

        with (
            patch.object(
                conditioning,
                "_aio_usdu_prompt_without_general",
                return_value=("", False),
            ),
            patch_comfy_helper(
                conditioning,
                "_encode_with_comfy_clip",
                side_effect=first_encode,
            ) as encode,
        ):
            result = conditioning._aio_usdu_conditioning(
                "clip",
                "positive",
                "negative",
                {"prompt_mode": "quality_tags_only"},
                "fallback quality",
                "fallback negative",
                exclude_positive_quality=True,
            )

        self.assertEqual(result, ("first:", "replacement:fallback negative"))
        self.assertEqual(calls, [("first", ""), ("replacement", "fallback negative")])


def _moss_options(layer="l32_1_23", weight=False, strength=1.0):
    return MossEncodingConfig.from_value(dict(layer=layer, prompt_weight=weight, strength=strength))


class FakeQwen:
    """One token per character. Deliberately avoid any real model or vocabulary IDs."""

    def __init__(self):
        self.calls = []
        self.layers = None
        self.fail = False
        self.norm = Mock(side_effect=lambda x: x * 2)
        self.encoder = SimpleNamespace(num_layers=32, layer_norm_hidden_state=False,
                                       transformer=SimpleNamespace(model=SimpleNamespace(norm=self.norm)))
        self.patcher = SimpleNamespace(get_model_object=lambda name: self.encoder)
        self.cond_stage_model = SimpleNamespace(reset_clip_options=Mock())
        backend = SimpleNamespace(
            decode=lambda ids, **_: "".join(map(chr, ids)),
            encode=lambda text, **_: SimpleNamespace(ids=list(map(ord, text)), offsets=[(i,i+1) for i in range(len(text))]),
        )
        self.tokenizer = SimpleNamespace(qwen35_9b=SimpleNamespace(tokenizer=SimpleNamespace(tokenizer=backend)))

    def tokenize(self, text):
        return {"qwen35_9b": [[(ord(c), 1.) for c in "\n" + text.strip() + "<|im_end|>"]]}

    def clone(self):
        return copy.copy(self)

    def clip_layer(self, layers):
        self.layers = layers

    def encode_from_tokens_scheduled(self, tokens):
        self.calls.append(self.layers)
        if self.fail:
            raise RuntimeError("interrupted")
        n = len(tokens["qwen35_9b"][0])
        state = torch.ones((1, n, 4096))
        if self.layers is not None:
            state = torch.stack([state * i for i in self.layers], dim=1)
        return [[state, {"clip_start_percent": key, "attention_mask": torch.ones((1, n)),
                         "pooled_output": None, "context_attention_bias": torch.full((1, n), 0.125)}]
                for key in (0, 0.6)]


def _encode_moss(clip, config, text):
    adapter = moss.MossPositiveCLIP(clip, config)
    return adapter.encode_from_tokens_scheduled(adapter.tokenize(text))


class MossStandaloneTests(unittest.TestCase):
    def test_layers_match_aio_and_leave_negative_encoder_alone(self):
        node = EasyUseMossL32TextEncode()
        args = node.INPUT_TYPES()["required"]
        self.assertEqual(args["layer"][1]["default"], "L32 + α = 1.23")
        self.assertFalse(args["text"][1]["dynamicPrompts"])
        clip = FakeQwen()
        for display, mode in (("L32", "l32"), ("L32 + α = 1.23", "l32_1_23"), ("Off", "off")):
            text = '{"scene":"a (red:1.2) kite"}'
            frames, = node.encode(clip, text, display)
            expected = _encode_moss(FakeQwen(), _moss_options(mode), text)
            torch.testing.assert_close(frames, expected)
            self.assertIsNone(clip.layers)
        node.encode(clip, "")
        self.assertEqual(clip.calls, [[32], [31, 32], None, None])

    def test_weighted_model_and_positive_match_aio(self):
        node = EasyUseMossPromptWeight()
        self.assertEqual(node.INPUT_TYPES()["required"]["layer"][1]["default"], "Off")
        model = Mock()
        model.model.model_config.unet_config = {"image_model": "moss_image"}
        model.get_wrappers.return_value = []
        wrapped = model.clone.return_value
        wrapped.model.model_config.unet_config = model.model.model_config.unet_config
        wrapped.get_wrappers.return_value = [moss._scale_moss_values]
        modules = {
            "comfy.conds": SimpleNamespace(CONDRegular=lambda tensor: tensor),
            "comfy.patcher_extension": SimpleNamespace(WrappersMP=SimpleNamespace(DIFFUSION_MODEL="diffusion")),
        }
        with patch.dict(sys.modules, modules):
            text = "비 (비:1.3) (fog:0.5) (hat:-1) [red|blue:-1]"
            patched, frames = node.encode(model, FakeQwen(), text, "L32 + α = 1.23", 1.5)
            self.assertIs(patched, wrapped)
            model.add_wrapper_with_key.assert_not_called()
            wrapped.add_wrapper_with_key.assert_called_once_with(
                "diffusion", moss._VALUE_SCALE, moss._scale_moss_values,
            )
            torch.testing.assert_close(frames, _encode_moss(FakeQwen(), _moss_options("l32_1_23", True, 1.5), text))
            again, neutral = node.encode(patched, FakeQwen(), text, strength=0)
            self.assertIs(again, patched)
            wrapped.clone.assert_not_called()
            torch.testing.assert_close(neutral, _encode_moss(FakeQwen(), _moss_options("off", True, 0), text))

    def test_bad_inputs_fail_before_encoding(self):
        clip = FakeQwen()
        node = EasyUseMossPromptWeight()
        with self.assertRaisesRegex(ValueError, "MOSS-Image MODEL"):
            node.encode(object(), clip, "rain")
        with self.assertRaisesRegex(ValueError, "mode"):
            EasyUseMossL32TextEncode().encode(clip, "rain", "bad")
        model = Mock()
        model.model.model_config.unet_config = {"image_model": "moss_image"}
        for value in (-1, 4.1, float("nan"), True):
            with self.assertRaisesRegex(ValueError, "strength"):
                node.encode(model, clip, "rain", strength=value)
        self.assertEqual(clip.calls, [])
        model.clone.assert_not_called()


class MossEncodingTests(unittest.TestCase):
    def test_native_negpip_keeps_token_weights_for_both_layer_modes(self):
        class NativeQwen(FakeQwen):
            def encode_from_tokens_scheduled(self, tokens):
                frames = super().encode_from_tokens_scheduled(tokens)
                for _, meta in frames:
                    meta["ppm_weights"] = [w for _, w in tokens["qwen35_9b"][0]]
                return frames

        clip = NativeQwen()
        clip.patcher.model_options = {"ppm_negpip": True}
        clip.tokenize = lambda _: {"qwen35_9b": [[(1, 1.), (2, -1.2)]]}
        for layer in ("l32", "l32_1_23"):
            frames = _encode_moss(clip, _moss_options(layer), "test")
            self.assertEqual(frames[0][1]["ppm_weights"], [1., -1.2])
        self.assertEqual(clip.calls, [[32], [31, 32]])
        with self.assertRaisesRegex(ValueError, "plain"):
            _encode_moss(clip, _moss_options(weight=True), "test")

    def test_l32_reads_once_normalizes_last_delta_and_restores_shared_encoder(self):
        clip = FakeQwen()
        for i, (mode, value) in enumerate([("l32", 64.), ("l32_1_23", 64.46)]):
            frames = _encode_moss(clip, _moss_options(mode), "red")
            self.assertEqual(len(clip.calls), i + 1)
            self.assertEqual([m["clip_start_percent"] for _, m in frames], [0, .6])
            for state, meta in frames:
                self.assertEqual(state.shape[1], meta["attention_mask"].shape[1])
                self.assertAlmostEqual(state[0, 0, 1].item(), value, places=4)
        self.assertIsNone(clip.layers)
        self.assertEqual(clip.calls, [[32], [31, 32]])
        clip.fail = True
        with self.assertRaisesRegex(RuntimeError, "interrupted"):
            _encode_moss(clip, _moss_options(), "cloud")
        self.assertEqual(clip.cond_stage_model.reset_clip_options.call_count, 3)

    def test_empty_text_and_invalid_encoder(self):
        clip = FakeQwen()
        self.assertEqual(_encode_moss(clip, _moss_options(), "   ")[0][0][0, 0, 0].item(), 1)
        self.assertEqual(clip.calls, [None])
        clip.encoder.num_layers = 28
        with self.assertRaisesRegex(ValueError, "Qwen"):
            _encode_moss(clip, _moss_options(), "x")
        clip.tokenize = lambda _: {"qwen35_9b": [[(1, 1), (2, 0.5)]]}
        with self.assertRaisesRegex(ValueError, "plain"):
            _encode_moss(clip, _moss_options(), "x")

    def test_weights_target_only_marked_occurrences_and_preserve_masks_and_bias(self):
        clip = FakeQwen()
        with patch.dict(sys.modules, {"comfy.conds": SimpleNamespace(CONDRegular=lambda tensor: tensor)}):
            frames = _encode_moss(clip, _moss_options("off", True), "  비 (비:1.3) (a:0.5)(b:-1) [c|def:-1]")
        self.assertEqual(clip.calls, [None, None])
        n = len(clip.tokenize("비 비 ab c")["qwen35_9b"][0])
        for state, info in frames:
            bias = info["context_attention_bias"]
            scales = info["model_conds"][moss._VALUE_SCALE]
            self.assertEqual(bias.shape, info["attention_mask"].shape)
            self.assertEqual(scales.shape, state.shape[:2])
            self.assertAlmostEqual(bias[0, 1].item(), .125)
            self.assertAlmostEqual(bias[0, 3].item(), .725, places=5)
            self.assertAlmostEqual(bias[0, n+3].item(), -.275, places=5)
            self.assertEqual(scales[0, 5:7].tolist(), [.5, -1.])
            self.assertEqual(scales[0, n+5:n+7].tolist(), [.5, -1.])

    def test_prompt_studio_inline_weights_and_literal_parentheses_match_native_text(self):
        clip = FakeQwen()
        adapter = moss.MossPositiveCLIP(clip, _moss_options(layer="off", weight=True))
        text = r"a \(robot\) carrying a \(red umbrella:1.35\) in [rain|snow], (mist:0.6)"
        for seq, weather in zip(adapter.tokenize(text), ["rain", "snow"], strict=True):
            plain = f"a (robot) carrying a red umbrella in {weather}, mist"
            self.assertEqual(seq.tokens, clip.tokenize(plain))
            self.assertAlmostEqual(seq.biases[1 + plain.index("red")], .7)
            self.assertAlmostEqual(seq.scales[1 + plain.index("mist")], .6)
        composed = adapter.tokenize("cafe\u0301 (cloud:2)")[0]
        self.assertEqual(composed.tokens, clip.tokenize("café cloud"))
        self.assertEqual(composed.biases[1 + len("café ")], 2.)

    def test_zero_strength_still_blends_and_alternatives_cycle(self):
        self.assertEqual(list(moss._alternatives("[a|b] [c|d:-1|e:1]")),
                         [("a c", 0), ("b d", -1), ("a e", 1)])
        clip = FakeQwen()
        state, info = _encode_moss(clip, _moss_options(weight=True, strength=0), "(red:0.2) [a|b:-1]")[0]
        self.assertNotIn("model_conds", info)
        self.assertEqual(info["context_attention_bias"][0, -1].item(), -.875)
        self.assertEqual(state.shape[1], 2 * len(clip.tokenize("red a")["qwen35_9b"][0]))
        self.assertEqual(clip.calls, [[31, 32], [31, 32]])

    def test_value_patch_leaves_text_encoder_latent_reference_and_unmarked_rows_intact(self):
        scale = torch.tensor([[.5, -1.], [1., .25]])
        latent = torch.zeros((2, 8, 2, 3))
        context = torch.ones((2, 2, 4))
        upstream = Mock(side_effect=lambda fn, *args, **kwargs: fn(*args, **kwargs))

        def evaluate(x, t, ctx, opts, **kwargs):
            self.assertNotIn(moss._VALUE_SCALE, kwargs)
            v = torch.ones((2, 9, 3))
            callback = opts["optimized_attention_override"]
            def get_values(q, k, v, heads, **kw):
                return v
            self.assertIs(callback(get_values, v, v, v, 1, transformer_options=opts), v)
            joint = {**opts, "block_type": "single"}
            out = callback(get_values, v, v, v, 1, transformer_options=joint)
            self.assertTrue(torch.all(v == 1))
            self.assertTrue(torch.all(out[:, :6] == 1))
            self.assertTrue(torch.all(out[:, 8:] == 1))
            return out[:, 6:8, 0]

        opts = {"optimized_attention_override": upstream}
        result = moss._scale_moss_values(evaluate, latent, 1, context, opts, **{moss._VALUE_SCALE: scale})
        torch.testing.assert_close(result, scale)
        self.assertIs(opts["optimized_attention_override"], upstream)
        self.assertEqual(upstream.call_count, 2)
        untouched = Mock()
        moss._scale_moss_values(untouched, latent, 1, context, opts)
        untouched.assert_called_once_with(latent, 1, context, opts)

    def test_usdu_reencodes_only_positive_when_general_is_removed(self):
        clip = FakeQwen()
        with patch.object(conditioning, "_encode_with_comfy_clip", side_effect=lambda c, _: c):
            pos, neg = conditioning._aio_usdu_conditioning(
                clip, "p", "n", {"prompt_mode": "no_general"}, "best", "empty", moss_encoding=_moss_options(),
            )
            self.assertIsInstance(pos, moss.MossPositiveCLIP)
            self.assertIs(neg, clip)
            self.assertEqual(conditioning._aio_usdu_conditioning(
                clip, "p", "n", {}, "", "", moss_encoding=_moss_options(),
            ), ("p", "n"))

    def test_normalization_conflicts_cache_and_other_models(self):
        settings = generation_normalization._normalize_aio_generation_settings({
            "model_family": "moss_image", "moss_encoding": {"layer": "unknown", "strength": 9, "extra": 2},
        })
        encoding = settings["moss_encoding"]
        self.assertEqual(encoding, dict(layer="off", prompt_weight=False, strength=4, extra=2))
        def active():
            return moss.active_moss_encoding(AIOGenerationConfig.from_dict(settings))
        def cache_key():
            return first_pass_cache._aio_first_pass_cache_key(
                cache_scope="test", context={}, prompt_data={}, lora_stack=None, settings=settings,
                positive_prompt="test", negative_prompt="", quality_tags="", quality_neg="",
                use_anima_mod_guidance=False, use_negative_anima_mod_guidance=False, width=512, height=512,
            )
        base = cache_key()
        encoding["strength"] = 0
        self.assertIsNone(active())
        self.assertEqual(cache_key(), base)
        encoding["layer"] = "l32"
        self.assertNotEqual(cache_key(), base)
        self.assertEqual(active().layer, "l32")
        settings["negpip"]["mode"] = "turbo"
        self.assertEqual(active().layer, "l32")
        encoding["prompt_weight"] = True
        with self.assertRaisesRegex(ValueError, "NegPip"):
            active()
        settings["negpip"]["mode"] = "off"
        weighted = cache_key()
        encoding["strength"] = 1.0
        self.assertNotEqual(cache_key(), weighted)
        for mode in ("prompt", "exact", "composite_exact", "late_exact", "prompt_data"):
            settings["artist_mix"]["mode"] = mode
            self.assertTrue(active().prompt_weight)
        inherited = {"artist_mix": {"mode": "average", "enabled": True}}
        with self.assertRaisesRegex(ValueError, "Artist Mix"):
            moss.active_moss_encoding(AIOGenerationConfig.from_dict(settings), inherited)
        for mode in ("average", "delta_rms", "clustered", "hybrid", "scheduled_average", "average_late_exact"):
            settings["artist_mix"]["mode"] = mode
            with self.assertRaisesRegex(ValueError, "Artist Mix"):
                active()
        for name in ("anima", "krea2"):
            settings["model_family"] = name
            self.assertIsNone(active())
            previous = cache_key()
            encoding["prompt_weight"] = not encoding["prompt_weight"]
            self.assertEqual(previous, cache_key())


if __name__ == "__main__":
    unittest.main()
