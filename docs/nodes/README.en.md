# Find a node by task

[First image](../../README.en.md) · [Examples](../example_workflows/README.md) · [한국어](README.ko.md)

Search for the names below in ComfyUI. Linked names open the guide or an example.

## Make an image

| Task | Node |
| --- | --- |
| Organize tags and send them to Anima AiO | [Anima Prompt Studio Advanced v2](anima-prompt-studio-advanced.en.md) |
| Draw boxes for objects, people and lettering | [MOSS Prompt Studio](moss-prompt-studio.en.md) |
| Assign a field to one or more boxes | [MOSS Prompt Studio Advanced](moss-prompt-studio.en.md#moss-prompt-studio-advanced) |
| Write the scene, subject and style in separate fields | [Krea2 Prompt Studio](krea2-prompt-studio.en.md) |
| Change the rewrite instruction for checked MOSS or Krea2 fields | [Prompt Enhancer Settings (PE)](prompt-enhancer.en.md) |
| Select model files and CLIP type for any of the three models | [Easy Use Anima Input](anima-aio-generator.en.md) |
| Generate with Anima and set Highres, Detailer or Save | [AiO Generator (Anima)](anima-aio-generator.en.md#anima) |
| Generate with MOSS and try L32 or phrase weights | [AiO Generator (MOSS)](anima-aio-generator.en.md#moss) |
| Select the MOSS layer with a regular KSampler | [Easy Use MOSS L32 Text Encode](moss-text-encode.en.md) |
| Weight phrases with or without L32 in KSampler | [Easy Use MOSS Prompt Weight + L32](moss-text-encode.en.md#phrase-weights) |
| Generate with Krea2 using Turbo defaults | [AiO Generator (Krea2)](anima-aio-generator.en.md#krea2) |

## Write and reuse prompts

| Task | Node |
| --- | --- |
| Join several prompt fields | [Anima Prompt Builder](anima-prompt-builder.en.md) |
| Edit tags with suggestions and color highlighting | [Anima Prompt Studio](anima-prompt-studio.en.md) |
| Get separate positive, negative and size outputs | [Anima Prompt Studio Advanced](anima-prompt-studio-advanced.en.md) |
| Reorder tags and format artist names for a model | [Anima Prompt Corrector](anima-prompt-corrector.en.md) |
| Correct a single prompt string | [Anima Prompt Corrector Simple](anima-prompt-corrector.en.md) |
| Request a prompt and resolution from NAIA | [Anima NAIA Random Prompt](anima-naia-random-prompt.en.md) |
| Expand wildcards outside Studio | [Anima Wildcard](anima-wildcard.en.md) |
| Save LoRA strengths, triggers and style prompts | [Anima LoRA Preset](anima-lora-preset.en.md) |
| Extract a LoRA stack from inline tags in Studio | [Anima Prompt Studio Advanced LoRA](../wildcards.en.md#lora) |
| Extract a LoRA stack after expanding wildcards | [Anima Wildcard LoRA](../wildcards.en.md#lora) |
| Try a 28-block LoRA stack on Anima 2.9B (experimental) | [Anima 2.9B LoRA Stack Loader](anima-lora-preset.en.md#anima-29b) |

## Guide the image

| Task | Node |
| --- | --- |
| Reference a character or style in MOSS Base | [Easy MOSS SnapRef Hook](anima-aio-generator.en.md#moss-snapref) |
| Use character and style references at selected Anima stages | [Easy Anima SnapRef](easy-anima-snapref.en.md) |
| Use IP-Adapter for the first Anima pass | [Easy Anima IP-Adapter Hook](anima-ipadapter-hook.en.md) |
| Guide composition with line art, poses or region maps | [Easy Anima ControlNet (LLLite) and AiO Hook](easy-use-anima-control.en.md) |
| Redraw part of an image or a first-pass or Highres result | [Anima AiO Inpaint and Easy Use Anima Inpaint](easy-use-anima-inpaint.en.md) |
| Adjust detail in hair, fabric and scenery | [Easy Use Detail Daemon](easy-use-detail-daemon.en.md) |
| Use Krea2 references or MOSS line art and region maps | [Krea2 Reference / MOSS Line Art](visual-reference.en.md) |
| Reduce late negative predictions on Anima and MOSS | [Easy Use CFG Cutoff / Hook](easy-use-cfg-cutoff.en.md) |
| Apply built-in Safe PAG to the model | [Easy Anima Safe PAG](easy-anima-safe-pag.en.md) |
| Mix artist tags separately from the main prompt | [Anima Artist Mix Conditioning](anima-artist-mix-conditioning.en.md) |
| Assign prompt fields to numbered masks | [Anima Prompt Studio Regional](../example_workflows/EasyUse_Anima_regional_prompt_release_ko.json) (Korean JSON) |
| Send the masked prompts to KSampler | [Anima Regional Conditioning](../example_workflows/EasyUse_Anima_regional_prompt_release_ko.json) (Korean JSON) |

## Resize and save

| Task | Node |
| --- | --- |
| Scale to a size multiple while keeping the aspect ratio | [Anima Image Scale By Multiple](anima-image-scale-by-multiple.en.md) |
| Align crop sizes for Impact Detailer | [Anima Detailer Align Hook](anima-detailer-align-hook.en.md) |
| Save PNG, JPEG or WebP outside AiO | [Easy Save Image](easy-image-output.en.md) |
| Add A1111 generation details to a saved image | [Easy Image Metadata](easy-image-output.en.md) |
| Look up a model on Civitai by hash or AIR | [Easy Civitai Lookup](easy-image-output.en.md) |

## Connect to other workflows

| Task | Node |
| --- | --- |
| Split the prompt data into individual outputs | [EASYUSE_ANIMA_PROMPT_DATA](anima-prompt-studio-advanced.en.md) |
| Build conditioning, a model and a latent for a sampler | [Anima Prompt Data Conditioning](anima-prompt-studio-advanced.en.md) |
| Chain multiple AiO hooks | [Anima AiO Hook Combine](../extensions/aio-hooks.en.md) |

[Wildcard syntax](../wildcards.en.md) · [Autocomplete CSV](../autocomplete-csv.en.md) · [AiO Hook API](../extensions/aio-hooks.en.md) · [Release notes](../../RELEASE.md)
