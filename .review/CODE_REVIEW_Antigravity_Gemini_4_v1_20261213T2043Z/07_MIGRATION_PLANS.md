# Migration Plans

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2043Z.md) | [Next: Annex ->](ANNEX/DEPENDENCY_SECURITY_LICENCE_AND_METRICS.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T20:43Z
**Baseline Commit:** `49f03aedabac3a9b9d4e317a9ea3c06ea70520e9` (`main`)

*Single-repository customisation: each plan targets concrete consolidation and hardening steps within `parabank-bank-automation` rather than multi-repo migration.*

---

## Plan 1: Single Source of Truth for Features, Verification Gates, and Style Parity

- **Preserve the canonical Gherkin store while separating profile-specific hooks:** Keep `features/api/` and `features/ui/` as the single specification store for `FR-A1`..`A5` and `FR-B1`..`B4`, and split `SpecConformance.fromLiveSpec` plus `Actor('Tess')` setup out of shared [hooks.ts](features/support/hooks.ts) into `features/api/support/api.hooks.ts` so the UI lane loads only reset/timeout and Serenity hooks (R-08).
- **Eliminate the legacy missing-UI-lane tag-lint bypass:** Delete `if (!laneExists && lane === 'features/ui') continue;` from [cucumber-tags.ts](src/quality/cucumber-tags.ts) (line 74) and fail fast on unreadable lane directories in [check-tags.ts](scripts/check-tags.ts) (lines 11-15), adding a unit test asserting zero UI documents fail `evaluateTagPolicy` (R-02).
- **Close style-03 parity and credential-masking drift:** Fix `test-style-03`'s overdraft oracle at [fund-transfer-api.spec.ts](test-style-03/tests/fund-transfer-api.spec.ts) (line 160) to assert `TheBalanceOf(idOf('checking')) < 0` (matching `test-style-02:133`), mask the login password segment in [tasks.ts](test-style-03/tests/screenplay/api/tasks.ts) (line 21), and cache the single fetched ledger entry in `theNotes()` (R-03).
- **Add script-level bad-input negative tests for all verdict gates:** Add fast subprocess tests under `tests/unit/` feeding empty, missing, and malformed inputs to `check-tags.ts`, `check-report.ts`, `check-style-03-report.ts`, `check-pages-report.ts`, `prepare-pages-report.ts`, `run-unit-tests.mjs`, and `build-sut.ps1`, replacing the inline TypeScript copy in [reproducibility-gaps.test.ts](tests/unit/reproducibility-gaps.test.ts) (lines 96-111) (R-02).
- **Bound `smoke-safety.mjs` response body reads and reject empty snapshots:** Move `res.json()` inside the `withRequestDeadline` callback in [smoke-safety.mjs](scripts/smoke-safety.mjs) (lines 31-37) and assert `accounts.length > 0` before snapshotting (R-07).
- **Reconcile documentation to a single consistent truth:** Update [docs/backlog.md](docs/backlog.md) (lines 128-134, 874-889, 1030-1031, 1058), [README.md](README.md) (status banner and Documentation map), [docs/design-document.md](docs/design-document.md) (header `v1.13`, Section 1, Section 5.1), and [docs/qa-strategy.md](docs/qa-strategy.md) (line 35) in one reviewed PR so no doc contradicts `docs/backlog.md` or live code (R-05).

## Plan 2: Docker Compose and Container Pinning for Local Development

- **Retain the proven single-container build/boot/seed contract (DR-PB-01..06, DR-PB-10..11):** Keep `scripts/build-sut.ps1` -> `docker compose up -d` -> `scripts/gate.ps1` -> `npm run verify` -> `docker compose down` as the canonical local workflow, with `target-app/` gitignored and Tomcat 8080 -> host 8090 as the sole mapped port.
- **Unify `grafana/k6` under `config/container-image-pins.psd1` (subject to owner decision Q-02):** Promote `K6Runner` into [container-image-pins.psd1](config/container-image-pins.psd1) with an exact readable tag (`grafana/k6:<version>`) and multi-platform digest, so [build-sut.ps1](scripts/build-sut.ps1) `-ValidateImagePinsOnly` and `.github/workflows/pin-drift.yml` monitor all three container images rather than only two, eliminating duplication between `perf.yml:29` and `run-perf.mjs:16` (R-04).
- **Harden `build-sut.ps1` real-script validation without requiring Docker:** Exercise `pwsh ./scripts/build-sut.ps1 -UpstreamCommit 1234567890abcdef1234567890abcdef12345678` in a unit test to prove the real PowerShell script rejects compose tag drift before touching Git or Docker (R-02), and wrap `ConvertFrom-Json` at [build-sut.ps1](scripts/build-sut.ps1) (line 104) in `try/catch` for malformed CLI output resilience.
- **Standardise loopback URL guards across scripts and styles:** Add `http:`/`https:` scheme checks to [gate.ps1](scripts/gate.ps1) (lines 28-32) and both style `playwright.config.ts` files (`test-style-02:20`, `test-style-03:26`) so all four guards enforce the exact same contract as [target-guard.ts](src/quality/target-guard.ts) (R-09).
- **Add optional local teardown hygiene for additional test styles:** Add a loopback-only `globalTeardown` (or order the overdraft test last) in `test-style-02/` and `test-style-03/` so local runs leave the pinned ParaBank container in seeded state rather than with an overdrawn checking account (R-08).
- **Evaluate optional Compose healthcheck and CI Maven caching when needed (Backlog Potential Next Steps 1-2):** Keep both unscheduled while the project rests; if CI runtime becomes a priority, add an `UpstreamCommit`-keyed `.m2` cache (or pre-baked digest-pinned GHCR SUT image) without weakening DR-PB-02/DR-PB-10 reproducibility.

## Plan 3: GitHub Actions / CI-CD Hardening Plan and Current Status

- **Current status (verified read-only via `gh run list` on 2026-12-13):** All three workflows are green on `main` -- `ci` (`49120030395`, 3m38s, `80b6264`), `perf` (`49143246136`, 2m29s, 2026-12-13T17:53Z), and `pin-drift` (`47895805998`, 21s, 2026-12-07). All 8 external actions across all 3 workflows are 40-character SHA-pinned on Node 24 runtimes with `contents: read` baseline permissions.
- **Fix `ci.yml` top-level concurrency to protect `main` and `deploy-pages` (R-01):** Change [.github/workflows/ci.yml](.github/workflows/ci.yml) (line 16) to `cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}` so PR commits cancel superseded runs while `main` pushes queue cleanly and never cancel an active `deploy-pages` job mid-flight.
- **Harden `ci-workflow-integrity.ts` against brittle YAML regex assumptions (R-01, R-09):** Anchor concurrency checks to the top-level YAML block, assert branch-conditional `cancel-in-progress` plus `deploy-pages` `cancel-in-progress: false`, remove unused `USES_REGEX` (line 26), and avoid assuming fixed job ordering when slicing job blocks.
- **Harden the `perf.yml` `publish` trust boundary (R-04):** Pass `--expected-ref "${{ github.sha }}"` to `scripts/promote-perf-snapshot.mjs` in [.github/workflows/perf.yml](.github/workflows/perf.yml) (line 104), and validate SHA format, parseable ISO `generatedAt`, absence of `failure-metadata.json`, `run-metadata.json` `status === 'success'`, and escaped/scheme-checked `RUN_URL` in [parabank-load.ts](perf/src/parabank-load.ts).
- **Avoid redundant static work inside `sut-boot-gate` (optional optimisation):** Because `sut-boot-gate` now declares `needs: static`, `npm run typecheck:style-02` and `npm run typecheck:style-03` run twice (once in `static` lines 42-43, again in `sut-boot-gate` lines 96, 112); keeping `npm run verify` intact preserves the single-command contract, while dropping duplicate style typechecks in `sut-boot-gate` trims minor duplication without losing coverage.
- **Keep dependency audit signal clear without false red gates (R-06):** Retain non-blocking `npm audit --audit-level=high --omit=optional` in `ci.yml:51` (currently 0 high/critical, exit 0) while tracking the 2 moderate `glob`/`minimatch` dev-toolchain advisories accurately in PBR-09 until an upstream `@cucumber/cucumber` upgrade or deliberate in-range lock refresh is approved.

---

[<- Previous: Architecture Assessment](06_ARCHITECTURE_ASSESSMENT.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2043Z.md) | [Next: Annex ->](ANNEX/DEPENDENCY_SECURITY_LICENCE_AND_METRICS.md)
