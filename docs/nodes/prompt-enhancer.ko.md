# MOSS·Krea2 프롬프트 강화 (PE)

[노드 찾기](README.ko.md) · [첫 그림](../../README.ko.md) · [English](prompt-enhancer.en.md)

**같은 장면이나 박스에서 PE를 체크한 칸을 모아 한 문장으로 다듬습니다.** 체크를 끈 칸은 모델에 보내지 않고 원문 그대로 합칩니다. AiO가 이미지 생성 직전에 Input의 로컬 텍스트 인코더와 ComfyUI의 [Generate Text](https://github.com/Comfy-Org/ComfyUI/blob/v0.50.0/comfy_extras/nodes_textgen.py)를 사용합니다. Studio의 원문과 문자열 출력은 그대로 남습니다.

[MOSS에서 박스 지정하기](moss-prompt-studio.ko.md) · [Krea2에서 문장 나누기](krea2-prompt-studio.ko.md)

## 바로 실행해 보기

[MOSS 예제](../example_workflows/EasyUse_Anima_MOSS_PE_release_ko.json)와 [Krea2 예제](../example_workflows/EasyUse_Anima_Krea2_PE_release_ko.json)를 내려받아 ComfyUI에 끌어 놓으세요. Input에서 설치한 모델·텍스트 인코더·VAE를 선택하세요. 파일명이 같아도 설치한 하위 폴더가 다르면 다시 선택해야 합니다.

예제는 햇살이 드는 전동차 설명만 강화합니다. MOSS 예제에는 L32와 문구 가중치도 켜 두었습니다. 두 예제 모두 결과를 미리보기로 표시하며 자동 저장과 Spectrum은 꺼져 있습니다.

![Krea2 전체 장면에만 PE를 적용한 예제](../assets/images/guide/krea-ko.jpg)

## 연결하기

1. `EasyUse Anima/Prompt`에서 MOSS Prompt Studio, MOSS Prompt Studio Advanced 또는 Krea2 Prompt Studio를 추가합니다.
2. 첫 번째 출력 `EASYUSE_ANIMA_PROMPT_DATA`를 **프롬프트 강화 설정 (PE) → Easy Use Anima Input → AiO Generator** 순서로 연결합니다. Studio와 AiO의 모델을 맞추고 [Input의 파일과 CLIP 유형](anima-aio-generator.ko.md)을 설정합니다.
3. 원하는 칸의 **PE**를 켜고 실행합니다. 설정 노드를 생략하고 Studio를 Input에 직접 연결해도 체크한 칸은 기본 지시문을 사용합니다. 원문과 비교할 때는 설정 노드의 **PE 사용**을 끄세요. 노드를 우회하면 기본 지시문으로 돌아갑니다.

| Studio | 선택 방법 |
| --- | --- |
| MOSS 기본 | 장면 PE와 네거티브 PE를 따로 켭니다. 박스마다 설명 옆의 PE를 선택할 수도 있습니다. |
| MOSS 고급 | 이름 옆에서 PE를 선택합니다. 장면과 각 박스를 따로 처리합니다. 여러 박스에 연결한 칸은 각 박스에서 체크한 다른 칸과 합칩니다. 태그는 PE 전에 교정합니다. |
| Krea2 | + 프롬프트로 칸을 추가하고 이름과 순서를 정합니다. 각 칸은 장면에 적용되고 같은 쪽의 문장은 줄바꿈으로 합쳐집니다. |

체크한 칸이 여럿이면 위에서부터 읽고 **처음 체크한 칸의 위치**에 결과를 한 번 넣습니다. 중간에 있는 미체크 칸은 그 뒤에 남습니다. 빈 칸, 비활성 칸, 대상 없는 칸은 건너뜁니다. 네거티브는 긍정 문장과 섞지 않고 제외할 항목끼리만 모읍니다.

## 샘플을 골라 내 지시문 만들기

![프롬프트 강화 설정에서 PE 사용을 끄거나 지시문을 수정하는 위치와 Krea2 모델 선택 예시](../assets/images/guide/settings-ko.jpg)

1. **프롬프트 강화 설정 (PE)** 노드 제목을 우클릭하고 **PE 지시문 샘플 → 조명과 반사광**을 고르세요. 아니메 셀 채색, 카툰 윤곽선과 색면, 수채화 번짐, 머리카락과 옷 주름도 있습니다.
2. 미리 본 뒤 **확인**을 누르세요. 시스템 지시문에서 조명에 관한 문장을 `Describe how window light falls on the pink flowers.`처럼 고쳐도 됩니다. 워크플로우에는 편집한 텍스트가 저장됩니다. 비우면 기본 지시문을 사용합니다.
3. Krea2 예제의 **전체 장면**과 **미쿠와 꽃다발**에 PE를 켜고 **화풍과 색감**은 꺼 두세요. 전동차와 미쿠를 한 문장으로 다듬은 뒤 원래 화풍 문장이 붙습니다. 예제에 처음 적힌 지시문은 배경만 묘사하라고 하므로 두 칸을 함께 쓸 때는 교체하세요.

한 대상에 여러 칸을 체크해 둔 기존 파일도 이제 묶어서 처리합니다. 이전 문장을 그대로 쓰려면 저장해 둔 결과를 한 칸에 넣고, 중복되는 칸과 PE를 끄세요.

- PE 시드는 이미지 시드와 별개입니다. 최대 토큰은 한 번에 다듬는 문장 전체의 출력 한도입니다. 온도 0은 매 단계에서 가장 가능성 높은 토큰을 고릅니다.
- 같은 AiO 노드가 유지되는 동안 직전 실행의 결과를 재사용합니다. 칸의 내용, 장면·영역 구분, 지시문, PE 설정 또는 인코더가 바뀌면 다시 계산합니다. Highres, Detailer, USDU에서 PE를 별도로 실행하지 않습니다.
- MOSS는 박스 좌표, 색상과 실제 표시할 글자를 유지합니다. 강화한 문장에 문구 가중치와 L32를 적용합니다. 정확히 보존해야 하는 구문은 PE를 끈 별도 칸에 두세요.

## 결과 확인

AiO의 `metadata_json` 출력에서 `prompt_data.prompt_enhancement.fields`를 확인하세요. `text`는 모델에 보낸 원문, `result`는 결과입니다. 여러 칸을 묶으면 `field_ids`에 칸 ID가 순서대로 남습니다. 응답이 비었거나 가중치·인용문 등 보호 구문이 바뀌면 해당 대상의 문장을 원래 순서로 복원하고 `fallback`에 이유를 남깁니다.
