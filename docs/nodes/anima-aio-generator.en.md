# AiO Generator (Anima / MOSS / Krea2)

[Find a node](README.en.md) · [First image](../../README.en.md) · [한국어](anima-aio-generator.ko.md)

Connect **Studio → Easy Use Anima Input → AiO Generator**. Use Studio's first output, `EASYUSE_ANIMA_PROMPT_DATA`. All three models use the same Input node. Match the generator to your model.

Hover over a gray control to see what unlocks it. Conflicting options update in both directions in the open dialog. Performance and stage hints on enabled controls leave the choice available. With MOSS Studio connected, set PE and boxes in Studio.

| Studio | Input `clip_type` | Generator | Example |
| --- | --- | --- | --- |
| [Anima Prompt Studio Advanced v2](anima-prompt-studio-advanced.en.md) | `qwen_image` | [AiO Generator (Anima)](#anima) | [Anima JSON](../example_workflows/EasyUse_Anima_First_Image_release_en.json) |
| [MOSS Prompt Studio or Advanced](moss-prompt-studio.en.md) | `moss_image` | [AiO Generator (MOSS)](#moss) | [MOSS JSON](../example_workflows/EasyUse_Anima_MOSS_PE_release_en.json) |
| [Krea2 Prompt Studio](krea2-prompt-studio.en.md) | `krea2` | [AiO Generator (Krea2)](#krea2) | [Krea2 JSON](../example_workflows/EasyUse_Anima_Krea2_PE_release_en.json) |

In MOSS and Krea2, checking **PE** applies the default instruction to that field. To write your own, add [Prompt Enhancer Settings (PE)](prompt-enhancer.en.md) between Studio and Input.

[Model files](../../README.en.md#installation) · [Sampling](#sampler-modes) · [Saving](#saving-and-reproducibility) · [Optional packs](#required-node-packs)

Try the default settings for your first image. For MOSS and Krea2, open **Input guide** beside the model name to check which files to select.

For a second pass or a local touch-up, open **Optional stages** below the scheduler and enable Highres, Detailer, Upscale or Postprocess. The heading lists the stages you turned on. These stay visible when you collapse the list or reopen the workflow.

## Anima

Select the Anima model, Qwen Image VAE and Qwen3 0.6B Base in Input.

### Basic Wiring

1. Connect prompt data from `Anima Prompt Studio Advanced v2` to `Easy Use Anima Input`.
2. In `Easy Use Anima Input`, select the ANIMA diffusion model, VAE, and CLIP separately.
3. Connect `Easy Use Anima Input` to the generator's `easy use anima input` socket.
4. Optionally connect `LORA_STACK` from `Anima LoRA Preset` to `lora_stack`.
5. To use an AiO extension, connect its `EASYUSE_ANIMA_AIO_HOOK`
   output to `aio_hook`. Compose multiple hooks with `Anima AiO Hook Combine`.
   Use the [Anima ControlNet Hook (LLLite)](easy-use-anima-control.en.md) for line art, poses or region maps.
6. To redraw a region, connect [Anima AiO Inpaint](easy-use-anima-inpaint.en.md) to `inpaint`. Supply an external image and mask or capture the first pass or Highres, paint a mask and queue again.

![AiO Generator (Anima)](../images/aio-generator-node.png)

`AiO Generator (Anima)` consumes the dedicated context from `Easy Use Anima Input`
and runs prompt encoding, first-pass sampling, optional Highres, optional
Detailer, and image saving in one output node. Prompt editing stays upstream in
Prompt Studio, so the generator UI does not expose prompt fields.

When Mod Guidance follows the prompt data and only the negative switch is
on, AiO includes negative quality tags in the regular negative prompt.
Enable positive Mod Guidance as well to apply the quality difference to the model.

## MOSS

MOSS requires a core MOSS-capable ComfyUI build (validation target v0.50.0).
Select a MOSS diffusion model, Qwen3.5 9B text encoder, CLIP type `moss_image`,
and FLUX.2 VAE in Input. Defaults: 25 steps, CFG 2.5, er_sde, simple, shift 5.
Width and height must be multiples of 16. Family selection does not download or
replace the selected resource files.

### MOSS layer selection and phrase weights

For a regular KSampler, see the [standalone wiring diagrams](moss-text-encode.en.md).

Open **Advanced → Conditioning** in `AiO Generator (MOSS)`.
Both features default to off. Negative encoding stays unchanged. They reuse the
[standard MOSS files](https://huggingface.co/Comfy-Org/MOSS-Image) without
additional weights or a KJNodes or MossYume installation. Tested on ComfyUI v0.50.0.

| Setting | Behavior |
| --- | --- |
| MossYume L32 | Off uses native encoding. L32 normalizes the last block output and closely matches native MOSS. L32 + α = 1.23 scales only the last block's contribution before normalization. Blank text uses native encoding. |
| MOSS prompt weights | `(pink bouquet:1.25)` emphasizes a phrase, `(fog:0.5)` weakens it and `(hat:-1)` reverses the value vector. Removal is not guaranteed. Only marked occurrences are affected. |
| Weight strength | Defaults to 1, range 0–4. At zero, markup is stripped and bracket offsets still apply. |

With weights enabled, the encoder removes Prompt Studio's escapes on inline
parentheses. This treats `\(pink bouquet:1.25\)` as emphasis. Parentheses without
a numeric weight stay literal. `a [cat|fox:-1] in snow` encodes two sentences and joins
them with a −1 attention bias on the second sentence. Multiple groups advance
together, cycling shorter lists. More alternatives use more tokens and memory.

L32 works with NegPip On and Turbo. Choose either Prompt Weight or NegPip because both parse the same weight syntax.
Prompt Weight works with Artist Mix `off`, `prompt`, `exact`, `composite_exact` and `late_exact`.
Blending token embeddings can misalign phrase weights. With `prompt_data`, the incoming mix mode determines compatibility.
Highres, Detailer and USDU reuse
the conditioning. When USDU excludes general text, the new positive prompt
is encoded with the same settings.

### MOSS model features

MOSS Studio owns its layout and PE selections. Whole-caption enhancement and pasted layout JSON apply to plain inputs only. SLG is independent of the prompt source.

Advanced Options contains a separate **MOSS settings** section. SLG defaults
to off and prompt mode to Original, so opening existing workflows does not enhance their text.

- **SLG**: Uncond changes the negative branch; Standard adds a prediction pass.
  Select layers (default 22), start/end and first-pass/Highres/Detailer/USDU scopes.
  Uncond needs a negative branch, normally skipped at CFG 1. Standard's official range is 0.01–1.
- **Prompt enhancement**: run ComfyUI `TextGenerateV2` with the selected MOSS encoder.
  This costs additional inference time. Set seed, output length and sampling controls;
  execution metadata records both input and the caption actually used.
- **Layout JSON**: paste the official `summary`/`items` object, or leave the editor
  empty to use the input prompt's JSON. The core `MOSSImageLayoutPrompt` string output
  can feed the existing prompt path. Coordinates are pixels relative to the canvas centre;
  match the layout's dimensions to the first-pass resolution. Original mode also preserves
  directly supplied layouts. NegPip On works with Layout. Turbo appends negative text to the
  JSON, so leave the negative prompt empty when combining Turbo and Layout.
  Layout and enhancement use a complete caption. Set Artist Mix to `off` or `prompt`.

MOSS captions retain their newlines and quoted text, and layouts are not rewritten as tag lists.
The model's advertised 4K-token context is separate from the text-generation output limit.
Future reference-image generation and GIF features are not advertised as currently supported.
[Official MOSS feature and Layout guide](https://github.com/OpenMOSS/MOSS-Image/blob/main/USERGUIDE.md).

### MOSS SnapRef

Use one reference in the first pass of MOSS-Image **Base**. Choose Base in Input. SFT is unsupported. Use [line art and region maps](visual-reference.en.md) in a separate pass.

1. Install the [SnapRef Moss node folder](https://github.com/ArcAnima/SnapRef/tree/main/comfyui_nodes/snapref_moss) in `ComfyUI/custom_nodes/snapref_moss`. Put one [v4 adapter](https://huggingface.co/0ppxnhximxr/SnapRef-Moss-v4) in `models/snapref_moss/` and restart. Anima uses its own adapter.
2. Connect **Load Image → Easy MOSS SnapRef Hook → AiO Generator (MOSS) `aio_hook`**. This adds one hook. Choose the file you installed. Optional white mask pixels exclude parts of the reference.
3. Start with character 1 and style 0 for character only. Use 0 and 1 for style only. Raise both for a shared reference or set both to zero to skip it. The default keeps the background. For character cutouts, use a mask or check the provider's automatic removal requirements.

In a regular workflow use one **SnapRef Moss (Advanced)** from the official pack. Connect MODEL, VAE and `image_1`, select the adapter and send the output MODEL to KSampler's `model`. Use this node for mixing several images too.

## Krea2

Krea2 uses a Krea2 diffusion model, Qwen3-VL 4B encoder, CLIP type `krea2` and
`qwen_image_vae.safetensors`. Turbo defaults are 8 steps, CFG 1, Euler/simple
and shift 1.15, with dimensions divisible by 16. Shift uses Krea2's FLUX mu
contract. RAW needs its own steps, CFG and shift settings.
[Official Krea2 guide](https://docs.comfy.org/tutorials/image/krea/krea-2).

## Optional features for MOSS and Krea2

Start with the built-in KSampler. Check [optional packs and model files](#required-node-packs) before adding Highres, SAM3 Detailer, USDU or ResShift.

- **Reference images** on MOSS Base use the [MOSS SnapRef hook](#moss-snapref).
- **Spectrum acceleration** requires a matching model patch in your Spectrum installation. Krea2 acceleration is experimental. Both models can run without it.
- **MOSS Studio** uses per-field PE and skips full-prompt expansion and Layout JSON in [MOSS model features](#moss-model-features).

<details>
<summary>Patch compatibility, compilation and Spectrum test coverage</summary>

MOSS/Krea2 support txt2img, core LoRA loading, Artist Mix, Highres, SAM3 Detailer,
USDU/ResShift Upscale, KJ SageAttention/FP16 accumulation, generic
AiO hooks, preview, postprocessing and saving. Optional features require their
external nodes and local weights. Easy Anima SnapRef and the Anima IP-Adapter hook are specific to Anima.
KJ Torch Compile can be selected for all three models; Anima also offers
Anima Block Compile. Compilation defaults to off and explicit saved tuning is preserved.
MOSS INT8/ConvRot attention and fused-linear kernels on ComfyUI v0.42.1 have
failed Inductor compilation with Spectrum disabled as well. Provider availability
does not prove checkpoint kernel compatibility; AiO does not rewrite compile or attention settings.
Recent ComfyUI-Anima-DAVE versions with the MOSS mask also support MOSS DAVE.
New DAVE settings use the auto mask, strength 0.3 and tau 0.06; saved values survive.
MOSS NegPip requires native-MOSS-capable ComfyUI-ppm; both MODEL and CLIP must
report successful patching. Krea2 NegPip remains unsupported.
On ComfyUI 0.50.0, ComfyUI-ppm 1.1.15 raised
`multiple values for keyword argument 'mask'` with negative MOSS weights.
If this happens, update ComfyUI-ppm and restart ComfyUI. We verified NegPip Turbo
on 1.1.27 with L32 both on and off.

MOSS and Krea2 Spectrum forecasting supports first pass, Highres, Detailer and
USDU sampling through the reviewed public Spectrum model patches.
AiO calls the public `SpectrumMossModelPatch` / `SpectrumKrea2ModelPatch` nodes
after checking their public inputs, MODEL output and explicit `patch` signature.
AiO owns the reviewed model/stage mapping. Retired `Native*` IDs and private
capability markers are no longer supported. Update older Spectrum beta/fork
installations to a build with the public patches (reviewed MOSS `58848d4`, or
combined MOSS/Krea2 `9cd1055`; later compatible builds also work). Saved AiO
sampling settings are retained. No forecasting implementation is copied into AiO. The public
patch keeps its `steps` input, but uses the sampler's actual sigma schedule.

These patches target ComfyUI's built-in model loaders; the separate-loader
`MossSpectrumKSampler` does not satisfy the contract. Each crop or tile starts
with fresh forecast state. Missing or incompatible providers disable unsupported
controls while preserving saved values. The MOSS foundation was merged in [Spectrum PR #11](https://github.com/sorryhyun/ComfyUI-Spectrum-KSampler/pull/11);
Krea2 is proposed separately in [Spectrum PR #12](https://github.com/sorryhyun/ComfyUI-Spectrum-KSampler/pull/12).
These are development integrations,
not a claim that an upstream release already includes the patches.

The Krea2 adapter targets the shared model architecture, including RAW and Turbo;
it does not classify checkpoints by filename or force eight steps / CFG 1.
The [official RAW example](https://huggingface.co/krea/Krea-2-Raw) uses 52 steps
and `--cfg 3.5`. Its guidance convention corresponds to Comfy CFG **4.5**;
see the [official sampler](https://github.com/krea-ai/krea-2/blob/main/sampling.py).
Set sampler steps, CFG and flow shift for the checkpoint you use;
Spectrum follows that actual schedule. Real-checkpoint validation currently
covers Turbo INT8 only; RAW weights, output quality and speed are unverified.

Krea2 forecasting is experimental. New Turbo settings use degree 1, history 8,
three warmup and two final actual steps. Saved explicit values are preserved;
older settings with six warmup and three tail steps may leave no forecasting
window in an eight-step run. Compare quality with Spectrum disabled. Reference
images, multi-frame inputs and unsupported head quantization use full computation.
Anima Mod Guidance, Safe PAG, DiT corrections, Krea2 DAVE and the
Advanced/SPD sampler backends remain unavailable for MOSS/Krea2 as applicable.
Forecast support does not enable those independent features. Existing Anima
Spectrum support is preserved.

</details>

Profiles stay with their model family. For an early MOSS development workflow, switch the generator to **AiO Generator (MOSS)** and transfer `generation_settings` unchanged.

## Extension hooks

For character or style references, connect [Easy Anima SnapRef](easy-anima-snapref.en.md)
to `aio_hook` on the Anima generator. The first pass and Highres are selected by
default. You can select Detailer and USDU separately. The hook uses each active
stage's model, CLIP and VAE. Install the SnapRef pack and adapter only if you use
this hook.

Leaving `aio_hook` disconnected preserves existing generation and save behavior.
Version 1 lets hooks replace the MODEL before each sampling stage. Only the
first pass accepts overrides for selected sampler settings. Before and after
postprocessing, hooks can return a same-shape `IMAGE`. The generator keeps its
last `LATENT` output without re-encoding the modified image.

To build a hook node, see the [AiO Hook API v1 developer guide](../extensions/aio-hooks.en.md)
and the [copyable example](../../examples/third_party_aio_hook/).

## Generation Profiles

The profile button in the `SAMPLER` header applies one complete generation
settings snapshot.

- `Normal` keeps the standard defaults and disables optional Spectrum/DCW and
  KJ execution optimizations.
- `Turbo` uses `steps=10`, `CFG=1`, `er_sde`, and `simple`.
- `Optimized` enables Spectrum/DCW across sampling stages plus the recommended
  KJ FP16 accumulation, SageAttention, Sage compile, and Torch Compile values.
  DAVE and Safe PAG remain separate choices and stay disabled.

If the current settings do not exactly match a built-in profile, the button
shows `Custom`. A named user profile stores the complete current settings in
ComfyUI user data and can be loaded, overwritten, renamed, or deleted after a
restart. Editing an applied user profile changes the label back to `Custom`.

Workflows serialize the complete generation settings, not the selected profile
name. This preserves the generated setup even when the named profile is not
available on another ComfyUI installation.

## Sampler Modes

The `Mode` field in Sampler settings selects the actual execution path.

Initial defaults are `steps=32`, `sampler=er_sde`, `scheduler=simple`, and
`shift=3.0`. `shift=3.0` is the Anima model-recommended default and is always
applied.

| Mode | Call path | Required node pack |
| --- | --- | --- |
| `comfy_ksampler` | ComfyUI built-in KSampler. Optional Spectrum model patches and corrections can be applied before sampling | Built-in ComfyUI, optional `ComfyUI-Spectrum-KSampler` |
| `spectrum_mod_guidance_advanced` | Direct call to `KSampler (Spectrum + Mod Guidance Advanced)` | `ComfyUI-Spectrum-KSampler` |
| `spectrum_spd_speed` | Direct call to `KSampler (Spectrum + SPD / SPEED)` | `ComfyUI-Spectrum-KSampler` |

Integrated Spectrum sampler modes do not also call the model-patch path meant for
the normal KSampler. Highres can reuse the first-pass sampler while keeping its
own steps, denoise, Spectrum and correction settings. When the first pass
uses `spectrum_spd_speed`, Highres does not reuse SPD/SPEED and falls back to the
general KSampler path. When main-sampler reuse is disabled, Highres always uses
the general KSampler path.

Calls to `SpectrumKSamplerAdvanced` and `SpectrumSPDKSampler` are filtered
against the installed Spectrum node pack's actual `sample()` signature so
unsupported parameters are not passed. Sampler Details also reads `/object_info`
to show discovered extra inputs under `Detected inputs` and uses node-pack
tooltips when they are available.

For more detail in hair or clothing, open **Advanced → Model Patch / Optimization → Detail Daemon**.
Start at 0.10 for Anima and MOSS or 0.25 for Krea2. By default it affects only the first pass.
Keep the seed fixed while adjusting the amount. [Stages and standalone use](easy-use-detail-daemon.en.md)

`Anima DAVE`, AuraFlow shift, KJNodes FP16 accumulation, SageAttention, and
Torch Compile are not sampler modes. They are model patch/optimization controls
in Advanced Options and are applied before the selected first-pass sampler when
enabled.

Highres defaults are `Scale by=1.5` and `Denoise=0.25`. Highres and Detailer settings use a
single-column scroll layout so long option sets remain readable.

Detailer Settings show Face/Eye processing blocks as tabs. Each tab can be
renamed and moved left or right to change execution order. Tab names are UI
metadata; runtime dispatch uses stable internal keys plus `detailer.order`.

### When Anima misses a detail

In **Sampler ⚙ → Mode**, choose `spectrum_mod_guidance_advanced`. Open **XAttn Boost** if your installed Spectrum Advanced sampler provides it. Strength **1** switches it off. For a missing hair clip or handheld prop, try **1.5** with the same seed. This increases the influence of the prompt early in sampling and can change framing and color. Start with the sampler's defaults for minimum σ and normalization.

If you already have the default Mod Guidance adapter, keep the default selection. Spectrum Advanced looks up manually selected names under `loras`. For DCW strength and band controls, enable corrections and select `manual`.

In a regular workflow, replace KSampler with one **KSampler (Spectrum + Mod Guidance Advanced)** from the [Spectrum pack](https://github.com/sorryhyun/ComfyUI-Spectrum-KSampler). Connect MODEL, CLIP, positive and negative conditioning, and LATENT. Set `xattn_boost` there and send the LATENT output to VAE Decode. No extra MODEL patch is needed.

### Spectrum Advanced and DCW

The first pass starts at six warmup steps. The AiO examples save DCW `auto`
with **Use corrections** turned off. With corrections enabled and DCW set
to `auto`, the integrated Anima Advanced sampler raises warmup to at least
seven on Apply or execution. Enabled Highres passes that follow Advanced
use their own correction settings. No workflow resave is needed. Manual or
disabled DCW, regular KSampler, SPD and values above seven are unchanged.

Spectrum may use manual DCW when its auto calibrator is unavailable. Check
the server log for a `DCW calibrator` warning to tell which mode ran.

## RTX Video Super Resolution

1. Use an NVIDIA RTX GPU and a PyTorch build for CUDA 13.0 or newer. Install [ComfyUI Nvidia VFX Nodes](https://github.com/Comfy-Org/ComfyUI_Nvidia_VFX_Nodes#rtx-video-super-resolution) and its `nvidia-vfx>=0.2` dependency in ComfyUI's Python environment. Restart ComfyUI and refresh the browser.
2. Enable **Upscale** on AiO and select **RTX Video Super Resolution** in the panel or the settings dialog. The individual options for USDU and ResShift are retained. RTX shares the scale with USDU and raises values below 1 to 1 when selected.
3. Set scale from 1× to 4× and strength from 0 to 1. Defaults are 2×, `ULTRA`, strength 1 and 8-bit RGB. Four levels each are available for standard and `HIGHBITRATE` upscaling. For clean sources, try `HIGHBITRATE_ULTRA`. The 10-bit option changes internal processing precision.

VSR processes the decoded image after Detailer without another sampling pass.
The provider rounds dimensions to multiples of eight. Postprocess Fit can
resize the result again. If VSR is missing, install the pack or disable that
stage before running a saved workflow. Execution never substitutes a different upscaler.

## ResShift Final Upscale

Select **Upscale > ResShift > Student**, then choose an installed checkpoint and
its matching x2/x4 scale. Install `ComfyUI-Distilled-ResShift` separately and put
the student plus `autoencoder_vq_f4.pth` in a registered `models/resshift` folder.
The default student filenames are `rsd_student_18k.safetensors` (x2) and
`rsd_student_final.safetensors` (x4).

AiO reads both models through ComfyUI's safe checkpoint loader and performs no
automatic download. **Installed default student** preserves the old
`(auto-download)` saved value but requires the matching file to already exist.
A missing or unsupported model produces an error; no other backend is selected.
Existing scale, precision, seed and tiling settings keep their meanings.

The external ResShift code and weights retain their academic/non-commercial
license restrictions; they are not bundled or relicensed by EasyUse.
See [the loading contract](../development/resshift-safe-loader.md).
The x2 path was exercised on ComfyUI 0.27.0 and 0.37.0; x4 GPU execution
remains unverified.

## Saving And Reproducibility

AiO accepts exact integer seeds through `18446744073709551615`. Seeds above
`9007199254740991` are serialized as decimal strings. External API producers
should use a quoted value such as `"seed":"18446744073709551615"` inside
`generation_settings`. Random range and `-1/-2/-3` controls are unchanged.
Explicit large seeds increment/decrement within uint64 bounds; ordinary seeds
keep their previous bounds. Invalid or already imprecise numbers are rejected.
Already corrupted values cannot be recovered. Multiple instances of one shared
subgraph still cannot all restore distinct execution seeds from an image UI workflow.

Save Options are enabled by default and use EasyUse's native output backend.
The serialized backend ID remains `image_saver` so existing workflows and
profiles keep loading, but `ComfyUI-Image-Saver` is no longer required.

PNG, JPEG, and WebP all store an A1111-style `parameters` block. PNG stores the
ComfyUI prompt and workflow as text chunks; JPEG and WebP use the same EXIF
Make/Model representation. Keep `Embed workflow` enabled when saved images
should reload into the same generation setup. ComfyUI handles PNG/WebP itself;
EasyUse adds a bounded JPEG-only file handler that loads its embedded workflow
first and falls back to the embedded API prompt. Non-JPEG files and malformed
or metadata-free JPEGs remain with ComfyUI's existing handler, and EasyUse
automatically delegates if the host gains native JPEG metadata support. Enable
`Save workflow JSON` for a sidecar copy. If a JPEG workflow exceeds EXIF's size
limit, EasyUse preserves the A1111 metadata and writes the workflow sidecar
automatically instead of leaving a partially written image. Open that `.json`
sidecar directly; the JPEG no longer contains the removed workflow.

Metadata is bounded independently of ComfyUI's request-size setting: A1111
parameters are limited to 512 KiB, prompt JSON to 2 MiB, workflow JSON to 4 MiB,
embedded metadata to 8 MiB per image, and repeated batch metadata to 64 MiB per
save. JSON also has depth, item, string, and `extra_pnginfo` key limits. An
oversized payload fails before image publication instead of producing a partial
or unexpectedly large output.

WebP is lossy when `Lossless WebP` is off; `JPEG/WebP quality` controls its
quality/file-size tradeoff. When lossless mode is on, WebP preserves the pixel
values supplied to the saver.

Saved metadata uses first-pass sampler values for `Steps`, `CFG`, `Sampler`,
`Scheduler`, `Seed`, and `Denoise`. `Size` uses the final image resolution after
Highres and Detailer. EasyUse hashes the locally resolved diffusion model,
applied `lora_stack` files, and `embedding:name` references in either prompt.
Embedding subdirectories and `(embedding:name:0.8)` attention weights are
supported; missing, unsafe, or ambiguous inventory names are skipped.

SHA-256 results use an in-memory cache plus a bounded, atomic cache under the
ComfyUI user-data directory, with progress shown for uncached files. EasyUse
never creates cache files beside model resources. Locally calculated hashes are
shortened for A1111 compatibility; validated manual hash values are preserved
and cannot replace the locally owned `model` hash. `Civitai data` is disabled by
default; explicitly enable it to enrich local and manual hashes through fixed
`https://civitai.com/api/v1` endpoints. A short-hash result is accepted only
when the response contains an exact matching file hash. Failures are logged and
do not block image saving. Hash Fetcher and local/manual enrichment share a
12-second, 16-request budget per save; remaining lookups are skipped when
either limit is reached. Civitai Hash Fetcher rows likewise store username,
model name, and version and add `model_name:AutoV3` entries.

## Required Node Packs

Safe PAG is built into EasyUse Anima. Its existing settings and stage scope are
preserved; the external Anima Safe PAG pack is no longer required for AiO.
For standalone workflows, use [Easy Anima Safe PAG](easy-anima-safe-pag.en.md).

- Required: `ComfyUI-EasyUseAnima`
- Sample workflow defaults: `ComfyUI-Spectrum-KSampler`
- Optional features: `ComfyUI-KJNodes` for SageAttention/Torch Compile, `ComfyUI-Impact-Pack` for the AiO SAM3 detailer path, `ComfyUI-Anima-DAVE` for the Anima DAVE model patch

Check the settings dialog for missing optional packs. Only RTX VSR requires
the NVIDIA VFX pack described above.

Example workflows:

- [ANIMA_Easy_Use_workflow_v1_release_en.json](../example_workflows/ANIMA_Easy_Use_workflow_v1_release_en.json)
- [ANIMA_Easy_Use_workflow_v1_release_ko.json](../example_workflows/ANIMA_Easy_Use_workflow_v1_release_ko.json)
- [EasyUse_Anima_AiO_generator_release_ko.json](../example_workflows/EasyUse_Anima_AiO_generator_release_ko.json)

Usage guide: [ANIMA Easy Use workflow v1](../Anima%20AiO/ANIMA_Easy_Use_workflow_v1_EN.md)
