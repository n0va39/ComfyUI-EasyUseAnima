# Krea2 참조와 MOSS 선화·영역 맵

[English](visual-reference.en.md) · [노드 목록](README.ko.md)

세 입력은 실험 기능입니다. 평소에는 연결하지 않아도 됩니다. 기존 Studio → Easy Use Anima Input → 모델별 AiO 연결은 유지하세요.

## Krea2에서 그림을 참고해 새 장면 그리기

**AiO**에서는 Load Image 한 개의 `IMAGE`를 Krea2 AiO의 **참조 이미지**(`reference_image`)에 연결합니다. Studio에는 새 장면을 적으세요. 예를 들어 “Use the reference for flat ink colors. A girl with teal twin tails sits by the window of a flower-filled train.”

Qwen3-VL 4B가 그림을 먼저 읽고, 그 뒤 문장에 해당하는 정보만 생성기에 넘깁니다. 원본 배경이 따라올 수 있고 인물의 동일성을 보장하지 않습니다. 참조는 한 장이며 긴 변을 최대 512px로 줄입니다. 네거티브는 평소와 같습니다.

**일반 워크플로우**에서는 **Krea2 참조 텍스트 인코딩** 한 개에 Krea2용 `CLIP`과 `IMAGE`를 연결하고 문장을 적습니다. 출력 `positive`를 KSampler의 `positive`로, 별도의 CLIP Text Encode를 `negative`로 연결합니다.

## MOSS에서 위치와 윤곽 정하기

원하는 방식 **하나**를 골라 Studio와 같은 크기의 이미지를 준비하세요. 가로와 세로는 모두 16의 배수입니다. 해당 파일을 `models/loras`에 두고 모델 강도를 1로 시작하세요. 자동 다운로드는 없습니다.

| 용도 | AiO에 연결할 이미지 | 필요한 제어 LoRA |
| --- | --- | --- |
| SFT에서 선 따라 그리기 | 검은 바탕에 가는 흰 선 → **선화**(`line_art`) | [moss_image_sft_lineart_control_lora.safetensors](https://huggingface.co/thedeoxen/MOSS-Image-lineart-control-lora) |
| 인물과 배경의 경계 정하기 | 영역마다 다른 단색 → **영역 맵**(`color_map`) | [moss_image_color_depth_control.safetensors](https://huggingface.co/Comfy-Org/MOSS-Image/tree/main/loras) |

**AiO**에서는 Load Image와 LoRA 스택 노드 각 한 개를 사용합니다. `IMAGE`는 위 표의 입력으로, 해당 제어 LoRA를 담은 `LORA_STACK`은 `lora_stack`으로 연결하세요. 영역 색은 구역을 구분하는 번호 역할만 합니다. 실제 색과 재질은 프롬프트에 적으세요.

**일반 워크플로우**에서는 Load LoRA (Model Only)로 해당 LoRA를 적용한 `MODEL`을 KSampler에 연결합니다.

- 선화는 **MOSS 선화 인코딩** 한 개에 `CLIP`, `VAE`, `IMAGE`를 연결하고 긍정·부정 프롬프트를 적습니다. 양쪽 모두 같은 선화를 사용합니다.
- 영역 맵은 ComfyUI 기본 **MOSS-Image Color/Depth Control** 한 개에 기존 긍정·부정 조건, `VAE`, `color_map`을 연결합니다. 깊이 맵이나 적용 구간을 조절할 때도 이 노드를 사용하세요.
- 각 노드의 `positive`와 `negative` 출력을 KSampler의 같은 이름 입력에 연결합니다.

## 함께 쓸 때

| 작업 | 함께 쓸 수 있는 기능 | 먼저 확인할 점 |
| --- | --- | --- |
| Krea2 참조 | Studio의 칸별 PE | 한 문장을 인코딩합니다. Artist Mix는 `off` 또는 `prompt`를 선택하세요. |
| MOSS SFT 선화 | 선화 제어 LoRA와 긍정·부정 프롬프트 | 이미지 토큰을 함께 사용합니다. **심화**에서 L32, 문구 가중치, NegPip을 끄고 Artist Mix는 `off` 또는 `prompt`로 설정하세요. |
| MOSS 영역 맵 | L32와 문구 가중치 | 텍스트를 먼저 인코딩한 뒤 영역을 적용합니다. 선화와 동시에 연결하지 마세요. |
| [MOSS SnapRef](anima-aio-generator.ko.md#moss-snapref) | Base의 첫 생성과 L32 | 선화·영역 맵과는 따로 실행합니다. 두 강도가 모두 0이면 참조를 건너뜁니다. |

AiO는 기본 배포 파일명으로 Base·SFT와 두 제어 LoRA의 혼동을 확인합니다. 이름을 바꾼 파일이나 다른 체크포인트를 사용한다면 원본 모델과 제어 방식을 확인하세요.
