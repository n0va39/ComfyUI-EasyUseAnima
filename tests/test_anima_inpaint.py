from __future__ import annotations

import unittest
from unittest.mock import Mock, patch

import torch

from easyuse_anima.aio import anima_control, sampling
from easyuse_anima.nodes.anima_inpaint_nodes import EasyUseAnimaInpaint


class AnimaInpaintTests(unittest.TestCase):
    def setUp(self):
        self.image = torch.rand(1, 37, 61, 4)
        self.mask = torch.zeros(1, 37, 61)
        self.mask[:, 12:24, 25:35] = 1
        self.latent = {"samples": torch.zeros(1, 16, 1, 8, 8)}
        self.encoder = Mock()
        self.encoder.encode.return_value = (self.latent,)
        self.sampler = Mock()
        self.sampler.sample.return_value = (self.latent,)
        self.decoder = Mock()
        self.decoder.decode.return_value = (torch.ones(1, 64, 64, 3),)
        nodes = {"VAEEncode": self.encoder, "KSampler": self.sampler, "VAEDecode": self.decoder}
        lookup = patch.object(sampling, "_find_comfy_node_class", lambda name: lambda: nodes[name])
        lookup.start()
        self.addCleanup(lookup.stop)

    def run_edit(self, **settings):
        return EasyUseAnimaInpaint().inpaint(
            "model", "vae", "positive", "negative", self.image, self.mask, **settings
        )

    def test_odd_size_rgba_and_sampler_arguments(self):
        source = self.image.clone()
        original_mask = self.mask.clone()
        result, alpha = self.run_edit(
            seed=123, steps=16, cfg=3.5, denoise=0.75, sampler_name="heun", scheduler="karras"
        )
        padded = self.encoder.encode.call_args.args[1]
        self.assertEqual(padded.shape, (1, 64, 64, 3))
        self.assertTrue(torch.equal(padded[:, :37, :61], source[..., :3]))
        self.assertTrue(torch.equal(padded[:, -1, -1], source[:, -1, -1, :3]))
        args = self.sampler.sample.call_args.args
        self.assertEqual(args[:8], ("model", 123, 16, 3.5, "heun", "karras", "positive", "negative"))
        self.assertEqual(args[9], 0.75)
        self.assertNotIn("noise_mask", self.latent)
        self.assertTrue(torch.equal(source, self.image))
        self.assertTrue(torch.equal(original_mask, self.mask))
        self.assertTrue(torch.equal(alpha, original_mask))
        self.assertEqual(source.shape, result.shape)
        self.assertTrue(torch.equal(result[..., 3], source[..., 3]))
        self.assertTrue(torch.equal(result[alpha == 0], source[alpha == 0]))
        self.assertTrue((result[..., :3][alpha > 0] == 1).all())

    def test_feather_is_inward_and_separate_from_lllite_and_noise(self):
        self.mask[:, 30, 2] = 0.25
        with patch.object(anima_control, "apply_anima_control", return_value="patched") as apply:
            result, alpha = self.run_edit(
                model_patch="weights", strength=0.85, start_percent=0.1, end_percent=0.7,
                grow=2, feather=3,
            )
        self.assertEqual(apply.call_args.args[:2], ("model", "weights"))
        self.assertTrue(torch.equal(apply.call_args.args[2], self.encoder.encode.call_args.args[1]))
        options = apply.call_args.kwargs
        self.assertEqual((options["strength"], options["start_percent"], options["end_percent"]), (0.85, 0.1, 0.7))
        binary = torch.zeros(1, 64, 64)
        binary[:, 10:26, 23:37] = 1
        self.assertTrue(torch.equal(options["mask"], binary))
        args = self.sampler.sample.call_args.args
        self.assertEqual(args[0], "patched")
        self.assertEqual(args[8]["noise_mask"][0, 3, 0], 0.25)
        self.assertEqual(alpha[0, 10, 23], 0.25)
        self.assertEqual(alpha[0, 13, 26], 1)
        self.assertEqual(alpha[0, 9, 23], 0)
        self.assertTrue(torch.equal(self.image[alpha == 0], result[alpha == 0]))
        torch.testing.assert_close(result[0, 10, 23, :3], self.image[0, 10, 23, :3] * 0.75 + 0.25)

    def test_thin_stroke_and_inverted_hw_mask(self):
        self.mask = torch.ones(37, 61)
        self.mask[8, 16] = 0
        _, alpha = self.run_edit(invert_mask=True)
        noise = self.sampler.sample.call_args.args[8]["noise_mask"]
        self.assertEqual(noise.shape, (1, 8, 8))
        self.assertEqual(noise[0, 1, 2], 1)
        self.assertEqual(noise.sum(), 1)
        self.assertEqual(alpha.sum(), 1)
        self.assertEqual(self.mask[8, 16], 0)

    def test_full_selection_keeps_image_edges(self):
        self.image = self.image[:, :32, :32, :3]
        self.mask = torch.ones(1, 32, 32)
        self.decoder.decode.return_value = (torch.ones_like(self.image),)
        output, alpha = self.run_edit(feather=5)
        self.assertTrue((output == 1).all())
        self.assertTrue((alpha == 1).all())

    def test_reject_invalid_selection_before_encoding(self):
        for invalid, message in (
            (torch.zeros(1, 64, 64), "Mask Editor"),
            (self.mask.expand(2, -1, -1), "one MASK"),
            (self.mask[:, :-1], "Resize"),
            (self.mask * 2, "finite"),
            (self.mask * float("nan"), "finite"),
        ):
            with self.subTest(message=message), self.assertRaisesRegex(ValueError, message):
                EasyUseAnimaInpaint().inpaint(None, None, None, None, self.image, invalid)
        self.mask.fill_(1)
        with self.assertRaisesRegex(ValueError, "inversion"):
            self.run_edit(invert_mask=True)
        self.mask.fill_(0.1)
        with self.assertRaisesRegex(ValueError, "0.5"):
            self.run_edit(model_patch="weights")
        self.image = self.image.expand(2, -1, -1, -1)
        with self.assertRaisesRegex(ValueError, "Image From Batch"):
            self.run_edit()
        self.encoder.encode.assert_not_called()

    def test_crop_uses_expanded_mask_and_composites_at_source_coordinates(self):
        self.image = torch.rand(1, 555, 745, 4)
        self.mask = torch.zeros(1, 555, 745)
        self.mask[0, 550, 741] = 1
        for mode, side in (("crop", 512), ("crop_detail", 1024)):
            with self.subTest(mode=mode):
                self.decoder.decode.return_value = (torch.ones(1, side, side, 3),)
                with patch.object(anima_control, "apply_anima_control", return_value="patched") as apply:
                    result, alpha = self.run_edit(edit_area=mode, grow=2, model_patch="weights")
                pixels = self.encoder.encode.call_args.args[1]
                self.assertEqual(pixels.shape, (1, side, side, 3))
                self.assertTrue(torch.equal(pixels, apply.call_args.args[2]))
                self.assertEqual(apply.call_args.kwargs["mask"].shape, (1, side, side))
                self.assertEqual(alpha.sum(), 25)
                self.assertTrue(torch.equal(result[alpha == 0], self.image[alpha == 0]))
                self.assertTrue(torch.equal(result[..., 3], self.image[..., 3]))
                torch.testing.assert_close(result[0, 550, 741, :3], torch.ones(3))
        self.mask[0, 0, 0] = 1
        self.decoder.decode.return_value = (torch.ones(1, 576, 768, 3),)
        result, alpha = self.run_edit(edit_area="crop")
        self.assertEqual(alpha.sum(), 2)
        self.assertTrue(torch.equal(result[alpha == 0], self.image[alpha == 0]))
        with self.assertRaisesRegex(ValueError, "edit area"):
            self.run_edit(edit_area="invalid")

    def test_mismatched_decode_is_not_resized(self):
        self.decoder.decode.return_value = (torch.ones(1, 32, 32, 3),)
        with self.assertRaisesRegex(ValueError, "matching Anima VAE"):
            self.run_edit()
