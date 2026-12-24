# SnapRef 연동 계획

2026-12-24 조사. 구현 전 계획이며 현재 배포판의 기능 목록과 분리한다. 목표는 참조 이미지를 AiO에서 활용하고 같은 워크플로우를 다시 열어 결과를 재현할 수 있게 하는 것이다.

## 적용 대상

| 모델 | 검증할 외부 계약 | 첫 실험 |
| --- | --- | --- |
| Anima Base 1.0 | [SnapRef v3](https://github.com/ArcAnima/SnapRef/tree/9a4dbf250bf9513833a84c097f6ee7fd9567f735/comfyui_nodes/snapref)에서 `SnapRef`에 MODEL·CLIP·VAE·IMAGE와 어댑터를 주고 MODEL을 받음 | `models/loras/snapref_v3.safetensors`, 캐릭터 한 명, 기본 KSampler |
| MOSS-Image | [SnapRef Moss v4](https://github.com/ArcAnima/SnapRef/blob/9a4dbf250bf9513833a84c097f6ee7fd9567f735/comfyui_nodes/snapref_moss/nodes.py)에서 `SnapRefMoss` 또는 `SnapRefMossAdvanced`에 MODEL·VAE와 참조를 주고 MODEL을 받음 | [MOSS 기준 경로](moss-plan.ko.md) 통과 후 Base와 `models/snapref_moss/snapref_moss_v4.safetensors`로 따로 평가 |

같은 이름의 다른 설치본과 중복 등록, 모델별 가중치의 교차 사용을 먼저 검출한다. Anima용 파일이 LoRA 폴더에 있어도 일반 LoRA로 중복 적용하지 않는다. [공식 설치 안내](https://github.com/ArcAnima/SnapRef)와 선택한 커밋의 코드·가중치 이용 조건을 대조한다. 가중치와 노드팩은 별도 설치한다.

## 진행 순서와 완료 판정

1. **외부 단독 기준선**. 공식 예제로 같은 프롬프트·고정 시드·원본 이미지에서 꺼짐, 켜짐, 참조 교체를 비교한다. 실제 노드 ID, 입력 형식, 모델 종류, peak VRAM, 샘플링 시간과 함께 얼굴·의상·색감 유지 및 구도 변경 가능성을 기록한다. 빈 참조로 원본이 그대로 나오는 경우를 성공으로 세지 않는다.
2. **Anima 1차 생성 연결**. [AiO Hook](../extensions/aio-hooks-roadmap.ko.md)의 `first_pass` 직전 모델 패치가 가능한지 작은 검증으로 판단한다. 참조 IMAGE는 그래프에 연결하고, 선택한 어댑터·모드·강도·참조 해상도는 저장 설정에 둔다. 패치가 요구하는 CLIP·VAE와 모델 복제 수명을 확보할 수 있는지 확인한다. 기존 연결을 바꿔야 하면 영향과 전환 방법을 먼저 합의한다.
3. **캐시와 격리**. A→B→A 순으로 참조만 교체해 첫 패스 캐시와 참조 K/V가 함께 무효화되는지 본다. 선택한 어댑터, 이미지 내용, 강도, 모드가 달라졌는데 이전 결과를 재사용하면 차단한다. 취소·예외 후 다음 실행, 같은 모델의 다른 분기, 기능을 끈 결과에서 패치 잔류를 확인한다. 저장 JSON에 텐서나 캐시를 싣지 않는다.
4. **사용 범위 확대**. 단일 캐릭터가 통과하면 스타일, 두 인물과 Mix 순으로 추가한다. 2.9B는 외부 노드 자체의 블록 매핑과 EasyUse LoRA 처리가 중복되지 않는지 별도 검증한다. Spectrum, Safe PAG, IP-Adapter, Highres와의 결합은 조합별 회귀 확인 뒤 표시한다. MOSS에서는 전용 어댑터로 같은 절차를 반복한다.
5. **전달 전**. 외부 팩 누락, 잘못된 가중치, 지원하지 않는 모델은 선택 시에만 안내한다. 두 캔버스에서 저장·다시 열기·큐·이미지 워크플로우 복원을 확인한다. 예제와 설치 안내에 검증한 모델 및 제한을 표시한다. [공통 체크리스트](patch-checklist.ko.md)를 적용한다.

첫 구현의 결정 사항은 외부 노드 연결 방식과 지원 모델 조합이다. 기본값은 꺼짐을 제안한다. 기존 파일에 참조가 없는 경우 현재 결과를 유지한다.
