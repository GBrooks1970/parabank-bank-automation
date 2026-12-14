# Cross-Project Analysis (Intra-Repository Cross-Cutting Analysis)

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2043Z.md) | [Next: Recommendations ->](05_RECOMMENDATIONS.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T20:43Z
**Baseline Commit:** `49f03aedabac3a9b9d4e317a9ea3c06ea70520e9` (`main`)

*Single-repository customisation: because `parabank-bank-automation` is a single-project repository, this section analyses cross-cutting consistency across its internal surfaces: main API lane (`features/api/`), main UI lane (`features/ui/`), `test-style-02/`, `test-style-03/`, k6 performance lane (`perf/`), verification scripts (`scripts/`), CI workflows (`.github/workflows/`), and documentation (`docs/`, `README.md`).*

---

## 1. Tool-Agnostic Tests

- **Deliberate multi-style demonstration against one pinned SUT:** The fund-transfer requirement is implemented across three distinct runners and interaction models -- Cucumber + Serenity/JS (`features/ui/a3-transfer-funds.feature`), plain `@playwright/test` (`test-style-02/`), and `@serenity-js/playwright-test` (`test-style-03/`) -- proving the domain specification and SUT contracts hold across frameworks.
- **No accidental framework leakage into Gherkin specs:** Feature files in `features/api/` and `features/ui/` express domain actions, amounts, and account IDs without CSS selectors, Playwright APIs, or HTTP headers, keeping the executable specifications readable independent of the runner.
- **Intentional zero-code-sharing boundary between styles (DR-PB-12):** `test-style-02/` and `test-style-03/` intentionally share SUT facts (selectors, quirks, loopback rules) rather than helper code with the main lanes. While pedagogically clean, that isolation allowed two small divergences to slip in: `IS_LOCAL_TARGET` in both style configs omits protocol validation (R-09), and `test-style-03`'s overdraft oracle drifted from `test-style-02`'s (R-03).
- **Tight coupling in shared Cucumber hooks:** [hooks.ts](features/support/hooks.ts) (lines 21, 30-33) couples both `api` and `ui` Cucumber profiles to `SpecConformance.fromLiveSpec` and the hand-rolled `Actor('Tess')`, even though only the `api` profile uses them (R-08).

## 2. Code-Agnostic Tests

- **N/A - single-language TypeScript repository:** All test lanes (`features/`, `src/`, `test-style-02/`, `test-style-03/`, `perf/src/`, `tests/unit/`) are authored in TypeScript (with PowerShell 7 scripts exclusively for SUT container build/boot/readiness and perf-run initialisation). Cross-language test parity is therefore outside this repository's scope; cross-style parity within TypeScript is evaluated under Screenplay Parity and Tool-Agnostic Tests.

## 3. Single Source of Truth

- **Strong machine-readable single sources for contracts, pins, and smoke scope:** [operation-contracts.ts](src/api/operation-contracts.ts) is the compile-time-checked single source for all 14 `ParaBankRestClient` methods; [container-image-pins.psd1](config/container-image-pins.psd1) is the single source for `MavenBuilder` and `ParaBankRuntime`; and `src/api/reset.ts` is the single reset helper for both Cucumber lanes.
- **Duplicated pin and loopback rules across auxiliary surfaces:** `grafana/k6@sha256:e7eeddf...` is duplicated in [.github/workflows/perf.yml](.github/workflows/perf.yml) (line 29) and [scripts/run-perf.mjs](scripts/run-perf.mjs) (line 16) outside `container-image-pins.psd1` (verified against each other by unit test, but not monitored by `pin-drift.yml`; R-04). Similarly, loopback host checks appear in four separate implementations (`src/quality/target-guard.ts`, `scripts/gate.ps1`, `perf/src/parabank-load.ts`, and `test-style-02`/`03/playwright.config.ts`) with slight protocol-check differences (R-09).
- **Identical global setup duplicated verbatim:** [test-style-02/global-setup.ts](test-style-02/global-setup.ts) and [test-style-03/global-setup.ts](test-style-03/global-setup.ts) are byte-identical (justified by DR-PB-12's no-shared-code rule, though both must be updated in lockstep if seed rules change).
- **Scenario list synchronisation across report checks:** Main-lane `check-report.ts` and `pages-evidence.ts` derive expected scenario names dynamically from `features/ui/*.feature`, whereas [check-style-03-report.ts](scripts/check-style-03-report.ts) (lines 17-30) intentionally hardcodes `EXPECTED_SCENARIOS` so silently deleting or renaming a Playwright test fails CI.

## 4. API Contract Compliance

- **Operation-aware live OpenAPI 3.0.1 conformance (FR-B1):** [spec-conformance.ts](src/api/spec-conformance.ts) fetches `/parabank/services/bank/openapi.json` live from the pinned SUT, resolves responses through each operation's `method`/`path`/`status`-or-`default` JSON pointer (never detached component names), enables `ajv-formats` plus OpenAPI `int32`/`int64`/`float`/`double`, and prints an exercised/excluded coverage summary for all 14 client methods.
- **Transparent, narrow deviation governance:** Only three named upstream deviations exist -- `PBR-01` (`Transaction.date` epoch-ms), `PBR-04` (unquoted plain-text `application/json` confirmations on `deposit`/`withdraw`/`transfer`), and `PBR-05` (`LoanResponse.responseDate` epoch-ms) -- each strictly scoped to its owning operation(s) in [operation-contracts.ts](src/api/operation-contracts.ts).
- **URL query parameter encoding and SOAP XML safety:** [client.ts](src/api/client.ts) (lines 20-37) serialises all query parameters via `URLSearchParams` (defending against parameter pollution, with an explicit `rawQuery` escape hatch), while [soap.ts](src/api/soap.ts) (lines 25-62) constrains XML element names and escapes all five XML-reserved characters.
- **Cross-protocol REST <-> SOAP parity:** `features/api/b3-rest-soap-parity.feature` exercises both read-only seeded parity (`@smoke`) and post-mutation parity, plus `b4-negative-paths.feature` verifies the observed SOAP 500 unmarshalling fault when namespace qualification is omitted.

## 5. Screenplay Parity

- **Unified Serenity/JS actor in Lane A and `test-style-03`:** Following TRIAGE-13, Lane A's single actor `Paula` holds `BrowseTheWebWithPlaywright`, `TakeNotes`, and `CallParaBankRest`, mirroring `test-style-03`'s single actor `John` (`BrowseTheWebWithPlaywright`, `CallAnApi`, `TakeNotes`). Both lanes route browser and REST assertions through `Ensure.that(...)` so cross-checks appear in Serenity reports.
- **Disciplined hand-rolled Screenplay in Lane B:** Following TRIAGE-12, all 31 steps in [api.steps.ts](features/api/steps/api.steps.ts) delegate in a single statement to Tasks in [tasks.ts](src/screenplay/tasks.ts) and [contract-tasks.ts](src/screenplay/contract-tasks.ts), with zero `abilityTo(...)` calls or transport imports in step glue (enforced by [screenplay-api-steps.test.ts](tests/unit/screenplay-api-steps.test.ts)).
- **Asymmetry in credential masking and overdraft assertion:** Lane A (`LogInAs`, `RegisterCustomer`) and `test-style-03` UI (`LogIn`) wrap passwords with `Masked.valueOf(...)`, whereas `test-style-03` API (`DiscoverTheStandardCustomer`, [tasks.ts](test-style-03/tests/screenplay/api/tasks.ts) line 21) sends unmasked password text in `GetRequest.to(...)`. In addition, `test-style-03`'s overdraft test checks `TheBalanceChangeOf('checking') < 0` instead of `TheBalanceOf(idOf('checking')) < 0` (R-03).
- **Small naming and synchronisation drift between Lane A and `test-style-03`:** `test-style-03`'s `TransferFundsThroughTheUi` waits for both `fromOption` and `toOption`, whereas Lane A's `TransferFundsUI` ([tasks.ts](src/screenplay/ui/tasks.ts), lines 84-87) waits only for `fromOption` (R-08). Lane A's `src/screenplay/ui/questions.ts` uses plain template interpolation on `Answerable<number>` rather than Serenity `d\`...\``.

## 6. Batch File / Script Design

- **Cross-platform parity under PowerShell 7 and Node:** Build/boot/gate scripts (`build-sut.ps1`, `gate.ps1`, `init-perf-run.ps1`) use `#Requires -Version 7` and `$ErrorActionPreference = 'Stop'` and run identically on Windows locally and Ubuntu CI runners (DR-PB-05). Node helper scripts (`scripts/*.mjs`, `scripts/*.ts`) avoid POSIX-only shell dependencies and use explicit file discovery in [run-unit-tests.mjs](scripts/run-unit-tests.mjs) to avoid Windows glob expansion issues.
- **Strong fail-fast preflight guards in `build-sut.ps1` and `gate.ps1`:** `build-sut.ps1` validates `docker-compose.yml` image-tag alignment with `$UpstreamCommit` (lines 39-53), checks all reviewed pins without short-circuiting on the first drift (lines 81-115, 162), and validates upstream `Dockerfile` `FROM` parity before building. `gate.ps1` enforces loopback-only `-BaseUrl` and explicit `-TimeoutSec` bounds on all four probes (lines 28-62).
- **Script-level boundary and testing gaps:** [smoke-safety.mjs](scripts/smoke-safety.mjs) (line 37) calls `res.json()` outside `withRequestDeadline` (R-07); [check-tags.ts](scripts/check-tags.ts) (lines 11-15) swallows missing-directory errors silently (R-02); [promote-perf-snapshot.mjs](scripts/promote-perf-snapshot.mjs) (lines 39-48) applies weaker provenance validation than `perf-evidence.ts` (R-04); and most verdict scripts lack subprocess negative-control tests (R-02, Potential Next Steps 6-7).

## 7. Documentation Alignment

- **Comprehensive governance structure with zero broken relative links:** Every design decision (`DR-PB-01`..`13`), pin policy, public-evidence boundary, implementation plan, and build log is tracked in-repo, and automated link scanning confirmed zero broken relative Markdown links across core docs.
- **Material internal contradictions inside `docs/backlog.md`:** Despite v50 completing TRIAGE-16, [backlog.md](docs/backlog.md) still lists `TRIAGE-16 remaining` (line 1058), calls `PB-PIN` the active cycle (line 128), and gives wrong `@cucumber/cucumber@^10.9.0` versions and obsolete GHSAs under PBR-09 (lines 883-885) (R-05, R-06).
- **Cross-document drift across `README.md`, `design-document.md`, and `qa-strategy.md`:** [README.md](README.md) omits the delivered nightly k6 perf lane and weekly `pin-drift` workflow; [design-document.md](docs/design-document.md) lags at header `v1.12` (history has `v1.13`), still calls performance testing out of scope (line 66), and retains pre-implementation Section 5.1 Screenplay names; [qa-strategy.md](docs/qa-strategy.md) (line 35) states `error rate = 0` where k6 asserts `rate<0.01` (R-05).

## 8. Logging and Reporting Alignment

- **Strict single-stdout-formatter and content-verified Serenity reporting:** [cucumber.js](cucumber.js) (line 20) routes `@serenity-js/cucumber` to a file sink so only one stdout formatter runs; [check-report.ts](scripts/check-report.ts) and [check-style-03-report.ts](scripts/check-style-03-report.ts) both reuse `verifySerenityReport` / `formatReportCoverageFailures` from [report-integrity.ts](src/quality/report-integrity.ts), preventing silent empty-shell or non-`SUCCESS` reports.
- **Public-data safety scanning on Pages output only:** [pages-evidence.ts](src/quality/pages-evidence.ts) (lines 262-299) thoroughly scans `target/pages/` for auth headers, cookies, tokens, workspace paths, unmasked password interactions, and known passwords before GitHub Pages deployment. However, diagnostic CI artefacts (`serenity-report` and `test-style-03-report`) are uploaded with `if: always()` without running `assertPublicArtifactSafe` -- making the unmasked API login URL in `test-style-03` directly visible in CI artefacts (R-03).
- **Structured perf failure isolation:** [init-perf-run.ps1](scripts/init-perf-run.ps1), [perf-run-lifecycle.ts](src/quality/perf-run-lifecycle.ts), and [run-perf.mjs](scripts/run-perf.mjs) isolate run diagnostics (`run-metadata.json`, `failure-metadata.json`, k6 summary) into gitignored `perf/run-output/` so failed runs never pollute committed `perf/report/` snapshots.
- **Consistent credential-safe timeout diagnostics:** [request-deadline.ts](src/api/request-deadline.ts) (lines 78-88) strips origins, queries, fragments, and `/login/{username}/{password}` segments from timeout errors across REST, SOAP, OpenAPI bootstrap, and `smoke-safety.mjs`.

## 9. Test Coverage Metrics

- **Verified executable test counts at `49f03ae`:**
  - Framework unit tests (`tests/unit/*.test.ts`): **113 tests across 21 files** (113 passed, 0 failed, 0 skipped locally; 1 live Git check skips on shallow CI checkouts).
  - Main API lane (`features/api/*.feature`): **14 scenarios (49 steps)** across 4 feature files (`b1`: 4, `b2`: 4 [1 stateful + 3 boundary examples], `b3`: 2, `b4`: 4), including 2 `@smoke` scenarios.
  - Main UI lane (`features/ui/*.feature`): **8 scenarios (49 steps)** across 5 feature files (`a1`: 2, `a2`: 2, `a3`: 1, `a4`: 1, `a5`: 2), including 1 `@smoke` scenario.
  - Additional comparison suites: **12 tests** in `test-style-02/` and **12 tests** in `test-style-03/` (1 UI + 1 valid API + 6 rejected API + 3 assert-as-observed quirks + 1 ledger debit each).
  - Performance smoke (`perf/src/parabank-load.ts`): **2 k6 scenarios** (`read_mostly` ramping to 8 VUs + `write_transfer` at 2 constant VUs); latest nightly snapshot (`perf/report/perf-summary.json`, 2026-12-13T17:54Z, run `49143246136`) recorded 1,400 HTTP requests, 6.77 ms p95, 0.0000 failed rate, 1.0000 check pass rate.
- **Coverage gaps identified in this review:** Missing negative-control tests for CLI verdict scripts (`check-tags.ts` missing lane, `check-report.ts`, `check-style-03-report.ts`, `check-pages-report.ts`, `prepare-pages-report.ts`, `smoke-safety.mjs`, `run-unit-tests.mjs`, real `build-sut.ps1` invocation -- R-02) and weakened overdraft assertion in `test-style-03` (R-03).

---

[<- Previous: Project Review](03_PROJECT_REVIEWS/PROJECT_001_parabank_bank_automation.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2043Z.md) | [Next: Recommendations ->](05_RECOMMENDATIONS.md)
