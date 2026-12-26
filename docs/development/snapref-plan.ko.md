# SnapRef 연동 계획

2026-12-24 조사 이후 Anima용 [Easy Anima SnapRef](../nodes/easy-anima-snapref.ko.md) 한 노드에서 기본·고급·믹스를 제공하고 공식 노드팩을 선택 의존성으로 사용하기로 했다. 노드 ID는 `EasyAnimaSnapRefHook`이다. 기존 AiO의 `aio_hook`에 연결하며 생성 프로필 형식은 유지한다.

## 적용 대상

| 모델 | 검증할 외부 계약 | 첫 실험 |
| --- | --- | --- |
| Anima Base 1.0 | [SnapRef v3](https://github.com/ArcAnima/SnapRef/tree/9a4dbf250bf9513833a84c097f6ee7fd9567f735/comfyui_nodes/snapref)의 `SnapRefSimple`은 파일, `SnapRef`와 `SnapRefMixSockets`는 IMAGE를 받아 MODEL을 반환 | `models/loras/snapref_v3.safetensors`, 인물 한 명, 기본 KSampler |
| MOSS-Image | [SnapRef Moss v4](https://github.com/ArcAnima/SnapRef/blob/9a4dbf250bf9513833a84c097f6ee7fd9567f735/comfyui_nodes/snapref_moss/nodes.py)에서 `SnapRefMoss` 또는 `SnapRefMossAdvanced`에 MODEL·VAE와 참조를 주고 MODEL을 받음 | [MOSS 기준 경로](moss-plan.ko.md) 통과 후 Base와 `models/snapref_moss/snapref_moss_v4.safetensors`로 따로 평가 |

설치한 폴더명이나 커밋 고정 대신 선택한 기능에 필요한 등록 노드와 입력·출력 형식을 확인한다. Anima용 파일이 LoRA 폴더에 있어도 일반 LoRA로 중복 적용하지 않는다. [공식 설치 안내](https://github.com/ArcAnima/SnapRef#snapref-for-anima)와 코드·가중치 이용 조건을 대조한다. 가중치와 노드팩은 별도 설치한다.

## 기능을 추가할 때

- [패널](../../web/js/snapref/panel.js)과 [저장 설정](../../web/js/snapref/state.js)은 EasyUse가 관리한다. 파일 목록과 업로드는 ComfyUI의 기능을 이용한다. 다른 노드팩의 웹 파일이나 내부 위젯 순서에 의존하지 않는다.
- [참조 선택](../../easyuse_anima/aio/snapref.py)은 각 슬롯의 이미지, 역할과 강도를 정한다. 입력 소켓이 파일보다 우선한다. 패널마다 보이지 않는 값을 보존하고, 선형 강도 0과 고급 로그 강도 0을 구분한다.
- [AiO 연결](../../easyuse_anima/nodes/snapref_nodes.py)은 선택한 각 샘플링 단계의 MODEL·CLIP·VAE를 사용한다. 한 세션에서 세 입력이 모두 같은 객체일 때만 패치한 모델을 재사용한다. [원본 노드 호출](../../easyuse_anima/aio/snapref_provider.py)이 등록 ID, 외부 입력명과 실행 함수를 관리한다. 모델별 Attention, 참조 인코딩, 캐시 관리는 원본 팩이 담당한다.
- SnapRef 노드의 `settings_json.stage_scope`에 `first_pass`와 `highres`는 기본 켬, `detailer`와 `upscale`은 기본 끔으로 저장한다. 누락된 항목에만 기본값을 적용하고 명시한 해제는 유지한다. 모두 끄면 hook을 만들지 않는다. `upscale`은 USDU에만 적용한다.
- 원본에서 선택 입력이나 기본값이 있는 인수가 추가되면 기존 워크플로우가 그대로 실행되는지 먼저 확인한다. 새 기능을 노출할 때만 설정과 패널을 확장한다. [호출 회귀 검사](../../tests/test_snapref_hook.py)와 [패널 회귀 검사](../../tests/frontend_snapref_smoke.mjs)를 함께 갱신한다.

## 진행 순서와 완료 판정

1. **외부 단독 기준선**. 공식 예제로 같은 프롬프트·고정 시드·원본 이미지에서 꺼짐, 켜짐, 참조 교체를 비교한다. 실제 노드 ID, 입력 형식, 모델 종류, peak VRAM, 샘플링 시간과 함께 얼굴·의상·색감 유지 및 구도 변경 가능성을 기록한다. 빈 참조로 원본이 그대로 나오는 경우를 성공으로 세지 않는다.
2. **단계별 참조**. [AiO Hook](../extensions/aio-hooks.ko.md)의 샘플링 직전 지점에서 단계별 MODEL을 확인한다. 1차만, Highres만, 두 단계 모두를 비교한다. Detailer와 USDU에서는 검출 대상이나 타일마다 중복 적용하지 않는지 본다. 비활성 단계, RTX VSR과 ResShift에는 패치가 없어야 한다. 실행 기록에서 참조를 적용하거나 재사용한 단계와 실제 샘플링 여부를 구분한다.
3. **캐시와 격리**. A→B→A 순으로 참조만 교체해 첫 패스 캐시와 참조 K/V가 함께 무효화되는지 본다. 선택한 어댑터, 이미지 내용, 강도, 모드가 달라졌는데 이전 결과를 재사용하면 차단한다. 취소·예외 후 다음 실행, 같은 모델의 다른 분기, 기능을 끈 결과에서 패치 잔류를 확인한다. 저장 JSON에 텐서나 캐시를 싣지 않는다.
4. **패널별 동작**. 기본은 파일 여덟 장과 그림별 역할·강도, 고급은 입력 세 개와 로그 강도 0·배치·참조 가이던스, 믹스는 1·2번 인물과 3·4번 화풍 및 그룹별 강도를 대조한다. IMAGE 연결이 같은 슬롯의 파일보다 우선하는지, 연결 해제 후 파일을 다시 쓰는지 검사한다. 두 인물 사용 여부와 패널 전환 후 유지된 설정을 확인한다. 2.9B의 블록 매핑과 LoRA 처리, Spectrum, Safe PAG, IP-Adapter 조합은 별도 검증한다. MOSS에서는 전용 어댑터로 같은 절차를 반복한다.
5. **전달 전**. 외부 팩 누락, 잘못된 가중치, 지원하지 않는 모델은 선택 시에만 안내한다. 두 캔버스에서 저장·다시 열기·큐·이미지 워크플로우 복원을 확인한다. 예제와 설치 안내에 검증한 모델 및 제한을 표시한다. [공통 체크리스트](patch-checklist.ko.md)를 적용한다.

새 SnapRef 노드는 기본 패널의 인물 모드로 시작한다. 참조 노드를 연결하지 않았거나 노드의 사용을 끈 경우 외부 팩이 없어도 기존 AiO 생성 경로를 유지해야 한다.

## Spectrum 병용 검사

1. ComfyUI, SnapRef와 Spectrum의 버전 또는 커밋을 기록한다. 원본 SnapRefSimple → DiT Spectrum Patch → KSampler와 AiO에서 같은 생성 조건을 맞춘다. 참조 한 장, 기본 인물 모드, fidelity 1, CFG 4.5로 시작한다. 예측을 끈 결과도 남긴다.
2. 생성 배치 1과 2를 구분한다. 양·음 조건이 합쳐진 입력을 SnapRef가 두 번에 나눠 실행할 때 예측 이력은 원래 순서와 모든 행을 보존해야 한다. Spectrum 2.15.0은 마지막 호출만 기록해 배치 1에서 예측을 건너뛰고 배치 2에서 형상 오류가 발생했다. 로그에서 첫 캐시 스텝과 실제 출력 개수를 함께 확인한다.
3. 고급 참조 가이던스에서 CFG 1과 일반 CFG를 대조한다. 참조 없는 보조 호출(`snapref_off`)이 같은 조건 ID를 사용해도 주 호출의 예측을 돌려받거나 이력을 덮어쓰지 않아야 한다. 원본 팩의 경고와 실제 호출 결과를 구분한다.
4. Highres가 켜진 경우 단계별 스텝과 캐시 적중을 나눠 본다. 단일 호출 대조군은 참조 끔과 fidelity 1 미만으로 둔다. 같은 설정의 원본·AiO 동등성과 예측을 켰을 때의 화질 변화는 별도로 평가한다.
