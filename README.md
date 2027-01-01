# ComfyUI EasyUse Anima

**[한국어 사용법](README.ko.md) · [English guide](README.en.md)** &nbsp; | &nbsp; [Comfy Registry](https://registry.comfy.org/nodes/comfyui-easyuse-anima) · [Releases](https://github.com/n0va39/ComfyUI-EasyUseAnima/releases)

EasyUse Anima는 ComfyUI에서 프롬프트를 편집하고 이미지를 생성하는 노드팩입니다. 모델을 골라 꽃이 핀 전동차에 앉은 미쿠를 그려 보세요.

Edit prompts and generate images in ComfyUI with EasyUse Anima. Choose a model below to try a train carriage full of flowers with tags, layout boxes or a short caption.

![From left to right, Hatsune Miku on a flower-filled train, generated with Anima, MOSS and Krea2](docs/assets/images/guide/cover.jpg)

**[한영 가이드와 예제 10개 받기 / Download the illustrated guides and ten workflows](https://github.com/n0va39/ComfyUI-EasyUseAnima/releases/download/v1.12.0/EasyUse-Anima-1.12.0-Guides.zip)** · ZIP

| Model | 한국어 | English |
| --- | --- | --- |
| **Anima** | [태그로 꽃 색 바꾸기](README.ko.md#anima) | [Change the flower color with tags](README.en.md#anima) |
| **MOSS** | [미쿠와 행선지 표지판 배치하기](README.ko.md#moss) | [Place Miku and a sign with boxes](README.en.md#moss) |
| **Krea2** | [배경 문장만 강화하기](README.ko.md#krea2) | [Enhance just the scene description](README.en.md#krea2) |

**Prompt Studio → Easy Use Anima Input → AiO Generator**

Edit the prompt in Studio, select your files in Input, then run the generator for your model. For MOSS and Krea2, put [PE Settings](docs/nodes/prompt-enhancer.en.md) between Studio and Input to edit the rewrite instruction.

## Guides / 가이드

[모델별 사용법과 노드 문서 / Browse all guides](docs/README.md)

| | 한국어 | English |
| --- | --- | --- |
| Start | [설치와 모델 선택](README.ko.md#설치) | [Installation and model files](README.en.md#installation) |
| Workflows | [예제 모음](docs/example_workflows/README.md) | [Example workflows](docs/example_workflows/README.md) |
| Nodes | [기능별로 노드 찾기](docs/nodes/README.ko.md) | [Find a node by task](docs/nodes/README.en.md) |
| Prompts | [리전 캔버스](docs/nodes/anima-regional.ko.md) · [자동완성](docs/autocomplete-csv.ko.md) · [와일드카드](docs/wildcards.ko.md) · [NAIA](README.ko.md#naia-연결-설정) | [Regional Canvas](docs/nodes/anima-regional.en.md) · [Autocomplete](docs/autocomplete-csv.en.md) · [Wildcards](docs/wildcards.en.md) · [NAIA](README.en.md#naia-connection-setup) |
| Anima | [LoRA 프리셋](docs/nodes/anima-lora-preset.ko.md) · [인물과 화풍 참조](docs/nodes/easy-anima-snapref.ko.md) | [LoRA presets](docs/nodes/anima-lora-preset.en.md) · [Character and style references](docs/nodes/easy-anima-snapref.en.md) |

If your installation omits images or examples, open the [GitHub guides](https://github.com/n0va39/ComfyUI-EasyUseAnima#readme). 설치 폴더에 그림과 예제가 없으면 GitHub에서 열어 주세요.

[Illustration credits / 그림 출처](docs/assets/images/guide/README.md) · [Remote API access](docs/api-access.md) · [Release notes](RELEASE.md) · [Anima workflow versions](docs/Anima%20AiO/README.md)

<a id="demos"></a>

<details>
<summary>Demo videos · 자동완성, NAIA, 와일드카드</summary>

### Autocomplete

<video src="https://github.com/n0va39/ComfyUI-EasyUseAnima/raw/main/docs/assets/videos/easyuse-anima-autocomplete.mp4" controls muted loop playsinline width="720"></video>

[Open autocomplete demo](docs/assets/videos/easyuse-anima-autocomplete.mp4)

### NAIA Prompt Fill

<video src="https://github.com/n0va39/ComfyUI-EasyUseAnima/raw/main/docs/assets/videos/easyuse-anima-naia-fill.mp4" controls muted loop playsinline width="720"></video>

[Open NAIA demo](docs/assets/videos/easyuse-anima-naia-fill.mp4)

### Wildcard Autocomplete

<video src="https://github.com/n0va39/ComfyUI-EasyUseAnima/raw/main/docs/assets/videos/easyuse-anima-wildcard-autocomplete.mp4" controls muted loop playsinline width="720"></video>

[Open wildcard demo](docs/assets/videos/easyuse-anima-wildcard-autocomplete.mp4)

</details>

## License

ComfyUI EasyUse Anima is licensed under **GPL-3.0-or-later**.
See [LICENSE](LICENSE) for the full terms and [NOTICE](NOTICE) for the license
grant and third-party notices. Previously MIT-licensed code remains available
under its original terms. Its notice is preserved in [LICENSE-MIT](LICENSE-MIT).
Separately installed models and node packs retain their own licenses.
