# GitHub Actions pin policy

This project treats every external GitHub Action as an immutable execution input under
DR-PB-10. Workflow `uses:` entries must name a full 40-character commit SHA; a trailing
release comment keeps the reviewed human-readable version visible. Moving major tags such
as `@v5`, branches, and unqualified tags are not accepted.

## Current reviewed pins

All eight external Actions across `.github/workflows/ci.yml`, `.github/workflows/perf.yml`,
`.github/workflows/pin-drift.yml`, and `.github/workflows/dependency-audit.yml` were
refreshed and live-verified against their official `actions/*` release commits on
2026-12-26 (PB-MAINT-01 / PB-5(a); previously reviewed 2026-08-01, 2026-09-01, and
2026-11-09):

| Action | Release | Full commit SHA | Review note |
|---|---|---|---|
| `actions/checkout` | [`v7.0.1`](https://github.com/actions/checkout/releases/tag/v7.0.1) | `3d3c42e5aac5ba805825da76410c181273ba90b1` | Node 24 native runtime; refreshed 2026-12-26 (`v5.1.0 -> v7.0.1`). Every read-only checkout (`ci.yml`, `perf.yml` `perf-smoke`, `pin-drift.yml`, `dependency-audit.yml`) explicitly sets `persist-credentials: false`. |
| `actions/setup-node` | [`v7.2.0`](https://github.com/actions/setup-node/releases/tag/v7.2.0) | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` | Node 24 native runtime; refreshed 2026-12-26 (`v5.0.0 -> v7.2.0`). Explicit `node-version: 24` and npm cache configuration retained where `npm ci` runs. |
| `actions/setup-java` | [`v6.3.0`](https://github.com/actions/setup-java/releases/tag/v6.3.0) | `d1374f8ac74474200d16ef8ecee22c7ae7a51880` | Node 24 native runtime (`runs.using: node24`); refreshed 2026-12-26 (`v6.0.0 -> v6.3.0`). Uses `distribution: temurin` / `java-version: 21`. |
| `actions/upload-artifact` | [`v7.0.2`](https://github.com/actions/upload-artifact/releases/tag/v7.0.2) | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` | Node 24 native runtime (`runs.using: node24`); refreshed 2026-12-26 (`v7.0.1 -> v7.0.2`). Used across `ci.yml`, `perf.yml`, `pin-drift.yml`, and `dependency-audit.yml` (7-day retention). |
| `actions/download-artifact` | [`v8.0.2`](https://github.com/actions/download-artifact/releases/tag/v8.0.2) | `9000827ccba6bdab643e8b6fd33ac0654aef8333` | Node 24 native runtime (`runs.using: node24`), re-verified latest 2026-12-26. Downloads `perf-summary` in the isolated `publish` job under `permissions: contents: write` without running third-party code. |
| `actions/upload-pages-artifact` | [`v5.0.1`](https://github.com/actions/upload-pages-artifact/releases/tag/v5.0.1) | `184611a949513b20f61dfa428290541c8711cfdf` | Node 24 composite release; refreshed 2026-12-26 (`v5.0.0 -> v5.0.1`). Archives only checked `target/pages/`. |
| `actions/configure-pages` | [`v6.0.0`](https://github.com/actions/configure-pages/releases/tag/v6.0.0) | `45bfe0192ca1faeb007ade9deae92b16b8254a0d` | Node 24 native runtime, re-verified latest 2026-12-26. Reads Pages metadata in `deploy-pages` with no PAT or repository secret. |
| `actions/deploy-pages` | [`v5.0.1`](https://github.com/actions/deploy-pages/releases/tag/v5.0.1) | `368f82528645a54fb793d4d04e342629a3f51346` | Node 24 native runtime; refreshed 2026-12-26 (`v5.0.0 -> v5.0.1`). Deploys the named Pages artefact through GitHub's OIDC-backed Pages API. |

The workflow-level default and verification jobs grant only `contents: read`. Under TRIAGE-15
and PB-MAINT-01 (`R-01`), `ci.yml` runs a fast `static` gate (`npm ci`, tag lint, Kanban
drift-gate, four TypeScript compilation targets, unit tests, `check:style-06`, and fast
non-blocking dependency audit) with branch-conditional top-level concurrency
(`cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}`) so superseded PR runs cancel
immediately while `main` verification and `deploy-pages` (`cancel-in-progress: false`) never
abort mid-deployment; the heavy SUT boot gate declares `needs: static`. The dependent
`deploy-pages` job alone adds `pages: write` and `id-token: write`; pull requests never reach
that job and cannot upload a Pages artefact. Under `XPS-01` D6 (PB-MAINT-01),
`.github/workflows/dependency-audit.yml` runs weekly (Mondays `06:00 UTC`), on dispatch, and
on dependency-touching PRs under `contents: read` with `persist-credentials: false` and
`cancel-in-progress: false`, failing closed via `npm run audit:ci` and uploading 7-day JSON
evidence. In `perf.yml` (TRIAGE-08, hardened in PB-MAINT-01), `perf-smoke` runs under
`contents: read` with `persist-credentials: false`, and only the dependent `publish` job
receives `contents: write` on `main` success, verifying `--expected-ref "${{ github.sha }}"`
without executing third-party code. In `pin-drift.yml`, checkout disables credential
persistence (`persist-credentials: false`) while the issue step uses `GH_TOKEN` explicitly
under `issues: write`. A future action that requires another token permission must justify
the narrowest additional permission in the same PR. Write access must never be added merely
to silence an action failure.

## Review and refresh procedure

Action refreshes are deliberate reviewed changes, not drive-by tag updates:

1. Inventory every external action with `rg -n "uses:" .github/workflows` and confirm no
   workflow is missed.
2. Select a stable release from the action's official `actions/*` repository. Read its
   release notes and the source diff from the currently pinned release; record any runtime,
   permission, input, output, or runner compatibility change in the PR.
3. Resolve the release tag to the commit GitHub will execute, for example:

   ```powershell
   gh api repos/actions/checkout/commits/v7.0.1 --jq '.sha'
   ```

   The result must be a 40-character commit SHA. Put that SHA after `@` and retain the
   exact release as a trailing comment, for example `# v7.0.1`.
4. Re-review the workflow's top-level and job-level `permissions`. Keep
   `contents: read` unless the updated action demonstrably needs a narrowly documented
   addition.
5. Validate YAML parsing, search again for mutable `uses:` references, run the complete
   five-command project contract from `docs/project-contract.md`, and require the PR CI
   gate to pass.
6. Record the old/new release and SHA, review findings, validation evidence, and any
   remaining runtime annotation in the PR and immutable implementation log.

Scheduled pin automation remains outside the approved cycle. It may propose a future
version, but it must not bypass release review, full-gate validation, or owner merge.
