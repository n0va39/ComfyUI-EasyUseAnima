# Dual-Canvas Browser Smoke Matrix

## Purpose

Use this procedure to validate frontend behavior separately on the ComfyUI
legacy canvas and Node 2.0. It is the reusable browser evidence contract for
maintenance PRs that change UI behavior, DOM lifecycle, workflow
serialization, or queue preparation.

Use the [project checks](../../MAINTAINING.md#checks) for focused and full
validation alongside browser evidence.

## When To Run

Run the affected flows on both surfaces once the implementation is stable.
Use the latest official stable ComfyUI in an isolated instance. Reuse evidence
when the tested code and environment are unchanged. For helper or test-only
edits that leave UI behavior and lifecycle unchanged, state that in the PR.

## Test Targets

| Target | Purpose | Allowed use |
| --- | --- | --- |
| Codex test instance | Agent-run API, queue, and browser smoke | Default automated target |
| User instance | Separate manual confirmation | Explicit request for that target |

Do not use the user instance as a substitute for the isolated Codex test
instance. Do not copy partial runtime files into an older install without also
checking their local import dependencies.

## Preconditions

1. Freeze the target diff and record its commit SHA.
2. Complete focused checks for the changed boundary.
3. Sync the target branch to the Codex test instance.
4. Restart only the Codex-owned test server when changed static or Python files
   require it.
5. Confirm the server loads one EasyUse Anima node-pack directory and serves
   the expected extension code, including its imported modules.
6. Load the same saved workflow for both canvas modes.
7. Capture the initial setting values and modern-node switch state so test
   markers and the starting canvas mode can be restored.
8. Record the post-reload console timestamp or read and clear the current log
   view before the first test action. Use that point as the new-error baseline.

## Surface Selection

Open ComfyUI settings and locate `Modern node design (Vue nodes)` or its
localized equivalent.

- Switch off: legacy canvas.
- Switch on: Node 2.0.

Close settings and reload after changing the mode. Record the switch state as
the primary surface proof. DOM-rendered Vue node count may be recorded as a
secondary signal; do not rely on a hard-coded count for every workflow.

Always finish and record one surface before switching to the other.

## Per-Surface Matrix

Run the following rows once on the legacy canvas and once on Node 2.0. Rows
marked “when changed” are required only when the PR affects that boundary.

| Boundary | Action | Pass condition |
| --- | --- | --- |
| Extension load | Hard reload and open the affected UI | No module-load, syntax, reference, or unhandled-rejection error from EasyUse Anima |
| Registration | Count the affected menu, setting, panel, or listener owner | One visible registration; no duplicate overlay, observer, or listener installation |
| Open/close lifecycle | Open, close, and reopen the UI | One live instance; focus and state are restored correctly |
| Cancel path, when changed | Edit a temporary value and choose Cancel | Persisted value is unchanged |
| Save/Apply path, when changed | Edit a test value and choose Save or Apply | Reopen shows the new value |
| Backdrop/Escape path, when changed | Close through backdrop and Escape | No active overlay listener remains after close and no listener is installed twice |
| Reset path, when changed | Change a value and use Reset | Default value is restored after reopen and reload |
| Workflow persistence | Save and reload the workflow | Custom widget data and settings remain serialized without duplicate entries |
| Queue preparation | Inspect the submitted inputs for the saved workflow | Values and links match the UI, including hidden fields |
| Execution, when changed | Run the workflow and inspect history | Execution succeeds and completes, with no jobs left running or pending |
| Console | Compare warning and error logs with the recorded post-reload baseline | No new EasyUse Anima error; unrelated ComfyUI baseline messages are identified separately |

Check the UI and queue inputs on each surface. When the executable inputs,
code and environment match, the same GPU execution can cover both. Record
which run was reused. Use unique, disposable marker values.

## Area-Specific Checks

### Settings UI

- Confirm each EasyUse Anima section is registered once.
- Change one ordinary setting and verify it after reload.
- For resolution controls, verify both mode and scale persistence.
- For long-text editors, verify Save, Cancel, reopen, and reload.
- For wildcard paths, verify add, remove, reopen, and reload.
- For color editors, verify change, reopen, Reset, and reload.

### AiO Generator

- Open each changed dialog or stage editor.
- Exercise Cancel and Apply independently.
- Verify panel state, hidden-widget serialization, save/reload, and queue
  preparation.
- Confirm preview and native-preview ownership does not duplicate after reload.

### LoRA Preset

- Open and close the menu, search results, and preview.
- For an individual PR, exercise the changed profile or FIX flow.
- Verify drag/canvas interaction only when that lifecycle changed.
- Save, reload, reopen and check the queued inputs.

### Autocomplete

- Focus a supported input and type a deterministic query.
- Verify popup placement, active-row movement, selection, and insertion.
- Verify composition, Escape, blur, and outside-close paths when changed.
- Confirm listeners are installed once after reload and work on both input
  surfaces.
- Keep cold first-query, repeated warm-query, cache identity, retry, and
  invalidation guarantees in the focused data-adapter semantic smoke; browser
  smoke verifies the input and popup lifecycle rather than timing internals.

## Evidence Record

For a PR or issue, summarize the applicable results.

```text
Base → Head: <tested commits>
ComfyUI and frontend: <versions>

Legacy canvas
- Surface proof: modern-node switch off
- Changed flow: <actions and result>
- Reload/serialization: <result>
- Queued inputs and execution: <result or reused evidence>
- EasyUse Anima console errors: none | <details>

Node 2.0
- Surface proof: modern-node switch on; optional Vue-node signal
- Changed flow: <actions and result>
- Reload/serialization: <result>
- Queued inputs and execution: <result or reused evidence>
- EasyUse Anima console errors: none | <details>

Not run or rerun reason: <reason, if applicable>
User instance manual check: not requested | passed | failed
```

Omit local paths, copy logs, database or cache details and prompt IDs.
Check [image publication guidance](patch-checklist.ko.md#테스트-이미지와-공개-범위)
before sharing workflows, thumbnails or screenshots.

## Cleanup

Restore the starting state even when a check fails.

1. Restore changed settings and remove temporary marker values.
2. Restore the recorded starting canvas mode, reload, and confirm the switch
   state.
3. Close browser tabs opened for the smoke.
4. Leave the user instance unchanged unless the task explicitly includes that target.
