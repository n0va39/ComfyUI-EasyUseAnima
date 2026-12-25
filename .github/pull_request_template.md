## Summary / 요약

<!-- Briefly describe what this PR changes. 한국어로 작성해도 됩니다. -->



## Type of change / 변경 유형

- [ ] Bug fix / 버그 수정
- [ ] New feature / 새 기능
- [ ] Documentation update / 문서 수정
- [ ] Refactor / 리팩터링
- [ ] UI change / UI 변경
- [ ] Other / 기타

## Affected area / 영향 영역

- [ ] Prompt tools / 프롬프트 도구
- [ ] NAIA integration / NAIA 연동
- [ ] LoRA tools / LoRA 도구
- [ ] AiO workflow / AiO 워크플로우
- [ ] Detailer or SAM3 helpers / Detailer 또는 SAM3 헬퍼
- [ ] UI / frontend
- [ ] Documentation / 문서
- [ ] Other / 기타

## Compatibility / 호환성

- [ ] Existing workflows should continue to load.
- [ ] Existing saved image workflows should continue to work.
- [ ] This PR changes workflow behavior or saved data format.
- [ ] This PR changes node inputs, outputs, settings, or metadata.
- [ ] Not applicable.

## Testing / 검증

<!-- Select applicable rows in https://github.com/n0va39/ComfyUI-EasyUseAnima/blob/dev/docs/development/patch-checklist.ko.md -->

- Base → Head
- ComfyUI / frontend / optional pack versions
- Focused checks and full result or reason omitted
- Legacy Canvas / Node 2.0 / saved workflow and queued inputs
- Unverified paths and follow-up issues

<!-- List the commands and manual checks you ran. If not tested, explain why. -->

- [ ] `python -m unittest discover -s tests`
- [ ] `python -m compileall -q .`
- [ ] `git diff --check`
- [ ] `node --check web/js/<changed-file>.js`
- [ ] ComfyUI starts without import errors.
- [ ] The affected node appears in the node menu.
- [ ] I tested the changed behavior manually.
- [ ] I tested an existing workflow.
- [ ] I could not test this locally.

## Documentation / 문서

- [ ] README or user documentation updated.
- [ ] Node documentation updated.
- [ ] Example workflow updated.
- [ ] Not applicable.

## Screenshots or examples / 스크린샷 또는 예시

<!-- Add screenshots, workflow examples, or before/after results for UI and workflow changes. -->



## Related issue / 관련 이슈

<!-- Example: Closes #123 -->



## Notes for maintainers / 유지보수자 참고 사항

<!-- Include risks, migration notes, known limitations, or anything that needs careful review. -->
