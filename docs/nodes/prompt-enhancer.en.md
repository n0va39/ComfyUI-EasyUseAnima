# Prompt enhancement for MOSS and Krea2

[Find a node](README.en.md) · [First image](../../README.en.md) · [한국어](prompt-enhancer.ko.md)

**AiO asks for one sentence from the checked fields in each scene or box.** Unchecked fields stay out of the request and keep their original wording in the final prompt. Studio keeps the original text and string outputs. PE runs just before image generation using the local text encoder selected in Input and ComfyUI's [Generate Text](https://github.com/Comfy-Org/ComfyUI/blob/v0.50.0/comfy_extras/nodes_textgen.py).

[Assign MOSS boxes](moss-prompt-studio.en.md) · [Write Krea2 captions](krea2-prompt-studio.en.md)

## Try a workflow

Download the [MOSS example](../example_workflows/EasyUse_Anima_MOSS_PE_release_en.json) or the [Krea2 example](../example_workflows/EasyUse_Anima_Krea2_PE_release_en.json) and drop it into ComfyUI. Select your local model, text encoder and VAE in Input if your filenames or folders differ.

Both examples enhance only the train interior description and show a preview with saving and Spectrum turned off. The MOSS example also enables L32 and phrase weights.

![Krea2 Studio with only Scene checked](../assets/images/guide/krea-en.jpg)

## Connect the nodes

1. Add MOSS Prompt Studio, MOSS Prompt Studio Advanced or Krea2 Prompt Studio from `EasyUse Anima/Prompt`.
2. Connect the first output, `EASYUSE_ANIMA_PROMPT_DATA`, through **Prompt Enhancer Settings (PE) → Easy Use Anima Input → AiO Generator**. Choose the [matching model files and CLIP type](anima-aio-generator.en.md).
3. Select **PE** on a field. A direct Studio → Input connection uses the default instruction. Turn **enabled** off on the settings node to compare with the originals. Bypassing the settings node restores the defaults.

AiO reads checked fields from top to bottom and puts the result **where the first checked field was**. An unchecked line between two selections follows the combined sentence. Blank, disabled or unassigned fields are skipped. Negative fields are grouped separately as exclusions. At CFG 1 they may have little effect.

## Customize a sample

![The PE switch and system instruction next to the Krea2 model selectors](../assets/images/guide/settings-en.jpg)

1. Right-click the **Prompt Enhancer Settings (PE)** title and choose **PE instruction samples → Light and reflections**. You can also try Anime cel shading, Graphic cartoon, Watercolor or Hair and fabric.
2. Review the instruction and confirm to replace the current text. Edit the lighting sentence in the node, for example `Describe how window light falls on the pink flowers.` The workflow saves your edits. Leave the instruction blank to use the default.
3. In the Krea2 example, check PE for the scene and Miku, leaving the art style unchecked. AiO rewrites the subway and character together, then appends your original style. Replace the example's instruction first because it asks for the setting alone.

- **MOSS** handles the scene and each box separately. In Advanced, a shared field joins the other checked descriptions assigned to each box. Tag correction precedes PE. Coordinates, palettes and exact box lettering stay outside PE. Weights and L32 follow it.
- **Krea2** combines named fields in order, separated by newlines on each side. Add fields with **+ Prompt**. Keep exact syntax or names in separate unchecked fields.

Existing workflows with multiple selections on one target now combine them too. To reuse a previous result exactly, paste it into a single field, turn PE off and disable the duplicates.

The PE seed is independent of the image seed. The token limit applies to each combined response. A temperature of zero selects greedy decoding. AiO can reuse the previous result if the checked text, role, instruction, PE settings and encoder stay unchanged. Highres, Detailer and USDU do not repeat enhancement.

## See the result

In the AiO `metadata_json` output, open `prompt_data.prompt_enhancement.fields`. Compare `text` with `result`. For combined requests, `field_ids` lists the selected fields in order. An empty response or a change to protected syntax such as weights or quoted words restores the original caption in its original order and records a `fallback` reason.
