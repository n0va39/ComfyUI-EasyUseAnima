# MOSS Prompt Studio

[Find a node](README.en.md) · [First image](../../README.en.md) · [한국어](moss-prompt-studio.ko.md)

Use **MOSS Prompt Studio** for a scene with a description on each box. Choose **MOSS Prompt Studio Advanced** to share a field across several boxes. Find both under `EasyUse Anima/Prompt`.

[Open example](../example_workflows/EasyUse_Anima_MOSS_PE_release_en.json) · [Choose model files](anima-aio-generator.en.md#moss) · [Per-field PE](prompt-enhancer.en.md)

Choose **Edit regions** to edit boxes and prompts in the same window as [Anima Regional](anima-regional.en.md). **Selected region** filters fields by box. **All prompts** includes the scene and every box. Check the raw text in **Preview**, then choose **Apply** to save to the node or **Cancel** to discard edits.

Basic uses one description per box. In Advanced, check several colored targets to share a field. Fields without targets are skipped. Choose **Tags** on a positive field for highlighting and autocomplete. MOSS uses rectangular boxes. Hover over a gray tool for the reason it is unavailable.

In the [two-character example](../example_workflows/EasyUse_Anima_MOSS_BBox_Studio_release_en.json), swap the targets of the blue and red hair fields. MOSS treats boxes as layout guidance and may reverse the subjects. It can help to describe the first person as being on the left and the second on the right in the scene, then keep each box description short. Use NegPip On or Off when combining boxes with negative text.

![Miku in box 1 on the left and a HANA sign in box 2 on the right](../assets/images/guide/moss-en.jpg)

Select box 2 and edit `HANA` below the canvas. Describe the color and shape in the **Destination sign** prompt field.

## MOSS Prompt Studio Advanced

For a regular KSampler, see [L32 and phrase weight wiring](moss-text-encode.en.md).

1. Choose a resolution bucket or use Custom for dimensions in multiples of 16.
2. Draw two BBoxes directly below the resolution picker. Name them Left and Right. Choose object, character or text and optionally add colors. Enter literal lettering on the text box itself.
3. Use the first positive field for the scene. Click **+ Prompt** to add more fields. Each new field targets the selected box, or the scene if there are no boxes. Edit the name and check any combination of targets.

| Name | Checked targets | Example |
| --- | --- | --- |
| Composition | Scene | Two lighthouses on a coastline at sunset. |
| Shared details | BBox 1, BBox 2 | A tall lighthouse with white walls. |
| Right roof | BBox 2 | Blue roof. |

Fields for the same target are joined in display order with line breaks. Field and BBox names stay in the editor. Disabled fields and fields with no targets are skipped. Deleting a box clears only its selections. The remaining assignments survive renumbering.

Each positive field accepts a literal caption or MOSS tags. Only tag fields are reordered. The default negative field targets the whole scene. Checking a box in a negative field sends a separate layout to the negative encoder with the specified position and description, omitting positive colors and lettering. Layouts guide generation. Actual placement and the effect of negative prompts depend on the model.

## First image with the basic MOSS Prompt Studio

1. Connect `EASYUSE_ANIMA_PROMPT_DATA` to `Easy Use Anima Input`. Select the [MOSS model, encoder and VAE](anima-aio-generator.en.md), set CLIP type to `moss_image` and connect Input to `AiO Generator (MOSS)`.
2. Choose dimensions divisible by 16, for example 1152×768. In `caption` mode enter `A coastal travel poster with a red lighthouse at sunrise.`
3. Drag in the lower left to draw an **Object** and describe it as `A red lighthouse on a cliff`. Draw a **Text** box at the top. Enter `Bold blue capitals` as the description and `HARBOR` in the text field. The text field preserves commas, spaces and line breaks.
4. Choose **Character** for a person. Optionally pick a color and click the adjacent `+` to add it. Click a swatch to remove it. Each box accepts up to five colors.

Drag the inside of a box to move it or its edges and corners to resize it. Click **+ Region** before drawing, or hold Shift and drag, to start inside another box. Click an overlap to select the smallest box. **Alt+click** the same spot to cycle through the others. On touch screens, pick a box from the numbered list.

In Advanced, select a box to see its linked prompts. **+2** means the second positive field and **−1** the first negative field. Click a field name to jump to it. The labels show PE, empty and disabled fields. A box without an active description is omitted unless it has lettering to render.

Use **↶** next to **Delete** to restore boxes one at a time, most recent first. This brings back position, colors, lettering and links to fields that still exist. Reopening the workflow clears this history.

## Prompt handling

- `caption` keeps your scene wording. The [OpenMOSS guide](https://github.com/OpenMOSS/MOSS-Image/blob/main/USERGUIDE.md) recommends English and supports other languages too. Leave the negative prompt empty or enter one separately.
- `tags` applies [MOSS tag ordering](anima-prompt-corrector.en.md) to the scene alone. Descriptions, rendered text and the negative prompt stay literal.
- An empty canvas produces a plain prompt. Regions are stored relative to the canvas. At execution, [ComfyUI's native converter](https://github.com/Comfy-Org/ComfyUI/blob/v0.50.0/comfy_extras/nodes_moss_image.py) builds layout JSON at the current image size. Layout guides placement. The model can still draw beyond a box.
- For a separate sampler, connect `positive_prompt` and `negative_prompt` to separate CLIP Text Encode nodes. Use the same `width` and `height` for the latent image. Reordering or appending tags to the JSON breaks the layout. Leave the negative prompt empty when combining boxes with NegPip Turbo. NegPip On keeps the negative prompt separate.

Regions require ComfyUI's Create Bounding Boxes and MOSS-Image Layout Prompt modules, tested on ComfyUI 0.50.0. Existing Anima studios and Regional mask workflows keep their saved format.
