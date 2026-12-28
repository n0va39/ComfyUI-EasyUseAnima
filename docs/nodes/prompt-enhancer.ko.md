# MOSS·Krea2 프롬프트 강화 (PE)

[노드 찾기](README.ko.md) · [첫 그림](../../README.ko.md) · [English](prompt-enhancer.en.md)

**체크한 칸만 AiO에서 이미지 생성 직전에 다시 씁니다.** Studio의 원문과 문자열 출력은 그대로 남습니다. 처리에는 Input에서 선택한 로컬 텍스트 인코더와 ComfyUI의 [Generate Text](https://github.com/Comfy-Org/ComfyUI/blob/v0.50.0/comfy_extras/nodes_textgen.py)를 사용합니다.

[MOSS에서 박스 지정하기](moss-prompt-studio.ko.md) · [Krea2에서 문장 나누기](krea2-prompt-studio.ko.md)

## 바로 실행해 보기

[MOSS 예제](../example_workflows/EasyUse_Anima_MOSS_PE_release_ko.json)와 [Krea2 예제](../example_workflows/EasyUse_Anima_Krea2_PE_release_ko.json)를 내려받아 ComfyUI에 끌어 놓으세요. Input에서 설치한 모델·텍스트 인코더·VAE를 선택하세요. 파일명이 같아도 설치한 하위 폴더가 다르면 다시 선택해야 합니다.

예제는 비 오는 승강장 설명만 강화합니다. MOSS 예제에는 L32와 문구 가중치도 켜 두었습니다. 두 예제 모두 결과를 미리보기로 표시하며 자동 저장과 Spectrum은 꺼져 있습니다.

![Krea2 전체 장면에만 PE를 적용한 예제](../assets/images/guide/krea-ko.jpg)

## 연결하기

1. `EasyUse Anima/Prompt`에서 MOSS Prompt Studio, MOSS Prompt Studio Advanced 또는 Krea2 Prompt Studio를 추가합니다.
2. 첫 번째 출력 `EASYUSE_ANIMA_PROMPT_DATA`를 **프롬프트 강화 설정 (PE) → Easy Use Anima Input → AiO Generator** 순서로 연결합니다. Studio와 AiO의 모델을 맞추고 [Input의 파일과 CLIP 유형](anima-aio-generator.ko.md)을 설정합니다.
3. 원하는 칸의 **PE**를 켜고 실행합니다. 설정 노드를 생략하고 Studio를 Input에 직접 연결해도 체크한 칸은 기본 지시문을 사용합니다. 원문과 비교할 때는 설정 노드의 **PE 사용**을 끄세요. 노드를 우회하면 기본 지시문으로 돌아갑니다.

| Studio | 선택 방법 |
| --- | --- |
| MOSS 기본 | 장면 PE와 네거티브 PE를 따로 켭니다. 박스마다 설명 옆의 PE를 선택할 수도 있습니다. |
| MOSS 고급 | 이름 옆에서 PE를 선택합니다. 같은 칸을 여러 박스에 보내면 한 번 강화해 여러 곳에 씁니다. 태그 칸은 교정한 뒤 강화합니다. |
| Krea2 | + 프롬프트로 칸을 추가하고 이름과 순서를 정합니다. 각 칸은 장면에 적용되고 같은 쪽의 문장은 줄바꿈으로 합쳐집니다. |

기존 워크플로우의 PE는 모두 꺼져 있습니다. 빈 칸, 비활성 칸, 대상 없는 칸은 건너뜁니다. 네거티브는 별도로 체크해야 합니다. CFG 1에서는 부정 문장의 효과가 제한될 수 있습니다.

## 지시문 편집과 결과 확인

![프롬프트 강화 설정에서 PE 사용을 끄거나 지시문을 수정하는 위치와 Krea2 모델 선택 예시](../assets/images/guide/settings-ko.jpg)

설정 노드의 지시문 하나를 체크한 각 칸에 따로 적용합니다. 기본 지시문은 긍정 칸에 조명이나 질감을 짧게 보강하고 네거티브 칸에는 제외할 대상만 적도록 요청합니다. 예를 들어 `영어 한 문장으로 다시 쓰되 원래 화풍을 유지하고 젖은 바닥의 반사를 구체적으로 묘사해 줘.`처럼 직접 적어도 됩니다. 비우면 기본 지시문을 사용합니다.

모델은 다른 칸의 내용을 볼 수 없습니다. 화풍이나 인물 수를 고정하려면 별도 칸에 적고 PE를 끄세요. 예를 들어 장면 칸의 `비 오는 저녁의 기차역`만 강화하고 화풍 칸의 `Anime illustration`은 그대로 둘 수 있습니다.

- PE 시드는 이미지 시드와 별개입니다. 최대 토큰은 한 칸의 출력 한도입니다. 온도 0은 매 단계에서 가장 가능성 높은 토큰을 고릅니다.
- 같은 AiO 노드가 유지되는 동안 직전 실행의 결과를 재사용합니다. 칸의 내용, 장면·영역 구분, 지시문, PE 설정 또는 인코더가 바뀌면 다시 계산합니다. Highres, Detailer, USDU에서 PE를 별도로 실행하지 않습니다.
- MOSS는 박스 좌표, 색상과 실제 표시할 글자를 유지합니다. 강화한 문장에 문구 가중치와 L32를 적용합니다. 정확히 보존해야 하는 구문은 PE를 끈 별도 칸에 두세요.

## 결과 확인

AiO의 `metadata_json` 출력에서 `prompt_data.prompt_enhancement.fields`를 보면 칸별 원문과 결과를 확인할 수 있습니다. 빈 응답이나 가중치·인용문 등 보호 구문이 바뀐 응답은 원문을 유지하고 `fallback`에 이유를 남깁니다. 마음에 드는 결과를 고정하려면 해당 칸에 복사하고 PE를 끄세요.
