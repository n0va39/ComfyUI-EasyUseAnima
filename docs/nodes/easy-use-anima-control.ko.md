# Anima ControlNet (LLLite) · Anima ControlNet 훅 (LLLite)

[노드 찾기](README.ko.md) · [첫 그림](../../README.ko.md) · [English](easy-use-anima-control.en.md)

선화, 포즈, 단색 영역 맵으로 Anima의 구도를 제어합니다. ComfyUI 내장 `ModelPatchLoader`와 `AnimaLLLiteApply`가 필요합니다. 외부 ControlNet 확장은 필요하지 않습니다.

## 연결

1. 아래에서 작업에 맞는 가중치 하나를 골라 `ComfyUI/models/model_patches/`에 넣고 모델 목록을 새로고침합니다.
2. `ModelPatchLoader`의 `MODEL_PATCH`를 `model_patch`에, 준비한 RGB 이미지를 `image`에 연결합니다.
3. **단독**은 Anima MODEL → **Anima ControlNet (LLLite)** → 샘플러 MODEL 순서로 연결합니다. **AiO**에서는 **Anima ControlNet 훅 (LLLite)**의 `aio_hook`을 [AiO Generator (Anima)](anima-aio-generator.ko.md#anima)의 `aio_hook`에 연결합니다.
4. 강도 1과 구간 0–1로 시작합니다. 같은 시드에서 강도를 0으로 바꿔 제어 효과를 비교하세요.

## 모델과 패치 선택

[Anima Base 1.0](https://huggingface.co/circlestone-labs/Anima/tree/main/split_files)으로 시작한다면 `models/diffusion_models/`에 `anima-base-v1.0.safetensors`, `models/text_encoders/`에 `qwen_3_06b_base.safetensors`, `models/vae/`에 `qwen_image_vae.safetensors`를 넣습니다.

- 러프·선화에는 [kohya의 Any-Test-Like v2](https://huggingface.co/kohya-ss/Anima-LLLite/tree/main) 파일 `anima-lllite-any-test-like-v2.safetensors`를 선택할 수 있습니다.
- [마스크 편집](easy-use-anima-inpaint.ko.md)에는 같은 배포처의 `anima-lllite-inpainting-v2.safetensors` 또는 [Kawai](https://huggingface.co/kawaimasa/Anima_Kawai_Inpaint_ControlNet-LLLite/tree/main)의 `anima_kawai_inpaint_lllite.safetensors`처럼 4채널용을 사용합니다.

코어 로더는 `model_patches`에서 블록 이름이 있는 Anima LLLite v2 형식을 읽습니다. 기존 파일이 `models/controlnet/`에만 있다면 해당 가중치 전용 폴더를 ComfyUI의 추가 모델 경로에서 `model_patches`로 등록해 재사용할 수 있습니다. 일반 `CONTROL_NET` 출력은 연결할 수 없습니다. 모델 차원과 대상 블록이 맞아야 하며 파일명만으로 용도와 호환성을 판정할 수 없습니다. 사용 전에 각 배포처의 이용 조건을 확인하세요.

## 조건 이미지

| 가중치 | 준비할 입력 |
| --- | --- |
| 3채널 선화·포즈 | 제작자가 지정한 형식의 RGB 한 장을 넣고 `mask`는 비웁니다. 예를 들어 [toyxyz 6200](https://huggingface.co/toyxyz/Anima_ControlNet-LLLite)은 검은 배경의 명암 있는 3D 인체 메시를 사용합니다. |
| 3채널 영역 | 개체별로 다른 단색을 칠합니다. [toyxyz 4335](https://huggingface.co/toyxyz/Anima_ControlNet-LLLite/blob/main/docs/anima_regional_4335.md)는 검은 배경, [Sen-sou exp v3](https://huggingface.co/Sen-sou/Anima-LLLite-Regional-Controlnet)는 흰 배경을 씁니다. 색은 배치를 안내하며 인물별 문구를 자동 배정하지 않습니다. |
| 4채널 인페인트 | 원본 RGB와 같은 해상도의 `mask`를 연결합니다. 코어가 0.5 이상을 편집 영역으로 사용합니다. 이 패치만으로는 마스크 밖 원본을 합성하거나 보존하지 않습니다. |

가능하면 생성 크기에 맞춰 준비하세요. 코어가 크기 차이를 중앙 크롭과 리사이즈로 처리하므로 영역 경계가 바뀔 수 있습니다. AiO에는 한 장을 사용합니다. 단독 사용에서 이미지 배치는 샘플러 배치와 맞추거나 한 장을 공유하세요. 마스크는 한 장 또는 이미지와 같은 장수여야 합니다.

## 적용 범위

- `strength`는 −10~10입니다. 0은 입력 검사 후 모델을 그대로 전달합니다. 구간은 `0 ≤ start_percent < end_percent ≤ 1`이며 모델의 전체 노이즈 일정 기준입니다.
- `stage` 기본값 `first_pass`는 첫 생성에만 적용합니다. `highres`는 활성화된 Highres에만, `both`는 두 단계에 각각 적용합니다. Detailer와 Upscale로 이어지지 않습니다. 첫 생성에 Hook을 연결하면 강도 0에서도 첫 생성 캐시를 건너뜁니다.
- 조건을 조합하려면 단독 노드의 MODEL 출력을 다음 ControlNet (LLLite) 노드로 연결하거나 `Anima AiO Hook Combine`에 Hook을 순서대로 연결합니다. 같은 단계에서 동일한 가중치 객체를 두 번 적용하면 오류가 납니다. 별도로 로드한 파일의 동일성은 판별하지 않습니다. 인페인트 단계에 연결한 패치를 중복해서 적용하지 마세요.
