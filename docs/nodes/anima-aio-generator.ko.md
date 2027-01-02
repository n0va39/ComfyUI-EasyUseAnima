# AiO Generator (Anima / MOSS / Krea2)

[노드 찾기](README.ko.md) · [첫 그림](../../README.ko.md) · [English](anima-aio-generator.en.md)

**Studio → Easy Use Anima Input → AiO Generator** 순서로 연결하세요. Studio의 첫 출력 `EASYUSE_ANIMA_PROMPT_DATA`를 사용합니다. 세 모델 모두 Input을 함께 쓰고 생성 노드는 모델에 맞춰 고릅니다.

회색 설정에 마우스를 올리면 제한과 해제 조건이 표시됩니다. 충돌하는 설정을 바꾸면 같은 창에서 반대쪽도 갱신됩니다. 선택 가능한 항목에 표시되는 성능·적용 범위 안내는 실행을 막지 않습니다. MOSS Studio를 연결한 경우 PE와 박스는 Studio에서 설정합니다.

| Studio | Input의 `clip_type` | 생성 노드 | 예제 |
| --- | --- | --- | --- |
| [Anima 프롬프트 스튜디오 고급 v2](anima-prompt-studio-advanced.ko.md) | `qwen_image` | [AiO Generator (Anima)](#anima) | [Anima JSON](../example_workflows/EasyUse_Anima_First_Image_release_ko.json) |
| [MOSS 프롬프트 스튜디오 또는 고급](moss-prompt-studio.ko.md) | `moss_image` | [AiO Generator (MOSS)](#moss) | [MOSS JSON](../example_workflows/EasyUse_Anima_MOSS_PE_release_ko.json) |
| [Krea2 프롬프트 스튜디오](krea2-prompt-studio.ko.md) | `krea2` | [AiO Generator (Krea2)](#krea2) | [Krea2 JSON](../example_workflows/EasyUse_Anima_Krea2_PE_release_ko.json) |

MOSS와 Krea2에서 **PE**를 체크하면 기본 지시문으로 해당 칸을 다듬습니다. 지시문을 직접 쓰려면 Studio와 Input 사이에 [프롬프트 강화 설정 (PE)](prompt-enhancer.ko.md)을 끼우세요.

[모델 파일](../../README.ko.md#설치) · [샘플러](#샘플러-모드) · [저장](#저장과-재현성) · [추가 노드팩](#필요-노드팩)

첫 그림은 기본 설정으로 실행해 보세요. MOSS와 Krea2에서 어떤 파일을 연결할지 헷갈리면 모델 이름 옆 **입력 파일 안내**를 여세요.

두 번째 샘플링이나 부분 보정이 필요하면 스케줄러 아래 **추가 단계**를 펼쳐 Highres, Detailer, Upscale, 후보정 중 원하는 단계를 켜세요. 켠 단계의 수와 이름이 위에 표시됩니다. 목록을 접거나 워크플로우를 다시 열어도 사용 중인 단계는 계속 보입니다.

## Anima

Input에서 Anima 모델, Qwen Image VAE, Qwen3 0.6B Base를 선택합니다.

### 기본 연결

1. `Anima 프롬프트 스튜디오 고급 v2`의 prompt data를 `Easy Use Anima Input`에 연결합니다.
2. `Easy Use Anima Input`에서 ANIMA diffusion model, VAE, CLIP을 각각 선택합니다.
3. `Easy Use Anima Input` 출력을 `AiO Generator (Anima)`의 `easy use anima input`에 연결합니다.
4. 필요하면 `Anima LoRA Preset`의 `LORA_STACK`을 `lora_stack`에 연결합니다.
5. AiO 확장을 사용하려면 `EASYUSE_ANIMA_AIO_HOOK` 출력을
   `aio_hook`에 연결합니다. 여러 hook은 `Anima AiO Hook Combine`으로 합칩니다.
   선화·포즈·영역 맵에는 [Anima ControlNet 훅 (LLLite)](easy-use-anima-control.ko.md)을 사용합니다.
6. 일부만 다시 그리려면 [Anima AiO 인페인트](easy-use-anima-inpaint.ko.md)를 `inpaint`에 연결합니다. 외부 이미지와 마스크를 가져오거나, 1차 생성 또는 Highres에서 한 번 캡처한 뒤 편집해 다시 실행합니다.

![AiO Generator (Anima)](../images/aio-generator-node.png)

`AiO Generator (Anima)`는 `Easy Use Anima Input`에서 전달받은 전용 context를
사용해 프롬프트 인코딩, 1차 샘플링, 선택적 Highres, 선택적 Detailer, 이미지
저장을 한 노드에서 실행합니다. Prompt Studio에서 만든 prompt data는 upstream에서
처리되므로 이 노드 UI에는 프롬프트 편집 항목이 없습니다.

Mod Guidance가 프롬프트 데이터 설정을 따를 때 네거티브만 켜면 네거티브 품질
태그를 일반 네거티브 프롬프트에 포함합니다. 품질 차이를 모델에 적용하려면
포지티브 Mod Guidance도 켭니다.

## MOSS

MOSS는 ComfyUI 코어 지원 빌드(검증 기준 v0.50.0)가 필요합니다. Input에서 MOSS
diffusion model, Qwen3.5 9B text encoder, CLIP type `moss_image`, FLUX.2 VAE를
선택하세요. 기본값은 25 steps / CFG 2.5 / er_sde / simple / shift 5입니다.
해상도 가로·세로는 16의 배수여야 하며 모델 선택만으로 파일을 자동 변경하거나 다운로드하지 않습니다.

### MOSS의 L32와 문구 가중치

일반 KSampler라면 [독립 노드 연결도](moss-text-encode.ko.md)를 참고하세요.

`AiO Generator (MOSS)`의 **심화 → 컨디셔닝**에서 켭니다.
두 기능은 기본으로 꺼져 있습니다. 기존 워크플로우와 네거티브 인코딩은 그대로 유지됩니다.
[MOSS-Image 모델 파일](https://huggingface.co/Comfy-Org/MOSS-Image) 외에
추가 가중치나 KJNodes, MossYume 설치가 필요 없습니다. 검증한 코어는 ComfyUI v0.50.0입니다.

| 설정 | 동작 |
| --- | --- |
| MossYume L32 | 끄면 기본 인코딩을 사용합니다. L32는 마지막 블록 출력을 정규화하므로 MOSS 기본값과 거의 같습니다. L32 + α = 1.23은 마지막 블록의 변화량만 1.23배로 조절한 뒤 정규화합니다. 빈 문장은 기본 인코딩을 유지합니다. |
| MOSS 문구 가중치 | `(pink bouquet:1.25)`은 강조하고 `(fog:0.5)`는 약화합니다. `(hat:-1)`은 값 벡터의 방향을 뒤집습니다. 대상 제거를 보장하지 않습니다. 같은 단어가 반복되면 표시한 위치에만 적용합니다. |
| 가중치 강도 | 기본 1, 범위 0~4입니다. 0에서도 괄호 표기는 제거되고 대괄호 혼합은 유지됩니다. |

문구 가중치를 켜면 Prompt Studio가 문장 중간의 괄호에 붙인 역슬래시를 먼저 풀기 때문에
`\(pink bouquet:1.25\)`도 강조로 처리합니다. 숫자 가중치가 없는 일반 괄호는 그대로 읽습니다.
`a [cat|fox:-1] in snow`를 쓰면 두 문장을 따로 인코딩해 연결하고
두 번째 문장에는 −1의 어텐션 편향을 더합니다. 여러 묶음은 같은 순번끼리 조합하며
짧은 묶음은 반복합니다. 선택지가 많을수록 토큰 수와 메모리 사용량이 늘어납니다.

L32는 일반 NegPip이나 Turbo와 함께 쓸 수 있습니다. 문구 가중치와 NegPip은 같은 가중치 문법을 처리하므로 하나만 켜세요.
문구 가중치는 Artist Mix의 `off`, `prompt`, `exact`, `composite_exact`, `late_exact`와 함께 쓸 수 있습니다.
여러 문장의 토큰을 합치는 모드는 가중치 위치가 달라질 수 있어 제한합니다. `prompt_data`는 실제 입력에서 물려받은 모드로 판정합니다.
Highres·Detailer·USDU는 전달된 컨디셔닝을 사용합니다. USDU의 일반 프롬프트 제외
모드에서 다시 인코딩할 때도 긍정 문장에만 설정을 적용합니다.

### MOSS 전용 설정

MOSS Studio를 연결하면 Studio에서 설정한 박스와 칸별 PE를 우선합니다. 이때 아래의 전체 문장 확장과 Layout JSON은 적용하지 않습니다. SLG는 입력 방식과 별개로 설정할 수 있습니다.

Advanced Options의 **MOSS 전용 설정**에서 다음 기능을 선택합니다. 기본값은
SLG off와 원문 사용이므로 기존 워크플로우의 입력을 자동으로 확장하지 않습니다.

- **SLG**: Uncond는 네거티브 분기를, Standard는 추가 예측을 사용합니다.
  기본 레이어는 22이며 적용 구간과 최초 생성·Highres·Detailer·USDU를 따로 선택합니다.
  Uncond에는 네거티브 분기가 필요합니다(CFG 1에서는 보통 생략됩니다).
  Standard의 공식 권장 구간은 0.01–1입니다.
- **프롬프트 확장**: 이미 선택한 MOSS 텍스트 인코더로 ComfyUI `TextGenerateV2`를 실행합니다.
  추가 추론 시간이 들며, 시드·출력 길이·샘플링 설정을 지정할 수 있습니다.
  입력과 실제 생성에 사용한 문장을 실행 메타데이터에 기록합니다.
- **Layout JSON**: 공식 `summary`/`items` 구조를 붙여 넣습니다. 빈칸이면 입력 prompt의
  JSON을 사용합니다. 기존 `MOSSImageLayoutPrompt` 노드의 문자열 출력도 이용할 수 있습니다.
  박스 좌표는 생성 캔버스 중심 기준 픽셀이므로 작성한 레이아웃과 최초 생성 해상도를 맞추세요.
  원문 모드에 직접 입력한 Layout JSON도 보존합니다. 일반 NegPip은 사용할 수 있습니다.
  Turbo는 네거티브 문장을 JSON 뒤에 붙이므로 레이아웃을 사용할 때는 네거티브를 비워야 합니다.
  Layout과 확장은 한 문장을 사용하므로 Artist Mix를 `off` 또는 `prompt`로 설정하세요.

MOSS 자연어의 개행·인용문과 JSON은 Anima 태그 정리로 재작성하지 않습니다.
모델의 공식 긴 프롬프트 지원은 최대 4K 토큰이며, 확장 노드의 출력 길이 상한과는 다릅니다.
참조 이미지 생성·GIF 등 향후 모델 기능은 현재 지원으로 표시하지 않습니다.
[MOSS 공식 기능·Layout 가이드](https://github.com/OpenMOSS/MOSS-Image/blob/main/USERGUIDE.md)

### MOSS SnapRef

MOSS-Image **Base**의 1차 생성에 참조 한 장을 적용합니다. Input에서 Base를 선택하세요. SFT에서는 사용할 수 없습니다. [선화와 영역 맵](visual-reference.ko.md)은 별도 패스에서 사용하세요.

1. [SnapRef Moss 노드 폴더](https://github.com/ArcAnima/SnapRef/tree/main/comfyui_nodes/snapref_moss)를 `ComfyUI/custom_nodes/snapref_moss`에 설치하세요. [v4 어댑터](https://huggingface.co/0ppxnhximxr/SnapRef-Moss-v4) 두 파일 중 하나를 `models/snapref_moss/`에 넣고 재시작합니다. Anima용 어댑터와는 별도입니다.
2. **이미지 로드 → MOSS SnapRef 훅 → AiO Generator (MOSS)의 `aio_hook`** 순서로 연결합니다. 추가 훅은 하나입니다. 어댑터에서 설치한 파일을 선택합니다. 마스크를 연결하면 흰 부분은 참조에서 제외됩니다.
3. 인물만 참조하려면 인물 강도 1, 화풍 강도 0으로 시작하세요. 화풍만 보려면 0과 1로 바꿉니다. 둘 다 쓰려면 두 강도를 올리고, 둘 다 0이면 참조를 건너뜁니다. 배경은 기본적으로 유지합니다. 인물의 배경을 제거할 때는 마스크를 쓰거나 원본 팩의 자동 분리 요건을 확인하세요.

일반 워크플로우에서는 공식 팩의 **SnapRef Moss (Advanced)** 한 개에 MODEL, VAE, `image_1`과 선택한 어댑터를 넣고 출력 MODEL을 KSampler의 `model`에 연결합니다. 여러 장을 섞을 때도 이 노드를 사용합니다.

## Krea2

Krea2는 Input에서 Krea2 diffusion model, Qwen3-VL 4B encoder, CLIP type `krea2`,
`qwen_image_vae.safetensors`를 선택하세요. Turbo 기본값은 8 steps / CFG 1 /
Euler / simple / shift 1.15이며 16배수 해상도를 사용합니다. shift는 Krea2의
FLUX mu로 적용됩니다. RAW 모델은 별도의 steps·CFG·shift 설정이 필요합니다.
[공식 Krea2 가이드](https://docs.comfy.org/tutorials/image/krea/krea-2)

## MOSS와 Krea2 선택 기능

첫 실행은 기본 KSampler로 충분합니다. Highres, SAM3 Detailer, USDU와 ResShift를 추가할 때는 [필요한 노드팩과 모델](#필요-노드팩)을 먼저 확인하세요.

- **참조 이미지**는 MOSS Base에서 [MOSS SnapRef 훅](#moss-snapref)으로 연결하세요.
- **Spectrum 가속**은 설치한 Spectrum에 해당 모델 패치가 있어야 합니다. Krea2 가속은 실험 기능입니다. 두 모델 모두 Spectrum 없이도 생성할 수 있습니다.
- **MOSS Studio**에서는 칸별 PE가 우선합니다. [MOSS 전용 설정](#moss-전용-설정)의 전체 문장 확장과 Layout JSON은 건너뜁니다.

<details>
<summary>패치 호환성, 컴파일과 Spectrum 가속 검증 범위</summary>

MOSS/Krea2는 txt2img, 코어 LoRA 로딩, Artist Mix, Highres, SAM3 Detailer,
USDU/ResShift Upscale, KJ SageAttention·FP16 accumulation,
일반 AiO hook, 미리보기·후처리·저장을 지원합니다. 선택 기능의 외부 노드와
로컬 모델은 별도로 필요합니다. Anima IP-Adapter와 Easy Anima SnapRef는 Anima 전용입니다.
Torch Compile은 세 모델에서 KJ 제공자를 선택할 수 있고, Anima에서는
Anima Block Compile도 선택할 수 있습니다. 컴파일은 기본 off이며 저장된 튜닝은 유지합니다.
ComfyUI v0.42.1의 MOSS INT8/ConvRot attention·fused-linear 커널은 Spectrum을 꺼도
Inductor 컴파일에 실패한 사례가 있습니다. 설치 가능 여부와 실제 체크포인트 컴파일 성공은
별개이며 AiO가 컴파일이나 attention 설정을 자동 변경하지 않습니다.
최신 ComfyUI-Anima-DAVE의 MOSS 마스크를 사용하면 MOSS DAVE도 연결됩니다.
새 DAVE 기본값은 auto 마스크·strength 0.3·tau 0.06이며 기존 명시값은 보존합니다.
MOSS NegPip은 네이티브 MOSS를 지원하는 ComfyUI-ppm이 필요하며, 실제 MODEL·CLIP
패치가 적용됐는지 확인합니다. Krea2 NegPip은 아직 지원하지 않습니다.
ComfyUI 0.50.0과 ComfyUI-ppm 1.1.15에서 MOSS 음수 가중치를 사용하면
`multiple values for keyword argument 'mask'` 오류가 재현됐습니다.
이 경우 ComfyUI-ppm을 업데이트하고 ComfyUI를 다시 시작하세요. 1.1.27에서
NegPip Turbo를 L32 켬·끔으로 각각 실행해 확인했습니다.

MOSS와 Krea2의 Spectrum 예측 가속은 검토된 공개 모델 패치를 통해
최초 생성·Highres·Detailer·USDU 샘플링에서 사용할 수 있습니다. AiO는 공개
입력, MODEL 출력과 명시적인 `patch` 인자를 확인한 뒤 `SpectrumMossModelPatch` /
`SpectrumKrea2ModelPatch`를 호출합니다. Spectrum의 별도 capability 메타데이터는
사용하지 않으며 지원 모델·단계는 AiO가 관리합니다. 이전 `Native*` ID와
전용 capability 마커 지원은 종료했습니다. 옛 Spectrum 베타·포크는 공개 패치를
포함하는 버전으로 갱신해야 합니다. 검증 기준은 MOSS `58848d4`,
MOSS/Krea2 통합 `9cd1055`이며 같은 공개 계약의 후속 버전도 사용할 수 있습니다.
저장된 AiO 샘플링 설정은 유지됩니다. 예측 구현은
Spectrum이 소유하며 AiO에 복제하지 않습니다. 공개 패치는 `steps` 입력을 유지하지만
실제 샘플러의 시그마 스케줄을 사용합니다.

두 패치는 ComfyUI 기본 로더용입니다. 별도 로더용 `MossSpectrumKSampler`만으로는
이 계약을 충족하지 않습니다. 각 crop·tile은 새 예측 상태로 시작하며, 제공자가
없거나 호환되지 않으면 미지원 설정을 비활성화하고 저장값은 유지합니다.
MOSS와 공통 기반은 [Spectrum PR #11](https://github.com/sorryhyun/ComfyUI-Spectrum-KSampler/pull/11),
Krea2는 이에 의존하는 [Spectrum PR #12](https://github.com/sorryhyun/ComfyUI-Spectrum-KSampler/pull/12)에서 확인할 수 있습니다.
Krea2 패치가 없는 환경에서는 해당 단계의 예측을 건너뛰며 저장값은 유지합니다.
호환 패치를 설치하면 이전에 켜 둔 단계에서 예측이 적용될 수 있습니다.

Krea2 패치는 RAW와 Turbo가 공유하는 모델 구조를 대상으로 하며, 파일명으로
종류를 추정하거나 8스텝·CFG 1을 강제하지 않습니다.
[공식 RAW 예시](https://huggingface.co/krea/Krea-2-Raw)는 52스텝·`--cfg 3.5`를 사용합니다.
공식 코드의 guidance 정의는 Comfy CFG와 달라 이 값은 Comfy CFG **4.5**에 해당합니다.
[공식 샘플러 계산식](https://github.com/krea-ai/krea-2/blob/main/sampling.py)을 참고하세요.
사용하는 체크포인트에 맞게 steps·CFG·flow shift를 설정하면 Spectrum은 실제
스케줄을 따릅니다. 실체크포인트 검증은 현재 Turbo INT8에 한정되며 RAW 가중치의
출력 품질과 속도는 검증하지 않았습니다.

Krea2 예측 가속은 실험적입니다. 새 Turbo 설정은 degree 1, history 8,
warmup 3, tail 2를 사용합니다. 기존 저장값은 유지하므로 warmup 6·tail 3인
8스텝 워크플로우에는 예측 구간이 없을 수 있습니다. Spectrum을 끈 결과와
품질을 비교하세요. 참조 이미지·다중 프레임·미지원 출력 헤드 양자화는 전체 계산으로 돌아갑니다.
두 모델의 Anima Mod Guidance·Safe PAG·DiT 보정, Krea2 DAVE,
Advanced/SPD 샘플러 백엔드는 아직 지원하지 않습니다. 예측 가속 지원만으로
이 기능들이 활성화되지는 않습니다. 기존 Anima Spectrum 지원은 유지됩니다.

</details>

모델별로 프로필이 구분됩니다. 예전 MOSS 개발판 워크플로우에서는 생성 노드를 **AiO Generator (MOSS)**로 바꾸고 `generation_settings`를 그대로 옮기세요.

## 확장 hook

인물이나 화풍을 참조하려면 [Easy Anima SnapRef](easy-anima-snapref.ko.md)를
Anima 생성기의 `aio_hook`에 연결하세요. 기본으로 1차 생성과 Highres에 적용하며,
Detailer와 USDU도 따로 선택할 수 있습니다. AiO에서 켠 단계만 실행하며 각 단계의
모델과 CLIP, VAE를 사용합니다. 이 기능을 사용할 때만 외부 SnapRef 노드팩과
어댑터가 필요합니다.

`aio_hook`은 연결하지 않아도 기존 생성과 저장 동작이 그대로 유지되는 선택
입력입니다. v1은 각 샘플링 단계 직전에 해당 단계의 MODEL을 바꿀 수 있습니다.
샘플러 설정은 1차 생성 직전에만 허용된 항목을 바꿀 수 있습니다. 최종 후처리
전후에는 같은 크기의 `IMAGE`를 반환할 수 있습니다. 이 이미지를 다시 인코딩하지
않으므로 Generator의 `LATENT` 출력에는 후처리 hook의 변경이 반영되지 않습니다.

직접 hook 노드를 만들려면 [AiO Hook API v1 개발 가이드](../extensions/aio-hooks.ko.md)와
[복사 가능한 예제](../../examples/third_party_aio_hook/)를 참고하세요.

## 생성 프로필

`SAMPLER` 헤더의 프로필 버튼은 생성 설정 전체 스냅샷을 적용합니다.

- `일반`은 현재 기본값을 유지하고 선택적인 Spectrum/DCW 및 KJ 실행 최적화를
  모두 끕니다.
- `터보`는 `steps=10`, `CFG=1`, `er_sde`, `simple`을 사용합니다.
- `최적화`는 모든 샘플링 단계의 Spectrum/DCW와 권장 KJ FP16 accumulation,
  SageAttention, Sage compile, Torch Compile 값을 활성화합니다. DAVE와 Safe
  PAG는 별도 선택 기능이므로 꺼진 상태를 유지합니다.

현재 설정이 기본 프로필과 정확히 일치하지 않으면 버튼에 `커스텀`이
표시됩니다. 이름 지정 사용자 프로필은 현재 생성 설정 전체를 ComfyUI 사용자
데이터에 저장하며, 재시작 후에도 불러오기, 덮어쓰기, 이름 변경, 삭제가
가능합니다. 적용한 사용자 프로필 값을 수정하면 다시 `커스텀`으로 표시됩니다.

워크플로우에는 선택한 프로필 이름이 아니라 생성 설정 전체가 직렬화됩니다.
따라서 다른 ComfyUI 설치에 같은 이름의 프로필이 없어도 생성 설정은
유지됩니다.

## 샘플러 모드

`Sampler` 설정의 `Mode`는 실제 호출 경로를 결정합니다.

초기 기본값은 `steps=32`, `sampler=er_sde`, `scheduler=simple`,
`shift=3.0`입니다. `shift=3.0`은 Anima 모델 권장 기본값이며 항상 적용됩니다.

| Mode | 호출 경로 | 필요 노드팩 |
| --- | --- | --- |
| `comfy_ksampler` | ComfyUI 기본 KSampler. 선택 시 Spectrum model patch와 corrections를 모델 패치로 적용할 수 있음 | ComfyUI 기본, 선택 시 `ComfyUI-Spectrum-KSampler` |
| `spectrum_mod_guidance_advanced` | `KSampler (Spectrum + Mod Guidance Advanced)` 통합 샘플러 직접 호출 | `ComfyUI-Spectrum-KSampler` |
| `spectrum_spd_speed` | `KSampler (Spectrum + SPD / SPEED)` 통합 샘플러 직접 호출 | `ComfyUI-Spectrum-KSampler` |

통합 샘플러를 선택하면 일반 KSampler용 Spectrum model patch는 중복 호출하지
않습니다. 메인 샘플러를 따르는 Highres도 자체 `Steps`, `Denoise`와
Spectrum·보정 설정을 사용합니다. 1차가 `spectrum_spd_speed`이면 Highres는
SPD를 재사용하지 않고 일반 KSampler 경로로 실행합니다. Highres에서 메인
샘플러 재사용을 끄면 항상 일반 KSampler만 사용합니다.

`SpectrumKSamplerAdvanced`와 `SpectrumSPDKSampler` 호출은 설치된 Spectrum
노드팩의 실제 `sample()` 입력 시그니처를 확인해 지원되는 파라미터만 전달합니다.
Sampler Details는 `/object_info`에서 발견한 추가 입력을 `Detected inputs`로
표시하고, 노드팩 tooltip이 있으면 해당 tooltip을 우선 표시합니다.

머리카락이나 옷의 묘사를 더하고 싶다면 **심화 → 모델 패치 / 최적화 → Detail Daemon**을
켜세요. Anima·MOSS는 0.10, Krea2는 0.25에서 시작합니다. 기본 적용 대상은 1차 생성입니다.
같은 시드에서 먼저 강도만 바꿔 보세요. [적용 단계와 단독 사용법](easy-use-detail-daemon.ko.md)

`Anima DAVE`, AuraFlow shift, KJNodes FP16 accumulation, SageAttention,
Torch Compile은 샘플러 Mode가 아니라 Advanced Options의 모델 패치/최적화
항목입니다. 켜면 선택한 1차 샘플러 실행 전에 모델에 적용됩니다.

Highres 기본값은
`Scale by=1.5`, `Denoise=0.25`입니다. Highres와 Detailer 상세창은 긴 설정을
다루기 쉽도록 1열 스크롤 레이아웃을 사용합니다.

Detailer Settings는 Face/Eye 같은 처리 블럭을 탭으로 보여줍니다. 각 탭은
이름을 바꿀 수 있고 좌우 이동 버튼으로 실행 순서를 조정할 수 있습니다.
탭 이름은 UI 정리용 메타데이터이며, 실제 실행은 안정적인 내부 키와
`detailer.order`를 사용합니다.

### Anima에서 소품이 빠질 때

샘플러 **⚙ → 모드**에서 `spectrum_mod_guidance_advanced`를 고른 뒤 **XAttn Boost**를 펼치세요. 설치된 Spectrum 고급 샘플러가 이 입력을 제공할 때만 나타납니다. 강도 **1**은 꺼짐입니다. 작은 머리 장식이나 손에 든 물건이 빠진다면 같은 시드로 **1.5**를 시도하세요. 초반에 텍스트의 영향을 높여 구도나 색도 바뀔 수 있습니다. 최소 σ와 정규화는 우선 설치된 샘플러의 기본값을 사용하세요.

Mod Guidance의 기본 어댑터를 이미 설치했다면 기본 선택을 유지하세요. Spectrum Advanced에서 파일 이름을 직접 고르면 `loras` 목록에서 찾습니다. DCW의 강도와 대역은 보정을 켜고 `manual`을 선택해야 보입니다.

일반 워크플로우에서는 [Spectrum 팩](https://github.com/sorryhyun/ComfyUI-Spectrum-KSampler)의 **KSampler (Spectrum + Mod Guidance Advanced)** 한 개로 KSampler를 교체합니다. MODEL, CLIP, 긍정·부정 조건, LATENT를 연결하고 `xattn_boost`를 조절합니다. 출력 LATENT를 VAE Decode로 보냅니다. 별도 MODEL 패치는 필요 없습니다.

### Spectrum 고급 보정과 DCW

새 노드와 기본 AiO 예제의 첫 샘플링 웜업은 6입니다. 예제는 DCW에 `auto`를
저장하지만 **보정 사용**은 꺼져 있습니다. Anima의 통합 고급 샘플러에서
보정을 켜고 DCW를 `auto`로 두면 적용 또는 실행 시 웜업을 최소 7로 올립니다.
메인 고급 샘플러를 따르는 활성 Highres는 자체 보정 설정으로 따로 판단합니다.
기존 파일을 다시 저장할 필요가 없습니다. `manual`, `off`, 일반 KSampler,
SPD와 이미 7 이상인 값은 이 규칙의 영향을 받지 않습니다.

Spectrum 설치본에 자동 보정기가 없으면 `auto`도 수동 DCW로 실행될 수 있습니다.
실제 적용 방식은 서버의 `DCW calibrator` 경고에서 확인하세요.

## RTX Video Super Resolution

1. NVIDIA RTX GPU와 CUDA 13.0 이상용 PyTorch 빌드에서 [ComfyUI Nvidia VFX Nodes](https://github.com/Comfy-Org/ComfyUI_Nvidia_VFX_Nodes#rtx-video-super-resolution)를 설치합니다. ComfyUI가 사용하는 Python에서 이 팩의 `nvidia-vfx>=0.2` 의존성을 확인하고 서버를 재시작한 뒤 브라우저를 새로고침합니다.
2. AiO의 **업스케일**을 켜고 모드에서 **RTX Video Super Resolution**을 고릅니다. 상세 설정에서도 같은 항목을 선택할 수 있습니다. USDU와 ResShift의 전용 설정은 유지됩니다. 배율은 USDU와 공유하며 1 미만이면 RTX 선택 시 1로 맞춥니다.
3. 배율은 1~4배, 강도는 0~1입니다. 기본값은 2배, `ULTRA`, 강도 1, 8비트 RGB입니다. 일반·`HIGHBITRATE` 각각 네 단계 중 선택할 수 있습니다. 깨끗한 원본에는 `HIGHBITRATE_ULTRA`도 비교해 보세요. 10비트는 내부 처리 정밀도를 바꿉니다.

Detailer 다음에 디코딩된 이미지를 확대합니다. 추가 샘플링은 없으며 출력 크기는
8픽셀 단위로 반올림됩니다. 후처리에서 크기 맞춤을 켜면 최종 크기가 다시 바뀝니다.
팩이 없으면 설치 안내를 확인하고, 저장된 워크플로우를 그대로 실행할 때는
팩을 설치하거나 해당 단계를 끄세요. 실행 중 다른 업스케일러로 자동 전환하지 않습니다.

## ResShift 최종 업스케일

**Upscale > ResShift > Student**에서 설치된 Student와 학습 배율에 맞는 x2/x4를
선택합니다. `ComfyUI-Distilled-ResShift`를 별도로 설치하고, ComfyUI에 등록된
`models/resshift` 폴더에 Student와 `autoencoder_vq_f4.pth`를 넣으세요.
기본 Student 파일명은 x2의 `rsd_student_18k.safetensors`, x4의
`rsd_student_final.safetensors`입니다.

AiO는 두 모델을 ComfyUI 안전 로더로 읽으며 자동 다운로드하지 않습니다.
**Installed default student**는 기존 `(auto-download)` 저장값을 유지하지만
해당 파일을 미리 설치해야 합니다. 모델이 없거나 지원하지 않는 형식이면 오류를
표시하며 다른 업스케일러로 자동 변경하지 않습니다. 외부 ResShift 코드와 모델의
학술·비상업 라이선스 조건은 계속 적용되며 EasyUse에 포함하거나 재라이선스하지 않습니다.
x2는 ComfyUI 0.27.0·0.37.0에서 확인했으며 x4 GPU 실행은 아직 확인하지 않았습니다.

## 저장과 재현성

시드는 `0`부터 `18446744073709551615`까지 정확한 정수로 입력할 수 있습니다.
`9007199254740991`을 넘는 시드는 저장 JSON에서 10진 문자열로 표현합니다.
외부 API에서도 `generation_settings` 안에 `"seed":"18446744073709551615"`처럼
전달하세요. 일반 시드와 랜덤 범위, `-1/-2/-3` 동작은 유지됩니다. 명시적인 큰 시드는
uint64 범위에서 증가·감소하며, 일반 시드의 기존 상한 동작은 유지합니다.
범위를 벗어나거나 이미 정밀도를 잃은 숫자는 다른 값으로 바꾸지 않고 거부합니다.
과거 파일에 이미 잘못 저장된 숫자는 복구할 수 없습니다. 같은 subgraph 정의를 여러
인스턴스가 공유할 때 실행별 시드를 이미지 UI workflow로 모두 복원하는 제한도 남아 있습니다.

Save Options는 기본적으로 켜져 있고 EasyUse 네이티브 출력 backend를 사용합니다.
기존 workflow와 profile의 호환성을 위해 직렬화된 backend ID는 `image_saver`로
유지하지만, 더 이상 `ComfyUI-Image-Saver`를 설치할 필요는 없습니다.

PNG, JPEG, WebP 모두 A1111 방식의 사람이 읽기 쉬운 `parameters` 블럭을
저장합니다. PNG는 ComfyUI prompt와 workflow를 text chunk에, JPEG/WebP는
EXIF Make/Model 표현에 저장합니다. 저장 이미지에서 같은 설정을 다시
불러오려면 `Embed workflow`를 유지하세요. PNG/WebP는 ComfyUI가 직접 읽고,
JPEG는 EasyUse의 크기 제한된 전용 파일 handler가 embedded workflow를 먼저
불러온 뒤 없으면 API prompt를 사용합니다. JPEG가 아니거나 metadata가 없거나
손상된 경우에는 기존 ComfyUI handler로 그대로 넘기며, ComfyUI가 native JPEG
metadata 지원을 제공하면 자동으로 그 경로에 위임합니다. `Save workflow JSON`을
켜면 별도 sidecar도 저장합니다. JPEG workflow가 EXIF 크기 한도를 넘으면
A1111 메타데이터는 보존하고 workflow JSON sidecar를 자동으로 남기므로
메타데이터가 빠진 부분 저장 파일을 만들지 않습니다. 이 경우 JPEG 안에는
제거된 workflow가 없으므로 같은 이름의 `.json` sidecar를 직접 여세요.

`Lossless WebP`가 꺼져 있으면 WebP를 손실 압축으로 저장하며, `JPEG/WebP
quality`로 화질과 파일 크기의 균형을 조절합니다. lossless 모드에서는 saver에
전달된 픽셀 값을 보존합니다.

저장 메타데이터의 `Steps`, `CFG`, `Sampler`, `Scheduler`, `Seed`, `Denoise`는
1차 샘플러 값을 사용합니다. `Size`는 Highres와 Detailer 이후의 최종 해상도를
사용합니다. EasyUse는 로컬에서 확인된 diffusion model, 실제 적용된
`lora_stack`, 양쪽 prompt의 `embedding:name` 참조를 SHA-256으로 계산합니다.
embedding 하위 폴더와 `(embedding:name:0.8)` 가중치를 지원하며, 존재하지 않거나
안전하지 않거나 이름이 모호한 항목은 건너뜁니다.

SHA-256 결과는 메모리 cache와 ComfyUI user-data 폴더 내부의 제한된 원자적
cache를 사용하고, cache가 없는 파일은 계산 진행률을 표시합니다. 모델, LoRA,
embedding 파일 옆에는 cache 파일을 만들지 않습니다. 로컬 hash는 A1111 호환
길이로 줄이지만 검증된 수동 hash 값은 그대로 보존하며, 로컬 `model` hash를
덮어쓸 수 없습니다. `Civitai data`는 기본적으로 꺼져 있으며, 명시적으로 켜면
고정된 `https://civitai.com/api/v1` endpoint로 로컬 및 수동 hash 정보를
보강합니다. 짧은 hash는 응답 파일의 hash와 정확히 일치할 때만 사용합니다.
조회 실패는 이미지 저장을 막지 않습니다. Civitai Hash Fetcher 항목도 username,
model name, version을 사용해 `model_name:AutoV3` 항목을 추가합니다.

## 필요 노드팩

Safe PAG는 EasyUse에 내장되어 AiO에서는 외부 Safe PAG 팩이 필요 없습니다.
별도 워크플로우에서는 [Easy Anima Safe PAG](easy-anima-safe-pag.ko.md)를 사용하세요.
원본 `AnimaSafePAG`는 덮어쓰지 않으며, 원본 노드가 들어 있는 워크플로우는
사용자가 노드를 교체하기 전까지 원본 팩이 필요합니다. DAVE와 Spectrum은 외부 연동을 유지합니다.

- 필수: `ComfyUI-EasyUseAnima`
- 샘플 워크플로우 기본값: `ComfyUI-Spectrum-KSampler`
- 선택 기능: `ComfyUI-KJNodes` (SageAttention, Torch Compile), `ComfyUI-Impact-Pack` (AiO SAM3 detailer 경로), `ComfyUI-Anima-DAVE` (Anima DAVE 모델 패치)

선택 노드팩이 없으면 해당 설정에서 설치 안내를 확인하세요. RTX VSR을 사용할 때만
위의 NVIDIA VFX 팩이 필요합니다.

예제 워크플로우:

- [ANIMA_Easy_Use_workflow_v1_release_ko.json](../example_workflows/ANIMA_Easy_Use_workflow_v1_release_ko.json)
- [EasyUse_Anima_AiO_generator_release_ko.json](../example_workflows/EasyUse_Anima_AiO_generator_release_ko.json)

사용 가이드: [ANIMA Easy Use workflow v1](../Anima%20AiO/ANIMA_Easy_Use_workflow_v1_KO.md)
