# Example workflows / 예제 워크플로우

**[예제 10개와 오프라인 가이드 / Download all ten workflows and offline guides](https://github.com/n0va39/ComfyUI-EasyUseAnima/releases/download/v1.12.0/EasyUse-Anima-1.12.0-Guides.zip)**

**[한국어 사용법](../../README.ko.md) · [English guide](../../README.en.md)**

JSON을 열고 **Download raw file**로 저장한 뒤 ComfyUI에 끌어 놓으세요. **Easy Use Anima Input**에서 설치한 모델 파일을 다시 골라 주세요.

Open a JSON link, choose **Download raw file** and drop the file into ComfyUI. Reselect your local files in **Easy Use Anima Input**.

![Hatsune Miku on a train filled with flowers, generated with Anima, MOSS and Krea2](../assets/images/guide/cover.jpg)

| Model | 한국어 | English |
| --- | --- | --- |
| Anima | [장면 태그](../../README.ko.md#anima) · [JSON](EasyUse_Anima_First_Image_release_ko.json) | [Scene tags](../../README.en.md#anima) · [JSON](EasyUse_Anima_First_Image_release_en.json) |
| MOSS | [박스와 글자](../../README.ko.md#moss) · [JSON](EasyUse_Anima_MOSS_PE_release_ko.json) | [Boxes and lettering](../../README.en.md#moss) · [JSON](EasyUse_Anima_MOSS_PE_release_en.json) |
| Krea2 | [칸별 프롬프트 강화](../../README.ko.md#krea2) · [JSON](EasyUse_Anima_Krea2_PE_release_ko.json) | [Per-field enhancement](../../README.en.md#krea2) · [JSON](EasyUse_Anima_Krea2_PE_release_en.json) |

세 예제 모두 미리보기로 끝납니다. MOSS와 Krea2는 장면 칸에만 PE가 켜져 있습니다.

All three examples show a preview with saving off. Only the scene field uses PE in MOSS and Krea2.

[예제 그림 안내 / Illustration credits](../assets/images/guide/README.md)

## 영역 편집 / Edit regions

| Model | 한국어 | English |
| --- | --- | --- |
| Anima | [두 인물의 마스크](EasyUse_Anima_Regional_Studio_release_ko.json) · [사용법](../nodes/anima-regional.ko.md) | [Two masks](EasyUse_Anima_Regional_Studio_release_en.json) · [Guide](../nodes/anima-regional.en.md) |
| MOSS | [두 인물의 박스](EasyUse_Anima_MOSS_BBox_Studio_release_ko.json) · [사용법](../nodes/moss-prompt-studio.ko.md) | [Two boxes](EasyUse_Anima_MOSS_BBox_Studio_release_en.json) · [Guide](../nodes/moss-prompt-studio.en.md) |

## More workflows / 다른 예제

- [Anima v1 and v6.0 · 필요한 기능으로 고르기](../Anima%20AiO/README.md) · v6.0 [日本語](Anima_AiO_v6.0_release_ja.json) · [中文](Anima_AiO_v6.0_release_zh.json)
- [Feature tour](EasyUse_Anima_feature_test_release_en.json) · [기능 둘러보기](EasyUse_Anima_feature_test_release_ko.json)
- [마스크별 프롬프트 / Regional prompts](EasyUse_Anima_regional_prompt_release_ko.json) · [Preview](EasyUse_Anima_regional_prompt_release_ko.png)
- [작가 태그 혼합 / Artist Mix](EasyUse_Anima_artist_mix_release_ko.json) · [Preview](EasyUse_Anima_artist_mix_release_ko.png)
- [Anima AiO with Spectrum / Spectrum 샘플러](EasyUse_Anima_AiO_generator_release_ko.json)

<details>
<summary>Anima workflow details and optional packs</summary>

## ANIMA Easy Use Workflow v1

- Workflow: [ANIMA_Easy_Use_workflow_v1_release_ko.json](ANIMA_Easy_Use_workflow_v1_release_ko.json)
- English workflow: [ANIMA_Easy_Use_workflow_v1_release_en.json](ANIMA_Easy_Use_workflow_v1_release_en.json)
- Korean guide: [ANIMA Easy Use workflow v1 Korean](../Anima%20AiO/ANIMA_Easy_Use_workflow_v1_KO.md)
- English guide: [ANIMA Easy Use workflow v1 English](../Anima%20AiO/ANIMA_Easy_Use_workflow_v1_EN.md)
- Node guide: [AiO Generator (Anima)](../nodes/anima-aio-generator.en.md)

This compact release workflow uses `Anima Prompt Studio Advanced v2`,
`Anima LoRA Preset`, `Easy Use Anima Input`, and `AiO Generator (Anima)`.
The workflow metadata lists required node packs under
`extra.easyuse_anima_workflow.required_node_packs`.

The default execution path uses split ANIMA model loading, LoRA Stack routing,
`spectrum_mod_guidance_advanced` sampling, EasyUse native lossy WebP output,
embedded workflow/A1111 metadata, and the AiO node's preview feed.

## AiO Generator Example

- Workflow: [EasyUse_Anima_AiO_generator_release_ko.json](EasyUse_Anima_AiO_generator_release_ko.json)
- Node guide: [AiO Generator (Anima)](../nodes/anima-aio-generator.ko.md)

This workflow wires `Anima Prompt Studio Advanced v2` into `Easy Use Anima
Input`, then sends the dedicated context into `AiO Generator (Anima)`. The sample
uses the `spectrum_mod_guidance_advanced` sampler path and EasyUse native
workflow/A1111 metadata embedding. Required node-pack information is stored in
`extra.easyuse_anima_workflow.required_node_packs`.

The AiO generator sample uses the 0.2.3 defaults: first-pass steps `32`,
sampler `er_sde`, scheduler `simple`, AuraFlow shift `3.0`, Highres scale
`1.5`, and Highres denoise `0.25`.

Required sample defaults are `ComfyUI-EasyUseAnima` and
`ComfyUI-Spectrum-KSampler`. Optional features are
listed in the same metadata with `required_for_sample: false`, including
`ComfyUI-Anima-DAVE`, `ComfyUI-KJNodes`, and `ComfyUI-Impact-Pack`.

## Artist Mix Example

- Workflow: [EasyUse_Anima_artist_mix_release_ko.json](EasyUse_Anima_artist_mix_release_ko.json)
- Preview: [EasyUse_Anima_artist_mix_release_ko.png](EasyUse_Anima_artist_mix_release_ko.png)
- Node guide: [Anima Artist Mix Conditioning](../nodes/anima-artist-mix-conditioning.ko.md)

This workflow shows the Advanced v2 prompt-data route: artist fields are stored
in `EASYUSE_ANIMA_PROMPT_DATA`, then `Anima Prompt Data Conditioning` applies an
artist mix mode before the sampler.

</details>

<details>
<summary>Maintainers · Example file conventions</summary>

- Keep example workflow JSON files and their preview or source images together
  in this directory.
- Use meaningful release-style basenames, for example
  `EasyUse_Anima_regional_prompt_release_ko`.
- When a workflow is extracted from a saved PNG, save the extracted JSON next to
  the source PNG and give both files the same basename.
- Keep `extra.easyuse_anima_workflow` metadata current for maintained JSON
  samples.
- Do not keep a separate root-level `example_workflows/` directory.
- Do not use `docs/workflows/`.

</details>
