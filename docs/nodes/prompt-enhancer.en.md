# Prompt enhancement for MOSS and Krea2

[Find a node](README.en.md) · [First image](../../README.en.md) · [한국어](prompt-enhancer.ko.md)

**AiO rewrites only the fields marked PE, just before image generation.** Studio keeps the original text and string outputs. PE uses the local text encoder selected in Input and ComfyUI's [Generate Text](https://github.com/Comfy-Org/ComfyUI/blob/v0.50.0/comfy_extras/nodes_textgen.py).

[Assign MOSS boxes](moss-prompt-studio.en.md) · [Write Krea2 captions](krea2-prompt-studio.en.md)

## Try a workflow

Download the [MOSS example](../example_workflows/EasyUse_Anima_MOSS_PE_release_en.json) or the [Krea2 example](../example_workflows/EasyUse_Anima_Krea2_PE_release_en.json) and drop it into ComfyUI. Select your local model, text encoder and VAE in Input if your filenames or folders differ.

Both examples enhance only the rainy platform description and show a preview with saving and Spectrum turned off. The MOSS example also enables L32 and phrase weights.

![Krea2 Studio with only Scene checked](../assets/images/guide/krea-en.jpg)

## Connect the nodes

1. Add MOSS Prompt Studio, MOSS Prompt Studio Advanced or Krea2 Prompt Studio from `EasyUse Anima/Prompt`.
2. Connect the first output, `EASYUSE_ANIMA_PROMPT_DATA`, through **Prompt Enhancer Settings (PE) → Easy Use Anima Input → AiO Generator**. Choose the [matching model files and CLIP type](anima-aio-generator.en.md).
3. Select **PE** on a field. A direct Studio → Input connection uses the default instruction. Turn **enabled** off on the settings node to compare with the originals. Bypassing the settings node restores the defaults.

Existing workflows start with PE off. Blank, disabled or unassigned fields are skipped. Negative fields have their own switches. At CFG 1 a negative prompt may have little effect.

## Edit the instruction

![The PE switch and system instruction next to the Krea2 model selectors](../assets/images/guide/settings-en.jpg)

The same instruction runs separately on each selected field. By default it asks for a short lighting or texture detail in positive fields and a list of exclusions in negative fields. Each request sees only its own text. To keep an art style fixed, put it in an unchecked field and enhance the scene separately.

- **MOSS** offers separate scene, negative and per-box description switches. In Advanced, select PE beside the field name. Shared fields run once across targets. Tag correction precedes PE. Coordinates, palettes and exact box lettering stay outside PE. Weights and L32 follow it.
- **Krea2** combines named fields in order, separated by newlines on each side. Add fields with **+ Prompt**. Keep exact syntax or names in separate unchecked fields.

Edit the system instruction to describe how each field should be rewritten. For instance, try `Keep the original medium. Describe the reflections on wet pavement in one English sentence.` A blank instruction restores the default. The PE seed is independent of the image seed. The token limit applies per field. A temperature of zero selects greedy decoding.

The same AiO instance reuses the previous run's field results while the input, field role, instruction, PE settings and encoder stay unchanged. Later Highres, Detailer and USDU stages do not repeat enhancement.

## See the result

Inspect `prompt_data.prompt_enhancement.fields` in the AiO `metadata_json` output for each original and result. An empty response or a change to protected expressions such as weights or quoted words keeps the original and records a `fallback` reason. To lock a result, paste it back into its field and clear PE.
