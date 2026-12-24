# EasyUse Anima 패치 체크리스트

변경한 영역만 고른다. PR에는 확인한 버전과 결과, 건너뛴 이유, 남은 위험만 적는다. 릴리스 승인은 별도 절차다.

## 시작할 때

- [ ] [열린 이슈](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues?q=is%3Aissue%20is%3Aopen)와 [Draft 포함 PR](https://github.com/n0va39/ComfyUI-EasyUseAnima/pulls)에서 증상, 노드 ID, 외부 팩 이름을 찾는다. 직전 점검 후 변경분과 관련 머지·배포 여부를 확인한다. 이미 있는 수정은 커밋 단위로 대조한다.
- [ ] 최신 `dev`와 작업본의 차이, 변경할 공개 동작, 기존 저장 데이터의 처리, 재현 입력과 기대값을 적는다. 지원 범위나 저장 동작이 바뀌면 전환 방법을 먼저 합의한다.
- [ ] [ComfyUI 공식 안정판](https://github.com/Comfy-Org/ComfyUI/releases/latest)과 그 버전의 frontend, 실제 설치된 팩 버전·출처를 기록한다. 포크는 버전 문자열만 같아도 내용이 다를 수 있다. GitHub의 설치 브랜치, 태그, Registry 안정판·베타, 실제 로딩 경로를 구분한다.

## 변경 영역별 확인

### 설정, 기본값, 저장

- [ ] 새 프로필의 빈 노드, 배포 예제, 저장된 기존 워크플로우와 내장 프리셋을 각각 연다. 사용자 설정을 지워 재현하지 않는다.
- [ ] Python `generation_defaults` → 정규화 → typed config → 현행 JSON schema와 JS `aio/settings.js` → 패널 → 상세창의 키, 선택지, 경계값, 단위, 활성 조건을 대조한다. 활성·비활성 전환과 숫자 0을 검사한다.
- [ ] 저장 후 다시 열기 → 큐 입력 → 실제 실행값 → 메타데이터·캐시 키를 확인한다. 변경이 없는 필드와 다른 모드의 값을 보존한다. 숨긴 입력도 필요한 위젯 순서·소켓·직렬화를 지킨다.
- [ ] 설정 변경 시 `tests.test_aio_schema_contract`, `tests.test_aio_generation_settings`, `tests.test_node_contracts` 중 관련 검사를 실행한다. 자동 생성한 기준 파일은 의도한 차이만 수용하고 과거 입력 원본과 기준 버전을 유지한다.

### AiO 샘플러와 선택 기능

- [ ] 모델 × 단계 × 백엔드를 구분한다. 주 샘플러를 따르는 Highres, 개별 Detailer, USDU가 어느 설정을 읽는지 추적한다. 그림만 처리하는 업스케일에는 샘플링 패치를 적용하지 않는다.
- [ ] Spectrum Advanced는 보정 켬 + DCW `auto`에서 웜업 6→7, 7→7, 8→8을 확인한다. 수동 6, 보정 끔, 일반 KSampler, SPD는 그대로 유지한다. 1차와 Highres의 값이 다를 때도 검사한다. 자동 보정기 부재 경고와 샘플링 성공을 구분한다.
- [ ] 외부 팩은 미설치·사용 가능·호환 불가·조회 실패를 나눠 본다. `/object_info/<노드 ID>`의 필수 입력, V3 `execute` 및 반환 형식, 실제 호출과 안내 문구를 확인한다. 선택 기능이 꺼진 환경에서도 기동·생성이 가능해야 한다.
- [ ] 업스케일은 메인 패널·상세창 양방향 전환, 취소, 재로드, 배율 경계와 비정수 배율을 확인한다. 실제 IMAGE 크기, LATENT 비율, 미리보기, 저장 크기, 후처리 Fit과 메타데이터를 대조한다. RTX VSR은 8비트·10비트와 반복 실행, 미설치 안내를 포함한다.

### 편집기와 화면

- [ ] [공통 정책](current-policies.md)에 따라 자동완성·강조·교정·최종 프롬프트의 괄호/가중치, 작가, `score_9`, 수동 트리거를 비교한다. 같은 텍스트의 분류 요청이 입력 없이 반복되는지 확인한다.
- [ ] [두 캔버스 검증표](browser-smoke-matrix.md)로 Legacy Canvas와 Node 2.0에서 각각 확인한다. 실제 모듈 로딩, 긴 값과 크기 조정, 열기·취소·다시 열기, 저장·복원, 큐·콘솔을 기록한다. 같은 실행 입력의 GPU 결과는 재사용할 수 있다.
- [ ] 영문·한국어 문서와 기존 UI 언어(en/ko/ja/zh)의 표시명, 툴팁, 누락 안내를 맞춘다. 시드는 입력·Enter·포커스 이동·저장·큐를 비교한다. Wildcard의 브라우저 안전 정수 범위와 AiO uint64 문자열 계약을 분리한다.

### 예제, 버전, 패키지

- [ ] [현재 대상 목록](../../tests/test_workflows.py)의 `AIO_NATIVE_OUTPUT_WORKFLOWS`만 현행 패키지 버전에 맞춘다. 버전 변경 **후** `tests.test_workflows`를 돌린다. 과거 예제 전체를 일괄 승격하지 않는다.
- [ ] 각 언어의 `release_filename`, `workflow_id`, `language`, 필수/선택 팩 저장소, 가이드의 모델 파일명을 비교한다. 최상위와 `definitions.subgraphs`의 노드 ID·필수 입력·링크를 실제 서버와 대조한다. 이름이 같은 외부 노드가 코어에 들어오면 저장된 입력도 다시 본다.
- [ ] 설치 의존성은 `requirements.txt`와 `pyproject.toml`을 대조한다. 팩 요구사항 설치 여부와 `pip check`, 지연 import·클라이언트 생성까지 확인한다. 코어 갱신만으로 팩 설치를 판단하지 않는다.
- [ ] 패키지 영향이 있으면 `.comfyignore`, Git 추적 여부, 새 JS import 전체, 라이선스와 실제 아카이브를 확인한다. [배포 지침](../../MAINTAINING.md)과 [Registry 점검](registry-scanner-safety.md)은 배포 범위에만 적용한다. 게시 성공, 버전 승인, 추출, 폐기 여부는 별도로 읽는다.

## 마칠 때

- [ ] 수정 중에는 작은 회귀 테스트를 먼저 실행한다. 코드 후보가 확정되면 [공식 전체 검사](../../MAINTAINING.md#checks)를 실행한다. 코드·환경이 같고 문서만 바뀌면 기존 결과와 링크 검사를 사용한다. 새 품질 경고와 기존 허용 기준을 비교한다.
- [ ] PR과 연결된 이슈에 반영 범위와 남은 항목을 구분한다. 자동 종료 문법은 완료 조건을 모두 충족할 때만 사용한다. 개인 경로와 실행 ID는 공개 기록에서 뺀다.

```text
작업 / 이슈 / Base → Head
변경 영역과 저장 데이터 영향
ComfyUI / frontend / 선택 팩 및 모델
재현 전 → 수정 후 / focused / full / 패키지
Legacy Canvas / Node 2.0 / 큐·이미지 재생
미검증 범위와 다음 확인 조건
```
