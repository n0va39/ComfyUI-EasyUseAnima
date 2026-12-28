# ComfyUI EasyUse Anima

Language: [English](README.en.md) | [한국어](README.ko.md) | [Home](README.md)

License: **GPL-3.0-or-later**. See [LICENSE](LICENSE) for the full terms and
[NOTICE](NOTICE) for scope and third-party notices. Existing permissions for
previously MIT-licensed code remain; its notice is kept in [LICENSE-MIT](LICENSE-MIT).

Prompt editing, model-specific tag correction, NAIA prompt integration, LoRA presets,
wildcards, model-specific AiO generation for Anima, MOSS and Krea2, and
ANIMA/Spectrum workflow helpers for ComfyUI.

This package is independent from `comfyui-naia-bridge`. It does not import or
override that node pack, so both can be installed at the same time.

Reference baseline:

- `DNT-LAB/comfyui-naia-bridge` master `b82f98e`
- NAIA API endpoints used:
  - `POST /api/comfyui/random`
  - `peng_override` request field

Registry-facing integration defaults:

- NAIA calls are optional. The default host is `127.0.0.1`, and non-local hosts
  also require an operator-approved endpoint and `EasyUse Anima -> NAIA ->
  Allow remote API`. See [NAIA connection setup](#naia-connection-setup).
- Prompt translation defaults to off. Google Translate must be selected
  explicitly, and this node pack does not read external service API keys from environment
  variables.
- The AiO SAM3 detailer path uses explicit optional imports for ComfyUI's
  built-in SAM3 detector and Impact Pack classes. It does not dynamically load
  user-provided module names.

## MOSS and Krea2 prompt editing

Assign regions in [MOSS Studio](docs/nodes/moss-prompt-studio.en.md) or split a scene and its style into separate Krea2 fields. Connect [Prompt Enhancer Settings](docs/nodes/prompt-enhancer.en.md) between Studio and Input to edit the instruction for selected fields.

## AiO sampling and final upscale

- Spectrum Advanced uses at least seven warmup steps when corrections and DCW `auto` are both enabled. Existing workflows saved with six steps run without resaving.
- **Final Upscale → RTX Video Super Resolution** is optional. See [setup and controls](docs/nodes/anima-aio-generator.en.md#rtx-video-super-resolution).

## Using 1.5.0

- Put your own UTF-8 CSV in `ComfyUI/user/__easyuse_anima/autocomplete/`, refresh the browser and select it in Settings. See the [CSV guide](docs/autocomplete-csv.en.md).
- Add optional reference-image guidance to AiO's first pass with [Easy Anima IP-Adapter Hook](docs/nodes/anima-ipadapter-hook.en.md). It requires a separately installed compatible pack and models, 28-block Anima, batch 1 and static CUDA loading; see the guide before enabling it.

## Using 1.4.0

- LoRA Preset now has a T+/T− button on each row to include or exclude trigger words without changing LoRA strength. Existing profiles default to on. See the [LoRA Preset guide](docs/nodes/anima-lora-preset.en.md).

## Using 1.3.0

- Safe PAG is built in. Use [Easy Anima Safe PAG](docs/nodes/easy-anima-safe-pag.en.md) in standalone workflows; the original node remains separate.
- ResShift needs its external pack and locally installed Student/VQGAN models. It performs no automatic download. See [model setup](docs/nodes/anima-aio-generator.en.md#resshift-final-upscale).
- AiO large seeds use exact decimal strings for storage and replay. Random range is unchanged; previously corrupted values cannot be recovered.

## Documentation Entry Points

- Per-node details: [Node Guide](docs/nodes/README.en.md)
- Wildcard syntax and examples: [Wildcard Guide](docs/wildcards.en.md)
- Autocomplete CSV selection: [Autocomplete CSV Guide](docs/autocomplete-csv.en.md)
- Example workflows: [docs/example_workflows](docs/example_workflows/)
- ANIMA Easy Use workflow v1: [English guide](docs/Anima%20AiO/ANIMA_Easy_Use_workflow_v1_EN.md) / [English workflow JSON](docs/example_workflows/ANIMA_Easy_Use_workflow_v1_release_en.json)
- Versioned changes: [RELEASE.md](RELEASE.md)

## Main Features

| Area | Description |
| --- | --- |
| Autocomplete | Korean Danbooru tag autocomplete, wildcard autocomplete, inline preview for dedicated nodes, and configurable scope. |
| Prompt correction | Both correctors support Anima, MOSS-Image, NoobAI-XL, Animagine XL and Kohaku XL tag ordering. |
| NAIA integration | Imports prompt, negative prompt, and resolution from NAIA into Prompt Studio, then keeps the saved workflow reusable without needing the original NAIA call. |
| Wildcards | Expands wildcard text with Impact Pack style syntax, sequential selection, and `__wildcard__` autocomplete. |
| LoRA presets | Stores style prompts and LoRA stacks as profiles, with trigger-word and LoRA metadata management. |
| Compatibility helpers | Aligns detailer crop sizes to safe multiples and scales images to valid Highres-friendly dimensions. |
| AiO generation | Combines model selection, generation profiles, first-pass sampling, Highres, Detailer, Preview, and Save through `Easy Use Anima Input` and `AiO Generator (Anima)`. |

## Demo Videos

### Autocomplete

<video src="https://github.com/n0va39/ComfyUI-EasyUseAnima/raw/main/docs/assets/videos/easyuse-anima-autocomplete.mp4" controls muted loop playsinline width="720"></video>

[Open autocomplete demo](docs/assets/videos/easyuse-anima-autocomplete.mp4)

### NAIA Prompt Fill

<video src="https://github.com/n0va39/ComfyUI-EasyUseAnima/raw/main/docs/assets/videos/easyuse-anima-naia-fill.mp4" controls muted loop playsinline width="720"></video>

[Open NAIA demo](docs/assets/videos/easyuse-anima-naia-fill.mp4)

### Wildcard Autocomplete

<video src="https://github.com/n0va39/ComfyUI-EasyUseAnima/raw/main/docs/assets/videos/easyuse-anima-wildcard-autocomplete.mp4" controls muted loop playsinline width="720"></video>

[Open wildcard demo](docs/assets/videos/easyuse-anima-wildcard-autocomplete.mp4)

## Quick Guide: Anima AiO Generation

`AiO Generator (Anima)` consumes a prompt-data context and runs first-pass
sampling, Highres, Detailer, preview, and image saving in one node. Prompt
editing stays upstream in `Anima Prompt Studio Advanced v2` and
`Easy Use Anima Input`, so the generator surface stays focused on generation
settings.

Basic wiring:

1. Connect `EASYUSE_ANIMA_PROMPT_DATA` from `Anima Prompt Studio Advanced v2` to `Easy Use Anima Input`.
2. In `Easy Use Anima Input`, select the ANIMA diffusion model, VAE, and CLIP separately.
3. Connect `Easy Use Anima Input` to the generator's `easy use anima input` socket.
4. If LoRA presets are used, connect `LORA_STACK` from `Anima LoRA Preset` to `lora_stack`.
5. For character or style references, connect [Easy Anima SnapRef](docs/nodes/easy-anima-snapref.en.md) to `aio_hook`. It targets the first pass and Highres by default. You can also select Detailer and USDU individually. This optional feature requires the SnapRef pack and adapter for Anima.

The compact node surface exposes seed, steps, CFG, shift, denoise, sampler,
scheduler, Highres, Detailer, Preview, and Save. Model patches and optimization
belong in `Advanced Options`, save metadata belongs in `Save Options`, and image
comparison/feed controls live in Preview settings. Saving is enabled by default.
EasyUse's native output backend handles PNG, JPEG, and WebP, workflow
embedding/JSON sidecars, A1111 metadata, and Civitai-compatible model/LoRA
hashes in the same output path. `ComfyUI-Image-Saver` is not required by AiO
Save Options.

Detailed settings: [AiO Generator (Anima) guide](docs/nodes/anima-aio-generator.en.md)

`AiO Generator (MOSS)` and `AiO Generator (Krea2)` are separate fixed-model nodes
using the same Input socket and shared settings/seed/save architecture. Their
compatible extras include Highres, Detailer, Upscale, Artist Mix, generic hooks
and KJ execution options. Spectrum forecasting requires a compatible
`Spectrum Model Patch (MOSS)` or `Spectrum Model Patch (Krea2)` provider;
Anima-specific patches remain unavailable for these models.
MOSS NegPip requires current ComfyUI-ppm. Krea2 defaults target Turbo.
See the same guide for required encoders, VAEs and model-specific defaults.

For spatial control, set the image size and draw regions in [MOSS Prompt Studio](docs/nodes/moss-prompt-studio.en.md).
Connect the first output to `Easy Use Anima Input`, select `moss_image` as the CLIP type
and connect the result to `AiO Generator (MOSS)`.

Compact release workflow:
[ANIMA_Easy_Use_workflow_v1_release_en.json](docs/example_workflows/ANIMA_Easy_Use_workflow_v1_release_en.json)
/
[English usage guide](docs/Anima%20AiO/ANIMA_Easy_Use_workflow_v1_EN.md)

## Quick Guide: Artist Mix Conditioning

`Anima Artist Mix Conditioning` is a standalone node that creates artist-mixed
positive `CONDITIONING` from a normal prompt plus separate `artist_tags`. Use it
when a workflow does not use Prompt Data, or when artist-tag conditioning needs
to be tested independently.

Start with `artist_position=correct` and `artist_mix_mode` `prompt` or
`average`. Use `hybrid` when several artists need clearer separation, and use
`exact` only when the artist count is small or per-artist separation matters
more than conditioning cost. Check whether the selected mode increases branch
count before raising tuning strength.

Mode details: [Anima Artist Mix Conditioning guide](docs/nodes/anima-artist-mix-conditioning.en.md)

## Nodes

| Node | Category | Summary |
| --- | --- | --- |
| [Anima NAIA Random Prompt](docs/nodes/anima-naia-random-prompt.en.md) | `NAIA Bridge/API` | Requests prompt, negative prompt, and resolution from the NAIA remote API. |
| [MOSS Prompt Studio](docs/nodes/moss-prompt-studio.en.md) | `EasyUse Anima/Prompt` | Set the scene and image size, then draw object, character and text regions. |
| [MOSS Prompt Studio Advanced](docs/nodes/moss-prompt-studio.en.md#moss-prompt-studio-advanced) | `EasyUse Anima/Prompt` | Draw BBoxes below the resolution picker and choose targets for each named field. |
| [Krea2 Prompt Studio](docs/nodes/prompt-enhancer.en.md) | `EasyUse Anima/Prompt` | Combine named captions and select PE per field |
| [Prompt Enhancer Settings (PE)](docs/nodes/prompt-enhancer.en.md) | `EasyUse Anima/Prompt` | Edit the instruction, PE seed and output limit for checked fields |
| [Anima Prompt Corrector](docs/nodes/anima-prompt-corrector.en.md) | `EasyUse Anima/Prompt` | Orders tags for the selected model and returns a JSON report. |
| [Anima Prompt Corrector Simple](docs/nodes/anima-prompt-corrector.en.md#simple-version) | `EasyUse Anima/Prompt` | Takes one prompt and outputs only the corrected prompt string. |
| [Anima Prompt Builder](docs/nodes/anima-prompt-builder.en.md) | `EasyUse Anima/Prompt` | Combines prompt fields and separates AMG quality output. |
| [Anima Prompt Studio](docs/nodes/anima-prompt-studio.en.md) | `EasyUse Anima/Prompt` | Adds UI editing, autocomplete, and highlighting to Prompt Builder. |
| [Anima Prompt Studio Advanced](docs/nodes/anima-prompt-studio-advanced.en.md) | `EasyUse Anima/Prompt` | Provides positive/negative fields, NAIA, resolution, and wildcard controls. |
| [Anima Prompt Studio Advanced v2](docs/nodes/anima-prompt-studio-advanced.en.md) | `EasyUse Anima/Prompt` | Outputs an `EASYUSE_ANIMA_PROMPT_DATA` dict so downstream nodes read values by key. |
| [EASYUSE_ANIMA_PROMPT_DATA](docs/nodes/anima-prompt-studio-advanced.en.md) | `EasyUse Anima/Prompt` | Passes prompt data through and unfolds it into compatibility outputs when needed. |
| [Anima Prompt Data Conditioning](docs/nodes/anima-prompt-studio-advanced.en.md) | `EasyUse Anima/Prompt` | Builds conditioning, model patch output, and latent image from prompt data. |
| [Anima Artist Mix Conditioning](docs/nodes/anima-artist-mix-conditioning.en.md) | `EasyUse Anima/Prompt` | Outputs artist mix positive CONDITIONING from a prompt and separate artist_tags input. |
| [Anima Wildcard](docs/nodes/anima-wildcard.en.md) | `EasyUse Anima/Prompt` | Expands wildcard text without Prompt Studio. |
| [Anima LoRA Preset](docs/nodes/anima-lora-preset.en.md) | `EasyUse Anima/LoRA` | Stores and outputs LoRA profiles, style prompts, and trigger words. |
| [Easy Use Anima Input](docs/nodes/anima-aio-generator.en.md) | `EasyUse Anima/AiO` | Bundles prompt data plus ANIMA diffusion model, VAE, and CLIP selections into an AiO context. |
| [AiO Generator (Anima)](docs/nodes/anima-aio-generator.en.md) | `EasyUse Anima/AiO` | Runs sampling, Highres, Detailer, preview, and saving from the prompt-data context. |
| [Easy Anima SnapRef](docs/nodes/easy-anima-snapref.en.md) | `EasyUse Anima/AiO/Extensions` | Combines Basic, Advanced and Mix controls in one hook and lets you choose which sampling stages use the references. |
| [AiO Generator (MOSS)](docs/nodes/anima-aio-generator.en.md) | `EasyUse Anima/AiO` | Native MOSS txt2img with independent model settings and shared preview/save behavior. |
| [AiO Generator (Krea2)](docs/nodes/anima-aio-generator.en.md) | `EasyUse Anima/AiO` | Native Krea2 txt2img with Turbo defaults and FLUX sampling shift. |
| [Anima Image Scale By Multiple](docs/nodes/anima-image-scale-by-multiple.en.md) | `EasyUse Anima/Image` | Scales images to Highres-safe valid multiples while preserving the original aspect ratio. |
| [Easy Save Image / Easy Image Metadata](docs/nodes/easy-image-output.en.md) | `EasyUse Anima/Image` | Saves PNG/JPEG/WebP with a separate optional metadata node; works with any diffusion model. |
| [Easy Civitai Lookup](docs/nodes/easy-image-output.en.md) | `EasyUse Anima/Image` | Looks up model/version information by file hash or AIR and supplies hashes to A1111 metadata. |
| [Anima Detailer Align Hook](docs/nodes/anima-detailer-align-hook.en.md) | `EasyUse Anima/Detailer` | Aligns Impact detailer crop sampling sizes to a selected multiple. |

## Shared Front-End Features

Autocomplete:

- Prompt Builder, Prompt Corrector, Prompt Studio, Prompt Studio Advanced, and
  generic multiline `STRING` prompt/text widgets can use bundled Danbooru,
  e621, merged Danbooru+e621, or Korean Danbooru autocomplete CSVs.
- The autocomplete scope can be selected in ComfyUI Settings with `off`,
  `easyuse_nodes`, or `compatible_global`.
- The CSV used for autocomplete and Prompt Studio highlighting can be selected
  in ComfyUI Settings -> `EasyUse Anima: Autocomplete CSV`.
- Typing `__` or `__partial` opens wildcard autocomplete and inserts
  `__relative/key__`.
- With inline autocomplete preview enabled, the remaining text that the selected
  suggestion would insert is rendered as ghost text in the highlighted input.
- With closing bracket preview enabled, opening prompt brackets such as `(`,
  `[`, or `{` insert the closing bracket at the caret like a code editor.
- For source selection and CSV format details, see the
  [Autocomplete CSV Guide](docs/autocomplete-csv.en.md).

Prompt Studio highlighting:

- Quality, safety/rating, year, count, character, artist, copyright, metadata,
  learned general tags, natural language, syntax errors, and unknown tags use
  separate highlight classes.
- Wildcard syntax uses a separate color instead of normal tag colors, and the
  color can be changed in Settings.
- Weighted prompt syntax such as `(tag:1.2)` and Artist Mix groups such as
  `[[artist_a, artist_b:0.7]]` can be underlined from Settings.
- Unweighted parenthesized tags such as `(@artist name)` or
  `(highres, long hair)` are classified and colored by their inner tags.

ComfyUI Settings:

- NAIA request host, port, Prompt Engineering options, and preprocessing options
  are configured in the EasyUse Anima settings panel.
- NAIA requests are localhost-only by default. Enable `Allow remote API` only
  for an endpoint in the operator's startup allowlist.
- EasyUse Anima does not store its own language setting. Node info, input/output
  hints, settings entries, custom DOM buttons, and tooltips follow the ComfyUI
  language setting.
- Prompt metadata filter words are applied only to metadata prompt outputs.
- Prompt Studio typo indicators and category/wildcard colors can be changed
  manually.
- Prompt Studio inline autocomplete preview, closing bracket preview, and
  weighted syntax underlining can be toggled.
- Prompt Studio can auto-toggle general fields above the NAIA field.
- Wildcard extra paths use an add-item editor to register existing
  user-managed wildcard folders.
- LoRA Preset row labels can show file names only or full paths.

## Requirements

NAIA must expose the ComfyUI API used by `comfyui-naia-bridge`. Localhost is the
default and recommended endpoint; remote NAIA endpoints require the startup
allowlist described below and the `Allow remote API` setting.

The AiO generator's optional SAM3 detailer path requires `ComfyUI-Impact-Pack`
at runtime. This is a ComfyUI custom-node dependency, not a Python package
dependency, so it is not listed in `pyproject.toml` Python dependencies.

Related node packs:

- [ComfyUI-Spectrum-KSampler](https://github.com/sorryhyun/ComfyUI-Spectrum-KSampler): Used for Spectrum sampler, Mod Guidance, and Spectrum/DCW model patches. The latest version is recommended.
- [ComfyUI-KJNodes](https://github.com/kijai/ComfyUI-KJNodes): Used for optimization options such as Torch Compile and SageAttention.
- [ComfyUI-Impact-Pack](https://github.com/ltdrdata/ComfyUI-Impact-Pack): Required for Impact detailer and AiO SAM3 detailer flows.
- [ComfyUI-Lora-Manager](https://github.com/willmiao/ComfyUI-Lora-Manager): Recommended for LoRA trigger-word and metadata management.
- [ComfyUI-Anima-DAVE](https://github.com/sorryhyun/ComfyUI-Anima-DAVE): Optional model patch for generation diversity.

Install Python dependency:

```bash
pip install -r requirements.txt
```

ComfyUI restart is required after installing or updating this node pack.

## EasyUse API access

Local ComfyUI at a loopback address needs no extra login. Remote or proxy access requires EASYUSE_ANIMA_API_TOKEN at startup and HTTP Basic authentication with username easyuse. First visit /easyuse_anima/settings on the same ComfyUI origin to authenticate in the browser, then return to ComfyUI. Use HTTPS for remote access. See [API access setup and scope](docs/api-access.md).

## NAIA connection setup

Local NAIA at `127.0.0.1:7243` or `[::1]:7243` works without extra setup.
`localhost` connects directly to `127.0.0.1`. Other addresses or ports require
operator approval **before ComfyUI starts**, including previously saved remote
connections. Existing settings and workflows remain readable.

For example, set this in the PowerShell window that launches ComfyUI, then run
your usual ComfyUI launcher from that same window:

```powershell
$env:EASYUSE_ANIMA_NAIA_ENDPOINTS = '[{"host":"192.168.0.2","port":7243}]'
```

Use your NAIA machine's actual address. For a hostname, also supply its approved
numeric `address`, for example `{"host":"naia.lan","port":7243,"address":"192.168.0.2"}`.
Requests connect to that IP without DNS lookup. Use `[::1]` explicitly for IPv6
loopback; add an entry for any custom local port. Then select the same host/port
in EasyUse Anima settings and enable `Allow remote API` for a remote host.

The allowlist is a process-start environment value, not a ComfyUI setting or a
user-data file. Changes require a restart. Invalid entries disable NAIA calls
until corrected. NAIA does not inherit environment proxies or `.netrc`
credentials. Existing HTTP transport remains intended for a trusted local/LAN
NAIA service; keep ComfyUI behind your normal access-control boundary.

See [the connection policy](docs/naia-network-policy.md) for additional examples.

## Installation

Clone into `ComfyUI/custom_nodes`:

```bash
git clone https://github.com/n0va39/ComfyUI-EasyUseAnima
```

Then install dependencies in the ComfyUI Python environment:

```bash
pip install -r ComfyUI-EasyUseAnima/requirements.txt
```

Restart ComfyUI after installation.

Settings, LoRA preset profiles, and the default wildcard folder are stored in
the ComfyUI user data directory, not inside the custom node installation folder.
This keeps user data stable across Manager updates and git reinstalls.

## ComfyUI Manager / Registry

This repository includes `pyproject.toml` metadata for future Comfy Registry
registration. The Registry node id is `comfyui-easyuse-anima`.

Before publishing to the Registry, verify that `[tool.comfy].PublisherId` matches
the actual Comfy Registry publisher id.
