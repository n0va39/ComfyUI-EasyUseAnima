# Anima AiO Inpaint · Easy Use Anima Inpaint

[Find a node](README.en.md) · [First image](../../README.en.md) · [한국어](easy-use-anima-inpaint.ko.md)

Paint the part of one image you want to change. To recolor a jacket, paint the jacket white and leave the face and background black.

## Edit in AiO

Keep the [Studio → Input → AiO](anima-aio-generator.en.md#anima) connections. Connect `inpaint` from **Anima AiO Inpaint** to `inpaint` on **AiO Generator (Anima)**. Disconnect this input to return to ordinary generation.

- **Existing image** — Select `external` and connect the image and mask from **Load Image**. AiO edits the source in place of first-pass generation, then runs Highres and the remaining enabled stages. Disconnect first-pass-only control hooks. Connect inpaint LLLite weights to the editor’s `model_patch`.
- **Intermediate image** — Choose `capture_first_pass` or `capture_highres` and queue once. AiO returns a preview and stops at that stage. Keep Highres enabled to capture or resume a Highres result.
- **Redraw** — On the inpaint node, open **Edit mask**, paint the area and click **Apply**. The mode changes to `inpaint`. Queue again. To use an external MASK instead, clear the strokes, connect a matching-size MASK and select `inpaint`. Use one mask source at a time.
- **Proceed unchanged** — Select `continue` and queue again to resume with the captured image and latent. Processing starts after the captured stage. A Highres capture skips the Highres pass on resume.

Leave `edit_prompt` blank to use the Studio positive conditioning. Text entered here replaces the entire positive prompt for the edit only. The negative conditioning stays the same. Try changes here and in the edit node's `seed` while keeping Studio unchanged. Each retry starts from the original capture.

### Replace a character from a reference

1. Pick [kohya Inpainting v2 or Kawai Inpaint](easy-use-anima-control.en.md) in **ModelPatchLoader**. Put the selected file in `models/model_patches` and connect the loader to `model_patch` on **Anima AiO Inpaint**.
2. Add the reference to [Easy Anima SnapRef](easy-anima-snapref.en.md), choose **Character** and connect `aio_hook` to the generator. Enable **Inpaint**. To introduce the character only during the edit, select **Inpaint** alone.
3. Mask the character and leave room for the new hairstyle. Keep objects such as a bouquet outside the mask. Describe the scene and expression in `edit_prompt`. Leave out the original name, hair color and outfit.
4. If the original hairstyle persists, try increasing the editor's `denoise` up to 1.0. This can also change the pose. Reduce `feather` for double edges. If the whole image looks soft, check the edit with Highres and later passes disabled.

For a standalone edit, connect the original Anima **SnapRef** node's `MODEL` to `model` on **Easy Use Anima Inpaint**. Connect one **ModelPatchLoader** as above. Leave `model_patch` empty if the same LLLite weights are already applied upstream.

### When to capture again

The server retains up to four captures in memory with a combined image and latent limit of 512 MiB. New captures evict the oldest entries as needed. Saved strokes and preview details cannot restore a missing source. Capture again after a server restart, eviction or node replacement. Save a separate image and use `external` for longer-term reuse.

Keep the same editor and generator, model, LoRAs, Studio prompts, dimensions and first-pass sampling settings. Auto-changing generation seeds revert to the captured seed on resume. Highres captures also check Highres and model patch settings. If the source settings have changed, restore them or capture again.

## Refine small details

On either inpaint node, mask an eye or a hair ornament and set **edit_area** to `crop_detail`. If an object changes size or a hand moves, try `crop` or `full`.

| Edit area | How it works |
| --- | --- |
| `full` (default) | Keep the whole image in view while editing the mask. |
| `crop` | Edit a crop around the mask at the original resolution. |
| `crop_detail` | Enlarge a crop by up to 2× when its long edge is below 1024 px, then shrink it back. |

One crop covers all strokes. Growth and feathering use source pixels. The composite keeps the original dimensions and every pixel outside the applied mask.

## Edit with a standalone node

**Easy Use Anima Inpaint** (`EasyUseAnimaInpaint`) · `EasyUse Anima/Image`

Inputs `model` · `vae` · `positive` · `negative` · `image` · `mask` · optional `model_patch`

Outputs `image` · `applied_mask`

## Mask and edit settings

1. Open the source in **Load Image**, paint the edit in **Mask Editor**, save it and connect both IMAGE and MASK. Masks from other nodes must match the source width and height. For a batch, select one image and its corresponding mask first.
2. Connect an Anima MODEL, its matching VAE and the positive and negative CONDITIONING for the desired result. If the prompt still names the old color, replace it.
3. Lower `denoise` from the default 0.8 to retain more of the original shape. Keep the source and `seed` fixed when comparing changes to `steps`, `cfg`, `sampler_name` or `scheduler`.
4. Preview `applied_mask` with **Mask to Image**. `invert_mask` swaps white and black. `grow` expands the selection in source pixels. `feather` softens the blend inside that expanded boundary. Reduce it if thin strokes fade. Empty input masks are rejected even with inversion enabled.
5. Basic masked editing requires no extra weights. For four-channel Anima LLLite inpainting, connect **ModelPatchLoader** to `model_patch`. The patch sees the expanded selection at values of 0.5 or higher. Adjust its influence with `strength` and its active interval with `start_percent` and `end_percent`. The start must precede the end.

See [LLLite weights and installation](easy-use-anima-control.en.md). For AiO edits, connect the patch directly to the inpaint node. An `aio_hook` applies only to the generation passes that actually run.

## What stays unchanged

Sampling pads the right and bottom edges to multiples of 32 and crops back to the source size. The output `image` preserves pixels where `applied_mask` is zero and keeps the original alpha channel for RGBA inputs. Further full-frame processing or lossy compression may change pixels outside the mask.
