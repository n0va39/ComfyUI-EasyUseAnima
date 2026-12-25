# EasyUse Anima 유지보수 점검 · 2026-12-24

**Anima 기본 생성, DCW 웜업 보정, RTX 업스케일은 검증을 통과했다.** [ComfyUI v0.50.0](https://github.com/Comfy-Org/ComfyUI/releases/tag/v0.50.0)과 frontend 1.62.3에서 확인했다. 공개 MOSS Spectrum, ResShift 신규 가중치, 과거 LLLite 인페인트 예제에는 별도 조치가 필요하다. 다음 점검에서는 [체크리스트](patch-checklist.ko.md)를 기준으로 달라진 버전과 동작만 재검증한다.

| 우선순위 | 다음 작업 | 확인할 결과 |
| --- | --- | --- |
| 배포 전 | [#677](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/677) Registry 심사 상태 재확인 | 대상 버전의 상태, 사유, 추출, 폐기 여부를 각각 기록 |
| 높음 | [#809](https://github.com/n0va39/ComfyUI-EasyUseAnima/pull/809)의 MOSS 변경과 [#768](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/768)의 의존성 판정부터 대조 | 공개 Spectrum에서도 화면 표시와 단계별 실제 호출이 일치 |
| 높음 | [#786](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/786) 재현, ResShift v2 가중치 호환 여부, LLLite 예제 전환을 각각 분리 | 아래 각 항목의 성공 조건 충족. 서로 독립적으로 검토 |
| 후속 | [SnapRef 연동](snapref-plan.ko.md)과 [MOSS 지원 개선](moss-plan.ko.md) | 이번에는 계획만 작성. Anima 단일 참조와 MOSS 기본 생성을 독립적으로 검증한 뒤 MOSS 참조로 확장 |

## 확인한 범위

- 기준은 `dev@409c26a`다. 점검 시점의 `main@cc9f49a` 및 [GitHub v1.7.0](https://github.com/n0va39/ComfyUI-EasyUseAnima/releases/tag/v1.7.0)과 파일 트리가 같았다. GitHub의 설치 브랜치, Draft PR, Registry 베타는 각각 추적한다.
- 전용 테스트 환경을 [v0.42.1에서 v0.50.0](https://github.com/Comfy-Org/ComfyUI/compare/v0.42.1...v0.50.0)으로 갱신했다. Python 3.12.13, PyTorch 2.12.1+cu130, RTX 5070 Ti, 새 사용자 프로필과 깨끗한 EasyUse 설치본을 사용했다. 선택 팩이 있는 환경이며 팩 종류와 버전은 아래에 구분한다.
- 서버의 `/object_info`에서 EasyUse 제공 노드 29개를 확인했다. JS 127개를 서버 응답과 대조하고 실제 브라우저에서 새 웜업 모듈을 포함한 118개가 로딩되는 것을 확인했다. 다른 팩인 WAS-NS의 `numba` 누락은 별도 환경 문제다.
- 네이티브 출력 예제 3개에서 패키지 표기가 1.6.0으로 남아 기준판 전체 검사가 실패했다. #809의 첫 커밋 [9adf00e](https://github.com/n0va39/ComfyUI-EasyUseAnima/commit/9adf00e0875a3ca0d7f3e1387009218d873205cd)만 재사용해 1.7.0으로 맞춘 뒤 기준판 전체 검사는 1,769건 중 3건 건너뜀으로 통과했다. 별도로 예제 9개에서 이전 저장소 소유자 링크 15곳을 고치고 회귀 검사를 추가했다. 과거 예제의 패키지 버전은 유지했다.

### Spectrum 고급 보정과 DCW

새 노드와 기본 AiO 예제 3개의 첫 웜업 값은 **6**이다. 한국어 배포 예제를 브라우저에서 처음 열어 #86의 보정 사용이 꺼져 있고 모드가 `auto`로 저장된 것도 확인했다. 문제를 일으킨 조건은 통합 고급 샘플러에서 보정을 켜고 자동 DCW를 사용하는 경우다. [Spectrum의 최소 웜업 검사](https://github.com/sorryhyun/ComfyUI-Spectrum-KSampler/blob/b425013a2cf7f7ac2951bf0d2c43cce589fd404f/spectrum.py#L1559-L1570)를 기준으로 해당 단계에만 최소 7을 적용한다. 기존 파일을 직접 수정할 필요가 없다.

Anima Base 1.0, 512×512, 시드 39, 14스텝, `er_sde`와 `sgm_uniform`을 사용했다. 비교 대상은 같은 환경에서 디코딩한 RGB 데이터다.

| 입력 | 수정 전 | 수정 후 |
| --- | --- | --- |
| 보정 끔, auto, 6 | 성공 | 6 유지, 기존 출력과 일치 |
| 보정 켬, auto, 6 | 최소 7 요구로 중단 | 7로 실행, 아래 7과 출력 일치 |
| 보정 켬, auto, 7 | 성공 | 7 유지, 기존 출력과 일치 |
| 보정 켬, manual, 6 | 성공 | 6 유지, 기존 출력과 일치 |
| 1차 보정 끔, 메인 샘플러를 따르는 Highres만 auto, 각각 6 | 별도 비교 없음 | 1차 6, Highres 7로 640×640 성공 |

테스트용 Spectrum 포크는 자동 보정기를 내장하지 않아 수동 DCW로 전환했다. 웜업 예외 해소와 실행값을 검증했다. 자동 보정 자체의 화질과 강도는 [보정기](https://github.com/sorryhyun/ComfyUI-Spectrum-KSampler/blob/b425013a2cf7f7ac2951bf0d2c43cce589fd404f/dcw_calibrator.py#L192-L198)가 실제로 로드된 환경에서 비교해야 한다.

### RTX Video Super Resolution

[공식 NVIDIA VFX 노드](https://github.com/Comfy-Org/ComfyUI_Nvidia_VFX_Nodes/tree/38d790ded00650681fa3645362efe28c8560cf40) 0.2.1과 `nvidia-vfx` 0.2.1.0으로 실행했다. 제보의 커뮤니티 글은 HTTP 403으로 본문을 확인하지 못했다. [선택 기능 설치·사용법](../nodes/anima-aio-generator.ko.md#rtx-video-super-resolution)에 조건과 배율 공유 방식을 적었다.

| 단계 | 관찰 |
| --- | --- |
| VFX 팩 미설치 | 양쪽 캔버스에서 설치 안내. 기존 생성은 성공하고 RTX를 강제로 요청한 API 호출에는 필요한 팩을 명시 |
| 설치 후 512×512 | 1.33배 → 680×680, 1.5배 → 768×768, 2배 → 1024×1024. 8비트와 10비트 RGB 모두 실행. 1.33배와 2배의 LATENT 너비는 각각 85와 128 |
| Legacy Canvas | 보정 및 RTX 설정 적용 → 저장 → 다시 열기 → 실제 큐 제출 → 1024×1024 성공 |
| Node 2.0 | 동일 절차 성공. 저장된 값과 두 캔버스가 생성한 큐 입력 일치. EasyUse JS 오류 없음 |

브라우저는 배포 예제에서 입력·생성·미리보기로 줄인 그래프를 사용했다. 전체 모델 조합, 모든 선택 팩 최신판, 모든 이미지 저장 형식을 실행한 결과로 일반화할 수 없다.

### 자동 회귀 검사와 남은 경고

코드 후보 `350ad0b`의 `full` 검사에서 Python 1,775건 중 3건을 건너뛰었고 실패는 없었다. JS 127개, TypeScript 6.0.3, import 경계와 크기·복잡도, 소유권 및 diff 검사를 통과했다. Ruff 보고 25건, Pyright 기존 기준 14건은 남아 있다. 실행을 통과한 범위와 정적 진단 수를 별도로 관리한다.

v0.50.0 로그에는 `/easyuse_anima/settings`, `/easyuse_anima/autocomplete_status`, `/easyuse_anima/classify_prompt` 등의 API 접두사 경고가 있다. 다음 프런트엔드 정비 때 경로 생성 지점부터 확인하고 서버의 하위 경로가 설정된 환경에서 중복 접두사와 404를 검사한다.

## 의존성 변동

[코어 요구사항](https://github.com/Comfy-Org/ComfyUI/blob/v0.50.0/requirements.txt)에서 frontend 고정 버전은 1.55.18 → 1.62.3으로 바뀌었다. `tokenizers` 하한은 0.13.3 → 0.22.2, Pillow는 10.1 이상, `av`는 17.0 → 17.1 이상이다. `comfy-kitchen`은 0.2.39 → 0.2.45, `comfy-aimdo`는 0.5.6 → 0.6.2로 바뀌었다.

[직접 의존성](../../requirements.txt)은 변경하지 않았다. 전용 환경에서 코어만 갱신했을 때 번역 모듈이 빠져 있어 팩 요구사항을 설치했다. [requests](https://pypi.org/project/requests/) 2.34.2와 [googletrans-py](https://pypi.org/project/googletrans-py/) 4.0.0에서 `pip check`와 번역 클라이언트 생성·종료가 통과했다. 외부로 번역 요청을 보내지 않았다. 2022년 이후 갱신이 없는 동기 번역 라이브러리는 HTTP 클라이언트 갱신 때 따로 확인한다. RTX는 선택 팩으로 유지한다.

다음 표의 버전은 점검일의 Registry 조회 결과다. 최신 등록판과 최신 Active가 다르면 전자는 Flagged였다. 활성 상태만으로 API 호환을 보장할 수 없으므로 자동 일괄 갱신은 권하지 않는다.

| 선택 팩 | 테스트 설치본 | 최신 등록 / 최신 Active | 영향과 다음 확인 |
| --- | --- | --- | --- |
| [Spectrum](https://api.comfy.org/nodes/comfyui-spectrum-ksampler/versions) | 2.12.1 표기 개발 포크 | 2.15.0 / 2.14.1 | [포크](https://github.com/n0va39/ComfyUI-Spectrum-KSampler/tree/9cd10553a07368098560c000536c52e12a0f9ff7)와 주요 파일 5개를 대조했다. 공개판은 MOSS 패치의 ID와 단계 표시 방식이 다르다. DCW 최소값은 두 코드에서 같다. |
| [Distilled ResShift](https://api.comfy.org/nodes/comfyui-distilled-resshift/versions) | 0.4.0 | 0.6.1 / 0.6.1 | [신규 x2](https://github.com/sorryhyun/ComfyUI-Distilled-ResShift/blob/97a2c4e786c03dfbcb593f92f1dd7347028effd6/nodes.py#L49-L65)는 `rsd_student_12k_v2.safetensors`, `latent+lr`와 학습된 디코더를 사용한다. [내장 로더](../../easyuse_anima/aio/resshift_loader.py)는 18k, `autoencoder_vq_f4.pth`, latent/pixel 기준이다. 파일 목록 노출과 실제 실행 가능 여부를 분리하고 v2 조합 전용 테스트부터 만든다. |
| [ppm](https://api.comfy.org/nodes/comfyui-ppm/versions) | 1.1.15 | 1.1.28 / 1.1.27 | MOSS NegPip 사용 시 MODEL·CLIP 쌍이 실제로 패치되는지 비교 |
| [KJNodes](https://api.comfy.org/nodes/comfyui-kjnodes/versions) | 1.5.0 | 1.5.6 / 1.5.0 | SageAttention, FP16, 컴파일 옵션을 모델별로 분리 검증 |
| [LoRA Manager](https://api.comfy.org/nodes/comfyui-lora-manager/versions) | 1.2.1 | 1.3.4 / 1.2.1 | 프리셋의 모델 식별, 트리거와 직접 입력값 보존 확인 |
| [Impact Pack](https://api.comfy.org/nodes/comfyui-impact-pack/versions) | 8.28.3 | 9.6.1 / 9.6.1 | MaskToSEGS V3 전환 뒤에도 `doit` 경로가 있다. SAM3 → SEGS → Detailer의 실제 이미지 확인이 필요 |
| [DAVE](https://api.comfy.org/nodes/comfyui-anima-dave/versions) | 0.2.1 | 0.2.2 / 0.2.2 | #765에서 모델 블록 수와 패치 해제 확인 |
| [Ultimate SD Upscale](https://api.comfy.org/nodes/comfyui_ultimatesdupscale/versions) | 1.7.2 | 1.7.2 / 1.7.2 | 버전 차이 없음. RTX 전환 전후 USDU 전용 설정 보존은 프런트엔드 검사에 포함 |

[Anima IP-Adapter](https://github.com/LuciferTC9527/ComfyUI-Anima_IP-Adapter/commit/6b77cd0c367d76402174ace2be50d3cb6aa77855)는 미설치 상태로 확인했다. 외부 팩과 가중치를 갖춘 실행은 별도 검증 대상으로 남긴다.

## Anima에 적용할 기법

1. **저스텝 샘플러 비교부터 진행**. [코어 CFG++](https://github.com/Comfy-Org/ComfyUI/pull/15951)의 `cfgpp_ud10_ab`가 현재 AiO의 동적 목록에 들어왔다. Comfy KSampler, 12스텝, CFG 2, simple로 512×512 생성에 성공했다. 같은 시드 여러 개로 12·16스텝과 기존 `er_sde` 32스텝의 시간·세부 묘사·프롬프트 반영을 비교한다. 가속 패치를 끈 상태에서 시작하고 품질 비교 전에는 기본값을 유지한다.
2. **Turbo와 2.9B는 기존 기능을 먼저 확인**. [Anima 모델 카드](https://huggingface.co/circlestone-labs/Anima)의 Turbo 설정과 현재 10스텝·CFG 1을 대조했다. 2.9B는 [#653](https://github.com/n0va39/ComfyUI-EasyUseAnima/pull/653) 및 [코어 자동 감지](https://github.com/Comfy-Org/ComfyUI/pull/15555)를 함께 확인한다. 기본 모델의 블록 수 감지와 28→40 블록 LoRA 변환은 서로 다른 기능이다.
3. **구형 LLLite 예제 수정 방향 결정**. v6.0 한·영·일·중 4개 예제의 인페인트 서브그래프 #1276은 `AnimaLLLiteApply`에 `lllite_name`을 저장한다. 최신 설치의 [코어 노드](https://github.com/Comfy-Org/ComfyUI/blob/v0.50.0/comfy_extras/nodes_model_patch.py#L406-L447)는 `MODEL_PATCH` 연결이 필요하다. [외부 팩](https://github.com/kohya-ss/ComfyUI-Anima-LLLite)의 `AnimaLLLiteApply_sdscripts`는 테스트 환경에 없었다. 코어의 ModelPatchLoader와 `models/model_patches` 또는 외부 노드와 `models/controlnet` 중 전환 대상을 정하고 [모델 버전](https://huggingface.co/kohya-ss/Anima-LLLite)과 한·영 가이드의 v1/v2 차이도 맞춘다. 영향 범위는 해당 인페인트 분기다.
4. **[커뮤니티 3.8B](https://huggingface.co/lylogummy/Anima-3.8B)는 보류**. 52개 블록, 두 인코더와 semantic connector를 갖춘 별도 그래프에서 로딩과 추론을 확인한 뒤 지원 범위를 정한다.

## 이슈와 PR 정리

[이슈](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues?q=is%3Aissue) 165건 중 13건이 열려 있고 152건이 닫혔다. 완료 151건과 계획 없음 1건이다. [PR](https://github.com/n0va39/ComfyUI-EasyUseAnima/pulls?q=is%3Apr) 644건은 병합 634건, 미병합 종료 9건, 열린 Draft 1건이다. 종료된 항목은 상태를 집계하고 연관 변경은 결과 트리와 배포 기록을 대조했다. 아래 조치는 제안이며 GitHub 상태는 변경하지 않았다.

### 열린 PR

[#809](https://github.com/n0va39/ComfyUI-EasyUseAnima/pull/809)는 `dev@409c26a` → `codex/aio-spectrum-model-patch@889a59c`로 4개 커밋, 59개 파일이다. 조회 시 병합 가능 표시, 자동 검사·리뷰·검토 스레드 각 0건이었다. 과거 0.42.1에서의 1,797건 결과로 현행 안정판 검증을 대신할 수 없다.

- 공통 첫 커밋 이후 이 유지보수 후보와 PR 양쪽에서 수정한 경로가 25개다. 파일 중복이 모두 충돌을 의미하지는 않는다. 병합 전에 설정 기본값·v5 스키마·외부 팩 판정·샘플러와 단계별 창을 함께 대조한다. 결과 코드에서 기준 파일을 다시 만들고 차이를 검토한다.
- [GitHub 테스트판](https://github.com/n0va39/ComfyUI-EasyUseAnima/releases/tag/v1.8.0.dev1), Registry `1.8.0-beta.1`의 `35d2f85`, PR의 최종 커밋은 별도로 식별한다. 공개 MOSS 패치 대응은 [해당 PR의 마지막 커밋](https://github.com/n0va39/ComfyUI-EasyUseAnima/commit/889a59c3f0e73062059574eda6704aa2da149b86)에 있다. [Spectrum #11](https://github.com/sorryhyun/ComfyUI-Spectrum-KSampler/pull/11)은 병합됐고 Krea2 [#12](https://github.com/sorryhyun/ComfyUI-Spectrum-KSampler/pull/12)는 열려 있다.

### 열린 이슈 13건

| 구분 | 이슈 | 근거와 다음 조치 |
| --- | --- | --- |
| 배포 추적 | [#677 Registry](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/677) | 아래 현재 상태로 추적 범위를 갱신한다. 심사 사유와 추출 결과를 각각 기록한다. |
| 재현 우선 | [#786 공유 subgraph](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/786) | #785·#794 이후에도 [공유 정의](../../easyuse_anima/aio/execution_metadata.py#L100-L110)를 수정하지 않도록 막고 있다. 동일 정의의 두 인스턴스에 다른 시드를 넣고, 이미지에서 다시 열어 캐시 없이 재생한다. 실행별 데이터 표현을 정한 뒤 수정한다. |
| 설계 우선 | [#768 의존성 판정](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/768) | #809와 함께 MOSS 제공자의 ID·입력·단계별 지원을 서버와 화면에서 일치시킨다. 의존성 조회 실패와 미설치, 버전 불일치를 구별한다. |
| 범위 정리 | [#764 선택 기능 내장](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/764) | Safe PAG #793과 로컬 ResShift 로딩 #792의 완료 범위를 표시한다. DAVE는 #765로 모으고 Spectrum은 외부 연동 결정을 남긴다. |
| 별도 검토 | [#765 DAVE](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/765) | 독립 구현 가능성과 NPZ 가중치 이용 조건을 분리해 확인한다. 28·40 블록의 패치 적용과 해제를 각각 비교한다. |
| 범위 정리 | [#622 Hook](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/622) | #623·#646·#801·#803을 거쳐 first_pass와 postprocess가 제공된다. [로드맵](../extensions/aio-hooks-roadmap.ko.md)을 정정했다. SDK 안정화와 Impact, 저장, Detailer, 업스케일 단계 확대를 남긴다. |
| 외부 추적 | [#780 Origin 처리](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/780) | [v0.50.0 서버](https://github.com/Comfy-Org/ComfyUI/blob/v0.50.0/server.py#L215-L245)의 관련 처리 위치를 정적으로 확인했다. 실제 오류 재현은 하지 않았다. 코어 수정과 회귀 검사 결과를 추적한다. |
| 비용 확인 | [#769 분석 기준](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/769) | 이번에도 Python 기준 파일의 변경량이 크다. 후속 2~3개 변경에서 단순 지문 차이와 구조 차이를 세어 분리 효과를 판단한다. |
| 조건부 보류 | [#416 변경별 검사](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/416) | [보류 조건](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/416#issuecomment-5079170338)을 따른다. 체크리스트 사용 후에도 3건 중 2건 이상에서 같은 검사 선택 작업이 반복되면 자동화한다. |
| 재확인 후 종료 후보 | [#111 Wildcard](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/111) | Node 2.0에서 9007199254740992 입력 후 Tab과 Enter 모두 화면, 위젯, 직렬화와 큐가 9007199254740991로 일치했다. 과거 저장 파일을 다시 여는 경우까지 확인하면 종료할 수 있다. |
| 종료 후보 | [#800 IP-Adapter](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/800) | [#801](https://github.com/n0va39/ComfyUI-EasyUseAnima/pull/801) 구현과 [#803](https://github.com/n0va39/ComfyUI-EasyUseAnima/pull/803) 배포를 연결한다. 후속 외부 팩 검증은 분리한다. |
| 종료 후보 | [#767 Spectrum 내장 조사](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/767) | 외부 팩 유지 결정을 #764에 기록하고 제공자 호환성은 #768에서 관리한다. |
| 종료 후보 | [#186 Python 구조](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/186) | [기존 정리](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/186#issuecomment-5129952768) 이후 1.0.0이 Active로 바뀌었다. 추출은 pending이며 폐기된 버전이다. 현행 배포 상태는 #677에 모은다. |

### 설치와 Registry 해석

[Registry 버전 API](https://api.comfy.org/nodes/comfyui-easyuse-anima/versions?include_status_reason=true)에서 44개 중 Active 34개는 전부 deprecated, Flagged는 10개였다. 폐기되지 않은 `1.7.0`, `1.8.0-beta.1` 두 버전 모두 **Flagged / extraction pending**이고 공개 사유는 `policy-v0.10: arbitrary-file-read`다. 노드와 게시자 상태는 Active다. 사유만으로 구체적인 원인이나 영향 파일은 확정할 수 없다.

GitHub 업데이트가 반영되지 않은 경우 실행 로그의 실제 패키지 경로와 중복 폴더, 설치 방식, Git HEAD 또는 ZIP 버전, 로딩된 JS를 순서대로 비교한다. 테스트 환경도 표시 버전과 실제 파일이 달랐다. 제보자 PC의 원인은 미확정이다. 같은 증상 재발 시 워크플로우·개인 설정을 보존하고 [공식 릴리스](https://github.com/n0va39/ComfyUI-EasyUseAnima/releases)와 설치 출처를 기록한다. GitHub 및 Registry에 이번 변경을 게시하지 않았다.
