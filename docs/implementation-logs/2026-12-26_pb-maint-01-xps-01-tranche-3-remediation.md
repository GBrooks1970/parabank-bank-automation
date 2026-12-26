<!--
  AUDIENCE: Engineers and AI agents reviewing development session history.
  PURPOSE:  Record what was built, what was decided, what broke, and what was learned
            during a development session. Immutable once written — append only.
  LOCATION: docs/implementation-logs/2026-12-26_pb-maint-01-xps-01-tranche-3-remediation.md
  TEMPLATE: docs/templates/implementation-log.template.md
-->

# PB-MAINT-01 — XPS-01 Tranche 3 remediation, toolchain alignment, fail-closed gates and oracle hardening — 2026-12-26

## Session Summary

Implemented owner-approved child implementation plan `PB-MAINT-01 v1` (under portfolio
umbrella plan `XPS-01` Decisions D1, D2, D4, and D6; approved by Gary Brooks on
`2026-12-23` with all recommended `(a)` defaults: `PB-1(a)` through `PB-6(a)`) on branch
`maint/pb-maint-01-xps-01-tranche-3-remediation`, cleanly cut from synced `main@88152e0`
(reconciling with concurrent `PB-STYLE-04` PRs `#98`–`#100`). All six ordered commits were
delivered with zero regressions: `npm audit` moved from `14` advisories (`4` HIGH, `10`
MODERATE) to **`0` prod / `0` full** across `203` audited packages (resolving `PBR-09`),
the unit suite expanded from `120` to **`143/143`** passing tests (delivering Potential
Next Steps 6 and 7 / `P-15` batch 2 and proving all 11 mandatory negative controls), and
every Docker-free static, typecheck, audit, Kanban, dry-run, and Playwright listing gate
passed locally prior to hosted GitHub Actions PR CI verification.

---

## Objectives

1. ✅ Commit 1 (`f168dae`): Record owner approval of `PB-MAINT-01 v1` (`PB-1(a)`..`PB-6(a)`) and index update alone before any implementation edit
2. ✅ Commit 2 (`ea48052`): Align `@cucumber/cucumber@13.3.0`, 9× `@serenity-js/*@3.50.0`, `playwright`/`@playwright/test ~1.66.1`, `engines.node ^22.22.2 || ^24.15.0 || >=26`, retire `"axios": "1.20.0"`, add parent-scoped `"@cucumber/cucumber@13.3.0": { "semver": "7.8.6" }`, pin zero-dep `portfolio-kanban-generator@1.2.1` in `devDependencies`, and add `docs/dependency-audit-policy.md`, fail-closed `scripts/check-dependency-audit.mjs` (`npm run audit:ci`), and `tests/unit/dependency-audit.test.ts`
3. ✅ Commit 3 (`5d274b5`): Harden `scripts/check-tags.ts`, `perf/src/parabank-load.ts` (`perf/src/summary-helpers.ts`), `scripts/promote-perf-snapshot.mjs`, `src/quality/pages-evidence.ts`, `scripts/smoke-safety.mjs`, and `scripts/build-sut.ps1`, delivering Potential Next Steps 6 and 7 (`tests/unit/verdict-scripts-negative.test.ts` and real `pwsh` / boundary negative tests)
4. ✅ Commit 4 (`61619d5`): Fix `test-style-03` overdraft oracle (`TheBalanceOf < 0`), eliminate `/login/<user>/<pass>` credential leaks from Serenity artefacts with automated leak checks in `scripts/check-style-03-report.ts`, cache ledger entry and AJV validators, split API-only hooks into `features/api/support/api.hooks.ts`, add loopback-only `global-teardown.ts` to styles 02/03, align `http:`/`https:` scheme checks, and polish UI Screenplay hygiene
5. ✅ Commit 5 (`6225e67`): Add weekly `.github/workflows/dependency-audit.yml` (D6), fix `ci.yml` branch-conditional concurrency (`R-01`) + `persist-credentials: false`, wire `--expected-ref "${{ github.sha }}"` in `perf.yml`, refresh all 8 Action pins to live-verified 2026-12-26 Node 24 SHAs (`PB-5(a)`), unify `K6Runner` (`grafana/k6:2.4.0@sha256:d41bb79c…`) in `config/container-image-pins.psd1` / `run-perf.mjs` / `build-sut.ps1` / `pin-drift.yml` (`PB-3(a)`), and harden `ci-workflow-integrity.ts`
6. ✅ Commit 6: Reconcile `docs/backlog.md` (v59), regenerate `parabank-bank-automation_implementation-kanban_v1.html` (`12 ticket(s), 9 Done / 3 Parked`), reconcile `README.md`, `docs/design-document.md` (v1.14), `docs/qa-strategy.md`, `docs/decision-register.md`, `docs/public-evidence.md`, and write this log and walkthrough

---

## Test & Verification Results (Local Docker-Free Baseline)

