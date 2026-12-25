# MOSS 지원 개선 계획

2026-12-24 조사. 모델을 선택해 생성하고 선택 기능을 켜며 결과를 다시 불러오는 전체 과정을 MOSS 고유 설정으로 검증한다. 이번 유지보수 코드에는 새 MOSS 기능을 넣지 않는다.

## 출발점

- [1.7.0 지원 판정](https://github.com/n0va39/ComfyUI-EasyUseAnima/blob/v1.7.0/easyuse_anima/aio/capabilities.py)은 `NativeMossSpectrumPatch`와 단계 표시를 요구한다. [공개 Spectrum](https://github.com/sorryhyun/ComfyUI-Spectrum-KSampler/blob/b425013a2cf7f7ac2951bf0d2c43cce589fd404f/nodes.py)은 `SpectrumMossModelPatch`를 등록한다. 이 차이는 선택 가속 경로에 영향을 준다.
- [Draft #809](https://github.com/n0va39/ComfyUI-EasyUseAnima/pull/809)의 `889a59c`에는 공개 노드 입력 판정과 MOSS 기능 변경이 있다. [Spectrum #11](https://github.com/sorryhyun/ComfyUI-Spectrum-KSampler/pull/11)은 병합됐고 [#12](https://github.com/sorryhyun/ComfyUI-Spectrum-KSampler/pull/12)는 Krea2 작업이다. 개발 포크, Registry 베타와 PR head의 검증을 분리한다.
- 기준은 외부 API가 필요 없는 [ComfyUI 코어의 MOSS-Image](https://github.com/Comfy-Org/ComfyUI/blob/v0.50.0/comfy_extras/nodes_moss_image.py)다. 같은 이름의 유료 서비스 노드를 이 경로에 넣지 않는다.

## 단계별 작업

| 단계 | 작업 | 통과 기준 |
| --- | --- | --- |
| 1. 기준 생성 | 최신 안정판에서 기본 노드 그래프와 AiO MOSS에 동일 모델·시드·프롬프트 적용. Base와 SFT를 구분하고 Qwen3.5 9B, `moss_image`, FLUX.2 VAE, 16 배수 해상도 및 shift 확인 | 생성 결과, 크기, LATENT, 저장 메타데이터와 무캐시 재생 비교. 다른 계열 프로필 혼입 차단. Anima·Krea2 회귀 없음 |
| 2. 선택 가속 | #809의 변경을 먼저 대조하고 [#768](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/768)에서 의존성 판정 통합. 외부 팩 없음·공개판·비호환 세 경우의 실제 입력과 등록 ID 확인 | UI 안내와 실행 판정 일치. 1차, Highres, Detailer 각 crop, USDU 각 tile의 상태와 해제 검증. RGB 전용 RTX VSR과 ResShift는 샘플링 단계에서 제외 |
| 3. MOSS 전용 제어 | `MOSSImageLayoutPrompt`를 먼저 검증. 색상·깊이 지도는 `MOSSImageControl`과 전용 가중치로 비교. 편집은 `TextEncodeMOSSImageEdit`의 이미지 크기·VAE·편집 형식·양/음성 조건과 [image_strength](https://github.com/Comfy-Org/ComfyUI/pull/17320)를 확인 | 제어 끔/켬, 잘못된 형식, 참조 교체, 강도 변화, 캐시 분리, 저장·복원 결과를 기록. 별도 입력 또는 새 노드가 필요하면 연결 전환부터 합의 |
| 4. 참조 및 성능 | [SnapRef Moss 계획](snapref-plan.ko.md)의 단일 참조를 먼저 적용. 이후 복수 참조, LoRA, 양자화, 컴파일을 독립 비교 | 대상 모델별 정상·실패 조합과 peak VRAM, 최초/반복 실행 시간, 참조 유지 기록. 실험 결과 없이 가속을 기본값으로 두지 않음 |

각 단계는 별도로 검토할 수 있게 분리한다. [패치 체크리스트](patch-checklist.ko.md)를 사용하고 모델별로 지원, 미설치, 미검증을 구분한다. 이전 증거에서 달라진 모델·외부 팩·ComfyUI·워크플로우 경로만 다시 검증한다.
