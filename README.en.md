# ComfyUI EasyUse Anima

[한국어](README.ko.md) · [Find a node](docs/nodes/README.en.md) · [All workflows](docs/example_workflows/README.md) · [Release notes](RELEASE.md)

Hatsune Miku sits by a train window, a bouquet in her lap. Pick the example for your model and try one change.

**[Download the illustrated guides and workflows](https://github.com/n0va39/ComfyUI-EasyUseAnima/releases/download/v1.12.0/EasyUse-Anima-1.12.0-Guides.zip)** · Extract the ZIP and open `EasyUse-Anima.en.html`. For a single workflow, choose a JSON file below.

| Try this | Guide | Workflow |
| --- | --- | --- |
| Change the flower color with tags | [Anima](#anima) | [Anima JSON](docs/example_workflows/EasyUse_Anima_First_Image_release_en.json) |
| Place Miku and the destination sign | [MOSS](#moss) | [MOSS JSON](docs/example_workflows/EasyUse_Anima_MOSS_PE_release_en.json) |
| Enhance just the train interior | [Krea2](#krea2) | [Krea2 JSON](docs/example_workflows/EasyUse_Anima_Krea2_PE_release_en.json) |

## Installation

1. Install [ComfyUI EasyUse Anima](https://registry.comfy.org/nodes/comfyui-easyuse-anima) in ComfyUI Manager. Restart ComfyUI and refresh your browser.
2. Open a JSON link above, choose **Download raw file**, then drop the file onto the ComfyUI canvas.
3. In **Easy Use Anima Input**, select your diffusion model, VAE and text encoder. Click **Run**. If your files live in different subfolders, reselect them even if their names match.

All three examples use the built-in KSampler. You can run them with just this pack and your model files. They show a **preview**. Turn on **Save** in AiO to keep the image.

<details>
<summary>Which model files do I need? What if a file is missing?</summary>

Download the files separately. Follow your model link below. The examples use specific filenames and precision variants, so choose the matching files on your machine.

| Model | Text encoder | VAE | `clip_type` |
| --- | --- | --- | --- |
| [Anima](https://huggingface.co/circlestone-labs/Anima) | Qwen3 0.6B Base | Qwen Image | `qwen_image` |
| [MOSS-Image SFT](https://huggingface.co/Comfy-Org/MOSS-Image) | Qwen3.5 9B | FLUX.2 | `moss_image` |
| [Krea2 Turbo](https://huggingface.co/Comfy-Org/Krea-2) | Qwen3-VL 4B | Qwen Image | `krea2` |

Under `ComfyUI/models/`, use `diffusion_models/` for `unet_name`, `vae/` for `vae_name` and `text_encoders/` for `clip_name`. Refresh the model list after adding files.

</details>

<a id="quick-guide-anima-aio-generation"></a>

## Anima

[Open Anima example](docs/example_workflows/EasyUse_Anima_First_Image_release_en.json) · [Prompt Studio Advanced v2](docs/nodes/anima-prompt-studio-advanced.en.md) · [Regional Canvas](docs/nodes/anima-regional.en.md)

![Anima Studio with flower tags beside Miku on a sunlit train](docs/assets/images/guide/anima-en.jpg)

Change `pink flower` to `yellow flower` in **Scene**, then run it again. Keep the **Quality** field for your next picture.

Building your own graph? Connect the `EASYUSE_ANIMA_PROMPT_DATA` output of **Anima Prompt Studio Advanced v2** to **Easy Use Anima Input**, then connect Input to **AiO Generator (Anima)**.

## MOSS

[Open MOSS example](docs/example_workflows/EasyUse_Anima_MOSS_PE_release_en.json) · [Draw and assign boxes](docs/nodes/moss-prompt-studio.en.md)

![MOSS Studio with Miku in blue box 1 and the HANA sign in orange box 2](docs/assets/images/guide/moss-en.jpg)

Drag blue box **1** in **MOSS Prompt Studio Advanced** to move Miku. Select orange box **2** to edit `HANA` below the canvas. That's where the lettering goes.

This example turns on [L32 and phrase weights](docs/nodes/anima-aio-generator.en.md#moss-layer-selection-and-phrase-weights) in **AiO Generator (MOSS) → Advanced → Conditioning**. Try `(pink bouquet:1.25)` to emphasize the flowers. Both switches start off in a fresh node.

Start with [Krea2 references or MOSS drawing controls](docs/nodes/visual-reference.en.md) to guide the composition. For a character or style reference on MOSS Base, use [SnapRef](docs/nodes/anima-aio-generator.en.md#moss-snapref).

## Krea2

[Open Krea2 example](docs/example_workflows/EasyUse_Anima_Krea2_PE_release_en.json) · [Krea2 Prompt Studio](docs/nodes/krea2-prompt-studio.en.md) · [Enhance individual fields](docs/nodes/prompt-enhancer.en.md)

![Krea2 Studio with PE checked only for Scene, beside Miku by a train window](docs/assets/images/guide/krea-en.jpg)

**Krea2 Prompt Studio** joins your fields in order. There are no boxes to draw. Only **Scene** has PE checked here. **Miku and the bouquet** and **Art style** keep your exact wording.

## PE

**Prompt enhancement (PE)** rewrites the fields you check in MOSS or Krea2. AiO runs it locally with the text encoder from Input just before generation. Studio keeps your original text.

![The enabled switch and editable instruction in PE Settings, next to the file selectors in Easy Use Anima Input](docs/assets/images/guide/settings-en.jpg)

- **To change the instruction**, place **Prompt Enhancer Settings (PE)** between Studio and Input. Both examples include it. Try `Describe how sunlight falls on the flowers in one sentence.`
- **To compare with your original**, turn off **enabled** and run again with the same seed. Removing the settings node restores the default instruction for checked fields.

[See what PE wrote](docs/nodes/prompt-enhancer.en.md#see-the-result) · [Browse more examples](docs/example_workflows/README.md)

<a id="quick-guide-artist-mix-conditioning"></a>

## What to try next

| I want to… | Use |
| --- | --- |
| Reuse LoRAs and trigger words | [Anima LoRA Preset](docs/nodes/anima-lora-preset.en.md) `LORA_STACK` → AiO `lora_stack` |
| Use character or style references with Anima | [Easy Anima SnapRef](docs/nodes/easy-anima-snapref.en.md) → `aio_hook` |
| Guide Anima with line art, poses or region maps | [Easy Anima ControlNet Hook (LLLite)](docs/nodes/easy-use-anima-control.en.md) → `aio_hook` |
| Redraw part of an image or an intermediate result | [Anima AiO Inpaint](docs/nodes/easy-use-anima-inpaint.en.md) → `inpaint` |
| Enlarge an image, refine a face or save files | Highres, Detailer and Save in [AiO Generator](docs/nodes/anima-aio-generator.en.md) |
| Mix artist tags separately | Start with `prompt` or `average` in [Anima Artist Mix Conditioning](docs/nodes/anima-artist-mix-conditioning.en.md) |
| Use my own tags | [Autocomplete CSV](docs/autocomplete-csv.en.md) · [Wildcards](docs/wildcards.en.md) |
| Try a larger Anima workflow | [v1 with LoRA and Spectrum](docs/Anima%20AiO/ANIMA_Easy_Use_workflow_v1_EN.md) · [Compare versions](docs/Anima%20AiO/README.md) |

## More setup options

[All nodes](docs/nodes/README.en.md) · [Demo videos](README.md#demos) · [Remote access](docs/api-access.md)

<details>
<summary>Install with Git and find your user data</summary>

Run this in `ComfyUI/custom_nodes`.

```bash
git clone https://github.com/n0va39/ComfyUI-EasyUseAnima
```

Use the Python environment that runs ComfyUI to install the dependencies.

```bash
python -m pip install -r ComfyUI-EasyUseAnima/requirements.txt
```

Restart ComfyUI after installation.

Settings, LoRA preset profiles, and the default wildcard folder are stored in
the ComfyUI user data directory, not inside the custom node installation folder.
This keeps user data stable across Manager updates and git reinstalls.

</details>

<details>
<summary>Save images and workflows</summary>

Choose your format and metadata in **Save Options**. New AiO nodes start with saving on. The three examples above turn it off.

EasyUse's native output backend handles PNG, JPEG, and WebP, embedded workflows, JSON sidecars, A1111 metadata and model/LoRA hashes. `ComfyUI-Image-Saver` is not required by AiO Save Options.

</details>

<details>
<summary>Autocomplete, tag colors, translation and language</summary>

**Autocomplete**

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

**Prompt Studio highlighting**

- Quality, safety/rating, year, count, character, artist, copyright, metadata,
  learned general tags, natural language, syntax errors, and unknown tags use
  separate highlight classes.
- Wildcard syntax uses a separate color instead of normal tag colors, and the
  color can be changed in Settings.
- Weighted prompt syntax such as `(tag:1.2)` and Artist Mix groups such as
  `[[artist_a, artist_b:0.7]]` can be underlined from Settings.
- Unweighted parenthesized tags such as `(@artist name)` or
  `(highres, long hair)` are classified and colored by their inner tags.

**ComfyUI Settings**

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

Translation starts off. You must explicitly select Google Translate. EasyUse does not read external service API keys from environment variables.

</details>

<details>
<summary>Optional node packs</summary>

- [ComfyUI-Spectrum-KSampler](https://github.com/sorryhyun/ComfyUI-Spectrum-KSampler) — Used for Spectrum sampler, Mod Guidance, and Spectrum/DCW model patches. The latest version is recommended.
- [ComfyUI-KJNodes](https://github.com/kijai/ComfyUI-KJNodes) — Used for optimization options such as Torch Compile and SageAttention.
- [ComfyUI-Impact-Pack](https://github.com/ltdrdata/ComfyUI-Impact-Pack) — Required for Impact detailer and AiO SAM3 detailer flows.
- [ComfyUI-Lora-Manager](https://github.com/willmiao/ComfyUI-Lora-Manager) — Recommended for LoRA trigger-word and metadata management.
- [ComfyUI-Anima-DAVE](https://github.com/sorryhyun/ComfyUI-Anima-DAVE) — Optional model patch for generation diversity.

The SAM3 detailer uses built-in SAM3 and Impact Pack. See [requirements by feature](docs/nodes/anima-aio-generator.en.md#required-node-packs).

</details>

## EasyUse API access

Local ComfyUI at a loopback address needs no extra login. Remote or proxy access requires EASYUSE_ANIMA_API_TOKEN at startup and HTTP Basic authentication with username easyuse. First visit /api/easyuse_anima/settings on the same ComfyUI origin to authenticate in the browser, then return to ComfyUI. Use HTTPS for remote access. See [API access setup and scope](docs/api-access.md).

## NAIA connection setup

NAIA is optional. You can also install `comfyui-naia-bridge`. The NAIA server must support `POST /api/comfyui/random`.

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
loopback. Add an entry for any custom local port. Then select the same host/port
in EasyUse Anima settings and enable `Allow remote API` for a remote host.

The allowlist is a process-start environment value, not a ComfyUI setting or a
user-data file. Changes require a restart. Invalid entries disable NAIA calls
until corrected. NAIA does not inherit environment proxies or `.netrc`
credentials. Existing HTTP transport remains intended for a trusted local/LAN
NAIA service. Keep ComfyUI behind your normal access-control boundary.

See [the connection policy](docs/naia-network-policy.md) for additional examples.

---

[Illustration credits](docs/assets/images/guide/README.md) · [Home](README.md) · [GPL-3.0-or-later](LICENSE) · [NOTICE](NOTICE) · [LICENSE-MIT](LICENSE-MIT)
