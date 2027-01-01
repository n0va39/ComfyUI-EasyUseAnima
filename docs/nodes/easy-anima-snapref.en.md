# Easy Anima SnapRef

[Find a node](README.en.md) · [First image](../../README.en.md) · [한국어](easy-anima-snapref.ko.md)

Choose which sampling stages of [AiO Generator (Anima)](anima-aio-generator.en.md)
use a character reference, an art style or both. The generator supplies each
stage's model, CLIP and VAE. The external SnapRef pack processes the references.

## First image

1. Copy the [Anima node folder](https://github.com/ArcAnima/SnapRef/tree/main/comfyui_nodes/snapref)
   from ArcAnima into `ComfyUI/custom_nodes/snapref/`, including the `web` directory.
   Check that `ComfyUI/custom_nodes/snapref/__init__.py` exists.
2. Read the [non-commercial license](https://huggingface.co/0ppxnhximxr/snapref-v3/blob/main/LICENSE.md)
   before downloading the [SnapRef v3 adapter](https://huggingface.co/0ppxnhximxr/snapref-v3).
   Place `snapref_v3.safetensors` in `ComfyUI/models/loras/`. Restart ComfyUI and refresh the browser.
3. Add **Easy Anima SnapRef** and connect its `aio_hook` output to the Anima
   generator's `aio_hook`. Select the adapter here only. Leave it out of the
   LoRA stack. The hook calls SnapRef for you.
4. Start with **Basic → Character**. Upload a portrait or pick a file from the
   root of `ComfyUI/input/`. Keep Strength and Fidelity at 1. Describe a new
   scene in the prompt, such as “waving on an autumn street”, and run the workflow.

The new node starts enabled. To compare results, fix the seed, run once,
turn off **Enabled** and run again. Workflows with the hook disabled or
disconnected can run without the SnapRef pack.

## Choose the stages

Basic, Advanced and Mix share the same stage selection. Selecting a stage in
SnapRef leaves it off if it is disabled in AiO. Clear all selections to
generate without references.

| Stage | Default | When to use it |
| --- | --- | --- |
| First pass | On | Apply the reference while creating the initial image. |
| Inpaint | On | [Redraw a mask](easy-use-anima-inpaint.en.md) in an external image or a captured result. |
| Highres | On | Keep the reference during the second sampling pass at a higher resolution. |
| Detailer | On | Guide redrawing of a local area such as the face. |
| USDU | On | Guide tile sampling in Ultimate SD Upscale. This setting has no effect on RTX VSR or ResShift. |

To introduce a reference only at higher resolution, select **Highres** alone
and enable Highres in AiO. If the reference composition repeats inside a crop
or tile, try clearing just Detailer or USDU.

If SnapRef and built-in Safe PAG target the same stage, AiO runs SnapRef
there and logs the skipped Safe PAG stage. To use both, try SnapRef on the
first pass and Safe PAG on Highres. Disabling SnapRef restores the saved
Safe PAG selection.

## Choose the panel

| Panel | Reference inputs | When to use it |
| --- | --- | --- |
| Basic | Up to eight files, each with its own strength | Choose Character, Character & style or Style. Select Mix here to assign each file its own role. |
| Advanced | First three files or `image_1` through `image_3` | Control reference resolution, caption, batches and guidance. |
| Mix | Characters in slots 1 and 2, styles in slots 3 and 4 | Set character and style strength separately. Each connected batch contributes all its images, up to eight images in total. |

An `IMAGE` connection takes precedence over the file in that slot. SnapRef
requests no connected images when disabled or when all stages are off.
It skips zero-strength inputs, using the group strengths in Mix. Replacing a
file overridden by a connection or set to zero strength does not trigger a rerun.

In Basic, connecting an image switches processing to SnapRef (Advanced). Use slots 1–3
in this case. For mixed roles with connected images, use the **Mix panel**.
For example, connect a portrait to `image_1` and a painting to `image_3`,
choose Character for the portrait, and describe the scene in the prompt.

When comparing against the original nodes, match the seed, model shift, panel
and input method. Use the final positive and negative prompts in the exact
order produced by Prompt Studio.
SnapRef reads files directly in Basic when no images are connected. Advanced
and Mix read files through ComfyUI's `LoadImage`. The same JPEG can decode
to slightly different pixel values.

## Tune the result

- **Character** keeps the subject and lets the prompt set the style.
  **Character & style** also borrows the look of the reference. For **Style**,
  describe the subject as well as the scene in the prompt.
- **Strength** is linear for each image. Set it to 0 to omit that image, 1 for normal influence
  or 2 for double. **Fidelity** starts at 1. Lower it to let the prompt change
  more details, such as clothing.
- **Two characters** assigns one reference per person, up to two people.
  Keep it off for several views of the same person. Advanced uses **Separate**
  while this option is on and restores your previous layout when you turn it off.
  Style-only pictures do not count as people.
- **Advanced** adds **Strength (log)**. Leave it at **0** for normal
  influence. A positive value increases the effect of all references.
  Start with 1 megapixel. Optionally describe the reference in the caption.
  By default only the first image of each batch is used. Enable **Use whole batch**
  to use the entire batch. **Separate** encodes each image independently.
  **Stitch** joins several images into one and removes their relative weighting.
- **Reference guidance** adds a model evaluation per step until **End fraction**.
  Adjust its strength and color correction separately. SnapRef ignores
  fidelity when using reference guidance or **Negative branch**.

## Save and reuse

The workflow stores references and stage selections on the SnapRef node
separately from the AiO profile. Saved four-stage selections keep their values.
Enable **Inpaint** on an existing node to use the reference in the mask.
To apply the reference only during generation, leave **First pass** selected
and clear the other stages. When moving a workflow, keep the input files with their original
names or reconnect the upstream image nodes.

The hook runs after the usual LoRAs and leaves each stage's sampler settings
intact. Within a run, SnapRef can reuse the patched model when the input model,
CLIP and VAE are identical. If any of them changes, it applies the reference
to the current stage's model.

When two SnapRef nodes target the same stage, one reference can replace the other.
Use **Mix** in one node to combine references or assign each node its own stages.

## Using Spectrum

Start with Anima Base 1.0 and the standard ComfyUI KSampler. When SnapRef splits
positive and negative conditions, DiT Spectrum Patch in Spectrum 2.15.0 can skip
prediction throughout a single-image run or fail on the first cached step with
a batch of two. Batch size here counts generated images, regardless of how many
reference pictures you supply.

**Turn off Spectrum prediction for the affected stage** and retry. Check Highres
separately. Reference guidance adds an extra evaluation without a reference.
We also recommend disabling prediction when using reference guidance or USDU
tile batches of two or more. AiO leaves your settings unchanged.

This hook is specific to Anima. For MOSS Base use the separate [MOSS SnapRef hook](anima-aio-generator.en.md#moss-snapref).
