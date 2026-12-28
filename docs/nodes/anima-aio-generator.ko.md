# AiO Generator (Anima / MOSS / Krea2)

MOSS와 Krea2에서 칸별로 문장을 강화하려면 [프롬프트 강화 설정 (PE)](prompt-enhancer.ko.md)을 Studio와 Input 사이에 연결하세요.

`AiO Generator (Anima)`, `AiO Generator (MOSS)`, `AiO Generator (Krea2)`는
각각 고정된 모델용 노드입니다. 내부 생성·seed·저장 구조는 공유하지만 설정은
노드별로 독립적입니다. 기존 Anima 노드 ID와 워크플로우는 유지됩니다.
이전 MOSS 개발판 워크플로우는 생성 노드를 MOSS 노드로 교체하고 기존
`generation_settings`를 그대로 옮기세요. 계열이 다른 프로필은 적용할 수 없습니다.

MOSS는 ComfyUI 코어 지원 빌드(검증 기준 v0.42.1)가 필요합니다. Input에서 MOSS
diffusion model, Qwen3.5 9B text encoder, CLIP type `moss_image`, FLUX.2 VAE를
선택하세요. 기본값은 25 steps / CFG 2.5 / er_sde / simple / shift 5입니다.
해상도 가로·세로는 16의 배수여야 하며 모델 선택만으로 파일을 자동 변경하거나 다운로드하지 않습니다.

### MOSS의 L32와 문구 가중치

