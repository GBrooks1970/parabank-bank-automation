# Walkthrough — PB-MAINT-01: XPS-01 Tranche 3 remediation, toolchain alignment, fail-closed gates and oracle hardening

## Executive Summary

Executed owner-approved child implementation plan [`PB-MAINT-01 v1`](../implementation-plans/2026-12-23_pb-maint-01-xps-01-tranche-3-remediation.md) (`PB-1(a)`–`PB-6(a)`, approved `2026-12-23` by Gary Brooks) under portfolio umbrella plan `XPS-01` (Decisions D1, D2, D4, D6) on branch `maint/pb-maint-01-xps-01-tranche-3-remediation` cut from freshly synced `main@88152e0` (reconciling cleanly with concurrent `PB-STYLE-04` PRs `#98`–`#100`).

All six planned commits landed cleanly:
- **Zero live npm vulnerabilities** (`0` prod / `0` full across `203` audited packages, down from `14`: `4` HIGH, `10` MODERATE), resolving `PBR-09`.
- **Weekly fail-closed dependency-audit workflow** (`.github/workflows/dependency-audit.yml`) and zero-dependency `scripts/check-dependency-audit.mjs` (`npm run audit:ci`).
- **Branch-conditional `ci.yml` concurrency** (`R-01`), `persist-credentials: false` on every read-only checkout, all **8 external GitHub Actions refreshed** to live-verified 2026-12-26 Node 24 SHAs (`PB-5(a)`), and **`K6Runner` (`grafana/k6:2.4.0`) promoted** into `config/container-image-pins.psd1` (`PB-3(a)`).
- **Potential Next Steps 6 and 7 (`P-15` batch 2) delivered**, expanding `npm run test:unit` from `120` to **`143/143`** passing tests with automated failing negative controls across all 11 planned targets.
- **`test-style-03` overdraft oracle fixed** (`TheBalanceOf < 0`), API `/login/<user>/<pass>` credential leaks eliminated from Serenity artefacts (enforced by `check-style-03-report.ts`), hooks cleanly split (`features/api/support/api.hooks.ts`), and loopback-only `global-teardown.ts` added to styles `02` and `03`.
- **Documentation & Kanban reconciled:** `docs/backlog.md` v59, `parabank-bank-automation_implementation-kanban_v1.html` (`12 ticket(s), 9 Done / 3 Parked`), `README.md`, `docs/design-document.md` v1.14, `docs/qa-strategy.md`, `docs/decision-register.md`, `docs/github-actions-pin-policy.md`, `docs/container-image-pin-policy.md`, `docs/dependency-audit-policy.md`, and `docs/public-evidence.md`.

## 1. Ordered Commit Breakdown

1. **`f168dae`** — `docs(plan): record owner approval of PB-MAINT-01 v1 (XPS-01 Tranche 3)` (approval record + `_index.md` alone).
2. **`ea48052`** — `build(deps): align Cucumber 13.3/Serenity 3.50/Playwright 1.66 and add fail-closed audit:ci gate` (isolated `package.json` / `package-lock.json` upgrade, `portfolio-kanban-generator@1.2.1` in `devDependencies`, `docs/dependency-audit-policy.md`, `scripts/check-dependency-audit.mjs`, `tests/unit/dependency-audit.test.ts`).
3. **`5d274b5`** — `fix(gates): harden verdict scripts, perf promotion boundary and P-15 negative controls` (`check-tags.ts`, `perf/src/summary-helpers.ts`, `perf/src/parabank-load.ts`, `promote-perf-snapshot.mjs`, `pages-evidence.ts`, `smoke-safety.mjs`, `build-sut.ps1`, and P-15 batch 2 subprocess/boundary negative tests).
4. **`61619d5`** — `fix(screenplay): harden style-03 overdraft oracle, mask API login, split hooks and polish runtime hygiene` (`test-style-03` overdraft + credential masking + cached ledger entry, `report-integrity.ts` leak scanner, `check-style-03-report.ts`, `features/api/support/api.hooks.ts`, `global-teardown.ts` for styles `02`/`03`, UI Screenplay polish, `gate.ps1` scheme check, AJV `Map` cache, `report.mjs` comment fix).
5. **`6225e67`** — `ci(hardening): add weekly dependency-audit workflow, fix ci concurrency, refresh Action SHAs and unify K6Runner pin` (`.github/workflows/dependency-audit.yml`, `ci.yml`, `perf.yml`, `pin-drift.yml`, `config/container-image-pins.psd1`, `run-perf.mjs`, `build-sut.ps1`, `ci-workflow-integrity.ts`, pin policies and tests).
6. **Commit 6 (this commit)** — Documentation, `docs/backlog.md` v59, Kanban sync (`9 Done / 3 Parked`), immutable implementation log and walkthrough.

## 2. Local Verification Evidence (Docker-Free Gates)

