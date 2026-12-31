# MOSS 프롬프트 스튜디오

[노드 찾기](README.ko.md) · [첫 그림](../../README.ko.md) · [English](moss-prompt-studio.en.md)

**MOSS 프롬프트 스튜디오**는 장면을 적고 박스마다 설명을 붙일 때 씁니다. 한 문장을 여러 박스에 적용하려면 **MOSS 프롬프트 스튜디오 고급**을 고르세요. 두 노드 모두 `EasyUse Anima/Prompt`에 있습니다.

[예제 열기](../example_workflows/EasyUse_Anima_MOSS_PE_release_ko.json) · [모델 파일 선택](anima-aio-generator.ko.md#moss) · [칸별 PE 설정](prompt-enhancer.ko.md)

![왼쪽 1번에 미쿠, 오른쪽 2번에 HANA 표지판을 배치한 예제](../assets/images/guide/moss-ko.jpg)

예제에서는 2번 박스를 선택한 뒤 아래쪽 **글자** 입력칸에서 `HANA`를 고쳐 보세요. 표지판의 색이나 모양은 **행선지 표지판** 칸에 적습니다.

## MOSS Prompt Studio Advanced

일반 KSampler에 연결할 때는 [L32와 문구 가중치 연결도](moss-text-encode.ko.md)를 참고하세요.

1. **해상도 버킷**에서 크기를 선택합니다. Custom에서는 너비와 높이를 16픽셀 단위로 입력할 수 있습니다.
2. 바로 아래 BBox 캔버스에서 두 영역을 그립니다. 각 박스를 선택해 이름을 왼쪽과 오른쪽으로 지정하세요. 사물·인물·글자 유형과 색상을 설정할 수 있습니다. 실제로 그릴 글자는 글자 박스에 직접 입력합니다.
3. 아래 긍정 프롬프트의 첫 칸에는 전체 구도를 입력하고 **전체 장면**을 체크합니다. **+ 프롬프트**로 칸을 추가하고 이름과 적용 대상을 정합니다. 새 칸에는 현재 선택한 박스가 체크됩니다. 박스가 없으면 전체 장면이 선택됩니다.

| 칸 이름 | 체크할 항목 | 예시 입력 |
| --- | --- | --- |
| 구도 | 전체 장면 | Two lighthouses on a coastline at sunset. |
| 공통 외관 | BBox 1, BBox 2 | A tall lighthouse with white walls. |
| 오른쪽 지붕 | BBox 2 | Blue roof. |

같은 대상에 체크한 칸은 위에서 아래로 줄바꿈해 합칩니다. 칸과 박스의 이름은 편집할 때만 보입니다. 체크가 없는 칸과 꺼 둔 칸은 실행에서 제외됩니다. 박스를 지우면 해당 체크만 풀립니다. 남아 있는 박스의 번호가 바뀌어도 연결은 유지됩니다.

긍정 칸은 문장과 태그를 개별 선택할 수 있습니다. 태그 칸만 MOSS 순서로 교정합니다. 네거티브의 기본 대상은 전체 장면입니다. 네거티브 칸에 박스를 선택하면 해당 위치의 설명을 포함한 별도 MOSS 레이아웃을 부정 인코더에 보냅니다. 긍정의 색상·문구는 포함하지 않습니다. 실제 효과는 모델에 따라 다르며 영역별 마스크로 출력을 강제하지 않습니다.

## 기본 MOSS Prompt Studio 연결과 첫 그림

1. 첫 출력 `EASYUSE_ANIMA_PROMPT_DATA`를 `Easy Use Anima Input`에 연결합니다. [MOSS 모델과 인코더, VAE](anima-aio-generator.ko.md)를 선택하고 CLIP 유형을 `moss_image`로 맞춥니다. Input의 출력을 `AiO Generator (MOSS)`에 연결합니다.
2. 너비와 높이를 16의 배수로 지정합니다. 예를 들어 1152×768에 `caption`으로 `A coastal travel poster with a red lighthouse at sunrise.`를 입력합니다.
3. 캔버스 왼쪽 아래를 드래그해 **사물** 박스를 그리고 설명에 `A red lighthouse on a cliff`를 넣습니다. 위쪽에는 **글자** 박스를 그립니다. 설명에는 `Bold blue capitals`, 글자 칸에는 `HARBOR`를 입력합니다. 글자 칸의 공백, 쉼표, 줄바꿈은 유지됩니다.
4. 인물은 박스에서 **인물**을 고릅니다. 색상을 지정하려면 색을 고른 뒤 옆의 `+`로 추가합니다. 최대 다섯 색까지 지정할 수 있고, 추가한 색을 누르면 제거됩니다.

박스 안을 끌어 이동하고 가장자리나 모서리를 끌어 크기를 조절합니다. **+ 영역**을 누른 뒤 그리거나 Shift를 누르고 드래그하면 기존 박스 위에도 새 영역을 만듭니다. 겹친 곳을 클릭하면 작은 박스가 먼저 잡힙니다. 같은 곳을 **Alt+클릭**할 때마다 다음 박스로 넘어갑니다. 터치로 조작할 때는 번호 목록에서 고르세요.

고급에서는 박스를 선택하면 아래에 연결된 칸이 표시됩니다. **+2**는 긍정 두 번째 칸, **−1**은 네거티브 첫 번째 칸입니다. 칸 이름을 누르면 해당 입력칸으로 이동합니다. PE 표시와 빈 칸·꺼짐 상태를 확인하세요. 적용할 설명이 없는 박스는 표시 글자가 있을 때만 출력됩니다.

**삭제** 옆의 **↶**로 최근 삭제한 박스부터 하나씩 복원할 수 있습니다. 위치와 색상, 표시 글자, 남아 있는 칸과의 연결이 돌아옵니다. 삭제 기록은 워크플로우를 다시 열면 초기화됩니다.

## 어떤 프롬프트가 전달되나요?

- `caption`은 장면 설명을 그대로 사용합니다. [OpenMOSS 가이드](https://github.com/OpenMOSS/MOSS-Image/blob/main/USERGUIDE.md)는 영어를 권장하며 다른 언어도 지원합니다. 네거티브는 비워 두거나 별도로 입력하세요.
- `tags`는 장면에만 [MOSS 태그 교정](anima-prompt-corrector.ko.md)을 적용합니다. 영역 설명, 글자와 네거티브는 교정하지 않습니다.
- 박스가 없으면 일반 프롬프트를 보냅니다. 박스가 있으면 현재 해상도에 맞춰 [ComfyUI 기본 변환](https://github.com/Comfy-Org/ComfyUI/blob/v0.50.0/comfy_extras/nodes_moss_image.py)을 거친 레이아웃 JSON을 보냅니다. 박스는 상대 위치로 저장되므로 해상도를 바꿔도 구도가 유지됩니다. 레이아웃은 모델이 따르는 생성 지시이며 최종 윤곽이 박스와 정확히 일치한다고 보장하지 않습니다.
- 별도 샘플러를 쓸 때는 `positive_prompt`와 `negative_prompt`를 각각 CLIP Text Encode에 연결하고 `width`, `height`를 잠재 이미지 크기로 사용하세요. 레이아웃 JSON에 다른 태그를 덧붙이거나 다시 교정하면 구조가 깨집니다. 박스를 사용할 때는 네거티브를 긍정 프롬프트에 덧붙이는 NegPip Turbo를 끄세요.

영역 기능에는 ComfyUI의 Create Bounding Boxes와 MOSS-Image Layout Prompt가 필요합니다. ComfyUI 0.50.0에서 확인했습니다. 기존 Anima 스튜디오나 마스크 기반 Regional 노드의 저장 형식은 바뀌지 않습니다.
