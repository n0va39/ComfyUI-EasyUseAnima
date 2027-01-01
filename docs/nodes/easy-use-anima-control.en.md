# Easy Anima ControlNet (LLLite) · Easy Anima ControlNet Hook (LLLite)

[Find a node](README.en.md) · [First image](../../README.en.md) · [한국어](easy-use-anima-control.ko.md)

Guide Anima with line art, a pose or a flat-color region map. These nodes use ComfyUI's built-in `ModelPatchLoader` and `AnimaLLLiteApply`. No external ControlNet extension is required.

## Connect

1. Choose a patch below, place it in `ComfyUI/models/model_patches/` and refresh the model list.
2. Connect the `MODEL_PATCH` output of `ModelPatchLoader` to `model_patch` and your RGB image to `image`.
3. **Standalone** workflows use Anima MODEL → **Easy Anima ControlNet (LLLite)** → sampler MODEL. For **AiO**, connect `aio_hook` from **Easy Anima ControlNet Hook (LLLite)** to `aio_hook` on [AiO Generator (Anima)](anima-aio-generator.en.md#anima).
4. Start with strength 1 and the full 0–1 interval. Compare with strength 0 at the same seed.

## Choose a model and patch

For [Anima Base 1.0](https://huggingface.co/circlestone-labs/Anima/tree/main/split_files), place `anima-base-v1.0.safetensors` in `models/diffusion_models/`, `qwen_3_06b_base.safetensors` in `models/text_encoders/` and `qwen_image_vae.safetensors` in `models/vae/`.

- For sketches and line art, try [kohya's Any-Test-Like v2](https://huggingface.co/kohya-ss/Anima-LLLite/tree/main), file `anima-lllite-any-test-like-v2.safetensors`.
- For [masked editing](easy-use-anima-inpaint.en.md), choose four-channel weights such as `anima-lllite-inpainting-v2.safetensors` from the same repository or [Kawai's](https://huggingface.co/kawaimasa/Anima_Kawai_Inpaint_ControlNet-LLLite/tree/main) `anima_kawai_inpaint_lllite.safetensors`.

The core loader reads Anima LLLite v2 checkpoints with named block keys from `model_patches`. If your files are under `models/controlnet/`, register their dedicated subfolder as an extra `model_patches` path in ComfyUI to reuse them. A regular `CONTROL_NET` output cannot connect here. Model dimensions and target blocks must match. Filenames alone cannot establish compatibility or intended use. Check each publisher's terms before use.

## Prepare the image

| Weights | Input |
| --- | --- |
| 3-channel line art or pose | Use the RGB format specified by the author and leave `mask` disconnected. For example, [toyxyz 6200](https://huggingface.co/toyxyz/Anima_ControlNet-LLLite) expects a shaded 3D human mesh on black. |
| 3-channel regional | Fill each object with a distinct solid color. Use a black background for [toyxyz 4335](https://huggingface.co/toyxyz/Anima_ControlNet-LLLite/blob/main/docs/anima_regional_4335.md) or white for [Sen-sou exp v3](https://huggingface.co/Sen-sou/Anima-LLLite-Regional-Controlnet). Colors guide placement. They do not assign prompts to people automatically. |
| 4-channel inpainting | Connect the source RGB image and a matching-resolution `mask`. Core treats values ≥ 0.5 as editable. The patch alone does not composite the original pixels outside the mask. |

Prepare images at generation size when possible. Core center-crops and resizes mismatched images, which can shift region boundaries. Use one image for AiO. For standalone sampling, match the sampler batch or share one image across the batch. Supply one mask or one per image.

## Scope

- `strength` ranges from −10 to 10. Zero returns the input model after validation. Use `0 ≤ start_percent < end_percent ≤ 1` on the model's full noise schedule.
- `stage` defaults to `first_pass`. Choose `highres` for the enabled Highres pass alone or `both` for each pass. The hook does not carry over to Detailer or Upscale. A first-pass hook bypasses the first-pass cache even at zero strength.
- To combine controls, chain standalone ControlNet (LLLite) nodes through MODEL or connect hooks in order through `Anima AiO Hook Combine`. Applying the same weights object twice in one stage raises an error. Separately loaded copies of the same file cannot be detected. Avoid reapplying weights already connected to the inpainting stage.