| Gate | Status | Observed Result |
|---|---|---|
| `npm ci` + `npm ls --all` | PASS | 203 audited packages, exit `0`, zero peer conflicts |
| `npm audit --package-lock-only --omit=dev` | PASS | `found 0 vulnerabilities` |
| `npm audit --package-lock-only` | PASS | `found 0 vulnerabilities` (down from 14: 4 HIGH, 10 MODERATE) |
| `npm run audit:ci` | PASS | `prod: 0 (0C/0H/0M/0L), full: 0 (0C/0H/0M/0L)` |
| `npm run typecheck` + `typecheck:style-02` + `typecheck:style-03` + `perf:typecheck` + `perf:build` | PASS | All 4 TS targets exit `0`; `perf/dist/parabank-load.js` 8.9 kB |
| `npm run lint:tags` + `npm run check:style-06` | PASS | Both exit `0` |
| `npm run kanban:sync` + `npm run lint:kanban` | PASS | `12 ticket(s), 9 Done / 3 Parked` (`PBR-09: Parked -> Done`) |
| `npm run test:unit` | PASS | `143/143` passed, `0` failed, `0` skipped |
| `npx cucumber-js --profile api --dry-run` / `ui --dry-run` | PASS | `14` API scenarios / `8` UI scenarios, `0` undefined steps |
| `playwright test --list` (`test-style-02`, `test-style-03`) | PASS | `12` tests in 2 files each |

### Mandatory Negative Controls Proven (11/11)

1. **`ci.yml` & `ci-workflow-integrity.ts` (`R-01`):** Rejects unconditional `true`/`false` top-level `cancel-in-progress`, missing `deploy-pages` `cancel-in-progress: false`, missing `persist-credentials: false`, missing `timeout-minutes`, and unpinned `@v7` action refs.
2. **`scripts/check-dependency-audit.mjs` (`XPS-01` D6):** Fails closed on empty stdout, HTML payload, `{}` missing `metadata.vulnerabilities`, npm `error` payload, `prod` moderate `1`, `full` high `1` or unexempted moderate `1`, and expired waivers.
3. **`scripts/check-tags.ts` (`R-02`):** Subprocess exits `1` on missing `features/ui`, empty `features/ui`, and `ENOTDIR` (regular file at `features/ui`).
4. **`scripts/check-report.ts` (Next Step 6):** Subprocess exits `1` on empty `target/site/serenity`, zero UI features, missing `index.html` (`CI=true`), and `<1024`-byte `index.html` (`CI=true`).
5. **`scripts/check-style-03-report.ts` (Next Step 6, `R-03`):** Subprocess exits `1` on empty artefact dir, missing / `<1024`-byte `index.html` (`CI=true`), and plaintext or base64-encoded `/parabank/services/bank/login/john/demo`.
6. **`scripts/prepare-pages-report.ts` & `check-pages-report.ts` (Next Step 6, `R-04`):** Subprocess exits `1` on missing/short/non-hex `--source-ref`, invalid Serenity JSON, malformed `evidence.json`, `7` instead of `8` UI scenarios, and `href="javascript:alert(1)"` in `perf/index.html` or root `index.html`.
7. **`perf/src/parabank-load.ts` / `summary-helpers.ts` (`R-04`):** Rejects `javascript:alert(1)`, `http://example.com/run`, and quote-breakout URLs; escapes `"` and `'` to `&quot;` and `&#39;`.
8. **`scripts/promote-perf-snapshot.mjs` & `perf-run-lifecycle.ts` (`R-04`, Next Step 6):** Rejects non-hex `sourceRef`, unparseable `generatedAt`, `--expected-ref` mismatch, `failure-metadata.json`, non-`success`/malformed `run-metadata.json`, missing summary, malformed JSON, and missing HTML without modifying target dir.
9. **`scripts/smoke-safety.mjs` (`R-07`, Next Step 6):** Subprocess against local `node:http` stub exits non-zero on HTTP `500`, empty `[]` accounts, stalled response body aborting within NFR-6 deadline, and non-loopback `PARABANK_URL`.
10. **`scripts/run-unit-tests.mjs`, `scripts/build-sut.ps1`, `backlog-integrity.ts` (Next Step 7):** Empty `tests/unit/` exits `1`; real `pwsh ./scripts/build-sut.ps1` fails fast on mismatched `-UpstreamCommit`, missing `-ImagePinsPath`, and malformed digest; `parseCurrentVersionEntry("")` and headerless backlogs throw.
11. **`test-style-03` overdraft oracle (`R-03`):** `TheBalanceOf < 0` rejects `$0.00` and `$10.00` post-transfer balances and passes on `-$1000.00`.

## 3. Operational State & Next Actions

- **Dockerised SUT & E2E verification:** Docker Desktop is stopped locally on Windows; full Dockerised ParaBank build, `gate.ps1`, `npm run verify`, `test-style-02`, `test-style-03` (+ `check:style-03-report` credential-leak scan), `test-style-06`, `prepare:pages`/`check:pages`, and `dependency-audit.yml` are proven in hosted GitHub Actions PR CI before requesting owner merge.
- **Merge authority:** Owner **Gary Brooks** retains sole merge authority; the PR stays unmerged awaiting review.
- **Post-merge:** Verify exact-head `main` `ci` + live Pages HTTP `200`, dispatch `pin-drift.yml` and `perf.yml` against unified `K6Runner`, and coordinate paired handover `v9`, `portfolio-prompts/registry.yml`, and `XPS-01` Outcome in separate support-repository PRs.
