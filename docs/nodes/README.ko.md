# 어떤 노드를 쓰면 될까요?

[처음 시작하기](../../README.ko.md) · [예제 모음](../example_workflows/README.md) · [English](README.en.md)

ComfyUI 한국어 화면에 표시되는 이름입니다. 노드 이름을 누르면 사용법이나 예제가 열립니다.

## 이미지 만들기

| 하고 싶은 일 | 노드 |
| --- | --- |
| 품질·장면·제외 태그를 나눠 쓰고 Anima AiO로 보내기 | [Anima 프롬프트 스튜디오 고급 v2](anima-prompt-studio-advanced.ko.md) |
| 사물·인물·글자의 위치 그리기 | [MOSS 프롬프트 스튜디오](moss-prompt-studio.ko.md) |
| 여러 박스에 같은 설명 적용하기 | [MOSS 프롬프트 스튜디오 고급](moss-prompt-studio.ko.md#moss-prompt-studio-advanced) |
| 장면·피사체·화풍을 문장으로 나눠 쓰기 | [Krea2 프롬프트 스튜디오](krea2-prompt-studio.ko.md) |
| MOSS·Krea2에서 PE를 체크한 칸의 지시문 바꾸기 | [프롬프트 강화 설정 (PE)](prompt-enhancer.ko.md) |
| 세 모델의 파일과 CLIP 유형 고르기 | [Easy Use Anima Input](anima-aio-generator.ko.md) |
| Anima로 생성하고 확대·보정·저장 설정하기 | [AiO Generator (Anima)](anima-aio-generator.ko.md#anima) |
| MOSS로 생성하고 L32나 문구 가중치 써 보기 | [AiO Generator (MOSS)](anima-aio-generator.ko.md#moss) |
| 일반 KSampler에서 MOSS 레이어 선택 | [MOSS L32 텍스트 인코딩](moss-text-encode.ko.md) |
| 일반 KSampler에서 문구만 강조하거나 L32와 함께 쓰기 | [MOSS 문구 가중치 + L32](moss-text-encode.ko.md#문구-가중치를-쓸-때) |
| Turbo 기본 설정으로 Krea2 이미지 만들기 | [AiO Generator (Krea2)](anima-aio-generator.ko.md#krea2) |

## 프롬프트 작성과 재사용

| 하고 싶은 일 | 노드 |
| --- | --- |
| 여러 입력을 하나로 합치기 | [Anima 프롬프트 빌더](anima-prompt-builder.ko.md) |
| 태그를 자동완성과 색상 표시로 편집하기 | [Anima 프롬프트 스튜디오](anima-prompt-studio.ko.md) |
| 긍정·부정 문장과 크기를 따로 출력하기 | [Anima 프롬프트 스튜디오 고급](anima-prompt-studio-advanced.ko.md) |
| 모델별로 태그 순서와 작가 표기 정리하기 | [Anima 프롬프트 교정기](anima-prompt-corrector.ko.md) |
| 문장 한 줄만 교정하기 | [Anima 프롬프트 교정기 Simple](anima-prompt-corrector.ko.md) |
| NAIA에서 프롬프트와 해상도 가져오기 | [Anima NAIA 랜덤 프롬프트](anima-naia-random-prompt.ko.md) |
| Studio 밖에서 와일드카드 펼치기 | [Anima 와일드카드](anima-wildcard.ko.md) |
| LoRA 강도와 트리거, 화풍 문구 저장하기 | [Anima LoRA 프리셋](anima-lora-preset.ko.md) |
| Studio 문장의 LoRA 태그를 스택으로 꺼내기 | [Anima 프롬프트 스튜디오 고급 LoRA](../wildcards.ko.md#lora) |
| 와일드카드를 펼친 뒤 LoRA 스택 꺼내기 | [Anima 와일드카드 LoRA](../wildcards.ko.md#lora) |
| 28블록 LoRA 스택을 Anima 2.9B에 적용해 보기 (실험 기능) | [Anima 2.9B LoRA 스택 로더](anima-lora-preset.ko.md#anima-29b) |

## 구도와 화풍 조절

| 하고 싶은 일 | 노드 |
| --- | --- |
| MOSS Base에서 인물·화풍 참조하기 | [MOSS SnapRef 훅](anima-aio-generator.ko.md#moss-snapref) |
| Anima 생성 단계별로 인물·화풍 참조하기 | [Anima SnapRef 참조](easy-anima-snapref.ko.md) |
| Anima 첫 생성에 IP-Adapter 이미지 적용하기 | [Easy Anima IP-Adapter 훅](anima-ipadapter-hook.ko.md) |
| 선화·포즈·단색 영역 맵으로 구도 제어하기 | [Anima ControlNet (LLLite) · AiO 훅](easy-use-anima-control.ko.md) |
| 외부 이미지나 1차·Highres 결과에서 일부만 다시 그리기 | [Anima AiO 인페인트 · Anima 인페인트](easy-use-anima-inpaint.ko.md) |
| 머리카락, 옷, 배경의 묘사량 조절하기 | [Easy Use Detail Daemon](easy-use-detail-daemon.ko.md) |
| Krea2 이미지 참조와 MOSS 선화·영역 맵 | [Krea2 Reference / MOSS Line Art](visual-reference.ko.md) |
| Anima·MOSS에서 후반 네거티브 계산 줄이기 | [Easy Use CFG Cutoff / Hook](easy-use-cfg-cutoff.ko.md) |
| 모델에 내장 Safe PAG 적용하기 | [Easy Anima Safe PAG](easy-anima-safe-pag.ko.md) |
| 일반 문장과 작가 태그를 분리해서 혼합하기 | [Anima Artist Mix Conditioning](anima-artist-mix-conditioning.ko.md) |
| 번호가 붙은 마스크에 프롬프트 배정하기 | [Anima 프롬프트 스튜디오 Regional](../example_workflows/EasyUse_Anima_regional_prompt_release_ko.json) |
| 마스크별 설명을 KSampler용 컨디셔닝으로 바꾸기 | [Anima Regional Conditioning](../example_workflows/EasyUse_Anima_regional_prompt_release_ko.json) |

## 크기 조절과 저장

| 하고 싶은 일 | 노드 |
| --- | --- |
| 비율을 유지하면서 지정한 배수에 맞춰 확대하기 | [Anima 이미지 유효 배율 확대](anima-image-scale-by-multiple.ko.md) |
| Impact 디테일러의 처리 영역 크기 맞추기 | [Anima 디테일러 정렬 Hook](anima-detailer-align-hook.ko.md) |
| AiO 밖에서 PNG·JPEG·WebP로 저장하기 | [Easy 이미지 저장](easy-image-output.ko.md) |
| 저장할 이미지에 A1111 생성 정보 넣기 | [Easy 이미지 메타데이터](easy-image-output.ko.md) |
| 해시나 AIR로 Civitai 모델 정보 조회하기 | [Easy Civitai 조회](easy-image-output.ko.md) |

## 다른 워크플로우에 연결

| 하고 싶은 일 | 노드 |
| --- | --- |
| 묶인 프롬프트 데이터를 개별 출력으로 나누기 | [EASYUSE_ANIMA_PROMPT_DATA](anima-prompt-studio-advanced.ko.md) |
| 샘플러에 보낼 컨디셔닝·모델·잠재 이미지 만들기 | [Anima Prompt Data Conditioning](anima-prompt-studio-advanced.ko.md) |
| 여러 AiO 훅을 순서대로 연결하기 | [Anima AiO Hook Combine](../extensions/aio-hooks.ko.md) |

[와일드카드 문법](../wildcards.ko.md) · [자동완성 CSV](../autocomplete-csv.ko.md) · [AiO Hook API](../extensions/aio-hooks.ko.md) · [변경 내역](../../RELEASE.md)
