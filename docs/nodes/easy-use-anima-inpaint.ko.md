# Anima AiO 인페인트 · Anima 인페인트

[노드 찾기](README.ko.md) · [첫 그림](../../README.ko.md) · [English](easy-use-anima-inpaint.en.md)

그림 한 장에서 바꿀 부분만 칠하세요. 예를 들어 옷 색을 바꾸려면 옷을 흰색으로 칠하고, 유지할 얼굴과 배경은 검은색으로 남겨 둡니다.

## AiO에서 편집하기

[Studio → Input → AiO](anima-aio-generator.ko.md#anima) 연결을 유지하고 **Anima AiO 인페인트**의 `inpaint`를 **AiO Generator (Anima)**의 `inpaint`에 연결하세요. 편집하지 않을 때는 이 연결을 끊습니다.

- **이미 있는 그림**은 `external`을 선택하고 **Load Image**에서 원본과 마스크를 연결합니다. 1차 생성 대신 원본을 편집한 뒤 켜 둔 Highres와 후속 단계를 실행합니다. 첫 생성에만 쓰는 ControlNet 훅은 빼고, 인페인트용 LLLite는 편집 노드의 `model_patch`에 연결하세요.
- **생성 중간 그림**은 `capture_first_pass` 또는 `capture_highres`를 선택하고 한 번 실행합니다. 지정한 단계에서 AiO가 미리보기를 반환하고 멈춥니다. Highres 캡처와 재개에는 Highres를 켜 두세요.
- **다시 그릴 때**는 인페인트 노드에서 **마스크 편집**을 열고 칠한 뒤 **적용**을 누릅니다. 모드가 `inpaint`로 바뀌면 다시 실행하세요. 외부 MASK를 쓰려면 칠한 획을 초기화하고 같은 크기의 MASK를 연결한 뒤 `inpaint`를 선택합니다. 두 방식은 함께 쓸 수 없습니다.
- **그대로 진행**하려면 `continue`를 선택하고 다시 실행합니다. 캡처한 이미지와 잠재를 그대로 사용하고 해당 단계 다음부터 진행합니다. Highres까지 캡처했다면 Highres를 반복하지 않습니다.

`edit_prompt`가 비어 있으면 Studio의 긍정 조건을 사용합니다. 입력한 문장은 편집할 때만 긍정 조건 전체를 대체합니다. 부정 조건은 유지됩니다. 다른 결과를 시도하려면 Studio 대신 이 문장과 편집용 `seed`를 바꾸세요. 반복 편집은 매번 캡처 원본에서 시작합니다.

### 참조 그림으로 인물 바꾸기

1. **ModelPatchLoader**에서 [kohya Inpainting v2 또는 Kawai Inpaint](easy-use-anima-control.ko.md)를 하나 골라 **Anima AiO 인페인트**의 `model_patch`에 연결합니다. 선택한 파일은 `models/model_patches`에 둡니다.
2. [Easy Anima SnapRef](easy-anima-snapref.ko.md)에 참조 그림을 넣고 **인물** 모드를 선택합니다. `aio_hook`을 생성기의 `aio_hook`에 연결하고 **인페인트**를 켜세요. 첫 그림을 그대로 만든 뒤 편집할 때만 참조하려면 **인페인트**만 선택하세요.
3. 머리 모양까지 바꿀 때는 새 머리카락이 들어갈 자리를 포함해 칠하세요. 꽃다발처럼 남길 부분은 마스크에서 뺍니다. `edit_prompt`에는 표정과 장면을 적고 원래 인물의 이름, 머리색과 의상은 빼세요.
4. 원래 머리 모양이 남으면 편집용 `denoise`를 1.0까지 올려 보세요. 구도도 바뀔 수 있습니다. 경계가 겹쳐 보이면 `feather`를 줄이고, 그림 전체가 흐려지면 Highres 등 후속 단계를 끄고 편집 결과부터 확인하세요.

단독 편집은 Anima용 원본 **SnapRef** 노드의 `MODEL`을 **Anima 인페인트**의 `model`에 연결합니다. 위와 같이 **ModelPatchLoader** 한 개를 편집기에 연결하세요. 같은 가중치를 MODEL에 미리 적용했다면 `model_patch`는 비워 둡니다.

### 캡처를 다시 해야 할 때

캡처 원본은 서버 메모리에 최대 4개, 이미지와 잠재 합계 512 MiB까지 보관합니다. 새 캡처가 한도를 넘기면 오래된 것부터 비웁니다. 워크플로우에 남은 획과 미리보기 정보만으로는 원본을 복원할 수 없습니다. 서버 재시작, 원본 만료, 노드 교체 후에는 다시 캡처하세요. 오래 보관할 그림은 따로 저장해 `external`로 여세요.

같은 편집 노드와 생성기를 사용하고 모델·LoRA·Studio 문장·크기·1차 샘플러 설정을 유지하세요. 자동으로 바뀌는 생성 시드는 재개할 때 캡처 시드로 맞춥니다. Highres 캡처는 Highres와 모델 패치 설정도 검사합니다. 원본 설정 오류가 나면 기존 설정으로 되돌리거나 다시 캡처하세요.

## 작은 부분을 정밀하게 고치려면

두 인페인트 노드에서 **편집 범위** 하나만 바꾸면 됩니다. 눈이나 머리 장식을 작게 칠하고 `crop_detail`을 선택해 보세요. 손의 위치나 소품 크기가 바뀐다면 `crop` 또는 `full`로 돌아가세요.

| 편집 범위 | 다시 그리는 방식 |
| --- | --- |
| `full` (기본) | 전체 구도를 보면서 마스크 부분을 고칩니다. |
| `crop` | 마스크 주변을 원본 해상도로 잘라 편집합니다. |
| `crop_detail` | 잘라낸 영역의 긴 변이 1024px보다 짧으면 최대 2배로 확대해 편집한 후 원래 크기로 줄입니다. |

여러 군데를 칠하면 한 번에 모두 포함하는 영역을 사용합니다. 마스크 확장과 경계 설정은 원본 픽셀 기준입니다. 결과는 항상 원본 크기이며 합성 직후 적용 마스크 밖은 유지됩니다.

## 단독으로 편집하기

**Anima 인페인트** (`EasyUseAnimaInpaint`) · `EasyUse Anima/Image`

입력 `model` · `vae` · `positive` · `negative` · `image` · `mask` · 선택 `model_patch`

출력 `image` · `applied_mask`

## 마스크와 편집 설정

1. **Load Image**에서 원본을 열고 **Mask Editor**로 편집할 곳을 칠한 뒤 저장하세요. IMAGE와 MASK를 연결합니다. 다른 노드에서 가져온 마스크도 원본과 가로·세로가 같아야 합니다. 배치라면 먼저 이미지 한 장과 그에 맞는 마스크 한 장을 고르세요.
2. Anima MODEL과 해당 VAE, 원하는 결과를 설명하는 양성·음성 CONDITIONING을 연결합니다. 원래 색이 프롬프트에 남았다면 새 색으로 바꾸세요.
3. `denoise`는 다시 그리는 정도입니다. 원래 형태를 더 살리려면 기본값 0.8에서 낮춰 보세요. 같은 원본과 `seed`를 유지하고 `steps`, `cfg`, `sampler_name`, `scheduler` 중 한 항목씩 바꾸면 차이를 비교하기 쉽습니다.
4. `applied_mask`를 **Mask to Image**로 확인하세요. `invert_mask`는 흰색과 검은색을 뒤집고, `grow`는 선택을 원본 픽셀 단위로 넓힙니다. `feather`는 넓힌 영역 안쪽에서만 경계를 부드럽게 합니다. 가는 선이 희미해지면 `feather`를 줄이세요. 빈 마스크는 반전해도 실행할 수 없습니다.
5. 기본 마스크 편집에는 추가 가중치가 필요 없습니다. 4채널 Anima LLLite 인페인트 가중치를 쓰려면 **ModelPatchLoader**의 출력을 `model_patch`에 연결하세요. 확장 후 0.5 이상인 곳을 모델에 전달합니다. `strength`는 패치 영향도이고 `start_percent`와 `end_percent`는 패치 적용 구간입니다. 시작값은 종료값보다 작아야 합니다.

[LLLite 가중치와 설치 위치](easy-use-anima-control.ko.md)를 확인하세요. AiO 편집에 쓸 패치는 인페인트 노드에 직접 연결하세요. `aio_hook`은 실제로 실행하는 생성 단계에만 적용됩니다.

## 원본 보존 범위

샘플링에 필요한 만큼 오른쪽과 아래쪽을 32의 배수로 채운 뒤 원래 크기로 자릅니다. `image`에서 `applied_mask`가 0인 픽셀과 원본 RGBA의 알파 채널은 그대로입니다. 이후 전체 화면을 다시 처리하거나 손실 압축으로 저장하면 마스크 밖도 바뀔 수 있습니다.
