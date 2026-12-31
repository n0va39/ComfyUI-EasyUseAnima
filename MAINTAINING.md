# Maintaining ComfyUI EasyUse Anima

Start a patch with the [maintenance checklist](docs/development/patch-checklist.ko.md).
Prioritize reported regressions and observed costs in supported workflows.
Check security advisories against the actual dependency version and usage.
Use only the rows that match the changed behavior. The [development index](docs/development/README.md)
links current plans and historical records.

## Release Rules

- Publish only stable `X.Y.Z` releases to the Registry. Distribute test builds
  as GitHub prereleases or manual ZIPs. Use a separate sequence such as
  `test-1.9.0-01`, `test-1.9.0-02` for the test tags and ZIP filenames.
- The Registry can still select a deprecated prerelease over its stable
  counterpart ([#677](https://github.com/n0va39/ComfyUI-EasyUseAnima/issues/677)).
  Keep historical version records and use the next planned stable version.
- Patch version: bug fixes and documentation-only changes.
- Minor version: backward-compatible node inputs, UI, or behavior additions.
- Major version: breaking node class names, input names, output types, workflow
  behavior, HTTP/data contracts, or supported Python import/API surfaces.
- Published tags and packages are immutable. Ship code changes under a new
  version. Use the metadata workflow for corrections to published descriptions
  or changelogs.

## Branch Rules

- Start from the latest `dev` and target `dev` for development PRs. Reserve
  `main` for approved releases and bring any `main` hotfix back to `dev`.
- In the shared workspace, use a `codex/<short-goal>` branch in
  `worktrees/<RepoName>/<branch-type>/<goal>`. Check `git status --short --branch`,
  `git branch --show-current`, and `git worktree list` before editing. Keep
  the metadata anchor, installed copies and other tasks' worktrees separate.
- When a development PR is requested, push the verified branch and open a
  draft against `dev`. Record Base → Head and the evidence from [Checks](#checks).
- Preserve open PRs and in-progress work. Clean up only completed, verified,
  pushed work with a clean worktree. For a squash merge, verify the PR's
  merged state and final head because the branch tip can lie outside the
  base branch's ancestry.

## Registry Rules

- `pyproject.toml` `[project].name` is the Registry node id. Use the lowercase repository-style name: `comfyui-easyuse-anima`.
- Write each new Registry changelog for installing users: lead with the outcome
  and include only user-visible changes and required actions in plain text.
  Keep PRs, commits, internal file/module work, test bookkeeping, scanner
  findings, and release mechanics in maintainer notes instead.
- `[tool.comfy].PublisherId` must match the Comfy Registry publisher id. It is currently set to `n0va39`.
- Comfy Registry display name for the publisher is `N0VA`; this is informational. The publish identity is the publisher id `n0va39`.
- Keep `[project.urls].Repository` pointed at the public GitHub repository.
- Keep install dependencies in `pyproject.toml` and `requirements.txt`; do not install packages at runtime.
- Use `.comfyignore` for files that should stay in git but not ship in the Registry archive.
- See the [Registry publishing guide](https://docs.comfy.org/registry/publishing).

## Workflow File Rules

- Store public workflow examples and cleared preview assets under
  `docs/example_workflows/`. The Registry archive excludes this directory.
  Follow the [test image and publication checklist](docs/development/patch-checklist.ko.md#테스트-이미지와-공개-범위).
  Keep private inputs, tags, generated outputs, thumbnails and embedded
  metadata out of public examples. Let users choose their own image when
  redistribution rights are unclear.
- Use `docs/development/README.md` as the development-document entry point before changing workflow or release-template policy.
- Keep language-specific `*_release_<language>.json` filenames, such as
  `*_release_ko.json` and `*_release_en.json`, to avoid collisions with local
  workflows.
- Do not commit bare working names such as `Anima_AiO_v6.0.json` for release workflows.
- Do not keep duplicate workflow JSON outside `docs/example_workflows/`; keep implementation notes or node ids in development docs instead.
- When syncing to a live ComfyUI user workflow folder, copy from the release-suffixed repository file and keep the same basename. Overwrite only release-suffixed copies; never overwrite unsuffixed or user-named working files.
- Keep `extra.easyuse_anima_workflow` metadata in release workflows current, including `workflow_id`, `language`, `kind`, `release_filename`, and `release_suffix`.
- Before publishing or syncing, validate workflow JSON syntax, link integrity, and absence of local-only LoRA paths, temporary preview URLs, clipspace image references, or personal test filenames.

### Reviewing Python changes

Use the size report to spot modules that mix responsibilities or functions
that are difficult to test. Keep related logic together. Extract a helper
when it gives a behavior a clear owner or removes duplication. Line counts
alone do not block a change. Keep ownership records valid when moving code.
Import boundaries, public node sockets and saved workflow checks still apply.

## Compatibility Rules

- Do not rely on the installed folder name for imports.
- Keep node class ids stable unless a breaking release is intended.
- Do not conflict with `comfyui-naia-bridge` class ids or display names.
- Keep this node pack usable with or without `comfyui-naia-bridge` installed.
- Verify the latest official stable ComfyUI in an isolated instance. Add older
  versions only for an explicit support target or a requested reproduction.
  Check Legacy Canvas and Node 2.0 separately for affected frontend behavior.
- When using Comfy CLI for compatibility checks, install into an unused instance and verify the installed git commit, `pyproject.toml` version, and Manager cache behavior separately.
- Do not dereference `server.PromptServer.instance` at module import time without a guard. Some ComfyUI, Manager, or validation import paths can import custom nodes before `PromptServer.instance` exists.
- If ComfyUI Manager reports a nightly/latest install, confirm the actual installed commit with `git rev-parse HEAD`; Registry versions and Manager nightly installs can point to different refs.

## Architecture Documents

- Start Python backend architecture or migration work from
  [`docs/architecture/README.md`](docs/architecture/README.md).
- The architecture documents define a target and phased compatibility contract;
  check their current-state sections before treating any package, runtime, or
  shim phase as implemented.
- Frontend JavaScript, DOM, canvas, and resize maintenance remains under the
  development documents and is outside the Python backend ADR scope.

## Security Rules

- Do not use `eval` or `exec`.
- Do not add obfuscated code.
- Do not run arbitrary shell commands from node execution.
- Do not store API keys, tokens, or personal data in the repository.

## Checks

Use focused tests during editing. For code review, PR, merge and release
preparation, run the full check on the candidate. Reuse results for unchanged
code, tests, tooling and environment. For documentation-only changes, check
formatting and links.

Run the checked-in validation entrypoint from the candidate worktree root.

```powershell
powershell -ExecutionPolicy Bypass -File tools\check_project.ps1 -Profile full
```

In the shared workspace, pass the absolute candidate worktree to the workspace
validation adapter. Its full profile prepares the isolated ComfyUI environment
and invokes this project check.

Use `-Profile quick` for Python compile, static, frontend and diff checks. The `full`
profile additionally runs the complete Python suite. Pass
`-Python <path-to-python>` when the ComfyUI environment is not the default
`python` command.

The checked-in Python suite is based on `unittest`. Do not substitute
`python -m pytest tests -q`: with this custom-node package layout, pytest tries
to import the repository-root `__init__.py` as a top-level module and fails
before test bodies run. Supporting pytest would require a separate package and
runner design change.

Verify host-visible changes in an isolated ComfyUI instance. Record the tested
ComfyUI, frontend and relevant optional pack versions, results and untested
cases. For affected UI behavior, use the [two-canvas matrix](docs/development/browser-smoke-matrix.md).

### Reviewing Python backend changes

Compare the working tree with the versioned [backend inventory](tests/fixtures/python_backend_baseline.json)
before updating it. Run the following command from the repository root.

```powershell
python tools/analyze_python_backend.py --review-against tests/fixtures/python_backend_baseline.json
```

The read-only summary lists added, modified and deleted modules and changes
to `.comfyignore` by fingerprint. The structural diff omits source positions,
line counts and fingerprints. If the fixture was already regenerated, pass a
copy of the base revision's inventory with the same schema instead.

Read the source diff even when the structural diff is empty. Changing the
class behind an existing node ID can change only a fingerprint. The full
inventory comparison and [public node contract tests](tests/test_node_contracts.py)
remain required. Regenerate the inventory only after reviewing the changes.

```powershell
python tools/analyze_python_backend.py --output tests/fixtures/python_backend_baseline.json
git diff -- tests/fixtures/python_backend_baseline.json
```

## GitHub Release

For an authorized stable release, verify the candidate checks, package contents
and installation in the isolated instance. Match the release tree to the
reviewed candidate. Confirm the annotated `v<version>` tag resolves to the
intended release commit on `main` before publishing.

Attach a manual-install ZIP rooted at `ComfyUI-EasyUseAnima/` and provide
its SHA256. Check that `__init__.py` sits directly inside that directory.
Explain how to download and extract the ZIP into `ComfyUI/custom_nodes/`,
verify the resulting path, restart ComfyUI and hard-refresh the browser.
Keep Registry-only tasks scoped to the requested Registry action.

## Comfy Registry Release Procedure

Preparation does not authorize publishing. Before any publish, check the live
Registry for the intended publisher, node and version. If it exists, inspect
its status and metadata instead of resubmitting it.

### 1. Prepare Metadata

- Confirm the following fields in `pyproject.toml`.
  - `[project].name = "comfyui-easyuse-anima"`
  - `[project].version` matching the exact requested release.
  - `[project].description` matches the intended Comfy Registry summary.
  - `[project.urls].Repository = "https://github.com/n0va39/ComfyUI-EasyUseAnima"`
  - `[tool.comfy].PublisherId = "n0va39"`
  - `[tool.comfy].DisplayName = "ComfyUI EasyUse Anima"`
- Check [Registry metadata](.github/registry/metadata.json) against the
  package, including `node.description`, the version and its `changelog_file`.
  After changing the version, check the [current workflow templates](docs/development/patch-checklist.ko.md#예제-버전-패키지).
  Confirm the [changelog extractor](.github/scripts/extract_release_changelog.py)
  produces the intended plain text for that version.
- Keep the top summary in `README.md`, `README.en.md`, and `README.ko.md`
  aligned with `[project].description`.
- Keep the GitHub repository description aligned with `[project].description`
  before publishing, because external listing pages may display either source.
- Keep `LICENSE`, `README.md`, `README.en.md`, and `README.ko.md` current.
- Keep `.comfyignore` committed so Registry archives exclude development-only files consistently.

### 2. Validate the Candidate

Confirm [project checks](#checks) and the [Registry scanner checklist](docs/development/registry-scanner-safety.md).
Use the CLI version pinned in the [publish workflow](.github/workflows/publish_action.yml)
for `comfy node validate` and `comfy node pack`. Inspect the archive for
required runtime files, local imports, licenses and unintended private files.
Reuse valid package and installation evidence from the same candidate.

### 3. Publish or Sync Metadata

Confirm the released `main` commit and matching annotated `vX.Y.Z` tag on the
remote. Dispatch the publish workflow from the verified release ref with
`mode=publish` and the exact numeric version. **The `dry_run` switch only
applies to metadata. Publish mode always submits a version.**

For metadata changes, run the [metadata workflow](.github/workflows/registry_metadata.yml)
with `dry_run=true` and review the affected versions. Apply an authorized
diff with `dry_run=false`, then verify that another preview shows no changes.
The repository secret `REGISTRY_ACCESS_TOKEN` is required only for writes.

### 4. Verify the Result

Check workflow completion and read back the live Registry API. Confirm the
node and publisher, requested version, changelog and download URL. Record
node deprecation, version status and reason, approval and extraction separately
where available. A successful upload can still await review. Compare the public
archive only if a discrepancy invalidates the pre-publish package evidence.

Compare the [node's default version](https://api.comfy.org/nodes/comfyui-easyuse-anima)
with the intended stable release. When checking Manager installation, record
the version actually selected and distinguish default selection from an
explicit version request. If they differ, link the stable GitHub ZIP while
tracking the mismatch. Deprecation alone does not guarantee a new default.

### Workflow Security

Preserve these release-control security invariants when updating either
workflow:

- `workflow_dispatch` is the only trigger. Never add an automatic publish
  trigger as part of routine dependency maintenance.
- Pin every third-party action to a reviewed full commit SHA and keep its
  human-readable release version in a comment. The selected action releases
  must use a currently supported GitHub Actions runtime.
- Set workflow permissions explicitly to read-only, and disable persisted
  checkout credentials.
- Pin the `comfy-cli` version used for validation and publishing so both steps
  execute the same reviewed release.
- Pass free-form dispatch inputs through step environment variables. Never
  interpolate them directly into a `run` script.
- Do not expose `REGISTRY_ACCESS_TOKEN` to metadata dry-runs. Only the publish
  step and an explicitly selected metadata-apply step may receive the secret.
- Keep setup/download caching disabled in the publish control plane unless a
  separately reviewed change establishes an equivalent cache-poisoning
  boundary.
