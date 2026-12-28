# Anima LoRA Preset

[노드 찾기](README.ko.md) · [첫 그림](../../README.ko.md) · [English](anima-lora-preset.en.md)

자주 쓰는 LoRA와 강도를 한 프로필에 저장하세요. `LORA_STACK`을 AiO의 `lora_stack`에 연결한 다음 프로필을 바꾸면 됩니다. 트리거만 빼고 싶을 때는 해당 행의 트리거 버튼으로 끄세요.

[프로필이 연결된 v1 예제](../Anima%20AiO/ANIMA_Easy_Use_workflow_v1_KO.md)

`EasyUse Anima/LoRA`

출력 `style_prompt` · `LORA_STACK` · `trigger_words` · `active_loras` · `profile_index`

![Anima LoRA Preset](../images/nodes/anima-lora-preset.png)

## 주요 동작

- 한 노드 안에 여러 profile을 저장할 수 있습니다.
- `profile_index`는 수동 또는 input으로 제어할 수 있습니다.
- profile은 style prompt, 선택한 LoRA, LoRA strength, 활성화 상태를 workflow에
  저장합니다.
- profile은 EasyUse Anima 사용자 데이터 디렉토리 아래 JSON 파일로 저장하고
  불러올 수 있습니다.
- 저장된 profile을 불러오면 현재 profile을 덮어쓰지 않고 새 profile로
  추가합니다.

## LoRA UI

- `Add LoRA`는 ComfyUI LoRA 경로 기반 folder-tree chooser를 엽니다.
- chooser에서 검색할 수 있습니다.
- 각 row는 enable/disable, strength 조절, move up, move down, remove를
  지원합니다.
- `i` preview button은 LoRA 파일 근처의 같은 이름 preview image를 찾습니다.
- ComfyUI Settings에서 row label을 파일명만 표시하거나 전체 상대 경로로
  표시할 수 있습니다.

## Trigger Words

LoRA Manager 방식 metadata JSON sidecar가 있으면 trigger word를 읽고, 중복 제거
후 쉼표로 구분된 문자열로 출력합니다.

- 각 LoRA 행의 `T+` / `T−`를 클릭하면 해당 LoRA의 트리거워드 사용을
  켜거나 끕니다. 우클릭 메뉴의 `트리거워드 사용`으로도 설정할 수 있습니다.
- 트리거만 꺼도 LoRA와 강도는 유지됩니다. LoRA 자체를 끄면 트리거도 제외됩니다.
- 이 설정은 프로필과 워크플로우에 저장됩니다. 기존 프로필은 기본적으로 사용합니다.

## Anima 2.9B

일반 28블록 Anima용 LoRA를 2.9B 모델에 시험하려면 **Anima 2.9B LoRA 스택 로더**의 `model`에 40블록 2.9B 모델을, `clip`에 함께 쓸 CLIP을, `lora_stack`에 프리셋 출력을 연결하세요. 출력된 MODEL과 CLIP을 다음 노드에 연결합니다. 기존 모델과 결과가 다를 수 있는 실험 기능입니다.