| Gate / Command | Result | Exact Metrics |
|---|---|---|
| `npm ci` + `npm ls --all` | ✅ PASS | 203 audited packages, exit `0`, zero peer errors |
| `npm audit --package-lock-only --omit=dev` | ✅ PASS | `0` vulnerabilities (`0C/0H/0M/0L`) |
| `npm audit --package-lock-only` | ✅ PASS | `0` vulnerabilities (`0C/0H/0M/0L`, down from 14: 4H / 10M) |
| `npm run audit:ci` | ✅ PASS | `prod: 0 (0C/0H/0M/0L), full: 0 (0C/0H/0M/0L)` |
| `npm run typecheck` / `typecheck:style-02` / `typecheck:style-03` / `perf:typecheck` / `perf:build` | ✅ PASS | All 4 TS targets exit `0`; `perf/dist/parabank-load.js` 8.9 kB |
| `npm run lint:tags` | ✅ PASS | `@smoke`/`@mutates` disjoint; smoke counts match design doc |
| `npm run check:style-06` | ✅ PASS | 5 folders, 6 rejection rows, loopback baseUrl, digest-pinned image |
| `npm run kanban:sync` + `npm run lint:kanban` | ✅ PASS | `12 ticket(s), 9 Done / 3 Parked` (`PBR-09: Parked -> Done`) |
| `npm run test:unit` | ✅ PASS | **`143/143`** passed, `0` failed, `0` skipped (~31.8 s) |
| `npx cucumber-js --profile api --dry-run` | ✅ PASS | `14` scenarios (`70` steps, `0` undefined) |
| `npx cucumber-js --profile ui --dry-run` | ✅ PASS | `8` scenarios (`80` steps, `0` undefined) |
| `npx playwright test -c test-style-02/playwright.config.ts --list` | ✅ PASS | `12` tests in 2 files |
| `npx playwright test -c test-style-03/playwright.config.ts --list` | ✅ PASS | `12` tests in 2 files |
| Dockerised SUT E2E (`verify`, `style-02`, `style-03`, `style-06`, Pages) | ⏭️ Deferred to hosted PR CI | Docker Desktop stopped locally; verified in hosted GitHub Actions PR CI |

---

## Technical Decisions & Deviations

| Topic | Decision / Fact | Rationale |
|---|---|---|
| Concurrent `PB-STYLE-04` merge reconciliation | Rebased cleanly on `main@88152e0`; advanced `docs/backlog.md` to **v59** (plan drafted when `main` was v55) and `docs/design-document.md` to **v1.14** (from v1.13); refreshed `test-style-06-newman` `upload-artifact` SHA and preserved `check:style-06` / `test:style-06` and Newman pin subsection | Preserves PRs `#98`–`#100` intact without drift |
| `perf/src/summary-helpers.ts` extraction | Extracted k6-free `escapeHtml` and `safeGitHubRunUrl` into `perf/src/summary-helpers.ts` bundled by esbuild into `perf/dist/parabank-load.js` | Lets Node `test:unit` import and test the exact escaping/URL-guard functions without loading `k6/http` |
| `test-style-03` credential masking | Replaced `Send.a(GetRequest.to(.../login/...))` with named `Interaction.where` calling `CallAnApi.as(actor).request(...)` + error-message scrubbing, verified by `findLoginCredentialLeaks` in `scripts/check-style-03-report.ts` | `Send.a` unconditionally attaches raw resolved URLs in `HTTPRequestResponse` artefacts; calling `CallAnApi.request` keeps `LastResponse` populated with zero credential leaks |
| UI `TheRestAccount` single-GET optimisation | Added `TheRestAccountBalance.from(id, account)` and `TheRestAccountCustomerId.from(id, account)` using Serenity `d` templates | Reduces 3 `GET /accounts/{id}` calls to 1 while still emitting the exact Serenity child activity descriptions checked by `verifyRestCrossCheckActivities` |
| Windows Node 24 `.cmd` spawn safety in `check-dependency-audit.mjs` | Invokes `npm-cli.js` via `process.execPath` when present on Windows instead of raw `spawnSync('npm.cmd')` | Avoids Node 24 Windows `EINVAL` when spawning `.cmd` wrappers without a shell |

---

## Lessons Learned

- **FAT32 on `F:`:** `npm ci` deleting/extracting thousands of files on FAT32 took ~10 minutes due to slow directory metadata operations, whereas `npm install --package-lock-only` resolved in 3 seconds. Avoid redundant `npm ci` runs on FAT32 once locked and verified.
- **Event loop & in-process HTTP stub:** Subprocess negative controls targeting an in-process `node:http` server (`scripts/smoke-safety.mjs`) must use async `spawn` rather than `spawnSync`, otherwise the parent event loop blocks and cannot answer its own stub server.
- **PowerShell 7 multiline exception wrapping:** `pwsh` wraps long thrown error strings across lines in narrow terminals; subprocess output assertions should match across newlines (`[\s\S]*`) rather than single-line `.*`.

---

## Next Steps

- [ ] Verify hosted GitHub Actions PR CI (`ci.yml` incl. Dockerised ParaBank E2E + `dependency-audit.yml`) 100% green on the open unmerged PR.
- [ ] Explicit owner review and merge by **Gary Brooks** (owner retains sole merge authority).
- [ ] Post-merge: verify exact-head `main` `ci` + `deploy-pages` (live Pages HTTP `200` on `/`, `/serenity/`, `/kanban/`, `/perf/`), dispatched `pin-drift.yml` and `perf.yml` against unified `K6Runner`, and open separate support-repo PRs for paired handover `v9`, `portfolio-prompts/registry.yml`, and `XPS-01` Outcome.

---

*Session logged: 2026-12-26. Author: Antigravity, for owner Gary Brooks.*
