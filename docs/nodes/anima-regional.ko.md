# Anima 프롬프트 스튜디오 Regional

[노드 찾기](README.ko.md) · [English](anima-regional.en.md) · [영역 편집 예제](../example_workflows/EasyUse_Anima_Regional_Studio_release_ko.json) · [기존 마스크 예제](../example_workflows/EasyUse_Anima_regional_prompt_release_ko.json)

두 사람의 머리 색을 나눠 보려면 **영역 편집 → 좌우 2분할**을 누르세요. **전체 목록**의 공통 General에는 `2girls, outdoors`, 왼쪽에는 `red hair`, 오른쪽에는 `blue hair`를 적고 **적용**합니다. 영역별 조건은 색과 위치를 유도합니다. 결과는 모델과 시드에 따라 달라집니다.

## 연결

| 목적 | 필요한 노드와 순서 |
| --- | --- |
| Anima AiO | 3개. **Regional**의 `prompt_data` → **Easy Use Anima Input**의 `EASYUSE_ANIMA_PROMPT_DATA` → **AiO Generator (Anima)**. 영역 조건은 첫 생성에만 사용합니다. Highres와 후속 단계는 공통 조건을 사용합니다. |
| 일반 KSampler | 전용 노드 2개. **Regional**의 `regional_prompt_data`와 CLIP → **Anima Regional Conditioning** → KSampler의 positive·negative. Regional의 width·height → Empty Latent Image → KSampler의 latent_image. 모델을 KSampler에 연결합니다. |
| 일반 KSampler에서 Artist Mix 사용 | 전용 노드 2개. **Regional**의 `prompt_data`와 MODEL·CLIP → **Anima Prompt Data Conditioning** → KSampler의 model·positive·negative·latent_image. |
| 영역별 마스크 출력 | **Anima Regional Map** 1개를 추가하고 `regional_prompt_data`를 연결합니다. `mask_id`에 카드 번호를 지정하면 해당 영역의 보이는 부분, 0이면 모든 영역이 선택됩니다. `mask` → 같은 크기의 [인페인트](easy-use-anima-inpaint.ko.md) 입력. 외부 마스크를 쓰려면 인페인트 노드의 자체 획을 먼저 비우세요. |
| LLLite로 구도 유도 | **Regional Map**과 **ModelPatchLoader**, [LLLite 노드](easy-use-anima-control.ko.md) 1개를 추가합니다. Map의 `image`와 로더의 `MODEL_PATCH`를 각각 `image`와 `model_patch`에 연결합니다. AiO는 Hook → Generator의 `aio_hook`, 일반 생성은 MODEL → ControlNet → 샘플러의 model 순서입니다. 3채널 영역 패치는 `mask`를 비웁니다. |

영역별 문장을 적용하는 데 LLLite 가중치는 필요하지 않습니다. 구도용 맵은 `mask_id`와 관계없이 전체 레이어를 출력합니다. Sen-sou exp v3은 흰 배경, toyxyz 4335는 검은 배경으로 설정하세요. 배경과 같은 색이나 중복된 색은 맵에서 구분되도록 조정합니다.

## 편집과 저장

- **선택 영역**에는 선택한 색상에 연결된 칸이 표시됩니다. 한 칸에서 색상 버튼을 여러 개 체크하면 같은 문장을 여러 영역에서 공유합니다. 마지막 영역을 해제하려면 다른 영역을 먼저 체크하거나 **전체 장면**을 선택하세요.
- **전체 목록**에서는 공통 칸과 네거티브를 편집합니다. Anima의 네거티브는 항상 전체 장면에 적용됩니다. **적용 내용**에서는 와일드카드와 태그 보정 전의 공통 문장과 선택 영역 문장을 확인합니다.
- [MOSS](moss-prompt-studio.ko.md)와 같은 편집 창을 사용합니다. 회색 도구에 마우스를 올리면 모델별 제한과 사용 조건이 표시됩니다.
- 노드와 팝업에서 Prompt Studio 설정의 태그 색상, 오타·가중치 밑줄, 주석 강조, 글꼴, 자동완성, 학습 태그 설명을 사용합니다. 외부 STRING이 연결된 칸은 팝업에서 읽기 전용입니다.
- **+ 영역**은 빈 레이어와 새 입력 칸을 추가합니다. 사각형·타원은 기본 도형 하나를 교체합니다. 브러시와 지우개는 해당 레이어에만 적용됩니다. **선택·이동**으로 보이는 영역을 끌고, ↑·↓로 겹침 순서를 바꾸세요. 위쪽 레이어가 우선합니다. 아래 레이어를 보려면 위 레이어에서 지우세요.
- **영역 비우기**는 프롬프트를 남깁니다. 레이어 자체를 삭제해도 기존 입력과 연결은 유지됩니다. 유일한 대상이 삭제된 필드는 새 영역을 배정하거나 공통을 선택할 때까지 실행에서 빠집니다.
- **구도 맵** 보기에서는 선택 강조와 밑그림을 숨깁니다. 밑그림은 편집 창을 닫으면 사라집니다. PNG에는 선택선과 밑그림이 빠집니다. 팝업의 배경은 미리보기와 PNG용이며 Map 노드의 배경은 별도로 지정합니다.
- **마지막 실행**은 외부 입력과 와일드카드가 반영된 직전 값입니다. 저장한 캔버스를 읽지 못하면 **원본 JSON 저장**으로 백업하고, 수정한 설정을 **JSON 복원**으로 여세요. **마스크 초기화**는 입력 칸을 유지합니다.
- 기존 **Edit Masks** 방식은 그대로 열립니다. 캔버스에서 **적용**하면 해당 노드가 레이어 방식으로 전환됩니다. 이전 방식으로 계속 사용할 사본은 전환 전에 저장하세요. **취소**는 노드와 배선을 그대로 둡니다. 기존 방식은 마스크 조건을 더하고, 레이어 방식은 공통 문장에 각 영역의 문장을 합쳐 전체 해상도에서 계산합니다. `set_cond_area`는 기존 방식에서만 작동합니다.
- 도형과 획은 상대 좌표로 저장됩니다. 최대 64개 영역, 합계 1,000획·10만 점, 한 변 8,192px와 총 16메가픽셀까지 지원합니다. 조합별 조건 마스크의 합계가 512MiB를 넘으면 해상도나 서로 다른 문장 수를 줄이세요.
