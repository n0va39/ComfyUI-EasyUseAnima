# MOSS·Krea2 로컬 프롬프트 강화

2026-12-28 기준 [칸별 PE 동작과 연결법](../nodes/prompt-enhancer.ko.md)을 구현했습니다. Studio는 원문과 대상별 순서를 기록합니다. 중간 설정 노드는 지시문과 생성 옵션만 전달합니다. AiO는 이미지 생성에 쓸 원본 CLIP으로 LoRA 적용 전 코어 [Generate Text](https://github.com/Comfy-Org/ComfyUI/blob/v0.50.0/comfy_extras/nodes_textgen.py)를 실행합니다. Hook의 첫 샘플링 시점에는 이미 인코딩이 끝나므로 Hook 계약은 변경하지 않습니다.

여러 박스에서 공유하는 칸은 한 번 강화하며, 대화 상태와 추론 내용은 버립니다. 현재 AiO 인스턴스에 직전 실행의 문장만 보관합니다. 이미지 시드나 후처리 옵션은 PE 캐시에 포함하지 않습니다. 실제 사용한 텍스트와 설정을 1차 생성 캐시와 메타데이터에 반영합니다.

## MOSS 입력 방식과 PE 우선순위

[#809](https://github.com/n0va39/ComfyUI-EasyUseAnima/pull/809)의 전체 문장 확장은 일반 텍스트 입력에만 적용합니다. `prepare_moss_input`이 문장 하나를 PE 대상으로 지정하고 공통 `enhance_prompt_data`가 처리합니다. 일반 입력에서 Layout을 선택하면 JSON을 검증한 뒤 그대로 인코딩합니다.

MOSS Studio 기본형과 Advanced에서는 Studio가 영역과 대상 칸을 결정합니다. 모든 칸의 PE를 끄거나 설정 노드에서 PE를 꺼도 AiO의 전체 문장 확장이나 Layout으로 넘어가지 않습니다. 따라서 지시문이 두 번 적용되거나 저장해 둔 Layout이 편집 중인 박스를 덮어쓰지 않습니다.

## 모델별 선택

| 항목 | MOSS-Image | Krea2 Turbo |
| --- | --- | --- |
| 코어 템플릿 | [SFT](https://github.com/Comfy-Org/workflow_templates/blob/main/templates/image_moss_image_t2i.json) | [Turbo INT8](https://github.com/Comfy-Org/workflow_templates/blob/main/templates/image_krea2_turbo_t2i_int8.json) |
| 로컬 인코더 | Qwen3.5 9B, `moss_image` | Qwen3-VL 4B, `krea2` |
| 지시 전달 | 시스템 입력과 장면을 분리 | 템플릿은 지시문과 사용자 문장을 이어서 입력 |
| 초기 모드 | 장면 설명과 글자 보존. 레이아웃은 각 칸의 설명만 강화 | 자연어로 구도·광원·재질을 명확히 표현. 글자 허용과 금지를 분리 |
| 길이 | 공식 SFT 상한 4096 토큰. 첫 시험은 1024로 제한 | 공식 INT8 예제와 같은 상한 512 토큰 |

[OpenMOSS 공식 가이드](https://github.com/OpenMOSS/MOSS-Image/blob/main/skills/moss-image-prompt-enhancer/SKILL.md)는
일반 설명과 위치를 지정하는 레이아웃을 구분합니다. 전체 JSON을 언어 모델에 다시 쓰게 하면 좌표,
크기, 박스 ID가 바뀔 수 있습니다. 스튜디오가 관리하는 박스에서 설명 필드만 수정한 뒤 기존 변환을 사용합니다.
[커뮤니티 구현](https://github.com/rockerBOO/comfyui-moss-prompt-enhancer)의 형식 검증과 명시적 모드 구분도 참고할 수 있습니다.
[Krea2 공식 안내](https://blog.comfy.org/p/krea-2-open-source-models-are-now)는 자세한 자연어와 Krea 팀의 시스템 지시문을 권장합니다.
문자 표기가 중요한 작업은 프롬프트 보존과 이미지의 철자 정확도를 별도로 확인해야 합니다.

## 공식 템플릿을 사용한 초기 비교

아래 결과는 지시문 설계용 단독 시험입니다. 현재 노드는 설정 노드에서 편집한 공통 지시문을 선택한 각 칸에 따로 적용합니다.

ComfyUI v0.50.0, 템플릿 JSON 0.1.168. 장면은 비 오는 역에서 빨간 우산을 든 은색 배달 로봇 한 대,
파란 표지판의 정확한 문구 `NOVA 07`, 사람 없음, 아니메 일러스트입니다.
코어 `TextGenerateV2`에 시드 42, thinking 끔, temperature 0.7, top-k 64, top-p 0.95,
min-p 0.05를 사용했습니다. 반복 페널티는 MOSS 1.0, Krea2 1.05입니다.

| 조건 | 응답 문자 수 | 관찰 |
| --- | ---: | --- |
| MOSS SFT 공식 지시문 | 1,940 | 아니메 매체, 로봇, 빨간 우산, 파란 표지판과 정확한 문구를 유지했습니다. |
| Krea2 Turbo INT8 공식 지시문 | 887 | 매체와 문구가 나왔지만 마지막에 글자·숫자를 금지했습니다. 공식 지시문의 문자 배제 규칙과 사용자 요구가 충돌했습니다. |
| Krea2 문구 보존용 자체 지시문 | 695 | 금지 지시 없이 문구를 유지했으나 아니메 매체가 빠졌습니다. |

한 장면의 텍스트 생성 결과입니다. 모델 우열이나 이미지 품질에 대한 통계로 해석할 수 없습니다.
다음 검증은 한국어·영어, 이름·수량·문자 유지, 다중 영역, 긴 입력과 출력 중단, 시드 재생,
PE 전후 동일 시드 이미지 비교, VRAM·재사용 비용으로 나눕니다.

## 모델 파일과 설치

기본 경로에는 추가 모델이 필요 없습니다. `Easy Use Anima Input`이 ComfyUI에 등록된
`diffusion_models`, `text_encoders`, `vae` 파일을 선택하는 계약을 유지합니다.

| 로컬 확인 파일 | MOSS-Image SFT | Krea2 Turbo |
| --- | --- | --- |
| 이미지 모델 | `moss_image_sft_int8_convrot.safetensors` | `krea2_turbo_int8_convrot.safetensors` |
| 인코더 겸 PE | `qwen3.5_9b_w4a8_gptq.safetensors` | `qwen3vl_4b_fp8_scaled.safetensors` |
| VAE | `flux2-vae_small.safetensors` | `qwen_image_vae.safetensors` |

위 파일명은 검증 환경의 조합입니다. PE만 실행할 때는 해당 인코더만 로드합니다.
누락된 종류, 권장 파일명과 [MOSS](https://huggingface.co/Comfy-Org/MOSS-Image) 또는
[Krea2](https://huggingface.co/Comfy-Org/Krea-2) 공식 파일 페이지를 안내하는 방식을 권합니다.
예제는 ComfyUI의 모델 메타데이터를 활용해 사용자가 다운로드 여부를 결정하게 합니다.
실행 중 자동 설치, 대용량 모델 동봉, 프롬프트 외부 전송은 필요하지 않습니다.
