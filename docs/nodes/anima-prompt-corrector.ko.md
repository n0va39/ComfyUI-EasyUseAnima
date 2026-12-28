# Anima Prompt Corrector

[노드 찾기](README.ko.md) · [첫 그림](../../README.ko.md) · [English](anima-prompt-corrector.en.md)

쉼표로 나눈 태그를 입력하고 `model`을 고르세요. 정리한 문장만 쓰려면 **Anima 프롬프트 교정기 Simple**을, 무엇이 바뀌었는지 확인하려면 기본 교정기의 `report` 출력을 쓰세요.

`EasyUse Anima/Prompt`

출력 `corrected_prompt` · `report`

기존 워크플로우의 기본값은 `Anima`입니다.

## 모델별 순서

| 모델 | 입력한 태그를 배치하는 순서 |
| --- | --- |
| Anima | 품질 → 메타 → 연도 → 등급 → 인원 → 캐릭터 → 작품 → @작가 → 일반 |
| [MOSS-Image (tags)](https://github.com/OpenMOSS/MOSS-Image/blob/main/USERGUIDE.md) | 품질 → 점수 → 메타 → 연도 → 캐릭터 → 작품 → @작가 → 일반(인원 포함) |
| [NoobAI-XL 1.0](https://huggingface.co/Laxhar/noobai-XL-1.0) | 권장 접두부(품질 → 연도 → 메타 → 등급) → 인원 → 캐릭터 → 작품 → 작가 → 일반 |
| [Animagine XL 4.0](https://huggingface.co/cagliostrolab/animagine-xl-4.0) | 인원 → 캐릭터 → 작품 → 등급 → 일반 → 품질 → 메타 |
| [Kohaku XL Epsilon](https://huggingface.co/KBlueLeaf/Kohaku-XL-Epsilon) | 인원 → 캐릭터 → 작품 → 작가 → 일반 → 품질 → 연도 → 메타 → 등급 |

표는 모델별 권장 예시를 교정기에 적용한 순서입니다. 품질 태그나 작가를 임의로 추가하지 않습니다.
분류되지 않은 태그는 일반 태그와 함께 입력 순서를 유지합니다. 작가로 분류된 태그의 `@`는
세 XL 모델에서 제거됩니다. 모델 선택은 교정에만 적용되며 생성 모델을 바꾸지 않습니다.
MOSS의 문장과 영역은 [MOSS 프롬프트 스튜디오](moss-prompt-studio.ko.md)를 사용하세요.

![Anima Prompt Corrector](../images/nodes/anima-prompt-corrector.png)

## Simple 버전

`Anima Prompt Corrector Simple`은 일반 멀티스트링 노드처럼 쓰기 위한 간략화
노드입니다.

![Anima Prompt Corrector Simple](../images/nodes/anima-prompt-corrector-simple.png)

입력:

- `prompt`
- `model` (선택)

출력:

- `prompt`

교정 규칙은 기존 `Anima Prompt Corrector`와 같지만, `artist_overrides`,
`artist_exclusions`, JSON `report`를 노출하지 않습니다. 프롬프트만 연결해서
다음 노드로 넘길 때는 Simple 버전을 사용하고, 미확인 태그나 중복 태그를
확인해야 할 때는 기존 교정기를 사용합니다.

## 주요 입력

- `prompt`: 정리할 원본 프롬프트입니다.
- `artist_overrides`: 쉼표 또는 줄바꿈으로 구분한 수동 작가 trigger입니다.
- `artist_exclusions`: 작가로 취급하지 않을 태그입니다.

## 프롬프트 처리

- escape되지 않은 괄호는 가중치 문법으로 취급하고 보존합니다.
- 태그 이름에 들어가는 literal 괄호는 `\(`, `\)`로 escape합니다.
- 가중치 괄호 내부의 쉼표는 최상위 태그 구분자로 나누지 않습니다.
- 자연어 프롬프트는 기존 대소문자를 유지합니다.
- 자연어 문장 바로 뒤의 `1girl` 같은 인원수 태그는 분리해 재정렬합니다.
