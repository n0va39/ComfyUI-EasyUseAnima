# ComfyUI EasyUse Anima

[English](README.en.md) · [노드 찾기](docs/nodes/README.ko.md) · [전체 예제](docs/example_workflows/README.md) · [변경 내역](RELEASE.md)

꽃이 핀 전동차에 앉아 있는 미쿠를 그려 볼게요. 모델에 맞는 예제 하나만 열면 됩니다.

**[그림 가이드와 예제 한 번에 받기](https://github.com/n0va39/ComfyUI-EasyUseAnima/releases/download/v1.12.1/EasyUse-Anima-1.12.1-Guides.zip)** · ZIP을 풀고 `EasyUse-Anima.ko.html`을 여세요. 예제만 필요하면 아래에서 JSON 하나를 받으세요.

| 해 볼 일 | 사용법 | 워크플로우 |
| --- | --- | --- |
| 태그로 꽃 색 바꾸기 | [Anima](#anima) | [Anima JSON](docs/example_workflows/EasyUse_Anima_First_Image_release_ko.json) |
| 미쿠와 표지판의 위치 정하기 | [MOSS](#moss) | [MOSS JSON](docs/example_workflows/EasyUse_Anima_MOSS_PE_release_ko.json) |
| 배경 문장만 자세히 쓰기 | [Krea2](#krea2) | [Krea2 JSON](docs/example_workflows/EasyUse_Anima_Krea2_PE_release_ko.json) |

## 설치

1. ComfyUI Manager에서 [ComfyUI EasyUse Anima](https://registry.comfy.org/nodes/comfyui-easyuse-anima)를 설치한 뒤 ComfyUI를 재시작하고 화면을 새로고침하세요.
2. 위 표에서 JSON을 열고 **Download raw file**로 저장한 뒤 ComfyUI 캔버스에 끌어 놓으세요.
3. **Easy Use Anima Input**에서 내 모델, VAE, 텍스트 인코더를 고르고 **실행**을 누르세요. 파일 이름이 같아도 하위 폴더가 다르면 다시 골라 주세요.

세 예제 모두 기본 KSampler로 실행합니다. 추가 노드팩은 필요 없고, 결과는 **미리보기**에만 나옵니다. 파일을 남기려면 AiO에서 **저장**을 켜세요.

<details>
<summary>Input에서 파일이 안 보이거나 모델을 처음 받는다면</summary>

모델 파일은 따로 준비하세요. 아래에서 쓰는 모델 이름을 누르면 배포처가 열립니다. 예제와 파일명이 다르면 Input에서 설치한 파일로 바꿔 주세요.

| 모델 | 텍스트 인코더 | VAE | `clip_type` |
| --- | --- | --- | --- |
| [Anima](https://huggingface.co/circlestone-labs/Anima) | Qwen3 0.6B Base | Qwen Image | `qwen_image` |
| [MOSS-Image SFT](https://huggingface.co/Comfy-Org/MOSS-Image) | Qwen3.5 9B | FLUX.2 | `moss_image` |
| [Krea2 Turbo](https://huggingface.co/Comfy-Org/Krea-2) | Qwen3-VL 4B | Qwen Image | `krea2` |

`ComfyUI/models/` 아래에서 `unet_name`은 `diffusion_models/`, `vae_name`은 `vae/`, `clip_name`은 `text_encoders/` 폴더를 확인하세요. 파일을 넣은 뒤 모델 목록을 새로고침하세요.

</details>

<a id="빠른-가이드-anima-aio-생성-흐름"></a>

## Anima

[Anima 예제 열기](docs/example_workflows/EasyUse_Anima_First_Image_release_ko.json) · [프롬프트 스튜디오 고급 v2](docs/nodes/anima-prompt-studio-advanced.ko.md) · [리전 캔버스](docs/nodes/anima-regional.ko.md)

![Anima의 장면 태그와 꽃이 핀 전동차에 앉은 미쿠](docs/assets/images/guide/anima-ko.jpg)

**장면** 칸에서 `pink flower`를 `yellow flower`로 바꾸고 다시 실행해 보세요. 위쪽 **품질** 칸은 다음 그림에도 그대로 쓸 수 있습니다.

직접 연결할 때는 **Anima 프롬프트 스튜디오 고급 v2**의 `EASYUSE_ANIMA_PROMPT_DATA` 출력을 **Easy Use Anima Input**에 꽂고, 그 출력을 **AiO Generator (Anima)**에 연결하세요.

## MOSS

[MOSS 예제 열기](docs/example_workflows/EasyUse_Anima_MOSS_PE_release_ko.json) · [박스 그리기와 연결](docs/nodes/moss-prompt-studio.ko.md)

![MOSS 스튜디오의 파란 1번 박스에 미쿠, 주황 2번 박스에 HANA 표지판을 배치한 결과](docs/assets/images/guide/moss-ko.jpg)

**MOSS 프롬프트 스튜디오 고급**에서 파란 1번 박스를 끌어 미쿠의 위치를 바꿔 보세요. 주황 2번 박스를 선택하면 아래에 `HANA`가 보입니다. 표지판에 넣을 문구는 이 칸에 적으세요.

이 예제에서는 **AiO Generator (MOSS) → 심화 → 컨디셔닝**에서 [L32와 문구 가중치](docs/nodes/anima-aio-generator.ko.md#moss의-l32와-문구-가중치)를 켜 두었습니다. `(pink bouquet:1.25)`처럼 가중치를 주면 분홍 꽃다발을 강조할 수 있습니다. 두 옵션은 새 노드에서 기본으로 꺼져 있습니다.

그림을 참고하려면 [Krea2 참조와 MOSS 선화·영역 맵](docs/nodes/visual-reference.ko.md)을 보세요. MOSS Base에서 인물이나 화풍을 참고할 때는 [SnapRef](docs/nodes/anima-aio-generator.ko.md#moss-snapref)를 사용합니다.

## Krea2

[Krea2 예제 열기](docs/example_workflows/EasyUse_Anima_Krea2_PE_release_ko.json) · [Krea2 프롬프트 스튜디오](docs/nodes/krea2-prompt-studio.ko.md) · [칸별 프롬프트 강화](docs/nodes/prompt-enhancer.ko.md)

![Krea2 스튜디오에서 전체 장면에만 PE를 켠 화면과 꽃이 핀 전동차 창가의 미쿠](docs/assets/images/guide/krea-ko.jpg)

**Krea2 프롬프트 스튜디오**에서는 박스 없이 문장을 순서대로 이어 씁니다. 예제는 **전체 장면**에만 PE를 켰습니다. **미쿠와 꽃다발**, **화풍과 색감**에 쓴 문장은 그대로 들어갑니다.

## PE

**프롬프트 강화(PE)**는 MOSS와 Krea2에서 체크한 칸만 생성 직전에 다듬는 기능입니다. AiO가 Input의 로컬 텍스트 인코더로 처리하고, Studio에는 원문이 남습니다.

![프롬프트 강화 설정의 PE 사용 스위치와 지시문, Easy Use Anima Input의 모델 선택 칸](docs/assets/images/guide/settings-ko.jpg)

- **지시문을 바꾸려면** Studio와 Input 사이에 **프롬프트 강화 설정 (PE)**을 연결하세요. 두 예제에는 이미 연결되어 있습니다. 예를 들어 `Describe how sunlight falls on the flowers in one sentence.`라고 적어 보세요.
- **원문과 비교하려면** 같은 시드에서 **PE 사용**을 끄고 다시 실행하세요. 설정 노드를 빼면 체크한 칸에 기본 지시문이 적용됩니다.

[강화된 문장 확인하기](docs/nodes/prompt-enhancer.ko.md#결과-확인) · [다른 예제 보기](docs/example_workflows/README.md)

<a id="빠른-가이드-artist-mix-conditioning"></a>

## 다음에 해 볼 일

| 하고 싶은 일 | 노드나 설정 |
| --- | --- |
| 자주 쓰는 LoRA와 트리거를 한 번에 불러오기 | [Anima LoRA 프리셋](docs/nodes/anima-lora-preset.ko.md)의 `LORA_STACK` → AiO의 `lora_stack` |
| Anima에서 인물이나 화풍 참조하기 | [Anima SnapRef 참조](docs/nodes/easy-anima-snapref.ko.md) → `aio_hook` |
| 선화·포즈·영역 맵으로 Anima 구도 잡기 | [Anima ControlNet 훅 (LLLite)](docs/nodes/easy-use-anima-control.ko.md) → `aio_hook` |
| 이미지나 중간 결과에서 일부만 다시 그리기 | [Anima AiO 인페인트](docs/nodes/easy-use-anima-inpaint.ko.md) → `inpaint` |
| 크기 키우기, 얼굴 보정, 파일 저장 | [AiO Generator](docs/nodes/anima-aio-generator.ko.md)의 Highres, Detailer, 저장 옵션 |
| 작가 태그를 따로 섞기 | [Anima Artist Mix Conditioning](docs/nodes/anima-artist-mix-conditioning.ko.md)에서 `prompt`나 `average`부터 써 보세요 |
| 직접 만든 태그 목록 쓰기 | [자동완성 CSV](docs/autocomplete-csv.ko.md) · [와일드카드](docs/wildcards.ko.md) |
| 다른 Anima 워크플로우 열기 | [LoRA와 Spectrum을 쓰는 v1](docs/Anima%20AiO/ANIMA_Easy_Use_workflow_v1_KO.md) · [버전별 안내](docs/Anima%20AiO/README.md) |

## 설치와 설정 더 보기

[노드 전체 목록](docs/nodes/README.ko.md) · [데모 영상](README.md#demos) · [원격 접속](docs/api-access.md)

<details>
<summary>Git으로 설치하기와 사용자 데이터 위치</summary>

`ComfyUI/custom_nodes` 폴더에서 다음 명령을 실행하세요.

```bash
git clone https://github.com/n0va39/ComfyUI-EasyUseAnima
```

같은 폴더에서 ComfyUI가 쓰는 Python으로 의존성을 설치하세요.

```bash
python -m pip install -r ComfyUI-EasyUseAnima/requirements.txt
```

설치 후 ComfyUI를 재시작합니다.

설정값, LoRA 프리셋 프로필, 기본 와일드카드 폴더는 커스텀 노드 설치 폴더가
아니라 ComfyUI 사용자 데이터 디렉토리에 저장됩니다. 따라서 Manager 업데이트나
git 재설치로 노드팩 폴더가 바뀌어도 사용자 데이터가 유지됩니다.

</details>

<details>
<summary>이미지와 워크플로우 저장하기</summary>

AiO의 **저장 옵션**에서 형식과 메타데이터를 정합니다. 새 AiO 노드에서는 저장이 기본으로 켜져 있고 위 예제에서는 꺼 두었습니다.

EasyUse 네이티브 출력 backend가 PNG, JPEG, WebP 저장과 워크플로우 삽입, 별도 JSON 파일, A1111 메타데이터, 모델·LoRA 해시를 처리합니다. AiO Save Options에 `ComfyUI-Image-Saver`는 필요하지 않습니다.

</details>

<details>
<summary>자동완성, 태그 색상, 번역과 언어 설정</summary>

**자동완성**

- Prompt Builder, Prompt Corrector, Prompt Studio, Prompt Studio Advanced,
  일반 multiline `STRING` prompt/text widget에서 bundled Danbooru, e621,
  Danbooru+e621 병합, 한국어 Danbooru autocomplete CSV를 사용할 수 있습니다.
- 자동완성 적용 범위는 ComfyUI Settings에서 `off`, `easyuse_nodes`,
  `compatible_global` 중 선택합니다.
- 자동완성과 Prompt Studio 하이라이트에 사용할 CSV는 ComfyUI Settings의
  `EasyUse Anima: Autocomplete CSV`에서 선택할 수 있습니다.
- `__` 또는 `__partial`을 입력하면 와일드카드 자동완성이 열리고,
  `__relative/key__` 형식으로 삽입합니다.
- 자동완성 인라인 미리보기를 켜면 선택 후보를 적용했을 때 들어갈 나머지
  텍스트가 입력칸 하이라이트 위에 ghost text처럼 표시됩니다.
- 닫는 괄호 미리입력을 켜면 `(`, `[`, `{` 같은 여는 괄호 입력 시 닫는
  괄호를 커서 오른쪽에 넣어 편집기처럼 사용할 수 있습니다.
- 자세한 CSV 선택 기준과 포맷은
  [자동완성 CSV 가이드](docs/autocomplete-csv.ko.md)를 참고하세요.

**Prompt Studio 하이라이트**

- quality, safety/rating, year, count, character, artist, copyright, metadata,
  learned general tag, natural language, syntax error, unknown tag를 구분해
  표시합니다.
- 와일드카드 문법은 일반 태그와 별도의 색상으로 표시하며, Settings에서 색상을
  변경할 수 있습니다.
- `(tag:1.2)` 프롬프트 가중치와 `[[artist_a, artist_b:0.7]]` Artist Mix
  그룹은 설정에서 밑줄 표시를 켤 수 있습니다.
- `(@artist name)` 또는 `(highres, long hair)`처럼 가중치 없이 괄호로 감싼
  태그도 내부 태그 기준으로 분류하고 색상을 표시합니다.

**ComfyUI Settings**

- NAIA 요청 host, port, Prompt Engineering option, preprocessing option을
  EasyUse Anima settings panel에서 설정합니다.
- NAIA 요청은 기본적으로 localhost에만 허용됩니다. 신뢰하는 원격 NAIA
  endpoint를 시작 시 허용 목록에 등록한 뒤 `원격 API 허용`을 켜세요.
- EasyUse Anima는 별도 언어 설정을 저장하지 않습니다. 노드 정보, 입력/출력
  힌트, 설정창, 커스텀 DOM 버튼과 툴팁은 ComfyUI 기본 언어 설정을 따릅니다.
- Prompt metadata filter word는 metadata prompt output에만 적용됩니다.
- Prompt Studio 오타 표시와 카테고리/와일드카드 색상을 수동으로 변경할 수
  있습니다.
- Prompt Studio 자동완성 미리보기, 닫는 괄호 미리입력, 가중치 문법 밑줄
  표시를 켜거나 끌 수 있습니다.
- Prompt Studio는 NAIA field 위쪽 general field를 자동 토글할 수 있습니다.
- Wildcard extra paths는 항목 추가 방식으로 기존 사용자 와일드카드 폴더를
  등록합니다.
- LoRA Preset row label은 파일명만 표시하거나 전체 경로로 표시할 수 있습니다.

번역은 기본으로 꺼져 있습니다. Google 번역은 직접 선택해야 하며 외부 서비스의 API 키를 환경 변수에서 자동으로 읽지 않습니다.

</details>

<details>
<summary>선택 기능에 필요한 노드팩</summary>

- [ComfyUI-Spectrum-KSampler](https://github.com/sorryhyun/ComfyUI-Spectrum-KSampler) — Spectrum sampler, Mod Guidance, Spectrum/DCW 계열 모델 패치에 사용합니다. 최신 버전을 권장합니다.
- [ComfyUI-KJNodes](https://github.com/kijai/ComfyUI-KJNodes) — Torch Compile, SageAttention 등 최적화 옵션에 사용합니다.
- [ComfyUI-Impact-Pack](https://github.com/ltdrdata/ComfyUI-Impact-Pack) — Impact detailer, AiO SAM3 detailer 흐름에 필요합니다.
- [ComfyUI-Lora-Manager](https://github.com/willmiao/ComfyUI-Lora-Manager) — LoRA trigger word와 metadata 관리에 권장합니다.
- [ComfyUI-Anima-DAVE](https://github.com/sorryhyun/ComfyUI-Anima-DAVE) — 생성 다양성을 위한 선택 model patch입니다.

SAM3 디테일러는 ComfyUI 내장 SAM3와 Impact Pack을 사용합니다. [기능별 설치 조건](docs/nodes/anima-aio-generator.ko.md)을 확인하세요.

</details>

## EasyUse API 접속

로컬 ComfyUI는 127.0.0.1, localhost, IPv6 loopback 주소로 사용하면 추가 로그인이 필요 없습니다. 원격·프록시 사용은 시작 환경의 EASYUSE_ANIMA_API_TOKEN과 HTTP Basic 인증이 필요합니다. 사용자 이름은 easyuse, 비밀번호는 지정한 토큰입니다. 브라우저에서는 먼저 같은 ComfyUI 주소의 /api/easyuse_anima/settings를 열어 인증한 뒤 돌아오세요. 원격 연결에는 HTTPS를 사용합니다. [접속 설정과 범위](docs/api-access.md)를 참고하세요.

## NAIA 연결 설정

NAIA는 선택 사항입니다. `comfyui-naia-bridge`와 함께 설치할 수 있고, `POST /api/comfyui/random`을 지원하는 NAIA가 필요합니다.

로컬 `127.0.0.1:7243` 또는 `[::1]:7243`은 추가 설정 없이 사용할 수 있습니다.
`localhost`는 DNS 조회 없이 `127.0.0.1`에 연결됩니다. 기존에 저장한 원격
연결을 포함해 다른 주소·포트는 **ComfyUI 시작 전에 운영자가 승인**해야 합니다.
저장된 설정과 워크플로우 형식은 유지됩니다.

예를 들어 ComfyUI를 실행할 PowerShell 창에서 아래 값을 설정한 뒤, 같은 창에서
평소 쓰는 ComfyUI 실행 파일을 실행합니다.

```powershell
$env:EASYUSE_ANIMA_NAIA_ENDPOINTS = '[{"host":"192.168.0.2","port":7243}]'
```

주소는 실제 NAIA PC의 IP로 바꾸세요. 도메인을 쓰려면 승인된 숫자 IP도 지정합니다.
예: `{"host":"naia.lan","port":7243,"address":"192.168.0.2"}`.
호출은 DNS 조회 없이 이 IP에 연결합니다. IPv6 로컬 연결은 `[::1]`을 명시하고,
로컬에서 다른 포트를 쓰는 경우에도 허용 목록에 등록합니다. 이후 EasyUse Anima
설정에서 같은 host·port를 선택하고, 원격 host에는 `원격 API 허용`을 켭니다.

허용 목록은 ComfyUI 설정이나 사용자 데이터 파일이 아닌 프로세스 시작 환경 변수이며,
변경 후 재시작이 필요합니다. 형식이 잘못되면 수정할 때까지 NAIA 호출을 차단합니다.
NAIA는 환경 변수 프록시와 `.netrc` 인증 정보를 자동 사용하지 않습니다. 기존 HTTP
전송은 신뢰하는 로컬·LAN NAIA 용도로 사용하며, ComfyUI의 접속 통제는 계속 필요합니다.

추가 예시는 [연결 정책 안내](docs/naia-network-policy.md)를 참고하세요.

---

[예제 그림 안내](docs/assets/images/guide/README.md) · [Home](README.md) · [GPL-3.0-or-later](LICENSE) · [NOTICE](NOTICE) · [LICENSE-MIT](LICENSE-MIT)
