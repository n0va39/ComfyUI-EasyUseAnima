# Krea2 references and MOSS drawing controls

[한국어](visual-reference.ko.md) · [Node index](README.en.md)

These inputs are experimental. Leave them disconnected to keep your existing workflow. Keep Studio → Easy Use Anima Input → the AiO for your model.

## Use a picture to describe a new Krea2 scene

**AiO** needs one Load Image. Connect its `IMAGE` to `reference_image` on Krea2 AiO. Describe the new scene in Studio. Try “Use the reference for flat ink colors. A girl with teal twin tails sits by the window of a flower-filled train.”

Qwen3-VL 4B reads the picture first. Only the following caption states reach the generator. The original setting can carry over and the character may change. Use one image. The encoder limits its long edge to 512 px. The negative prompt follows the usual path.

**Standard workflow** uses one **Easy Use Krea2 Reference Text Encode**. Connect the Krea2 `CLIP` and `IMAGE`, then enter your caption. Send `positive` to KSampler and use a separate CLIP Text Encode for `negative`.

## Place shapes and outlines in MOSS

Choose **one** input. Match the Studio resolution, with both dimensions divisible by 16. Put the matching file under `models/loras` and start with model strength 1. No files download automatically.

| Goal | Image input on MOSS AiO | Control LoRA |
| --- | --- | --- |
| Follow outlines on SFT | Thin white lines on black → `line_art` | [moss_image_sft_lineart_control_lora.safetensors](https://huggingface.co/thedeoxen/MOSS-Image-lineart-control-lora) |
| Separate figures from the background | One flat color per region → `color_map` | [moss_image_color_depth_control.safetensors](https://huggingface.co/Comfy-Org/MOSS-Image/tree/main/loras) |

**AiO** needs one Load Image and one LoRA stack node. Connect the image as shown above and send the corresponding `LORA_STACK` to `lora_stack`. Map colors identify regions. Describe the actual colors and materials in the prompt.

**Standard workflow** uses Load LoRA (Model Only) to send the adapted `MODEL` to KSampler.

- For a drawing, connect `CLIP`, `VAE` and `IMAGE` to one **Easy Use MOSS Line Art Encode**. Enter both prompts. Both use the same drawing.
- For regions, connect your existing positive and negative conditioning, `VAE` and `color_map` to one built-in **MOSS-Image Color/Depth Control**. Use this node for depth and timing controls too.
- Send the two outputs to KSampler’s `positive` and `negative`.

## Combining options

| Task | Works with | What to check |
| --- | --- | --- |
| Krea2 reference | Per-field PE in Studio | The reference path encodes a single caption. Choose Artist Mix `off` or `prompt`. |
| MOSS SFT line art | Line art control LoRA and both prompts | This path uses image tokens. In **Advanced**, turn off L32, phrase weighting and NegPip. Choose Artist Mix `off` or `prompt`. |
| MOSS region map | L32 and phrase weighting | Regions are added after text encoding. Disconnect line art. |
| [MOSS SnapRef](anima-aio-generator.en.md#moss-snapref) | Base first pass and L32 | Use drawing controls in a separate pass. Set both strengths to zero to skip the reference. |

AiO recognizes the standard Base, SFT and control LoRA filenames. Check the underlying model and control type if you use renamed or custom files.
