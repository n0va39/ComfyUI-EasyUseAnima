# Current Development Policies

This document records decisions that supersede earlier experimental notes.

## Prompt and Tag Rules

- Ordinary Danbooru, meta, and artist tags use spaces in final prompt text.
- Pony score tags are the only underscore-preserving exception.
  - Keep `score_9`, `score_8`, `score_7`, `score_7:`, `score_6`, `score_5`, and `score_4`.
- Manual trigger text and explicit override text are preserved literally.
- Artist tags are artist-category data.
  - `@artist name` is the expected prompt form.
  - Do not implement a runtime fallback that treats general tags as artist tags.
  - If an artist is present as a general tag in a CSV, fix or replace the CSV data source instead.

## Autocomplete and Highlighting

- Autocomplete insertion, Prompt Studio preview, and prompt correction output must not disagree on tag spelling.
- Prompt Studio highlighting, autocomplete replacement, and prompt correction
  must share the same grammar decisions. Do not add syntax support to only one
  surface.
- The selected autocomplete CSV is search/highlight data, not a LoRA trigger source and not a NAIA output source.
- Built-in meta and quality tags can be used for typo/highlight classification without becoming autocomplete suggestions.
- Weighted prompt syntax is `(tag:weight)`. `[[artist_a, artist_b:weight]]`
  belongs to Artist Mix and the final weight is conditioning mix weight, not
  prompt-string weight.
- Unweighted parenthesized tags, for example `(@artist name)` or
  `(highres, long hair)`, should classify and highlight their inner tags rather
  than becoming one unknown token.
- Autocomplete should preserve surrounding syntax such as parentheses and
  weights when replacing the active token.

## Frontend UI Compatibility

- Treat ComfyUI Node 2.0 UI and the legacy canvas UI as supported surfaces for
  frontend changes that touch custom DOM widgets, canvas forwarding, node
  sizing, native previews, hidden widgets, or workflow serialization.
- Keep DOM widget layout contracts explicit. `getMinHeight`, `getHeight`,
  `computeLayoutSize`, CSS `height`/`max-height`/`overflow`, and any
  `node.setSize()` path must describe the same viewport model.
- Do not rely on browser natural content height, a Node 2.0-only wrapper, or a
  legacy-only canvas fallback to make layout appear correct.
- For scrollable editors, separate content height from viewport height. Long
  content should scroll inside the intended element rather than forcing
  uncontrolled node growth or disappearing behind `overflow: hidden`.
- Preview panes must not force node height through `height: 100%`, min-height,
  or native-preview suppression unless that behavior is intentional and
  verified in both Node 2.0 and legacy canvas surfaces.
- Hidden required widgets remain serialized. Visual hiding, socket visibility,
  and queue/workflow storage are separate compatibility concerns.
- Every PR that changes frontend layout, DOM widgets, canvas forwarding, native
  preview handling, or hidden widget serialization must state whether Node 2.0
  and legacy canvas smoke checks were run. If one surface is not checked, state
  the gap explicitly.

## Frontend Maintenance Workflow

- Keep each PR focused on a reviewable change. Group related helpers or the
  parts of a single UI lifecycle together.
- Keep observable behavior changes separate from mechanical moves. Preserve the
  original order, return values, `this`, serialization keys, API payloads, and
  registration count in extraction-only slices.
- For a mechanical move, compare behavior and test coverage. Check lifecycle
  ownership when registration, observers or cleanup change.
- If a GitHub push, PR or merge times out, check the remote state before retrying.

## Development and Validation

