# Krea2 프롬프트 스튜디오

[노드 찾기](README.ko.md) · [첫 그림](../../README.ko.md) · [English](krea2-prompt-studio.en.md)

같은 미쿠를 다른 시간대에 그리고 싶다면 **전체 장면** 칸만 바꿔 보세요. **미쿠와 꽃다발**, **화풍과 색감**에 적은 문장은 다시 쓸 수 있습니다.

[예제 JSON](../example_workflows/EasyUse_Anima_Krea2_PE_release_ko.json) · [Krea2 모델 선택](anima-aio-generator.ko.md#krea2)

![전체 장면에만 PE를 켠 스튜디오와 햇살이 드는 전동차](../assets/images/guide/krea-ko.jpg)

## 시간대 바꾸기

1. 예제를 열고 **전체 장면**에서 PE를 잠시 끄고 `Golden sunset light fills a subway car draped in wisteria.`을 적으세요.
2. 나머지 두 칸은 그대로 두고 실행하세요. 화풍을 바꿔 보고 싶을 때는 **화풍과 색감** 칸을 고치면 됩니다.
3. **+ 프롬프트**로 칸을 추가하고 화살표로 순서를 정합니다. 켜 둔 문장이 위에서부터 한 줄씩 이어집니다. 칸 이름은 그림에 사용할 문장에 들어가지 않습니다.

## 직접 연결하기

`EasyUse Anima/Prompt`에서 **Krea2 프롬프트 스튜디오**를 찾으세요. 첫 출력 `EASYUSE_ANIMA_PROMPT_DATA`를 **Easy Use Anima Input**에 연결하고 `clip_type`을 `krea2`로 설정한 뒤 **AiO Generator (Krea2)**로 보냅니다.

AiO는 **PE**를 체크한 칸을 한 문장으로 다듬어 첫 체크 위치에 넣습니다. 예를 들어 장면과 인물을 함께 체크하고 화풍은 꺼 두면 화풍 문장은 그대로 남습니다. 네거티브는 따로 처리합니다. [프롬프트 강화 설정 (PE)](prompt-enhancer.ko.md)을 Studio와 Input 사이에 연결하면 노드 제목을 우클릭해 지시문 샘플을 고르고 편집할 수 있습니다.
