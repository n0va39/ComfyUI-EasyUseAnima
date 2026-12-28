# EasyUse Anima Development Entry

먼저 [문제를 찾고 패치를 고르는 순서](patch-checklist.ko.md#문제를-찾고-패치를-고르는-순서)에 따라
사용자 영향과 수정 근거를 확인합니다. [열린 이슈](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues?q=is%3Aissue%20is%3Aopen)와
[진행 중 PR](https://github.com/n0va39/ComfyUI-EasyUseAnima/pulls)을 확인합니다.
작업 전 [브랜치와 작업본](../../MAINTAINING.md#branch-rules)을 확인하고,
[공통 정책](current-policies.md)과 변경할 코드·테스트를 기준으로 검토합니다.

- [검증 절차](../../MAINTAINING.md#checks)와 [두 캔버스 검증표](browser-smoke-matrix.md)
- [배포 절차](../../MAINTAINING.md#github-release)와 Registry 검사표 [`docs/development/registry-scanner-safety.md`](registry-scanner-safety.md)
- [Anima용 SnapRef 노드](../nodes/easy-anima-snapref.ko.md), [SnapRef 적용 범위](snapref-plan.ko.md), [MOSS 지원 개선 계획](moss-plan.ko.md)
- [MOSS·Krea2 로컬 프롬프트 강화 설계와 실측](moss-krea2-pe.ko.md)
- [Python 설계와 담당 모듈](../architecture/README.md), [예제 워크플로우 관리](../Anima%20AiO/Workflow_Management.md)

## Historical references

Use the records below when investigating the corresponding change. Older test
matrices, branch names and compatibility targets describe the work at that time.

- [2026-12-24 maintenance review](maintenance-2026-12-24.ko.md)
- [1.3.0 plan](1.3.0.md) and [validation ledger](release-1.3.0.md)
- [Execution protocol and task maps](codex-execution-efficiency.md) and [blocker guidance](codex-blocker-escalation.md)
- [Frontend maintenance roadmap](frontend-maintenance-roadmap.md) and [validation ledger](frontend-maintenance-execution-plan.md)
- [Backend convergence](../architecture/backend-final-convergence-roadmap.md),
  [Python convergence](../architecture/python-total-convergence-contract.md) and
  [original Python architecture](../architecture/python-backend.md)

## Historical milestones

```text
COMPLETE  Phase D package/root consolidation
COMPLETE  Phase E runtime ownership/lifecycle/test isolation
COMPLETE  Phase F typed boundaries and feature errors
COMPLETE  G-04 public API / G-05 size ratchet / G-06 test ownership
COMPLETE  P-WC Wildcard direct-shim conversion
COMPLETE  SEC-01 through SEC-05 security/admin lane
COMPLETE  #593 FC-01, FC-02 and FC-03 prerequisites
COMPLETE  FC-04A canonical API application/E-09 lifecycle Contract
COMPLETE  FC-04B canonical API application cohesive Move
COMPLETE  FC-05 technical architecture completion

COMPLETE  PTC-01 through PTC-09B total structure, support and root cutover
COMPLETE  PTC-10 final audit and dead-adapter retirement

COMPLETE  FC-06 ordinary release as EasyUse Anima 1.0.0
```

## FC and total-convergence completion

FC-05 closes the original ownership/lifecycle Definition of Done. PTC-01 through
PTC-10 close the broader per-file goal: every shipped Python file and size exception
has a final owner, responsibility-owned canonical modules are extracted, and all 16
non-entrypoint legacy root/`anima_prompt` modules are removed after canonical caller
and lifecycle proof.

## Retained public surface

Version 1.0.0 defined the stable ComfyUI entrypoint, node, workflow, HTTP and data surface and
explicitly records the retired legacy Python imports as a breaking boundary. Exact
canonical modules remain directly importable; the package root does not become a broad
SDK re-export. Do not reopen the completed FC/PTC implementation queue or recreate a
deleted compatibility facade.

Release task card: [`1.0.0.md`](1.0.0.md).

## Lifecycle contracts

See the [application contract](../architecture/python-api-fc04-application-lifecycle-contract.md)
and [runtime lifecycle](../architecture/python-runtime-e09-lifecycle-contract.md)
for the bootstrap, rollback and cleanup boundaries. Shutdown remains terminal.
Run lifecycle smoke tests in a fresh process.

## Completed reference lanes

Read only when a current task touches the boundary:

- completed D/E record: `../architecture/backend-roadmap-resume-0.6.2.md`
- runtime state inventory: `../architecture/python-runtime-state-inventory.md`
- repository/filesystem ownership: `../architecture/python-runtime-e03-repository-filesystem-contract.md`
- translation runtime: `../architecture/python-runtime-e04-translation-contract.md`
- autocomplete runtime: `../architecture/python-runtime-e05-autocomplete-contract.md`
- wildcard runtime: `../architecture/python-runtime-e06-wildcard-contract.md`
- AiO first-pass cache: `../architecture/python-runtime-e08-aio-cache-contract.md`
- E-09 lifecycle: `../architecture/python-runtime-e09-lifecycle-contract.md`
- runtime test isolation: `../architecture/python-runtime-e10-test-isolation-contract.md`
- Phase F/G close: `../architecture/python-phase-fg-completion-audit.md`
- security/admin: `../architecture/security-admin-settings-roadmap.md`
- queue/live UI identity: `../architecture/queue-ui-two-phase-correlation-addendum.md`
- Prompt Studio projection: `../architecture/prompt-studio-execution-derived-projection.md`

Release, tag and Registry publication require explicit authorization.