`AiO Generator (MOSS)`의 **⋯ → 고급 옵션 → Conditioning**에서 켭니다.
두 기능은 기본으로 꺼져 있습니다. 기존 워크플로우와 네거티브 인코딩은 그대로 유지됩니다.
[MOSS-Image 모델 파일](https://huggingface.co/Comfy-Org/MOSS-Image) 외에
추가 가중치나 KJNodes, MossYume 설치가 필요 없습니다. 검증한 코어는 ComfyUI v0.50.0입니다.

| 설정 | 동작 |
| --- | --- |
| MossYume L32 | 끄면 기본 인코딩을 사용합니다. L32는 마지막 블록 출력을 정규화하므로 MOSS 기본값과 거의 같습니다. L32 + α = 1.23은 마지막 블록의 변화량만 1.23배로 조절한 뒤 정규화합니다. 빈 문장은 기본 인코딩을 유지합니다. |
| MOSS 문구 가중치 | `(red umbrella:1.3)`은 강조하고 `(fog:0.5)`는 약화합니다. `(hat:-1)`은 값 벡터의 방향을 뒤집습니다. 대상 제거를 보장하지 않습니다. 같은 단어가 반복되면 표시한 위치에만 적용합니다. |
| 가중치 강도 | 기본 1, 범위 0~4입니다. 0에서도 괄호 표기는 제거되고 대괄호 혼합은 유지됩니다. |

문구 가중치를 켜면 Prompt Studio가 문장 중간의 괄호에 붙인 역슬래시를 먼저 풀기 때문에
`\(red umbrella:1.3\)`도 강조로 처리합니다. 숫자 가중치가 없는 일반 괄호는 그대로 읽습니다.
`a [cat|fox:-1] in snow`를 쓰면 두 문장을 따로 인코딩해 연결하고
두 번째 문장에는 −1의 어텐션 편향을 더합니다. 여러 묶음은 같은 순번끼리 조합하며
짧은 묶음은 반복합니다. 선택지가 많을수록 토큰 수와 메모리 사용량이 늘어납니다.

L32 또는 문구 가중치를 쓸 때는 NegPip을 끄세요. 문구 가중치를 쓸 때는
Artist Mix를 `off` 또는 `prompt`로 설정하세요. 혼합 뒤에는 토큰 위치가 달라질 수 있습니다.
Highres·Detailer·USDU는 전달된 컨디셔닝을 사용합니다. USDU의 일반 프롬프트 제외
모드에서 다시 인코딩할 때도 긍정 문장에만 설정을 적용합니다.

### Krea2

Krea2는 Input에서 Krea2 diffusion model, Qwen3-VL 4B encoder, CLIP type `krea2`,
`qwen_image_vae.safetensors`를 선택하세요. Turbo 기본값은 8 steps / CFG 1 /
Euler / simple / shift 1.15이며 16배수 해상도를 사용합니다. shift는 Krea2의
FLUX mu로 적용됩니다. RAW 모델은 별도의 steps·CFG·shift 설정이 필요합니다.
[공식 Krea2 가이드](https://docs.comfy.org/tutorials/image/krea/krea-2)

MOSS/Krea2는 txt2img, 코어 LoRA 로딩, Artist Mix, Highres, SAM3 Detailer,
USDU/ResShift Upscale, KJ SageAttention·FP16 accumulation,
일반 AiO hook, 미리보기·후처리·저장을 지원합니다. 선택 기능의 외부 노드와
로컬 모델은 별도로 필요합니다. IP-Adapter와 SnapRef hook은 Anima 전용입니다.
Torch Compile은 Krea2에서 지원합니다. MOSS는 현재 네이티브 attention 및
양자화 커널의 컴파일 호환성 문제로 비활성화되어 있습니다.
MOSS NegPip은 네이티브 MOSS를 지원하는 ComfyUI-ppm이 필요하며, 실제 MODEL·CLIP
패치가 적용됐는지 확인합니다. Krea2 NegPip은 아직 지원하지 않습니다.
MOSS Spectrum 예측 가속은 별도 설치된 Spectrum 제공자가 호환되는
`NativeMossSpectrumPatch` 계약과 해당 단계 지원을 제공할 때 최초 생성,
Highres, Detailer, USDU 샘플링에서 사용할 수 있습니다. 각 crop·tile은 새 예측
상태로 시작합니다. 지원되지 않는 단계에 저장된 체크가 있으면 그 단계에서
Spectrum을 끄거나 호환 제공자를 설치한 뒤 실행하세요. 체크를 해제해도 수치는 유지됩니다.
별도 로더용 `MossSpectrumKSampler`만으로는 이 계약을 충족하지 않습니다.
검증한 네이티브 MOSS 어댑터는 별도 개발 패치이며, upstream 배포판에 포함됐다는
의미는 아닙니다.

Krea2는 1차 생성, Highres, 각 Detailer 블록, USDU에서 Spectrum을 적용하지 않고
ComfyUI KSampler로 실행합니다. 기존 워크플로우나 프로필에 Spectrum이 켜져 있어도
바로 실행할 수 있습니다. 실행만으로 저장값은 바뀌지 않습니다. 저장된 체크도 지우려면
해당 단계에서 해제한 뒤 적용하고 다시 저장하세요. 다른 단계와 세부 수치는 유지됩니다.

MOSS와 Krea2 모두 Anima Mod Guidance·DAVE·Safe PAG·DiT 보정과 Advanced/SPD
샘플러 백엔드를 지원하지 않습니다. 기존 Anima Spectrum 지원은 유지됩니다.

카테고리: `EasyUse Anima/AiO`

![AiO Generator (Anima)](../images/aio-generator-node.png)

`AiO Generator (Anima)`는 `Easy Use Anima Input`에서 전달받은 전용 context를
사용해 프롬프트 인코딩, 1차 샘플링, 선택적 Highres, 선택적 Detailer, 이미지
저장을 한 노드에서 실행합니다. Prompt Studio에서 만든 prompt data는 upstream에서
처리되므로 이 노드 UI에는 프롬프트 편집 항목이 없습니다.

Mod Guidance가 프롬프트 데이터 설정을 따를 때 네거티브만 켜면 네거티브 품질
태그를 일반 네거티브 프롬프트에 포함합니다. 품질 차이를 모델에 적용하려면
포지티브 Mod Guidance도 켭니다.

## 기본 연결

1. `Anima 프롬프트 스튜디오 고급 v2`의 prompt data를 `Easy Use Anima Input`에 연결합니다.
2. `Easy Use Anima Input`에서 ANIMA diffusion model, VAE, CLIP을 각각 선택합니다.
3. `Easy Use Anima Input` 출력을 `AiO Generator (Anima)`의 `easy use anima input`에 연결합니다.
4. 필요하면 `Anima LoRA Preset`의 `LORA_STACK`을 `lora_stack`에 연결합니다.
5. AiO 확장을 사용하려면 `EASYUSE_ANIMA_AIO_HOOK` 출력을
   `aio_hook`에 연결합니다. 여러 hook은 `Anima AiO Hook Combine`으로 합칩니다.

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
