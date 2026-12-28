# EasyUse Anima 노드 문서

이 문서는 사용자용 노드 상세 설명의 진입점입니다. 전체 설치와 공통 설정은
상위 [README](../../README.ko.md)를 먼저 참고하세요.

## 빠른 찾기

| 노드 | 용도 | 상세 문서 |
| --- | --- | --- |
| Anima NAIA Random Prompt | NAIA remote API에서 prompt, negative prompt, 해상도를 받음 | [문서](anima-naia-random-prompt.ko.md) |
| MOSS Prompt Studio | 생성 해상도에 맞춰 사물·인물·글자의 위치와 설명 지정 | [문서](moss-prompt-studio.ko.md) |
| MOSS Prompt Studio Advanced | 이름 붙인 프롬프트 칸마다 전체 장면과 여러 BBox 선택 | [문서](moss-prompt-studio.ko.md#moss-prompt-studio-advanced) |
| Krea2 Prompt Studio | Krea2 장면을 여러 칸으로 나누고 칸별로 PE 선택 | [문서](prompt-enhancer.ko.md) |
| Prompt Enhancer Settings (PE) | 선택한 칸의 지시문·시드·출력 길이 설정 | [문서](prompt-enhancer.ko.md) |
| Anima Prompt Corrector | 모델별 태그 순서와 작가 표기 교정 | [문서](anima-prompt-corrector.ko.md) |
| Anima Prompt Corrector Simple | 프롬프트 하나를 받아 교정된 프롬프트 하나만 출력 | [문서](anima-prompt-corrector.ko.md) |
| Anima Prompt Builder | 여러 프롬프트 필드를 하나로 조합 | [문서](anima-prompt-builder.ko.md) |
| Anima Prompt Studio | Prompt Builder에 UI 편집, 자동완성, 하이라이트를 추가 | [문서](anima-prompt-studio.ko.md) |
| Anima Prompt Studio Advanced | positive/negative field, NAIA, 해상도, 와일드카드 제어를 포함한 확장형 편집 노드 | [문서](anima-prompt-studio-advanced.ko.md) |
| Anima Prompt Studio Advanced v2 | `EASYUSE_ANIMA_PROMPT_DATA` dict를 출력하는 v2 편집 노드 | [문서](anima-prompt-studio-advanced.ko.md) |
| EASYUSE_ANIMA_PROMPT_DATA | prompt data pass-through, override, 기존 호환 출력 펼치기 | [문서](anima-prompt-studio-advanced.ko.md) |
| Anima Prompt Data Conditioning | prompt data에서 conditioning, 모델 패치, latent image 생성 | [문서](anima-prompt-studio-advanced.ko.md) |
| Anima Artist Mix Conditioning | 일반 prompt와 별도 artist_tags 입력으로 artist mix positive CONDITIONING을 출력 | [문서](anima-artist-mix-conditioning.ko.md) |
| Anima Wildcard | Prompt Studio 없이 와일드카드 문자열만 확장 | [문서](anima-wildcard.ko.md) |
| Anima LoRA Preset | LoRA profile, style prompt, trigger word를 저장 및 출력 | [문서](anima-lora-preset.ko.md) |
| Easy Use Anima Input | ANIMA diffusion model, VAE, CLIP과 prompt data를 AiO 전용 context로 묶음 | [문서](anima-aio-generator.ko.md) |
| Anima AiO Generator | prompt data context를 받아 샘플링, Highres, Detailer, 저장을 한 노드에서 실행 | [문서](anima-aio-generator.ko.md) |
| Easy Anima Safe PAG | 외부 Safe PAG 팩 없이 MODEL에 적용하는 내장 보정 노드 | [문서](easy-anima-safe-pag.ko.md) |
| Easy Anima IP-Adapter Hook | 외부 IP-Adapter로 AiO 첫 패스에 선택적으로 참조 이미지 적용 | [문서](anima-ipadapter-hook.ko.md) |
| Easy Anima SnapRef | Anima 1차 생성·Highres·Detailer·USDU에 단계별로 인물과 화풍 참조 적용 | [문서](easy-anima-snapref.ko.md) |
| Anima AiO Hook Combine | 여러 AiO extension hook을 middleware 순서로 조합 | [개발 가이드](../extensions/aio-hooks.ko.md) |
| Anima Image Scale By Multiple | 원본 비율을 유지하며 지정 배수에 맞는 유효 크기로 이미지 확대 | [문서](anima-image-scale-by-multiple.ko.md) |
| Anima Detailer Align Hook | Impact detailer crop sampling 크기 정렬 hook | [문서](anima-detailer-align-hook.ko.md) |

## 관련 가이드

- 와일드카드 문법: [와일드카드 가이드](../wildcards.ko.md)
- 자동완성 CSV: [자동완성 CSV 가이드](../autocomplete-csv.ko.md)
- AiO 확장 개발: [AiO Hook API v1](../extensions/aio-hooks.ko.md)
- 릴리즈 변경사항: [RELEASE.md](../../RELEASE.md)