- Use the [branch rules](../../MAINTAINING.md#branch-rules) and select relevant
  rows from the [patch checklist](patch-checklist.ko.md). Check direct callers,
  tests and affected stored workflows.
- Use [project checks](../../MAINTAINING.md#checks) for validation timing and
  evidence reuse. Report tested behavior, limitations and outstanding issues.

## Detailer and SAM3

- Do not copy or reimplement Impact Pack `DetailerForEach` core logic in EasyUse Anima.
- Do not copy or reimplement Impact Pack `MaskToSEGS` core logic in EasyUse Anima.
- Use Impact Pack delegation for detailer loops and SEGS conversion.
- EasyUse Anima provides `Anima Detailer Align Hook` for crop sampling size alignment and AiO-internal SAM3 wiring only.
- Standalone `Anima SAM3 Context` and `Anima SAM3 Detailer` nodes are not public nodes after the Registry cleanup.
- Impact Pack is a ComfyUI custom-node runtime dependency for AiO SAM3/detailer features, not a Python package dependency.

## Documentation Cleanup

- Mark superseded plans as historical and link to current guidance. Preserve
  dated validation evidence.
- Keep version plans focused on the current implementation path and explicit exclusions.
- Do not keep duplicated workflow JSON outside the managed example workflow directory.
- Public and documentation-linked example workflow assets live under `docs/example_workflows/`; readable workflow documentation lives under `docs/Anima AiO/`.
- If an old workflow JSON was used only for implementation reference, keep the relevant node ids or decisions in a plan document instead of retaining the full JSON copy.

## Version Planning

- Keep version plans and feature proposals in `docs/development/`. Distinguish
  proposed changes from shipped behavior and published release notes.
- When bumping `pyproject.toml`, check the [version and packaging checklist](patch-checklist.ko.md#예제-버전-패키지).
- Do not publish to Comfy Registry, create release tags, or convert `RELEASE.md` entries into final release notes unless explicitly requested.

## Registry Scanner Safety

- Runtime files must not use `eval`, `exec`, dynamic package installation, shell
  execution, obfuscation-like decoding, or user-controlled dynamic imports.
- Optional ComfyUI integrations should use explicit `try`/`except` imports for
  known module paths instead of `importlib.import_module`.
- External calls must be opt-in or localhost-only by default, timeout-bound, and
  parsed as data. Do not execute response content.
- Do not auto-read API keys from environment variables for optional external
  providers. External providers must be selected explicitly in settings.
- Keep `.comfyignore` focused on shipping runtime files only: exclude tests,
  development docs, examples, workflow samples, generated media, local caches,
  logs, and CI files. Keep root README files available.
- Before publication, follow the [Registry release procedure](../../MAINTAINING.md#comfy-registry-release-procedure)
  and [scanner checklist](registry-scanner-safety.md).

## Local ComfyUI Instance Usage

- Use an isolated latest stable ComfyUI for automated validation. In the shared
  workspace, use the managed test instance and keep the user's installation
  separate. Only target the user's instance when explicitly requested.
- Confirm the active instance, port and loaded extension. Check changed UI
  behavior separately on [Legacy Canvas and Node 2.0](browser-smoke-matrix.md).

## Release Workflow Management

- Public workflow templates live under `docs/example_workflows/`.
- Example workflow JSON and its preview/source image should share the same basename when both are kept.
- Extracted workflow JSON from a saved PNG should be normalized with `extra.easyuse_anima_workflow` metadata before being used as a sample.
- Release workflow filenames must stay language release-suffixed, for example `_release_ko`, `_release_en`, `_release_ja`, or `_release_zh`, before `.json`.
- User-facing AiO workflow documentation lives under `docs/Anima AiO/`.
- AiO documentation files use version and language in the filename, for example `Anima_AiO_v5_1_EN.html`.
- Keep `docs/Anima AiO/` for readable workflow documentation only.
- AiO release workflows should use one `MarkdownNote` guide at the top of each section group.
- Do not use plain `Note` nodes for release workflow guide text.
- Before shipping release workflows, clear session-local preview state such as rgthree comparison image URLs and PreviewBridge temporary ids.
- Unsuffixed workflow names are treated as local working/user-edited files and must not be used as GitHub release workflow filenames.
- Live ComfyUI syncs may overwrite release-suffixed files only. Do not overwrite user-edited workflow filenames.
