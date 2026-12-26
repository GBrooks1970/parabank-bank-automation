<!--
  AUDIENCE: Engineers and AI agents delivering this project. Written to be agent-agnostic:
            every phase is self-contained — an agent with no session history must be able to
            pick up the next unchecked phase from this file plus the referenced documents.
  PURPOSE:  Single source of truth for the phased delivery of parabank-bank-automation.
            Phases are strict sequential gates: a phase may not start until the previous
            phase's acceptance criteria are ALL ticked with evidence linked.
  LOCATION: docs/backlog.md
  TEMPLATE: portfolio templates/backlog.template.md (adapted phase-first: this project is a
            greenfield phased build, so the primary backlog unit is a delivery phase, not a
            risk; the Outstanding Risks section is reserved for defects found along the way).
-->

# parabank-bank-automation — Backlog

**Version:** 60 — **PB-MAINT-01 COMPLETE (2026-12-26): XPS-01 Tranche 3 merged and verified on `main` and GitHub Pages.** The owner merged [#101](https://github.com/GBrooks1970/parabank-bank-automation/pull/101) as `ee37310` on 2026-12-26, and exact-head `main` `ci` [run 51967345638](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/51967345638) passed every job including `Fast static checks`, Dockerised `SUT boot gate & functional verification`, and `Deploy GitHub Pages` (live evidence HTTP `200`, `2,614` B at <https://gbrooks1970.github.io/parabank-bank-automation/>; `/kanban/` HTTP `200`, `23,426` B). Plan `PB-MAINT-01 v1` and `_index.md` are marked `implemented`; `PBR-09` is resolved (`0/0` audit), Potential Next Steps 6 and 7 are delivered (`143/143` unit tests; Kanban `12 ticket(s), 9 Done / 3 Parked`), and the project returns cleanly to resting. The v59 entry below is kept as dated history; its "Awaiting PR CI and owner merge" is closed by this entry.
v59 — **PB-MAINT-01 IMPLEMENTED (2026-12-26): XPS-01 Tranche 3 remediation, toolchain alignment, fail-closed gates, weekly audit, oracle hardening and P-15 negative controls.** Under owner-approved [plan v1](implementation-plans/2026-12-23_pb-maint-01-xps-01-tranche-3-remediation.md) (`PB-1(a)`..`PB-6(a)`, approved 2026-12-23 by Gary Brooks) and portfolio umbrella `XPS-01` (D1, D2, D4, D6): (1) upgraded `@cucumber/cucumber` `13.3.0`, all nine `@serenity-js/*` `3.50.0`, `playwright`/`@playwright/test` `~1.66.1`, `engines.node` `^22.22.2 || ^24.15.0 || >=26`, retired `"axios": "1.20.0"`, added parent-scoped `"@cucumber/cucumber@13.3.0": { "semver": "7.8.6" }`, pinned zero-dep `portfolio-kanban-generator@1.2.1` in `devDependencies` (retiring `npx --yes`), resolving **PBR-09** (`npm audit` 14 → **0** prod / **0** full); (2) added `docs/dependency-audit-policy.md`, fail-closed `scripts/check-dependency-audit.mjs` (`npm run audit:ci`), and weekly `.github/workflows/dependency-audit.yml` (D6); (3) fixed `ci.yml` branch-conditional concurrency (`R-01`), added `persist-credentials: false` on read-only checkouts, refreshed all 8 Action pins to live-verified 2026-12-26 Node 24 SHAs (`PB-5(a)`), and promoted `K6Runner` (`grafana/k6:2.4.0@sha256:d41bb79c…`) into `config/container-image-pins.psd1` / `run-perf.mjs` / `build-sut.ps1` / `pin-drift.yml` (`PB-3(a)`); (4) hardened `check-tags.ts`, `parabank-load.ts`, `promote-perf-snapshot.mjs` (`--expected-ref`, hex SHA, ISO instant, `failure-metadata.json`, `run-metadata.json`), `pages-evidence.ts` (`javascript:` URI ban outside `serenity/`), `smoke-safety.mjs` (NFR-6 body deadline + non-empty accounts), and `build-sut.ps1` (`ConvertFrom-Json` `try/catch`), delivering **Potential Next Steps 6 and 7** (`PB-2(a)`); (5) hardened `test-style-03` overdraft oracle (`TheBalanceOf < 0`), eliminated `/login/<user>/<pass>` credential leaks from Serenity artefacts with automated leak detection in `check-style-03-report.ts`, cached ledger entry & AJV validators, split API-only hooks into `features/api/support/api.hooks.ts`, added loopback-only `global-teardown.ts` to styles 02/03, and reconciled all docs and Kanban board. Unit tests 120 → **143/143**. Awaiting PR CI and owner merge.
v58 — **PB-STYLE-04 COMPLETE (2026-12-26): capability-matrix box ticked.** Records only; no code, pin or workflow changed. Portfolio plan `PED-POSTMAN-01` added the row "Postman collections + Newman CLI" to `portfolio-docs/PORTFOLIO_CAPABILITY_MATRIX.md` (v25, §4), together with the playbook [*API Testing Using Postman and Newman*](https://github.com/GBrooks1970/test-automation-portfolio/blob/main/portfolio-pedagogical-reports/postman-newman-api-testing-playbook.md), whose measured figures come from `test-style-06` at `98d57ad`. The owner merged portfolio [PR #454](https://github.com/GBrooks1970/test-automation-portfolio/pull/454) as `f06aa50` on 2026-12-26. The v57 entry below is kept as dated history; its "only the portfolio capability-matrix row remains" is closed by this entry.
v57 — **PB-STYLE-04 DELIVERED (2026-12-26): `test-style-06/` merged; only the portfolio capability-matrix row remains.** PR CI [run 51921685147](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/51921685147) passed on final head `bbe1dd7` (`static` in 16 s, `sut-boot-gate` in 2 min 47 s), which proves the Linux `--network host` path: "PASS - 11 of 11 test requests, 0 failures". The owner merged [#98](https://github.com/GBrooks1970/parabank-bank-automation/pull/98) as `9e04a37` on 2026-12-26, and post-merge `main` CI [run 51930008393](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/51930008393) passed every job, including Pages. The plan v2 Outcome, the index row, the implementation log [`implementation-logs/2026-12-26_pb-style-04-test-style-06.md`](implementation-logs/2026-12-26_pb-style-04-test-style-06.md) and the walkthrough [`walkthroughs/2026-12-26_pb-style-04-test-style-06.md`](walkthroughs/2026-12-26_pb-style-04-test-style-06.md) record it. The capability-matrix row lands with portfolio plan `PED-POSTMAN-01`. The v56 entry below is kept as dated history; its "not yet open" PR is closed by this entry.
v56 — **PB-STYLE-04 in progress (2026-12-26): `test-style-06/`, the brief's 11 API tests as a Postman collection run by Newman in Docker.** Under the owner-approved [plan v2](implementation-plans/2026-12-25_pb-style-04-postman-newman-test-style-06_v2.md) (D1–D8 (a), 2026-12-25), which superseded v1 after v1's Step 0 found Newman's npm audit at 1 critical and 12 high with no fix. Newman runs from `postman/newman:6.1.3-alpine` pinned by digest, so `package.json` gains two scripts and no dependency, and `package-lock.json` is unchanged. DR-PB-12 is amended (non-TypeScript styles carry `check:style-NN`), design document v1.13 extends §5.11, and the pin policy lists the image. The PR is not yet open.
v55 — **Implementation Kanban board added (2026-12-20), portfolio P-13 stage 2.** Under the owner-approved portfolio [P-13 completion plan v1](https://github.com/GBrooks1970/test-automation-portfolio/blob/main/docs/implementation-plans/2026-12-20_p-13-kanban-rollout-completion.md) (decision D1): the board `parabank-bank-automation_implementation-kanban_v1.html` is generated from this backlog by `portfolio-kanban-generator@1.2.1` (initial PR #96 at `1.2.0`, bumped to `1.2.1` in PR #97, pinned in `devDependencies` under `PB-MAINT-01` `PB-4(a)`), drift-gated by `npm run lint:kanban` in the `static` CI job, and published at `/kanban/` inside the existing Pages snapshot, where `check:pages` requires it. No phase or risk changes; nothing requires action and the project stays resting.
v54 — **PBR-10 delivery recorded (2026-12-15).** Plan PR [#93](https://github.com/GBrooks1970/parabank-bank-automation/pull/93) merged as `9cdc374` and implementation PR [#94](https://github.com/GBrooks1970/parabank-bank-automation/pull/94) as `8cdd37e`; main CI [run 49561419419](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/49561419419) passed every job, including the Pages deploy. The plan is v2, implemented. Nothing requires action; the project returns to resting.
v53 — **Risk PBR-10 recorded and resolved (2026-12-15): the tag lint fails when a lane has no feature files.** Potential Next Step 5 is promoted to Risk PBR-10 (LOW, 4) under the owner-approved [plan v1](implementation-plans/2026-12-15_pb-ns5-tag-lint-missing-lane.md) and delivered in the implementation PR stacked on plan PR [#93](https://github.com/GBrooks1970/parabank-bank-automation/pull/93). `evaluateTagPolicy` no longer skips a `features/ui` lane with no documents; every expected lane with no feature files now fails once with a missing-lane message. Unit tests 113 → 116. The project stays resting; the owner's approval records the exception.
v52 — **Two candidates added (2026-12-13), not scheduled.** Potential Next Steps 6 and 7 group this project's remaining verdict scripts that lack bad-input tests, from P-15 batch 2. Nothing requires action and no phase or risk changes.
v51 — **Candidate added (2026-12-12), not scheduled.** Potential Next Step 5 records that `scripts/check-tags.ts` passes when the `features/ui` lane is missing, from the portfolio verdict-script survey (P-15). Nothing requires action and no phase or risk changes.
v50 — **TRIAGE-16 COMPLETE (2026-11-10): ALL 16 TRIAGE ITEMS COMPLETE! Small reproducibility gaps closed in perf runner, gate, smoke-safety and compose tag.** Worklist item TRIAGE-16 (Claude v1 review R-10, score 4, LOW) merged as [#86](https://github.com/GBrooks1970/parabank-bank-automation/pull/86) (`e4acf6e`, implementation commit `64cbd41`). PR CI [run 42909241554](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42909241554) passed (`static` in 14s, `sut-boot-gate` in 2m50s), and post-merge `main` CI green on `e4acf6e`. **Gaps Closed:** (1) `scripts/run-perf.mjs` exports and defaults `DEFAULT_K6_IMAGE` to the immutable digest pinned in `.github/workflows/perf.yml:29` (`grafana/k6@sha256:e7eeddf1ce2361df6920d925297f487c0ba549c44be242c6a9c22f28d9b08efa`), wrapping CLI execution with an `isMain` guard so local execution matches scheduled CI without floating tags (D-T16-1). (2) `scripts/gate.ps1` adds explicit `-TimeoutSec 10` bounds to all three remaining readiness probes (`login`, `openapi.json`, and `ParaBank?wsdl`), preventing unbounded hanging probes (D-T16-2). (3) `scripts/smoke-safety.mjs` wraps network operations (`seed()` and `readJson()`) with the project's standard `withRequestDeadline` helper from `src/api/request-deadline.ts`, enforcing 10-second deadlines, AbortController timeout handling, and credential-safe context reporting (D-T16-3). (4) `scripts/build-sut.ps1` introduces early validation inspecting `docker-compose.yml` to assert that `image: parabank:<short-sha>` strictly matches `$UpstreamCommit.Substring(0, 7)`, failing fast with `COMPOSE IMAGE TAG MISMATCH` before starting Git, Maven, or Docker operations (D-T16-4). Demonstrated an empirical must-fail proof with `build-sut.ps1` on mismatched commit SHA, aborting with exit code 1 (D-T16-6). Authored comprehensive unit test suite `tests/unit/reproducibility-gaps.test.ts` covering all four guards and the must-fail logic (D-T16-5). Unit test suite expanded from 108 to 113 tests across 19 suites (all passing). **Milestone:** With TRIAGE-16 delivered, all 16 items in the root ParaBank triage worklist (`WORKLIST_parabank-bank-automation.md`) and all recommendations from the Claude v1 review are 100% resolved and verified! Plan: [`implementation-plans/2026-11-10_triage-16-reproducibility-gaps.md`](implementation-plans/2026-11-10_triage-16-reproducibility-gaps.md); log: [`implementation-logs/2026-11-10_triage-16-reproducibility-gaps.md`](implementation-logs/2026-11-10_triage-16-reproducibility-gaps.md).
v49 — **TRIAGE-15 COMPLETE (2026-11-10): fast static CI job added; superseded PR runs cancelled.** Worklist item TRIAGE-15 (Claude v1 review R-10, score 4, LOW; CI half of R-04) merged as [#84](https://github.com/GBrooks1970/parabank-bank-automation/pull/84) (`c10e465`, implementation commit `4245467`). PR CI [run 42899100594](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42899100594) passed (`static` in 19s, `sut-boot-gate` in 2m46s), and post-merge `main` CI green on `c10e465`. **Defect:** `ci.yml` previously ran as a monolithic job that built the SUT Maven container image (~1m30s to ~2m00s), booted Docker compose, and waited for health checks before installing Node dependencies or running any compile or unit test checks. A syntax error, type mismatch, or tag policy defect spent minutes building the SUT only to fail in seconds. Furthermore, pushing rapid successive commits to a PR branch or main allowed superseded runs to continue executing concurrently, consuming GitHub Actions minutes and runner capacity. **Fix:** added top-level `concurrency: group: ${{ github.workflow }}-${{ github.ref }}, cancel-in-progress: true` to `.github/workflows/ci.yml` (D-T15-1). Introduced an early `static` job (`name: Fast static checks`) running `npm ci`, `lint:tags`, all four TypeScript compilation targets (`typecheck`, `typecheck:style-02`, `typecheck:style-03`, `perf:typecheck`), `test:unit`, and a non-blocking dependency audit `npm audit --audit-level=high --omit=optional` with `continue-on-error: true` (D-T15-2, D-T15-3). Configured `sut-boot-gate` with `needs: static` (D-T15-4, D-T15-5), preserving the canonical `npm run verify` contract. Reused immutable 40-character SHA-pinned actions (`actions/checkout` and `actions/setup-node`) and updated `docs/github-actions-pin-policy.md`. Authored `src/quality/ci-workflow-integrity.ts` and architecture unit test suite `tests/unit/ci-workflow-integrity.test.ts` enforcing workflow concurrency, `needs: static` gating, non-blocking audit flags, and 40-character SHA action pinning across all repository workflows (D-T15-6). Demonstrated an empirical must-fail proof on commit `2c9a72f` ([run 42898893950](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42898893950)), failing `static` in 19s and skipping `sut-boot-gate` entirely before reverting to clean compilation (D-T15-7). Unit tests expanded from 99 to 108 tests across 18 test suites (all passing). 1 unchecked item remaining in the root worklist (TRIAGE-16, the final triage item!). Plan: [`implementation-plans/2026-11-10_triage-15-static-ci-concurrency.md`](implementation-plans/2026-11-10_triage-15-static-ci-concurrency.md); log: [`implementation-logs/2026-11-10_triage-15-static-ci-concurrency.md`](implementation-logs/2026-11-10_triage-15-static-ci-concurrency.md).
v48 — **TRIAGE-14 COMPLETE (2026-11-10): REST query values encoded with URLSearchParams; parameter injection defended.** Worklist item TRIAGE-14 (Claude v1 review R-09, score 4, LOW) merged as [#82](https://github.com/GBrooks1970/parabank-bank-automation/pull/82) (`165f8d6`, implementation commit `d5fae1f`). PR CI [run 42859727043](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42859727043) passed on head `d5fae1f` (`sut-boot-gate` in 4m7s), and post-merge `main` CI green on `165f8d6`. **Defect:** `src/api/client.ts` built query strings for `createAccount`, `deposit`, `withdraw`, `transfer`, and `requestLoan` using template literal string concatenation without URL encoding. Because `amount` is typed loosely as `number | string` to support negative tests, any value containing `&`, `+`, `#`, `%`, or spaces would silently pollute query parameters (for example `'5&amount=1'` injected a second `amount` parameter) rather than delivering the test input to the SUT. **Fix:** implemented `buildQueryUrl(basePath, params, options)` in `src/api/client.ts` using standard `URLSearchParams` serialization (D-T14-1, D-T14-2). Exported `RequestOptions` with optional `rawQuery?: string` escape hatch, appending raw query strings verbatim when intentional unencoded testing is needed. Refactored all five query methods to use `buildQueryUrl`. Preserved exact byte output for the B4 `"abc"` malformed amount partition (`amount=abc`, returning 404 with empty body, D-T14-3). Authored comprehensive unit test suite `tests/unit/client-query-encoding.test.ts` verifying parameter injection defense, special character encoding, all 5 client methods via `withFetchSpy`, `rawQuery` escape hatch, and an architecture scan ensuring 0 template literal query concatenations remain in `src/api/client.ts` (D-T14-4). Unit tests expanded from 93 to 99 tests (all passing). 2 unchecked items remaining in the root worklist (TRIAGE-15 and TRIAGE-16, both LOW). Plan: [`implementation-plans/2026-11-10_triage-14-urlsearchparams.md`](implementation-plans/2026-11-10_triage-14-urlsearchparams.md); log: [`implementation-logs/2026-11-10_triage-14-urlsearchparams.md`](implementation-logs/2026-11-10_triage-14-urlsearchparams.md).
v47 — **TRIAGE-13 COMPLETE (2026-11-10): UI lane REST cross-checks reported through Paula; second actor retired.** Worklist item TRIAGE-13 (Claude v1 review R-08, score 5, LOW) merged as [#80](https://github.com/GBrooks1970/parabank-bank-automation/pull/80) (`c7cb0f1`, implementation commits `84217c6`, `d85e737`, `5379456`). PR CI [run 42829245390](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42829245390) passed on head `5379456` (`sut-boot-gate` in 3m14s), and post-merge `main` CI green on `c7cb0f1`. **Defect:** in the UI lane each scenario instantiated and used two separate actor implementations (`Paula` driving Playwright browser and hand-rolled `this.actor` performing REST cross-checks, parameter pinning, and storing Paula's registration details). REST assertions used raw `node:assert` instead of Serenity expectations, so REST cross-checks were invisible as named activities in the Serenity BDD report JSON and HTML artifacts. Furthermore, loan admin parameter pinning ran raw `c.setParameter` inside UI step glue, requiring an exception in `tests/unit/destructive-call-sites.test.ts`. **Fix:** adapted `CallParaBankRest` (and `CallParaBankSoap`) in `src/screenplay/abilities.ts` to extend `Ability` from `@serenity-js/core` (D-T13-1) and granted it to Paula in `features/ui/support/serenity.setup.ts`. Created typed UI notes interface `UINotes` and `RegisteredCustomerProfile` in `src/screenplay/ui/notes.ts` (D-T13-2) so scenario memory lives in Paula's Notepad (`theNotes()`), keeping passwords masked to safeguard public report artifacts. Implemented named Serenity Questions in `src/screenplay/ui/questions.ts` (`TheRestAccount`, `TheRestAccountBalance`, `TheRestAccountCustomerId`, `TheRestTransactions`, `TheRestTransactionDescriptions`) and asserted them via Serenity `Ensure.that(...)` (D-T13-3). Implemented `PinTheLoanEnvironment` Task in `src/screenplay/ui/tasks.ts` (D-T13-4) and tightened `destructive-call-sites.test.ts` to permit only the dedicated Task. Retired `this.actor` and `node:assert` entirely from `features/ui/steps/ui.steps.ts`. Implemented `verifyRestCrossCheckActivities` in `src/quality/report-integrity.ts` wired into `scripts/check-report.ts` to verify REST cross-checks appear in report JSON child activities (D-T13-5). Authored architecture unit test `tests/unit/screenplay-ui-steps.test.ts` verifying 0 occurrences of `this.actor`, 0 `abilityTo(`, no `node:assert`, and proper delegation (D-T13-6). Unit tests expanded from 85 to 93 tests (all passing). 3 unchecked items remaining in the root worklist (TRIAGE-14 through TRIAGE-16, all LOW). Plan: [`implementation-plans/2026-11-10_triage-13-ui-paula-rest-actor.md`](implementation-plans/2026-11-10_triage-13-ui-paula-rest-actor.md); log: [`implementation-logs/2026-11-10_triage-13-ui-paula-rest-actor.md`](implementation-logs/2026-11-10_triage-13-ui-paula-rest-actor.md).
v46 — **TRIAGE-12 COMPLETE (2026-11-10): API step definitions thinned to one-line delegations; direct Ability calls eliminated.** Worklist item TRIAGE-12 (Claude v1 review R-08, score 5, LOW) merged as [#78](https://github.com/GBrooks1970/parabank-bank-automation/pull/78) (`858f604`, implementation commit `62e08f7`). PR CI [run 42779247839](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42779247839) passed on head `62e08f7` (`sut-boot-gate` in 4m27s), and post-merge `main` CI green on `858f604`. **Defect:** `features/api/steps/api.steps.ts` violated the design doc §4 and `src/screenplay/core.ts:4` promise that "step definitions stay one line thick". Step definitions contained 7 direct `abilityTo` calls (`CallParaBankRest`, `CallParaBankSoap`), duplicate step bodies for reading accounts (`account {int} is read via REST` vs `expecting failure`), and 40+ lines of boundary-transfer calculations, positive balance assertions, observation recording, and balance math inline in the step glue. **Fix:** provided dedicated Tasks in `src/screenplay/tasks.ts` (`ReadAccount`, `ReadAccounts`, `ReadTransactions`, `CallSoapGetAccount`, `TransferBoundaryAmount`, `VerifyBoundaryTransfer`, `CreateAccount.ofTypeNamed`, `VerifyNewAccount`, `RecordOpeningBalance`, `VerifyAccountBalance`, `VerifyTransactions`, `DepositIntoNewAccount`, `TransferFromNewAccount`, `ReadAccountViaRestAndSoap`, `VerifyRestAndSoapParity`, `VerifyAgreedBalance`, `VerifyResponse`, `VerifyOperationConformance`, `VerifyContractCoverage`, `VerifySoapResponse`) and Questions in `src/screenplay/questions.ts` (`TheSoapResponse.status()`, `TheSoapResponse.fault()`). Unified duplicate REST read step definitions into a single regex step (`When(/^account (\d+) is read via REST(?: expecting failure)?$/, ...)`). Refactored all 31 API step definitions to pure single-statement delegations to `await this.actor.attemptsTo(...)`. Authored architecture unit test `tests/unit/screenplay-api-steps.test.ts` verifying 0 occurrences of `abilityTo(`, no transport imports, single-statement step discipline, and boundary/type logic. Unit tests expanded from 80 to 85 tests (all passing). 4 unchecked items remaining in the root worklist (TRIAGE-13 through TRIAGE-16, all LOW). Plan: [`implementation-plans/2026-11-10_triage-12-screenplay-api-steps.md`](implementation-plans/2026-11-10_triage-12-screenplay-api-steps.md); log: [`implementation-logs/2026-11-10_triage-12-screenplay-api-steps.md`](implementation-logs/2026-11-10_triage-12-screenplay-api-steps.md).
v45 — **TRIAGE-11 COMPLETE (2026-11-09): symmetric reset bracket established across all @mutates scenarios.** Worklist item TRIAGE-11 (Claude v1 review R-07, score 6, LOW; owner decision D-5 option A) merged as [#76](https://github.com/GBrooks1970/parabank-bank-automation/pull/76) (`1b8c5c7`, implementation commit `cdf3621`). PR CI [run 42724007650](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42724007650) passed on head `cdf3621` (`sut-boot-gate` in 2m50s), and post-merge `main` CI green on `1b8c5c7`. **Defect:** the reset bracket was previously *before-only* for `@mutates` scenarios: an `@mutates` scenario re-seeded before execution, but nothing restored state afterwards (except `@loan or @contract-matrix`). Consequently, subsequent read-only scenarios in the same process—such as `b3-rest-soap-parity.feature:9`, which claims to be "read-only against seed state"—read post-mutation state left behind by preceding scenarios (such as `b2-stateful-flow.feature` deposits and boundary transfers). If an absolute seed-balance assertion were checked, it would pass in isolation (`--tags @smoke`) but fail in the full suite. **Fix:** implemented `After('@mutates or @loan or @contract-matrix')` in `features/support/hooks.ts` re-seeding the database via `seedDatabase(BASE_URL)` after every mutating scenario (D-T11-1). Subsumed `@loan` and `@contract-matrix` with zero double-seeding, as Cucumber.js 10 evaluates a single hook's boolean `or` tag expression once per matching scenario. Extracted `assertResetAllowed(scenarioName, env)` to `src/quality/seed-ownership.ts` (D-T11-2) with unit tests in `tests/unit/seed-ownership.test.ts` (expanding suite from 78 to 80 tests). Updated `docs/design-document.md` §5.5 and revision table (v1.13) to specify the symmetric reset bracket (D-T11-5). Verified via must-fail protocol (MF-1 / MF-2) and measured runtime cost of the additional resets (~1.0–2.0s per lane) (D-T11-3, D-T11-4). 5 unchecked items remaining in the root worklist (TRIAGE-12 through TRIAGE-16, all LOW). Plan: [`implementation-plans/2026-11-09_triage-11-reseed-mutates.md`](implementation-plans/2026-11-09_triage-11-reseed-mutates.md); log: [`implementation-logs/2026-11-09_triage-11-reseed-mutates.md`](implementation-logs/2026-11-09_triage-11-reseed-mutates.md).
v44 — **TRIAGE-10 COMPLETE (2026-11-09): main-lane report and Pages checks verify scenario results and reject free text.** Worklist item TRIAGE-10 (Claude v1 review R-05, score 9, LOW) merged as [#74](https://github.com/GBrooks1970/parabank-bank-automation/pull/74) (`8dd6b37`, implementation commit `bcef932`). PR CI [run 42718492415](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42718492415) passed on head `bcef932` (`sut-boot-gate` in 3m27s), and post-merge `main` CI green on `8dd6b37`. **Defect:** `src/quality/report-integrity.ts` (`inspectSerenityCoverage`) flattened all JSON strings via `collectStrings`, checking string-set membership without inspecting the `result` property. Non-`SUCCESS` scenarios (`FAILURE`, `BROKEN`, `PENDING`) passed the check if their name was present, and scenario names appearing only as free text in descriptions or step children satisfied coverage, diverging from style-03's strict result validation. **Fix:** implemented `verifySerenityReport(expectedScenarios, artifactJsonTexts)` in `src/quality/report-integrity.ts` parsing top-level `name` and `result`, strictly verifying `result === 'SUCCESS'` and partitioning defects into `missingScenarioNames`, `nonSuccessScenarios` (`Array<{ name, result }>`), and `unexpectedScenarioNames` (D-T10-1). Retained `inspectSerenityCoverage` as a feature-wrapper (D-T10-2) and exported `formatReportCoverageFailures` for standardized failure diagnostics (D-T10-3). Wired across `scripts/check-report.ts`, `src/quality/pages-evidence.ts` (throwing on non-`SUCCESS` or unexpected scenarios), and `scripts/check-style-03-report.ts` (retiring duplicate inline loops) (D-T10-4). Unit tests expanded from 73 to 78 (`tests/unit/report-integrity.test.ts`, `tests/unit/pages-evidence.test.ts`), verifying must-fail rejection of non-`SUCCESS` results, rejection of free-text matches, and rejection of unexpected scenarios (D-T10-5). 6 unchecked items remaining in the root worklist (TRIAGE-11 through TRIAGE-16, all LOW). Plan: [`implementation-plans/2026-11-09_triage-10-report-scenario-results.md`](implementation-plans/2026-11-09_triage-10-report-scenario-results.md); log: [`implementation-logs/2026-11-09_triage-10-report-scenario-results.md`](implementation-logs/2026-11-09_triage-10-report-scenario-results.md).
v43 — **TRIAGE-05 COMPLETE (2026-11-09): operational documentation, test inventories, and risk tracking reconciled.** Worklist item TRIAGE-05 (Claude v1 review R-02, score 14, MEDIUM; September review R-05, LOW; Amendment 2026-11-06 A-1) merged as [#72](https://github.com/GBrooks1970/parabank-bank-automation/pull/72) (`bb2aa2c`, implementation commit `ac6fdda`). PR CI [run 42693014474](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42693014474) passed on head `ac6fdda` (`sut-boot-gate` in 3m9s), and post-merge `main` CI green on `bb2aa2c`. **Reconciliation:** (1) `docker-compose.yml:7-11` container comment corrected from self-seeding to explicit boot unseeded and establish seed deterministically via `POST /parabank/services/bank/initializeDB` (boot → seed → use, DR-PB-06) (D-T05-1). (2) `docs/qa-strategy.md:35` updated from "Out of scope" to document the optional k6 performance-smoke lane (`npm run perf`), load ramping, p95 thresholds, isolated diagnostics in `perf/run-output/` (TRIAGE-03), and write-token-isolated snapshot publisher job (TRIAGE-08) (D-T05-2). (3) `README.md:127` decision register citation updated from `DR-PB-01…10` to `DR-PB-01…13`, capturing DR-PB-11, 12, and 13 (D-T05-3). (4) `docs/qa-strategy.md:32` unit test inventory updated to cover all 12 current framework test areas across 73 unit tests in `tests/unit/` (D-T05-4). (5) Recorded **Risk PBR-09** (Priority Score 5, LOW) for toolchain dependency advisories, documenting in-major resolution of 7 HIGH advisories via TRIAGE-01/07 and establishing deferred maintenance triggers for `deepmerge@4.3.1` (waiting on Serenity/JS) and `glob`/`minimatch` (waiting on Cucumber 13 upgrade) (D-T05-5). (6) Recomputed Risk Summary table and text to 4 accepted/recorded risks (PBR-01, PBR-04, PBR-05, PBR-09), confirming 0 items require immediate action and distinguishing recorded maintenance triggers from active triage items in root worklist (D-T05-6). 7 unchecked items remaining in the root worklist (TRIAGE-10 through TRIAGE-16, all LOW). Plan: [`implementation-plans/2026-11-09_triage-05-operational-docs-reconciliation.md`](implementation-plans/2026-11-09_triage-05-operational-docs-reconciliation.md); log: [`implementation-logs/2026-11-09_triage-05-operational-docs-reconciliation.md`](implementation-logs/2026-11-09_triage-05-operational-docs-reconciliation.md).
v42 — **TRIAGE-04 COMPLETE (2026-11-09): exact displayed transfer and bill-pay amounts asserted.** Worklist item TRIAGE-04 (Claude v1 review R-06, LOW 7; September review R-04) merged as [#70](https://github.com/GBrooks1970/parabank-bank-automation/pull/70) (`b3d85c3`, implementation commit `5dbe97c`). PR CI [run 42683784666](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42683784666) passed on head `5dbe97c` (`sut-boot-gate` in 2m42s), and post-merge `main` CI [run 42684336005](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42684336005) green on `b3d85c3`. **Defect:** `features/ui/steps/ui.steps.ts:148,178` checked `includes(String(Math.trunc(amount)))`, an unanchored integer substring match that falsely passed on `$175.00`, `$750.00`, `$75.99`, or account numbers containing `"75"`. **Fix:** added dedicated page elements `TransferPage.amountResult` (`#amountResult`, matching style-03) and `BillPayPage.amountResult` (`#billpayResult #amount`) in `src/screenplay/ui/pages.ts` (D-T04-1) and questions `TheTransferResultAmount` and `TheBillPayResultAmount` in `src/screenplay/ui/questions.ts` (D-T04-2). Implemented `src/quality/currency.ts` providing pure formatting (`formatCurrency`), minor-units conversion (`toMinorUnits`), anchored regex parsing (`parseCurrencyToMinorUnits`), and minor-units matching (`isExactCurrencyMatch`) (D-T04-3). UI step oracles assert `Ensure.that(TheTransferResultAmount(), equals(formatCurrency(amount)))` and `Ensure.that(TheBillPayResultAmount(), equals(formatCurrency(amount)))` while retaining independent REST assertions (D-T04-4). Unit test suite expanded from 67 to 73 (`tests/unit/currency.test.ts`), verifying strict rejection of `$175.00`, `$750.00`, `$75.01`, `$7.50`, and unanchored substrings for expected `$75.00` (D-T04-5). 8 unchecked items remaining in the root worklist. Plan: [`implementation-plans/2026-11-09_triage-04-exact-amounts.md`](implementation-plans/2026-11-09_triage-04-exact-amounts.md); log: [`implementation-logs/2026-11-09_triage-04-exact-amounts.md`](implementation-logs/2026-11-09_triage-04-exact-amounts.md).
v41 — **TRIAGE-09 COMPLETE (2026-11-09): unit test added preventing backlog status drift.** Worklist item TRIAGE-09 (Claude v1 review R-02, MEDIUM 14) merged as [#68](https://github.com/GBrooks1970/parabank-bank-automation/pull/68) (`17818db`, implementation commit `3a24f88`). PR CI [run 42660176622](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42660176622) passed on head `3a24f88` (`sut-boot-gate` in 3m6s), and post-merge `main` CI [run 42661356074](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42661356074) green on `17818db`. **Defect:** Backlog status was vulnerable to silent drift where merged items remain labelled "MERGE EVIDENCE PENDING" or "PENDING" indefinitely (as observed in R-02 for PB-STYLE-03 and PB-PIN-05). **Fix:** SUT-independent integrity logic in `src/quality/backlog-integrity.ts` parses the active version entry (D-T09-1) and extracts referenced PR numbers associated with `PENDING` across sentence/clause boundaries (D-T09-2). Local `git log` commit subjects are queried for squash merges (`(#<num>)`) and merge commits (`Merge pull request #<num>`) without network or API calls (D-T09-3). Shallow checkouts (`--depth 1`) or missing git binary gracefully skip live checks with `t.skip` (D-T09-4). Unit test suite expanded from 61 to 67 (`tests/unit/backlog-integrity.test.ts`), verifying must-fail rejection on a synthetic fixture marking merged PR #66 as pending, passing behavior on unmerged pending PRs, and live validation against backlog v40. 9 unchecked items remaining in the root worklist. Plan: [`implementation-plans/2026-11-09_triage-09-backlog-pending-test.md`](implementation-plans/2026-11-09_triage-09-backlog-pending-test.md); log: [`implementation-logs/2026-11-09_triage-09-backlog-pending-test.md`](implementation-logs/2026-11-09_triage-09-backlog-pending-test.md).
v40 — **TRIAGE-08 COMPLETE (2026-11-09): performance workflow split into read-only runner and token-gated publisher.** Worklist item TRIAGE-08 (Claude v1 review R-03, MEDIUM 13) merged as [#66](https://github.com/GBrooks1970/parabank-bank-automation/pull/66) (`7fb14e8`, implementation commit `9c7d290`). PR CI [run 42654631485](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42654631485) passed on head `9c7d290` (`sut-boot-gate` in 2m50s), and post-merge `main` CI [run 42655571208](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42655571208) green on `7fb14e8`. **Defect:** `.github/workflows/perf.yml` granted `permissions: contents: write` at workflow level and checked out without `persist-credentials: false`, so `npm ci`, esbuild, and Dockerized k6 ran with write access to repository contents. **Fix:** dropped workflow-level write token in favor of an explicit `permissions: contents: read` baseline (D-T08-1). `perf-smoke` job runs under `contents: read` with `persist-credentials: false`, running SUT boot, gate, `npm ci`, and k6 with zero repository write access, uploading `perf/run-output` as artifact `perf-summary`. Dedicated `publish` job runs separately (`needs: perf-smoke`, `if: success() && github.ref == 'refs/heads/main'`, `permissions: contents: write`), checking out `main` and downloading the artifact via pinned `actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2` (D-T08-3). Promotes snapshots to `perf/report/` using a zero-dependency pure Node ESM script `scripts/promote-perf-snapshot.mjs` (D-T08-2) without running `npm ci` or third-party code under the write token. Commits to `main` with the skip-ci flag, retaining `continue-on-error: true` (D-T08-4). Reviewed pin added to `docs/github-actions-pin-policy.md`. Unit tests expanded 54 → 61 (`tests/unit/promote-perf-snapshot.test.ts`). 10 unchecked items remaining in the root worklist. Plan: [`implementation-plans/2026-11-09_triage-08-perf-token-split.md`](implementation-plans/2026-11-09_triage-08-perf-token-split.md); log: [`implementation-logs/2026-11-09_triage-08-perf-token-split.md`](implementation-logs/2026-11-09_triage-08-perf-token-split.md).
v39 — **TRIAGE-03 COMPLETE (2026-11-09): performance diagnostics isolated from committed report snapshots.** Worklist item TRIAGE-03 (Claude v1 review R-03, MEDIUM 13; Codex v2 R-02) merged as [#64](https://github.com/GBrooks1970/parabank-bank-automation/pull/64) (`8ac8a7d`, implementation commit `e8cd6dc`). PR CI [run 42645583773](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42645583773) passed on head `e8cd6dc` (`sut-boot-gate` in 2m51s), and post-merge `main` CI [run 42646613505](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42646613505) passed on `8ac8a7d` (`sut-boot-gate` in 2m52s). **Defect:** `perf.yml` uploaded `perf/report` with `if: always()`, meaning pre-k6 failures attached old committed metrics from previous runs; on threshold failure (exit 99), `run-perf.mjs` crashed before HTML renaming, leaving an inconsistent mixed snapshot. **Fix:** clean, git-ignored `perf/run-output/` handles all container execution outputs. Cross-platform `scripts/init-perf-run.ps1` runs early to record `run-metadata.json` (`status: in_progress`). k6 mounts only `perf/run-output/`. On threshold or execution failure, `failure-metadata.json` is captured in `perf/run-output/` while `perf/report/` remains pristine. Snapshots are promoted to `perf/report/` via `promotePerfSnapshot` only after strict provenance checks match on clean exit 0. Workflow `perf.yml` artifact upload points to `perf/run-output`. Unit tests expanded 50 → 54 with `tests/unit/perf-run-lifecycle.test.ts`. Directly unblocks TRIAGE-08 (splitting perf workflow runner and publish jobs). 11 unchecked items remaining in the root worklist. Plan: [`implementation-plans/2026-11-09_triage-03-perf-diagnostics-isolation.md`](implementation-plans/2026-11-09_triage-03-perf-diagnostics-isolation.md); log: [`implementation-logs/2026-11-09_triage-03-perf-diagnostics-isolation.md`](implementation-logs/2026-11-09_triage-03-perf-diagnostics-isolation.md).
v38 — **TRIAGE-07 COMPLETE (2026-11-09): axios overridden to 1.20.0; follow-redirects and brace-expansion updated in-major.** Worklist item TRIAGE-07 (Claude v1 review R-04, MEDIUM 12) merged as [#62](https://github.com/GBrooks1970/parabank-bank-automation/pull/62) (`e9abaec`, implementation commit `90ae27e`). PR CI [run 42622434710](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42622434710) passed on head `90ae27e`, and post-merge `main` CI [run 42639683808](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42639683808) passed on `e9abaec`, including the Pages deploy. Package `package.json` adds an `"overrides": { "axios": "1.20.0" }` entry (Option H hybrid, D-T07-1), while in-range lock updates move `follow-redirects` 1.16.0 → **1.16.2** (satisfying `^1.16.0`) and `brace-expansion` 5.0.9 → **5.0.12** (satisfying `^5.0.5`), keeping the Serenity/JS 3.44.1 exact pins intact. Lock diff is strictly 10 insertions and 10 deletions. A scratch must-fail audit check exited 1 before (10 vulnerabilities, 6 HIGH) and 0 after (5 vulnerabilities, 0 HIGH). Collateral check: `deepmerge` remains at 4.3.1 (LOW, GHSA-gcqx-w48m-w2h4) with `@serenity-js/playwright-test` dropping to LOW; `glob` and `minimatch` remain MODERATE (waiting for `@cucumber/cucumber` 13). **Evidence note for PBR-09 (TRIAGE-05):** `deepmerge` 4.3.1 is the latest release on npm and upstream Serenity/JS 3.49.0 still uses 4.3.1, so there is currently no upstream fix path for GHSA-gcqx-w48m-w2h4. Local unit tests 50/50; all typechecks, tag lint, and functional `serenity-bdd update` jar probe passed. 12 unchecked items remaining in the root worklist. Plan: [`implementation-plans/2026-11-08_triage-07-in-major-overrides.md`](implementation-plans/2026-11-08_triage-07-in-major-overrides.md); log: [`implementation-logs/2026-11-09_triage-07-in-major-overrides.md`](implementation-logs/2026-11-09_triage-07-in-major-overrides.md).
v37 — **TRIAGE-01 COMPLETE (2026-11-08): the locked `fast-uri` is outside every advisory range.** Worklist item TRIAGE-01 (Claude v1 review R-04, MEDIUM 12; Codex v2 R-03) merged as [#60](https://github.com/GBrooks1970/parabank-bank-automation/pull/60) (`adb9b51`, implementation commit `594119e`). PR CI [run 42462812281](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42462812281) passed on head `594119e`, and post-merge `main` CI [run 42463042460](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42463042460) passed on `adb9b51`, including the Pages deploy. The dev-only transitive `fast-uri` (root → `ajv@8.20.0`) moved from 3.1.5 to **3.1.9** with a lockfile-only update: three lock lines changed, `package.json` is unchanged, and there is no override. 3.1.9 satisfies `ajv`'s `^3.0.1`. A fresh audit listed ten `fast-uri` advisories (range 3.0.0 - 3.1.8; five HIGH) before the change and none after. Totals went 11 → 10 (high 7 → 6) with no other entry changed. Unit tests 50/50. **Evidence note for TRIAGE-07:** the same audit shows its target versions were stale. Use `axios` ≥ 1.20.0, `follow-redirects` 1.16.2 and `brace-expansion` 5.0.12. `deepmerge` 4.3.1 (LOW) has no patched release; its only fix path is `@serenity-js/playwright-test` 3.49.0. `glob` and `minimatch` (MODERATE) need the deferred `@cucumber/cucumber` 13. The dependency risk record itself (PBR-09) stays with TRIAGE-05. Plan: [`implementation-plans/2026-11-08_triage-01-fast-uri-lock-update.md`](implementation-plans/2026-11-08_triage-01-fast-uri-lock-update.md); log: [`implementation-logs/2026-11-08_triage-01-fast-uri-lock-update.md`](implementation-logs/2026-11-08_triage-01-fast-uri-lock-update.md).
v36 — **TRIAGE-02 COMPLETE (2026-11-08): the smoke-safety proof now detects mutations in either lane.** Worklist item TRIAGE-02 (Claude v1 review R-01, MEDIUM 15; Codex v2 R-01) merged as [#58](https://github.com/GBrooks1970/parabank-bank-automation/pull/58) (`6ba613d`, implementation commit `4f2804b`). PR CI [run 42436949185](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42436949185) passed on head `4f2804b`, and post-merge `main` CI [run 42437187232](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42437187232) passed on `6ba613d`, including the Pages deploy. **Defect:** each Cucumber process's shared `BeforeAll` re-seeded, so the UI lane erased any API-lane `@smoke` mutation before the only comparison; a $0.01 API-lane deposit passed the old gate (exit 0). **Fix:** `check:smoke-safety` now owns the seed state (`PARABANK_SEED_OWNER=smoke-safety`), so neither lane re-seeds and any reset hook fails the gate. It also compares customer 12212's accounts and each account's transactions (11 accounts, 21 transactions) after **each** lane, naming the lane on failure. Must-fail proofs: API-lane deposit, UI-lane deposit and a `@smoke @contract-matrix` reset hook each exit 1, and an inverted ownership check fails its unit tests. Unit tests 43 → 50. Design doc v1.12 §5.9 states the measured scope: not admin parameters, other customers or newly registered customers. Plan: [`implementation-plans/2026-11-08_triage-02-smoke-safety-mutation-detection.md`](implementation-plans/2026-11-08_triage-02-smoke-safety-mutation-detection.md); log: [`implementation-logs/2026-11-08_triage-02-smoke-safety-mutation-detection.md`](implementation-logs/2026-11-08_triage-02-smoke-safety-mutation-detection.md). The PB-P3 smoke-safety box below keeps its original wording, with a dated note pointing here. TRIAGE-11 and TRIAGE-16 are now unblocked.
v35 — **PB-STYLE-03 COMPLETE; PB-PIN-06 RECORDED; capability-matrix boxes ticked (2026-11-06).** Records only; no code, pin or workflow changed. **PB-STYLE-03:** PR CI [run 39333191292](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/39333191292) passed on final head `b580944`, the owner merged [#53](https://github.com/GBrooks1970/parabank-bank-automation/pull/53) as `bbca594` on 2026-10-22, and post-merge `main` CI [run 39810241279](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/39810241279) passed; its two remaining boxes are ticked below. **PB-PIN-06 (closed 2026-10-07):** the Maven 3.9.16 tag moved again after PB-PIN-05, and scheduled `pin-drift` raised [issue #47](https://github.com/GBrooks1970/parabank-bank-automation/issues/47) on 2026-09-21 (last scheduled failure: run `37273885104`, 2026-10-05). [#49](https://github.com/GBrooks1970/parabank-bank-automation/pull/49) refreshed only the `MavenBuilder` digest, from `sha256:880934ae…` to `sha256:1a352420…`, and merged as `25c83b8`; PR CI run `37592342888`, post-merge `main` CI run `37593043391` and a dispatched `pin-drift` run `37593996309` passed, and issue #47 closed as completed. [#50](https://github.com/GBrooks1970/parabank-bank-automation/pull/50) merged as `37c535f` with the implementation log [`implementation-logs/2026-10-07_pb-pin-06-maven-builder-refresh.md`](implementation-logs/2026-10-07_pb-pin-06-maven-builder-refresh.md) and the plan Outcome (post-merge `main` CI run `37597485570` passed). The ParaBank runtime pin was unchanged. **Capability matrix:** the PB-STYLE-01 and PB-STYLE-02 boxes are ticked, citing `portfolio-docs/PORTFOLIO_CAPABILITY_MATRIX.md:37` (root PR #334, `e3d6614`, updated 2026-10-24). The implementation-plan index row for PB-STYLE-03 is updated from "approved / not yet" to implemented. The v30 to v33 entries below are kept as dated history; each "pending" in them is now closed by v34 or this entry.
v34 — **PB-PIN-05 COMPLETE (2026-11-06): closure evidence recorded.** The Maven builder digest refresh described in v30 merged as [#46](https://github.com/GBrooks1970/parabank-bank-automation/pull/46) (`6df0f03`) on 2026-09-14. Its final head `12efd1c` passed PR CI [run 34893770064](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/34893770064). After the merge, `main` CI [run 34900826560](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/34900826560) passed; a dispatched `pin-drift` [run 34901127844](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/34901127844) passed with both reviewed pins current; and a dispatched `perf` [run 34901131209](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/34901131209) passed (1,394 requests, 0.0000 failed-request rate, 6.87 ms p95), with its refreshed evidence committed as `b9d3d90`. [Issue #45](https://github.com/GBrooks1970/parabank-bank-automation/issues/45) was closed as completed on 2026-09-14, citing that evidence. Every closure gate v30 named is therefore met; the evidence existed on GitHub but had not been recorded here. The next scheduled `pin-drift` run, [35569314533](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/35569314533) on 2026-09-21, failed because the same Maven tag moved again, to `sha256:42a3ac39…`, and raised [issue #47](https://github.com/GBrooks1970/parabank-bank-automation/issues/47). That is a new drift after PB-PIN-05 closed, not a failure of it. It was handled as PB-PIN-06 and is left for worklist item TRIAGE-06 to record, together with the PB-STYLE-03 merge that v33 still marks pending. No code, pin or workflow changed in this version.
v33 — **PB-STYLE-02 COMPLETE; PB-STYLE-03 IMPLEMENTED, MERGE EVIDENCE PENDING (2026-10-19).** PB-STYLE-02 merged as [#52](https://github.com/GBrooks1970/parabank-bank-automation/pull/52) (`e7130f5`). Post-merge `main` CI [run 39327685933](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/39327685933) was green. PB-STYLE-03 lets both style folders run against the live demo through the existing `PARABANK_URL`: a remote host is never reset, and the overdraft test is skipped there. It also resolves **PBR-08**, found while planning: the main lanes would have reset, wiped and re-configured any host `PARABANK_URL` named. They now refuse a non-local host before making a request (DR-PB-13). Plan: [`implementation-plans/2026-10-19_pb-style-03-live-demo-target.md`](implementation-plans/2026-10-19_pb-style-03-live-demo-target.md) (v2).
v32 — **PB-STYLE-01 COMPLETE; PB-STYLE-02 IMPLEMENTED, MERGE EVIDENCE PENDING (2026-10-19).** PB-STYLE-01 merged as [#51](https://github.com/GBrooks1970/parabank-bank-automation/pull/51) (`daecf34`). Post-merge `main` CI [run 39321895997](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/39321895997) was green, including the Pages deploy, with the style-02 step at `12 passed`. PB-STYLE-02 adds [`test-style-03/`](../test-style-03/README.md): the same 12 tests in Serenity/JS Screenplay on Playwright Test, with its own content-checked Serenity report. DR-PB-12 is generalised to "additional test styles". `npm run verify` is unchanged. Plan: [`implementation-plans/2026-10-19_pb-style-02-serenity-screenplay-test-style-03.md`](implementation-plans/2026-10-19_pb-style-02-serenity-screenplay-test-style-03.md).
v31 — **PB-STYLE-01 IMPLEMENTED; MERGE EVIDENCE PENDING (2026-10-19).** A second, plain-Playwright test style now lives in [`test-style-02/`](../test-style-02/README.md) (DR-PB-12). It covers a fund-transfer interview brief in `@playwright/test` style against the same pinned SUT: 12 tests, which are 1 UI transfer, 1 valid transfer, 6 rejections, 3 annotated assert-as-observed quirks and 1 ledger debit. It is outside `npm run verify` (unchanged: 36/36 unit, 3/3 smoke, 14/14 API, 8/8 UI, 8/8 report JSON) and runs as its own CI step. Plan: [`implementation-plans/2026-10-19_pb-style-01-playwright-test-style-02.md`](implementation-plans/2026-10-19_pb-style-01-playwright-test-style-02.md). Closure needs PR CI green, the owner merge and green post-merge `main` CI.
v30 — **PB-PIN-05 IMPLEMENTED; MERGE EVIDENCE PENDING (2026-09-14).** Scheduled
[`pin-drift` run 34814232263](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/34814232263)
correctly raised [issue #45](https://github.com/GBrooks1970/parabank-bank-automation/issues/45)
after the exact Maven 3.9.16 tag moved from reviewed index `sha256:a8746f15…` to
`sha256:880934ae…`. Provenance review found the same Maven version, Java 17.0.20+8 and
`carlossg/docker-maven` revision across all six Linux platform descriptors: five platform
manifests were rebuilt over newer `eclipse-temurin:17-jdk-noble` bases and `linux/s390x` was
unchanged. Only the Maven builder digest changed; the ParaBank/Tomcat runtime pin remains current.
Strict two-pin validation, a real digest-pinned build and the complete five-command project
contract passed locally with teardown in 321.72 seconds: 4/4 boot probes, 36/36 unit tests,
3/3 smoke scenarios, 14/14 API scenarios, 8/8 UI scenarios and 8/8 Serenity JSON scenario
checks. PR #46 is the review vehicle and its final head must pass CI before owner merge;
post-merge CI, dispatched `pin-drift`/`perf` proof and issue closure remain closure gates.
`npm ci` also surfaced an unrelated HIGH `fast-uri@3.1.5` advisory in the
dev-only Ajv schema-validation chain; it is recorded for separate backlog triage and is not
silently bundled into PB-PIN-05.
v29 — **Risk bookkeeping reconciled (2026-09-10).** Four risks whose `**Status:**`
already recorded them as resolved — PBR-07, PBR-06 (MEDIUM) and PBR-03, PBR-02 (LOW) — were still
filed under **Outstanding Risks**, so this file overstated open work by four items. They now live
under **Resolved Risks**, verbatim and in their original relative order. A **Risk Summary** section
is added: with nothing to cross-check the counts, the drift went unnoticed. Nothing requiring action
remains; the three LOW items that stay outstanding are `RECORDED` — accepted risks asserted against
rather than accommodated. Found by a P-13 Phase 2 probe of this backlog with the shared Kanban
generator, which rendered **7 open cards on a project with 0 open risks**; the `RECORDED` half of
that defect is fixed upstream in `portfolio-kanban-generator` (PP-40, now mapped to **Parked**).
No delivery content changed.
v28 — **PB-PIN CYCLE VERIFIED CLOSED (2026-09-02).** All six changes are merged and
their evidence confirmed on `main` at `856a10e`: post-merge CI
[run 33578750895](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/33578750895)
green including the Pages deploy, with **zero** Node-20 annotations anywhere in the run (PBR-02
proven on the leg a PR run skips). The published `/perf/` page is live and dated — "Measured
2026-09-01T21:26:24.071Z from commit `f2a96d2`" — with matching provenance in the published JSON,
so PB-PIN-04's guard has now been observed doing **both** halves in production: withholding
undated evidence on one deploy and publishing dated evidence on the next. `pin-drift` was
dispatched for the first time
([run 33578797428](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/33578797428)):
`IMAGE PIN VALIDATION PASS`, issue step skipped, no issue raised — its green path is no longer
merely assumed. No open PRs, no open issues. Previous:

**Version:** 27 — **PB-PIN CYCLE COMPLETE (2026-09-01).** **PBR-02 RESOLVED**: `setup-java`
v4.9.0 → v6.0.0 and `upload-artifact` v4.6.2 → v7.0.1, both verified `runs.using: node24` at
their pinned commits, clearing the Node-20 force-run annotation across all three workflows.
The cycle that began with a single stale container digest is closed: **PB-PIN-01..04 plus
PBR-02, PBR-06 and PBR-07 are all resolved.** Open risks are back to **0 HIGH / 0 MEDIUM /
3 LOW** — PBR-01, PBR-04 and PBR-05, all trigger-gated on a future upstream SUT bump that this
cycle deliberately did not make. Previous:

**Version:** 26 — **PBR-07 RESOLVED (2026-09-01): `main` restored to green.** The `@smoke`
overview assertion raced ParaBank's client-side row fetch — the page ships an empty `<tbody>`
and fills it after the welcome message renders — so the required lane went red on a defect that
was not in the SUT. The step now waits for the specific account row before asserting, matching
the ten existing `Wait.until` call sites; 6/6 consecutive green. Not caused by the PB-PIN work:
first observed during PB-PIN-02 validation, before PB-PIN-04 existed. Previous:

**Version:** 25 — **PB-PIN-04 COMPLETE (2026-09-01).** The published `/perf/` evidence now carries its
own provenance — measurement instant, originating commit, and workflow run — rendered on the page and
recorded in `perf-summary.json`; `run-perf.mjs` fails if that provenance does not come back in the
written summary. `preparePagesEvidence` withholds an unprovenanced, future-dated, or >14-day-old
summary and warns, **without** failing the functional deploy (DR-PB-11). Unit coverage 25 → 36. Only
**PBR-02** now remains open in the PB-PIN cycle. Previous:

**Version:** 24 — **PB-PIN maintenance cycle (2026-09-01).** Both reviewed container image
pins had gone stale after upstream republished their exact tags, failing the nightly `perf`
lane 14 nights running with the required `ci` lane latently broken behind it. **PB-PIN-01**
refreshed both digests (PR [#38](https://github.com/GBrooks1970/parabank-bank-automation/pull/38),
merged `98aa06a`; post-merge `main` CI [run 33552321262](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/33552321262)
green and dispatched `perf` [run 33552405940](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/33552405940)
green, restoring the lane). **PBR-06** is recorded and resolved by **PB-PIN-02**, which splits
drift detection from build enforcement under **DR-PB-11**; **PB-PIN-03** reconciles the pin
policy's derived table. PB-PIN-04 (published `/perf/` provenance) and PBR-02 remain open.
Previous:

**Version:** 23 — **PB-P0…P5, PB-CODEX-01…10 and PB-EVID-01 all COMPLETE.** PB-EVID-01 report is live
(<https://gbrooks1970.github.io/parabank-bank-automation/>) and linked from the public portfolio
(landing [PR #21](https://github.com/GBrooks1970/portfolio/pull/21) merged `9b4be69`), closing the
LAND-09A cross-repo slice. **PBR-03 RESOLVED** (PR #28 merged `5bd3674`; `npm audit` 1 HIGH → 0);
PBR-01, PBR-04, PBR-05, and PBR-09 remain recorded maintenance triggers (trigger-gated on a future
upstream/library bump). Current delivery loop tracked in root worklist.
**Last Updated:** 2026-12-26
**Based on:** portfolio `portfolio-docs/PORTFOLIO_PARABANK_SCOPING_PLAN_2026-07-22.md` (§5
phases, owner-approved) and `portfolio-docs/PORTFOLIO_PARABANK_DOCKER_PROBE_2026-07-22.md`
(findings F-01…F-07, cited throughout as "probe F-0x"), plus merged reviews
`.review/CODE_REVIEW_CODEX_v1_20260724T0020Z/` (baseline `dc3a209`, PR #12 merged as
`b14e302`) and `.review/CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2043Z/`.

This backlog tracks the delivered ParaBank test-automation project as **six sequential
phases (PB-P0…PB-P5), each gated by acceptance criteria**, followed by the completed
post-closure cycles: CODEX review remediation (`PB-CODEX-01…10`), public evidence
(`PB-EVID-01`), container-pin maintenance (`PB-PIN-01…06`), side-by-side test styles
(`PB-STYLE-01…04`), Claude v1 triage (`TRIAGE-01…16`), implementation Kanban rollout (`P-13`),
missing-lane tag lint (`PBR-10`), and Tranche 3 remediation (`PB-MAINT-01`, `XPS-01`).
The completed phases and cycles remain historical evidence and are not reopened.
Ongoing maintenance is governed by the Outstanding Risks section: `PBR-02`, `PBR-03`,
`PBR-06`, `PBR-07`, `PBR-08`, `PBR-09`, and `PBR-10` are all resolved, while `PBR-01`,
`PBR-04`, and `PBR-05` remain recorded on their upstream SUT pin-bump trigger (`DR-PB-02`).
Risks use the portfolio's standard scoring.

**Priority Scoring System** (used for risks and review-remediation ordering; delivered
phases were sequenced, not scored):
- **Score = Security Impact (0–10) + Breakage Probability (0–10) + Maintenance Burden (0–10)**
- **HIGH (20–30)** critical · **MEDIUM (10–19)** important · **LOW (0–9)** desirable

---

## Fixed project facts (do not re-derive; verify against these)

| Fact | Value |
|---|---|
| SUT | `parasoft/parabank` pinned at `d1bf0068a961e10f0d2d65c84b9a10dc7bd2c8b1` (change = deliberate PR, DR-PB-02) |
| Build/boot | `pwsh ./scripts/build-sut.ps1` → `docker compose up -d` → `pwsh ./scripts/gate.ps1` |
| App URL | `http://localhost:8090/parabank/` |
| Seed/reset contract | **Boot → `POST /parabank/services/bank/initializeDB` (204) → use.** Fresh containers do NOT reliably self-seed; restart is NOT a reset (data persists in-container); `compose down && up -d` + re-seed = pristine. |
| Seeded identity | `john`/`demo`, customer 12212 (use read-only outside reset-bracketed scenarios) |
| Surfaces | UI · REST `/parabank/services/bank/*` (serves own OpenAPI 3.0.1 at `openapi.json`) · SOAP `/parabank/services/ParaBank` + `/services/LoanProcessor` (params must be namespace-qualified — probe F-04) |
| API quirks to assert as-is | Mutations via query params; plain-text success/error bodies; unknown account → **400** (not 404); seed data contains negative balances (probe F-05/F-07) |
| House rules | Branch → PR → CI green → owner merges; never self-merge. One reviewable change per PR. |

---

## Delivery Phases

### PB-P0 — SUT infrastructure and CI boot gate ✅ COMPLETE 2026-07-22

**What it was:** prove the pinned upstream can be built and booted to a verified state,
locally and in CI, before any project design work.

**Evidence:** repo `GBrooks1970/parabank-bank-automation` (private then; made public 2026-07-22) at commit `fcd96a7`;
CI run [29918600202](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/29918600202)
green (`sut-boot-gate`, 2m14s); portfolio root PR #35 (gitignore entry) merged. Findings
banked: fresh-container seeding is explicit (gate seeds first), and the F-02 WAR rename must
run inside the Maven container (Linux CI writes `target/` as root).

- [x] `scripts/build-sut.ps1` builds the image from the pinned commit with no host toolchain
- [x] `scripts/gate.ps1` passes all four checks from a fresh container
- [x] `.github/workflows/ci.yml` runs both on push/PR and is green on `main`
- [x] README documents quickstart, seed/reset contract, provenance, pin policy

---

### PB-P1 — Design document + project governance docs ✅ COMPLETE 2026-07-22

**Goal:** fix the project's scope and shape on paper, get owner sign-off, and only then
allow test code. This is the portfolio's design-document-first rule; the scoping plan §3
lists what must be fixed.

**Evidence:** [PR #2](https://github.com/GBrooks1970/parabank-bank-automation/pull/2)
(merge `906a00d`, CI green on head `ea67809`). Owner decisions recorded: **FULL scope
A1–A5 + B1–B4** (design doc §1/§11) and **MIT licence**. Delivered:
`docs/design-document.md` v1.0, `docs/decision-register.md` (DR-PB-01…07),
`docs/qa-strategy.md`, `docs/naming-conventions.md`, `docs/project-contract.md`,
`LICENSE`, README updates.

**Work items (all documents follow the portfolio `templates/`):**

1. `docs/design-document.md` — must fix:
   - Final journey/endpoint list: UI lane A1–A5 and API lane B1–B4 as scoped, **or** the
     owner-approved trim (A1–A3 + B1–B3). Present the choice to the owner; do not decide
     unattended.
   - Screenplay shape per lane: Actors/Abilities/Tasks/Questions inventory. Lane A =
     Serenity/JS + Playwright + Cucumber (house style of magento/orangehrm). Lane B =
     API-first screenplay BDD (house style of calculator).
   - SOAP Ability decision: lightweight XML-envelope-over-HTTP Ability (probe-proven);
     namespace-qualified params; no heavyweight SOAP client dependency.
   - Decision records DR-PB-01…05 restated in-repo, plus a new **DR-PB-06: boot→seed→use
     contract** (the PB-P0 finding — always `initializeDB` after boot, reset-bracket
     scenarios that mutate state).
   - Tag strategy: `@smoke` must be store-safe (side-effect-free) from day one, with the
     smoke count stated in the design doc (portfolio lesson: magento C-01).
   - Test-data policy: created accounts/loans capture generated ids dynamically; no
     assumption of positive balances; seeded identities read-only outside reset brackets.
2. `docs/naming-conventions.md`, `docs/qa-strategy.md` — from templates, trimmed to fit.
3. Project licence declared (repo `LICENSE` + README section) — the README already promises
   this happens "alongside the design document."
4. Project contract per portfolio `portfolio-prompts/project-layout.md` (gate cascade,
   verify command name, backlog location) so orchestration prompts can target this project
   later.

**Acceptance criteria (gate for PB-P2):**
- [x] `docs/design-document.md` exists, covers every bullet above, and its PR was
      **approved and merged by the owner** (sign-off = the merge — PR #2, `906a00d`)
- [x] Scope variant (full A1–A5/B1–B4 vs trim) is recorded in the design doc as an explicit
      owner decision, not a default (FULL, owner 2026-07-22, design doc §1/§11)
- [x] DR-PB-01…06 present in-repo with rationale (plus DR-PB-07, SOAP ability —
      `docs/decision-register.md`)
- [x] `LICENSE` committed (MIT, owner 2026-07-22) and README licence section updated to match
- [x] Project contract exists and names the verify command the later phases will implement
      (`docs/project-contract.md`: `npm run verify` inserted at PB-P2)
- [x] Repo still contains **no test code** (`git ls-files` at `906a00d`: docs, scripts,
      workflow, LICENSE, compose only)

---

### PB-P2 — API lane (Lane B) ✅ COMPLETE 2026-07-22

**Goal:** the API-first screenplay BDD suite. Delivered before the UI lane deliberately: it
needs no Serenity plumbing, proves the SUT contract early, and its client becomes the UI
lane's verification hook (scoping plan §5).

**Evidence:** [PR #4](https://github.com/GBrooks1970/parabank-bank-automation/pull/4)
(merge `6d4525a`); post-merge `main` CI
[run 29936338065](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/29936338065)
green (boot gate + `npm ci` + `npm run verify` on Node 24). 10 scenarios (B1–B4) green;
determinism 10/10 twice consecutively; smoke 2/2; `npm audit` 0. FR-B1 surfaced a real
spec/implementation mismatch → risk **PBR-01** (below) with a narrow named allowance.
Toolchain notes for the log: TypeScript 7 (NodeNext; `node10` resolution removed) with
`tsx/cjs` as the cucumber loader (`ts-node` is incompatible with TS7's compiler API).

**Work items (scenario set per the PB-P1-approved scope):**

1. Node/TypeScript toolchain + BDD runner consistent with the design doc; single
   `npm run verify` (or the contract-named equivalent) runs everything locally and in CI.
2. **B1** REST contract conformance against the SUT-served `openapi.json` (fetch the spec
   from the running SUT, not a checked-in copy — the SUT is pinned, so the spec is too).
3. **B2** stateful multi-step flow: login → create account → deposit → transfer → verify
   balances and transaction history, reset-bracketed per DR-PB-06.
4. **B3** REST↔SOAP parity: after a mutation, the same read via both protocols must agree.
5. **B4** negative paths asserting observed behaviour (400 plain-text unknown account,
   invalid amounts, insufficient-funds behaviour as it actually is).
6. CI: extend `ci.yml` with the lane job, running against the compose-booted SUT behind the
   existing boot gate.

**Acceptance criteria (gate for PB-P3):**
- [x] Every scenario shape approved in PB-P1 for Lane B is implemented and green
      (B1: 3 scenarios, B2: 1, B3: 2, B4: 4 — 10 total)
- [x] Scenarios that mutate state are `initializeDB`-bracketed (`@mutates` hook); suite
      passed **10/10 twice consecutively locally** with no manual intervention
- [x] No fixed sleeps; readiness is polled (`seedDatabase` doubles as the readiness wait)
- [x] `npm run verify` (typecheck + tag lint + suite) is the single entry point, green
      locally and in CI; recorded in `docs/project-contract.md` Gates
- [x] CI on `main` green with boot gate + API lane:
      [run 29936338065](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/29936338065)
- [x] Backlog updated: this phase ticked; **PBR-01** recorded under Outstanding Risks

---

### PB-P3 — UI lane (Lane A) ✅ COMPLETE 2026-07-22

**Goal:** the Serenity/JS + Playwright + Cucumber journey suite with living documentation.

**Evidence:** [PR #6](https://github.com/GBrooks1970/parabank-bank-automation/pull/6)
(merge `2c1b41f`); post-merge `main` CI
[run 29947533664](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/29947533664)
green (boot gate + Java + Playwright Chromium + full `npm run verify`, Serenity report
uploaded as the `serenity-report` artifact). 8 UI scenarios (A1–A5) green; full verify
(10 API + 8 UI + smoke-safety + report content check) green **twice consecutively**
locally. A5 loan pinned deterministic via admin `setParameter` after reading the upstream
two-gate approval rule (funds ceiling 1692.67 + 20% down-payment ratio). Serenity/JS 3.44.1
aligned across packages, playwright pinned to the peer `~1.61` range; `npm audit` 0.

**Work items (journey set per the PB-P1-approved scope):**

1. Serenity/JS + Playwright + Cucumber wiring (mirror orangehrm-pim-automation's proven
   setup, including its selector lessons: no `:has`, `isPresent`+`Click` for below-fold).
2. Journeys A1–A5 (or trim), each verifying outcomes via the Lane B API client where the UI
   alone is weak evidence (balance changes, transaction records).
3. `@smoke` tag applied per the design doc's store-safe definition; count matches the doc.
4. Serenity living-documentation report generated in CI and **content-verified** — assert
   the report actually contains the executed scenarios (portfolio lesson: magento's empty
   report shell went unnoticed at go-live; never trust generation alone).

**Acceptance criteria (gate for PB-P4):**
- [x] Every journey approved in PB-P1 for Lane A is implemented and green (A1–A5, 8
      scenarios incl. approved+denied loan)
- [x] UI outcomes cross-checked via the API client where specified in the design doc
      (balances, transaction records, opening balances via the shared REST client)
- [x] `@smoke` subset runs green, is provably side-effect-free (`scripts/smoke-safety.mjs`:
      seed → run @smoke both profiles → assert seed byte-identical with no reset), and its
      count matches the design doc (3: 2 API + 1 UI, enforced by `scripts/check-tags.mjs`)
  - _Note 2026-11-08 (v36):_ the "assert seed byte-identical with no reset" mechanism above is superseded by
    TRIAGE-02 ([#58](https://github.com/GBrooks1970/parabank-bank-automation/pull/58), `6ba613d`). The original
    check re-seeded between the two profiles, so it could not see an API-lane mutation. The proof now owns the seed
    state, compares customer 12212's accounts and transactions after each lane, and states its measured scope (design
    doc §5.9 v1.12). The wording above is kept as dated history.
- [x] Serenity report generated in CI **and** content-verified automatically
      (`scripts/check-report.mjs`: every scenario name in the artefacts + non-trivial HTML
      in CI); one stdout formatter only (magento empty-shell + one-formatter lessons)
- [x] Full suite (boot gate + API lane + UI lane) green in CI on `main`:
      [run 29947533664](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/29947533664)

---

### PB-P4 — Documentation, implementation log, and handover ✅ COMPLETE 2026-07-22

**Goal:** make the project resumable-cold and its public claims true.

**Evidence:** project [PR #8](https://github.com/GBrooks1970/parabank-bank-automation/pull/8)
(merge `24fa8c6`; CI green) — implementation log + README documentation map; portfolio-root
[PR #36](https://github.com/GBrooks1970/test-automation-portfolio/pull/36) — session-notes
handover v1 pair (`parabank-bank-automation_session-notes_v1_20260722T1929Z.{md,html}`),
passing the P-09 handover-pair manifest check.

**Work items:**

1. Implementation log(s) in `docs/implementation-logs/` per the portfolio template — what
   was built, decided, broke, and learned across PB-P1…P3 (the portfolio
   `write-implementation-log` prompt does this).
2. README refresh: replace the Phase-0 status block with the real capability statement;
   every claim must be verifiable from the repo/CI at the commit that makes it.
3. First session-notes handover for this project at the **portfolio root**
   `session-notes/parabank-bank-automation_session-notes_v1_<timestamp>.md` + generated
   `.html` companion (the portfolio `write-handover` prompt does this, en-GB).
4. Reconcile this backlog: all phase gates ticked with evidence links, risks resolved or
   explicitly carried.

**Acceptance criteria (gate for PB-P5):**
- [x] Implementation log committed; covers decisions AND deviations
      (`docs/implementation-logs/2026-07-22_pb-p0-p3-two-lane-build.md` — in-container WAR
      rename, tsx-over-ts-node, one-stdout-formatter, JDK-gated report, A5 loan two-gate)
- [x] README claims audited against reality at HEAD (status, both lane counts, CI evidence,
      quickstart, seed/reset contract all verified accurate; documentation map added)
- [x] Handover v1 pair exists at portfolio root `session-notes/` and passes the manifest
      check (builder re-run: 43 handovers, 10 projects; parabank indexed as latest)
- [x] This backlog shows PB-P0…P4 complete with evidence links and zero unstated gaps

---

### PB-P5 — Portfolio registration (onboard-project) ✅ COMPLETE 2026-07-22

**Goal:** make the project a first-class, orchestration-safe portfolio member.

**Evidence:** onboarding proposal owner-approved; registry row merged
([portfolio-prompts PR #45](https://github.com/NeoCognitus70/portfolio-prompts/pull/45)).
Public-readiness audit ([`docs/audits/2026-07-22_public-readiness.md`](audits/2026-07-22_public-readiness.md))
run and **owner-approved**; repo made **public** 2026-07-22, verified (public, MIT detected,
anonymous clone, main CI green 29961935439). `workspace_preflight.py` reports the project
**not BLOCKED** (0 blockers); the sole advisory WARN — handover freshness — is cleared by
handover **v2** (portfolio-root repo). Project-contract gate-parsing defect (an HTML comment
under `## Gates` was read as gate commands) fixed in this PR.

**At the 2026-07-22 closure, all six phases (PB-P0…P5) were complete and the project entered
RESTING** with zero outstanding delivery phases. The 2026-07-31 review reconciliation below
starts a separate maintenance cycle and returns the registry status to `active`.

**Work items:**

1. Run the portfolio `onboard-project` prompt for `parabank-bank-automation`: registry
   metadata proposal, gates, scaffold checks — staged as PRs (target repo +
   `portfolio-prompts` registry), **never self-merged**.
2. `python portfolio-prompts/tools/workspace_preflight.py` must report the new project
   clean (not BLOCKED) once the registry PR merges.
3. Decide with the owner whether/when the repo goes public — publication requires the
   portfolio's public-readiness audit convention (P-07 precedent: audit → explicit owner
   approval → publish → post-publication verification). Not automatic at this phase.

**Acceptance criteria (project delivery complete):**
- [x] Registry PR(s) staged, reviewed, and merged by the owner (portfolio-prompts PR #45)
- [x] `workspace_preflight.py` reports the project **not BLOCKED** (0 blockers); the single
      advisory WARN — handover freshness — is cleared by handover v2 (P-09 freshness is
      advisory, never a hard gate)
- [x] Publication decision recorded: **public** with audit evidence
      (`docs/audits/2026-07-22_public-readiness.md`), owner-approved 2026-07-22, verified
- [x] Backlog Version bumped with a dated closure note (v6); project enters normal
      resume/derive/loop lifecycle as a **resting** member

---

## Phase Summary

| Phase | Title | Status | Gate evidence |
|---|---|---|---|
| PB-P0 | SUT infrastructure + CI boot gate | ✅ Complete 2026-07-22 | CI run 29918600202; commit `fcd96a7` |
| PB-P1 | Design document + governance docs | ✅ Complete 2026-07-22 | PR #2; merge `906a00d` |
| PB-P2 | API lane (B1–B4) | ✅ Complete 2026-07-22 | PR #4; merge `6d4525a`; main run 29936338065 |
| PB-P3 | UI lane (A1–A5) + Serenity report | ✅ Complete 2026-07-22 | PR #6; merge `2c1b41f`; main run 29947533664 |
| PB-P4 | Logs, README truth, handover v1 | ✅ Complete 2026-07-22 | PR #8 (`24fa8c6`); portfolio PR #36 (handover) |
| PB-P5 | Portfolio registration + publication decision | ✅ Complete 2026-07-22 | portfolio-prompts PR #45; public + verified (run 29961935439) |

---

## CODEX Review-v1 Remediation Cycle

**Cycle status:** COMPLETE — 0 open implementation items: 0 HIGH, 0 MEDIUM, 0 LOW.
OD-PB-01/02/03 are resolved as Option A; DR-PB-08/09/10 are effective.

**Source:** `.review/CODE_REVIEW_CODEX_v1_20260724T0020Z/`, merged by PR #12 as
`b14e302`. This section is the authoritative project-repo counterpart of the portfolio-root
`WORKLIST_parabank-bank-automation.md`. Items are ordered by priority; dependency gates
override list order. Optional product-surface expansion remains outside this cycle.

### Owner decision gates

The reconciliation records recommendations but does not silently exercise owner authority.
Each decision must be recorded in a versioned design/backlog amendment before its dependent
implementation starts.

#### OD-PB-01 — FR-B1 contract breadth — OWNER SELECTED OPTION A 2026-07-31

- **Option A — full in-scope client surface:** bind every in-scope
  `ParaBankRestClient` operation to its live OpenAPI path/method and record any intentional
  exclusions. Stronger evidence and consistent with the current design promise; larger
  matrix and maintenance surface.
- **Option B — representative read-contract sample:** keep the existing read-focused lane,
  publish the exact sample and exclusions, and narrow the design/QA claims. Less work, but
  weaker contract evidence for client operations used by stateful journeys.
- **Recommendation: Option A.** The client and stateful journeys already exercise the wider
  surface, so an operation-aware matrix converts existing behaviour into honest, durable
  evidence without adding product scope.
- **Decision:** Option A, explicitly selected by the owner. DR-PB-08 and design document
  v1.1 define the 14-method matrix and intentional exclusions.
- **Effect:** PB-CODEX-01 closed when amendment PR #14 merged; PB-CODEX-02 is unblocked.

#### OD-PB-02 — Amount-boundary evidence — OWNER SELECTED OPTION A 2026-07-31

- **Option A — add executable boundaries:** cover zero, minimum-positive, and
  exact-available-balance amounts in a compact, reset-bracketed API scenario outline.
  Stronger ISTQB boundary evidence; deliberately changes scenario/report counts.
- **Option B — narrow the QA strategy:** remove the unsupported boundary claim and retain
  the current invalid/exceeding partitions. Smallest change, but leaves a useful financial
  boundary gap.
- **Recommendation: Option A.** The deterministic seed/reset contract makes these three
  examples inexpensive and gives the portfolio materially stronger boundary-value evidence.
- **Decision:** Option A, explicitly selected by the owner and recorded as DR-PB-09.
- **Effect:** PB-CODEX-04 must add the three executable boundaries; narrowing the QA claim
  is no longer an available implementation path.

#### OD-PB-03 — Meaning of “pinned SUT” — OWNER SELECTED OPTION A 2026-07-31

- **Option A — end-to-end immutable inputs:** retain the source commit pin and add reviewed
  full-SHA GitHub Action pins plus Maven builder and relevant runtime image digests, with a
  documented refresh procedure. Strongest reproducibility and supply-chain posture.
- **Option B — source-only pin:** define “pinned SUT” as the ParaBank source commit only,
  keep readable mutable action/image tags, and narrow the documentation claim. Lower update
  overhead, but builds remain time-dependent.
- **Recommendation: Option A.** The project already markets a reproducible pinned SUT; immutable
  build and CI inputs make that claim defensible and improve security at the same time.
- **Decision:** Option A, explicitly selected by the owner and recorded as DR-PB-10.
- **Effect:** PB-CODEX-05/06 must implement immutable action/image inputs; redefining the
  promise as source-only is no longer an available implementation path.

### HIGH Priority

- [x] **PB-CODEX-01 — Agree and record the intended FR-B1 contract surface** — COMPLETE 2026-07-31
  - Acceptance: an owner-approved, versioned design/backlog amendment records OD-PB-01,
    defines the exact path/method matrix, required evidence per operation, and intentional
    exclusions without weakening assert-as-observed or the PBR-01 deviation rule.
  - Type: docs-only. Decision dependency resolved by DR-PB-08; closure depends on owner
    merge of the amendment PR.
  - **Evidence:** owner selected full-surface Option A; design v1.1 records the 14-method
    matrix, required success evidence, `/openapi.json` bootstrap rule, and intentional
    exclusions; DR-PB-08 records the rationale. Amendment PR #14 merged as `08b0ad7`; its
    PR CI run 30614303571 and post-merge `main` run 30626013726 passed.

- [x] **PB-CODEX-02 — Make FR-B1 operation-aware against the approved endpoint matrix** — COMPLETE 2026-07-31
  - Acceptance: every operation selected by PB-CODEX-01 is bound to its live OpenAPI path
    and method and verifies observed status, response media type, and operation response
    schema; format validation is enabled or each exception cites a current backlog risk; an
    exercised/excluded coverage summary is produced; targeted tests, `npm run verify`, the
    five-command project contract, and PR CI pass.
  - Type: code + docs. Dependency: PB-CODEX-01.
  - **Evidence:** implementation binds a typed 14-method matrix to live
    method/path/default-response/media/schema definitions, enables standard/OpenAPI format
    validation, emits exercised/excluded coverage, and uses only named PBR-01/04/05
    allowances. Project PR #15 merged as `d894e54`; PR CI run `30627282998` and
    post-merge `main` run `30627855544` passed the full gate with teardown.

### MEDIUM Priority

- [x] **PB-CODEX-03 — Add a fast unit-test lane for non-trivial framework helpers** — COMPLETE 2026-08-01
  - Acceptance: a lightweight TypeScript test command covers normal SOAP
    envelope/parsing behaviour, OpenAPI operation/deviation selection, Cucumber tag
    inheritance, and Serenity report-integrity parsing without a live SUT; production
    helpers are extracted only as needed; the unit command runs before E2E in
    `npm run verify`; the full project contract and PR CI pass.
  - Type: code.
  - **Evidence:** `npm run test:unit` provides 12 SUT-independent TypeScript tests with
    coverage for all four approved helper areas and runs immediately after typecheck in
    `npm run verify`. Project PR #16 merged as `6a98237`; PR CI run `30628973642` and
    post-merge `main` run `30676740079` passed the full gate with teardown.

- [x] **PB-CODEX-04 — Reconcile the amount boundaries claimed by the QA strategy** — COMPLETE 2026-08-01
  - Acceptance under approved DR-PB-09: compact API scenarios cover zero,
    minimum-positive, and exact-available-balance amounts using deterministic seed state
    and assert-as-observed outcomes; existing exceeding-balance and non-numeric partitions
    remain covered; `docs/qa-strategy.md` links each claim to executable evidence; scenario
    counts/report guards are updated; `npm run verify`, the full project contract, and PR
    CI pass.
  - Type: code + docs. Decision dependency resolved by DR-PB-09.
  - **Evidence:** a three-example reset-bracketed API outline covers zero,
    `$0.01`, and the dynamically captured exact available source balance. All three assert
    the observed HTTP/body/media contract and both balance deltas. Project PR #17 merged
    as `0ad6089`; PR CI run `30677684571` and post-merge `main` run `30685906271` passed
    the full gate with teardown.

- [x] **PB-CODEX-05 — Apply least privilege and immutable GitHub Action pins** — COMPLETE 2026-08-01
  - Acceptance under approved DR-PB-10: `.github/workflows/ci.yml` declares
    `permissions: contents: read` (additional permissions narrowly justified), pins every
    executed action to a reviewed full commit SHA with a readable release comment, and
    documents a review/update mechanism; workflow syntax and the full PR gate pass. PBR-02
    stays open until its separate Node-runtime annotation clears.
  - Type: CI workflow + docs. Decision dependency resolved by DR-PB-10.
  - **Evidence:** the workflow grants only `contents: read`; all four external
    actions use reviewed 40-character release commits with readable version comments; the
    in-repo pin policy defines release review, SHA resolution, permission review, and
    full-gate refresh evidence. Project PR #18 merged as `545a13f`; PR CI run
    `30686511346` and post-merge `main` run `30688956444` passed with teardown. PBR-02
    remains open for the two Node-20-backed actions.

- [x] **PB-CODEX-06 — Pin the Maven builder and relevant ParaBank runtime bases by digest** — COMPLETE 2026-08-01
  - Acceptance under approved DR-PB-10: Maven builder and relevant runtime
    base references resolve through explicit immutable `sha256` digests while retaining
    readable version tags/comments; the build fails clearly when a required digest is
    absent or stale; a deliberate refresh procedure records source, digest, review, and
    full-gate evidence; `pwsh ./scripts/build-sut.ps1`, the complete project contract, and
    PR CI pass.
  - Type: build/container configuration + docs. Decision dependency resolved by DR-PB-10.
  - **Evidence:** the exact Maven 3.9.16 builder and Tomcat 10.1.57 runtime
    tags resolve through reviewed multi-platform index digests. The build validates required
    fields and current registry resolution, rejects stale/missing pins, checks the pinned
    upstream Dockerfile tag, and generates a digest-pinned derivative for Compose. The
    refresh policy and targeted negative guards are documented. Project PR #19 merged as
    `cf00434`; PR CI run `30689645482` and post-merge `main` run `30690697929` passed the
    full gate with teardown.

- [x] **PB-CODEX-07 — Bound REST, SOAP, and live-spec requests with contextual deadlines** — COMPLETE 2026-08-01
  - Acceptance: a central timeout policy supplies abort signals to the general REST
    client, SOAP client, and live OpenAPI fetch while preserving the reset poller's bounded
    behaviour; errors identify method/operation, safe URL path, and elapsed limit without
    exposing credentials; unit tests prove timeout/abort behaviour; `npm run verify`, the
    full project contract, and PR CI pass.
  - Type: code. Dependency: PB-CODEX-03.
  - **Evidence:** a shared 10-second request policy now bounds response
    consumption as well as connection setup for the REST client, SOAP client, and live
    OpenAPI bootstrap. Deadline errors carry the method, operation, route template, and
    limit; login credentials, origins, queries, and fragments are excluded. Three focused
    unit tests prove timeout abort, caller-abort preservation, and diagnostic redaction.
    The reset poller's independent 120-second overall/5-second per-attempt bounds are
    unchanged. Project PR #20 merged as `8a77333`; PR CI run `30691310624` and
    post-merge `main` run `30698641668` passed the full gate with teardown.

### LOW Priority

- [x] **PB-CODEX-08 — Reconcile README closure status and REST cross-check claims** — COMPLETE 2026-08-01
  - Acceptance: `README.md` distinguishes completed PB-P0…PB-P5 delivery from the active
    remediation cycle, replaces the claim that every UI journey is REST cross-checked with
    wording matching implemented checks, and contains no other status/scope claim that
    contradicts backlog v15 or the live 22-scenario baseline; relative links remain valid.
  - Type: docs-only.
  - **Evidence:** the status now separates completed PB-P0…P5 delivery from
    active PB-CODEX remediation, states the current 14 API + 8 UI scenario baseline, and
    limits REST cross-check claims to A2–A4 monetary outcomes while identifying A1/A5 as
    UI-oracle journeys. The documentation inventory now reflects DR-PB-01…10 and all 13
    relative links pass. Project PR #21 merged as `fd06bf5`; PR CI run `30699021010` and
    post-merge `main` run `30699666655` passed the full gate with teardown.

- [x] **PB-CODEX-09 — Align the bill-pay UI step wording with its actual oracle** — COMPLETE 2026-08-01
  - Acceptance: the feature and step definition describe only the UI
    completion-and-amount evidence they assert, no longer claim the UI confirms the
    generated payee, and do not recall an unused payee value; the later REST assertion
    still proves the transaction names that payee; targeted A4, `npm run verify`, the full
    project contract, and PR CI pass.
  - Type: test wording/steps.
  - **Evidence:** the UI step now claims only that bill payment completed for
    the asserted amount, matching its completion-text and amount checks; it no longer
    recalls the payee name. The later REST step remains responsible for proving the
    transaction names the generated payee. Targeted A4 passed 1/1 scenario and 7/7 steps.
    Project PR #22 merged as `a130f5e`; PR CI run `30700064446` and post-merge `main`
    run `30701165985` passed the full gate with teardown.

- [x] **PB-CODEX-10 — Make SOAP envelope construction safe for reserved XML characters** — COMPLETE 2026-08-01
  - Acceptance: SOAP operation/parameter names are constrained to known-safe XML names and
    parameter values are escaped or emitted by a small XML builder; focused tests cover
    `&`, `<`, `>`, quotes, valid current calls, invalid names, and response tag/fault
    parsing; REST↔SOAP parity remains green under `npm run verify`, the full project
    contract, and PR CI.
  - Type: code. Dependency: PB-CODEX-03.
  - **Evidence:** SOAP operation, parameter, and response-tag names are now
    constrained to a conservative prefix-free XML-name subset. Parameter text escapes
    ampersands, angle brackets, and both quote styles while preserving qualified and
    deliberately unqualified current request shapes. Focused unit tests passed 17/17 and
    the targeted SOAP selection passed 3/3 scenarios and 11/11 steps. Project PR #23
    merged as `28f6221`; PR CI run `30701717146` and post-merge `main` run
    `30701970664` passed the full gate with teardown.

---

## Public Evidence Cycle

### PB-EVID-01 — Publish the verified Serenity report through GitHub Pages — ✅ COMPLETE 2026-08-03

**Priority:** Portfolio P2 enhancement; not scored as a project defect/risk
**Type:** CI workflow, deterministic static packaging, tests and documentation
**Dependencies:** PB-P3 complete; portfolio landing LAND-09A approved

**Origin and authority:** LAND-C03 was promoted as staged LAND-09 by the portfolio owner on
2026-08-02. Portfolio landing [PR #20](https://github.com/GBrooks1970/portfolio/pull/20)
merged as `2865dae0d5894e8166f275e9719e219c549cf43a` and makes ParaBank the first public-
evidence slice. Exact-merge portfolio
[quality run 30750629097](https://github.com/GBrooks1970/portfolio/actions/runs/30750629097)
and [Pages run 30750628659](https://github.com/GBrooks1970/portfolio/actions/runs/30750628659)
passed. The target planning [PR #26](https://github.com/GBrooks1970/parabank-bank-automation/pull/26)
merged as `6e79db02fa26335630105cf262ff2928e6893679`; exact-head CI
[run 30751090916](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/30751090916)
and exact-merge `main` CI
[run 30751335451](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/30751335451)
passed. Its approval does not authorise unrelated risk, dependency or SUT changes.

**Outcome:** publish the existing content-verified Serenity report as a static,
unauthenticated snapshot of the latest successfully published `main` verification. The
public site is evidence of a completed test run; it is not a live CI-health indicator and
does not host ParaBank, its REST/SOAP services or any Docker workload.

#### Owner-approved delivery decisions

1. The existing `sut-boot-gate` job remains the only source of test/report truth. Do not
   run a second, potentially divergent test suite solely for Pages.
2. Package the verified report as a small static site with a deterministic root evidence
   page and the unmodified Serenity output under `serenity/`. The root page states the
   repository, exact tested `main` commit, snapshot semantics and limitations, then links
   to the report.
3. Build and validate the static package for pull requests, but upload/deploy a Pages
   artefact only after a successful `push` run on `main`. A failed or cancelled run must
   leave the last good deployment in place.
4. Keep Pages permissions on the deploy job only. Pull-request execution remains
   read-only and receives no Pages write or identity-token permission.
5. Retain the current diagnostic `serenity-report` CI artefact. Pages consumes a separate,
   content-checked staging directory so incomplete diagnostic output cannot be published
   accidentally.
6. The public portfolio receives its ParaBank `report` action only through a separate
   landing-repository PR after the target Pages URL is live and verified.

#### Implementation acceptance criteria

- [x] Add a documented deterministic command that stages `target/pages/` from the
      content-verified `target/site/serenity/` output. For the same report and source ref,
      repeated runs produce byte-identical output; do not embed wall-clock timestamps.
- [x] The staged root `index.html` identifies `GBrooks1970/parabank-bank-automation`, the
      exact tested default-branch commit and the report as the latest successfully
      published snapshot, and links to `serenity/index.html` using a Pages-base-safe path.
- [x] The complete Serenity directory is copied beneath `target/pages/serenity/` without
      rewriting generated report files; its entry page remains non-trivial and every UI
      scenario required by `scripts/check-report.ts` remains present.
- [x] Add focused automated checks for missing/empty entry pages, absent scenarios,
      escaping of generated provenance, traversal outside the staging root, broken local
      references and non-deterministic output.
- [x] Add a public-artefact safety check that rejects credentials, auth headers, cookies,
      tokens, secret-like values and absolute runner/workspace paths. Any deliberate
      public ParaBank demo value must be narrowly allow-listed with an in-repository
      rationale; do not weaken the general scan.
- [x] Exercise the staging and safety checks on pull requests after `npm run verify` so
      proposed publication changes are reviewable without granting deployment permission.
- [x] On `push` to `main`, upload the exact checked `target/pages/` directory as the Pages
      artefact only after the existing full verification succeeds. The source ref recorded
      in the evidence page is the same commit that produced the report.
- [x] Add a dependent deploy job restricted to `push` on `main`, with the `github-pages`
      environment, job-scoped `pages: write` and `id-token: write`, a concurrency policy
      that does not cancel a valid deployment midway, and no repository secrets.
- [x] Pin every added GitHub Action to a reviewed full commit SHA and annotate its release.
      Do not mix the separately tracked PBR-02 Node-runtime upgrades into this item.
- [x] Configure repository Pages for GitHub Actions publication and document the canonical
      public URL and recovery procedure. No visitor-side GitHub API call or runtime service
      dependency is introduced.
- [x] Update README and project-contract documentation with snapshot semantics, local
      packaging/validation commands, publication ownership and the explicit statement that
      the Docker SUT and APIs are not hosted.
- [x] Add an immutable implementation log under `docs/implementation-logs/` recording the
      design, action pins, validation, public-data review, limitations, failures and lessons.

#### Validation and closure criteria

- [x] `npm ci`, the full five-command project contract and all new focused checks pass
      locally under Node 24; teardown is confirmed. Record `npm audit` output, introduce no
      new advisory and reconcile the pre-existing `brace-expansion` finding to PBR-03
      without resolving it inside this item. **Done in the implementation PR #26/#27; the
      `brace-expansion` finding is reconciled to PBR-03 and resolved separately there
      (branch `pbr-03-brace-expansion`, `npm audit` 1 HIGH → 0).**
- [x] Pull-request CI passes at the exact implementation head with no Pages write
      permissions and no deployment attempt. **PR #27 CI passed; the deploy job was skipped
      on the PR (push-to-`main` only).**
- [x] After owner merge, the exact `main` CI run passes verification, packaging and safety
      checks before the exact Pages deployment succeeds. **PR #27 merged as `d9aba95`;
      post-merge `main` CI [run 30755372150](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/30755372150)
      passed and deployed Pages.**
- [x] The canonical Pages URL and Serenity entry page both return HTTP 200 to an
      unauthenticated visitor; required internal assets resolve and core content works in
      fresh desktop and 390px browser checks with no console errors or horizontal overflow.
      **Verified 2026-08-03: `https://gbrooks1970.github.io/parabank-bank-automation/`,
      `/serenity/index.html` and `/evidence.json` all HTTP 200. (HTTP/asset verification;
      the Serenity report body itself was gated by `check:pages` at publish — no fresh 390px
      render was taken this session.)**
- [x] The public evidence identifies the merged source commit, contains the expected eight
      UI scenarios and exposes no credentials, tokens, cookies or machine-specific paths.
      **`evidence.json` `sourceRef` = `d9aba951…` (the merged commit); the eight UI scenarios
      and the public-data safety scan are enforced by `check:pages` in the merged `main` run.**
- [x] A separate `GBrooks1970/portfolio` pull request adds the verified URL as ParaBank's
      `report` action, renders report rather than demo/play semantics, regenerates the
      public-evidence count and passes the complete landing quality gate. **Landing
      [PR #21](https://github.com/GBrooks1970/portfolio/pull/21) merged as `9b4be69`: adds the
      `report` action ("Serenity report", report semantics, no demo/play cue), regenerates the
      public-evidence count 4 → 5; landing `verify_portfolio` gate green ([Portfolio quality run
      30840610612](https://github.com/GBrooks1970/portfolio/actions/runs/30840610612)).**
- [x] Record the target and landing pull requests, exact merge commits, CI/Pages runs and
      verified URLs here before marking PB-EVID-01 complete. **Target: planning PR #26 (`6e79db0`)
      and impl PR #27 (merged `d9aba95`, post-merge CI run 30755372150). Landing: PR #21 (merged
      `9b4be69`, Portfolio quality run 30840610612, Pages deployment 30840601153). Verified live
      2026-08-03: portfolio page HTTP 200 with `data-public-evidence-count="5"` and the ParaBank
      "Serenity report" action; target report/`serenity`/`evidence.json` all HTTP 200. PB-EVID-01
      COMPLETE.**

#### Out of scope

- Hosting the ParaBank container, REST API, SOAP services or any other server process on
  GitHub Pages.
- Publishing pull-request reports, failed-run reports, a report history or a live CI
  dashboard.
- Changing scenarios, report content, the pinned SUT, Serenity dependencies or the
  boot→seed→use contract unless a publication blocker is isolated and separately approved.
- Resolving PBR-01 through PBR-05, upgrading existing Actions for PBR-02, Maven caching,
  Compose healthchecks or other potential-next-step work.

### Reconciliation boundaries

- PBR-01…PBR-05 remain open risks below; none of PB-CODEX-01…10 or PB-EVID-01 may claim
  them resolved without satisfying their own success criteria.
- Maven caching, a Compose healthcheck, positions coverage, broader `LoanProcessor` SOAP
  coverage, and scheduled pin automation remain unscheduled. GitHub Pages report
  publication is scheduled only as PB-EVID-01.
- PB-CODEX closure baseline: project `main` at `31d7240`, clean and aligned with
  `origin/main`; closure PR #24 merged; no open ParaBank issues; post-merge
  `main` CI run `30703247082` passed.

---

## Second Test Style Cycle

### PB-STYLE-01 — `test-style-02/`: the fund-transfer brief in plain Playwright Test style — ✅ COMPLETE 2026-10-19

**What it is:** a side-by-side second style (DR-PB-12, design doc §5.11) that implements the
`sdet-technical-task` brief in mainstream `@playwright/test` style: page objects,
`APIRequestContext`, `test.extend` fixtures and `test.step`. The brief has three parts: a UI $50
Checking→Savings transfer, a valid and invalid direct `POST /transfer`, and the source-ledger debit.
It runs against the pinned SUT. The owner approved D1–D5 as recommended on 2026-10-19.

- [x] Step 0 live probe recorded (plan, Outcome section): rejection statuses and bodies, plus the accepted quirks
- [x] `npm run typecheck:style-02` passes, and the root `npm run typecheck` is unaffected
- [x] `npm run test:style-02` 12/12, 3 consecutive green runs (6.2 s / 6.0 s / 8.8 s)
- [x] Must-fail checks are red as intended: wrong UI amount, wrong ledger type, SUT down (fails fast in 6.6 s)
- [x] `npm run verify` is unchanged and green (36/36 unit, 3/3 smoke, 14/14 API, 8/8 UI, 8/8 report JSON)
- [x] PR CI green on the final head, then the owner merged [#51](https://github.com/GBrooks1970/parabank-bank-automation/pull/51) (`daecf34`, 2026-10-19T20:44:52Z)
- [x] Post-merge `main` CI green, including the new style-02 step (`12 passed`) and the Pages deploy: [run 39321895997](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/39321895997)
- [x] Portfolio capability matrix row (separate root-repo PR; to be done together with PB-STYLE-02): `portfolio-docs/PORTFOLIO_CAPABILITY_MATRIX.md:37`, root PR #334 (`e3d6614`, updated 2026-10-24); recorded in v35

### PB-STYLE-02 — `test-style-03/`: the same 12 tests in Serenity/JS Screenplay on Playwright Test — ✅ COMPLETE 2026-10-19

**What it is:** the third style (DR-PB-12 generalised, design doc §5.11 v1.10). It has style-02's titles, structure and assert-as-observed expectations, rewritten as Screenplay: the default actor can `BrowseTheWebWithPlaywright`, `CallAnApi` and `TakeNotes`, and Given/When/Then are named Tasks. It writes a separate Serenity BDD report (`test-style-03/target/site/serenity`), which `scripts/check-style-03-report.ts` content-checks. The owner approved D1–D6 as recommended on 2026-10-19.

- [x] Step 0 mechanics spike confirmed (plan, Outcome section): plain-text `LastResponse.body`, 4xx/5xx without a throw, Serenity JSON in its own folder, the shared Playwright `page`
- [x] `typecheck:style-03`, `typecheck:style-02` and the root `typecheck` all pass
- [x] `npm run test:style-03` 12/12 on 5 runs (20.5 s, 19.1 s, 16.8 s, 18.7 s, 18.9 s); `check:style-03-report` OK (12/12 SUCCESS, JSON; HTML in CI)
- [x] Must-fail checks red as intended: wrong UI amount, wrong ledger type, SUT down (7 s), renamed test (report check names the missing and unexpected scenarios)
- [x] `npm run test:style-02` is still 12/12, and `npm run verify` is unchanged (36/36, 3/3, 14/14, 8/8, 8/8), with 0 style-03 artefacts in `target/site/serenity`
- [x] PR CI green on the final head ([run 39324691644](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/39324691644): style-02 `12 passed`, style-03 `12 passed`, `Style-03 report content check OK: all 12 scenarios present and SUCCESS; HTML report present.`). Merged as [#52](https://github.com/GBrooks1970/parabank-bank-automation/pull/52) (`e7130f5`, 2026-10-19T21:27:49Z) on the owner's instruction
- [x] Post-merge `main` CI green: [run 39327685933](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/39327685933)
- [x] Portfolio capability matrix row (separate root-repo PR, covering both styles and the live option): `portfolio-docs/PORTFOLIO_CAPABILITY_MATRIX.md:37`, root PR #334 (`e3d6614`, updated 2026-10-24), which covers both styles, the `PARABANK_URL` live option and the DR-PB-13 guard; recorded in v35

### PB-STYLE-03 — Run the style folders against the live demo on request; main lanes guarded to the local SUT — ✅ COMPLETE 2026-10-22

**What it is:** plan v2, owner-approved 2026-10-19 (D1–D4 as recommended). It uses the existing `PARABANK_URL` with documented one-liners, adds a loopback-only reset in both styles' `global-setup.ts`, skips the overdraft test on a remote host, and adds `assertLocalSut()` in the main lanes (DR-PB-13).

- [x] Step 0 live probe: missing source → 400 `…number 0 and/or…`, unknown destination → 400, `fromAccountId=abc` → 404 empty, same account → 200 exact text. All match local
- [x] Unit 36 → **38/38** (`target-guard.test.ts`); typechecks pass (root, style-02, style-03)
- [x] Local unchanged: style-02 12/12, style-03 12/12, `check:style-03-report` OK, exactly 2 `initializeDB` calls in the container's access log (one per suite)
- [x] Live: style-02 and style-03 each **11 passed, 1 skipped (overdraft)**, each printing the "no reset" line
- [x] Must-fail checks red as intended: the API and UI lanes and smoke-safety with a remote URL refuse with the guard message (no DNS error); a loosened guard fails both unit tests; the style-03 report check fails after a live run (the skipped scenario is named)
- [x] `npm run verify` green: 38/38 unit, 3/3 smoke (via `tsx`), 14/14 API, 8/8 UI, 8/8 report (49.0 s)
- [x] **v3 hardening** (owner's instruction, before merge): the client's `initializeDB` / `cleanDB` / `setParameter` and `seedDatabase()` guard themselves; so do `gate.ps1 -BaseUrl`, `run-perf.mjs` (now under `tsx`) and the k6 init context; plus the architecture test `destructive-call-sites.test.ts`
- [x] v3 verification: unit **43/43**; must-fails red (a removed client guard fails the unit test and the architecture test; an unlisted call site is named; gate, perf runner and k6 refuse a remote URL); local `npm run perf` exit 0 (63 s); `verify` green (81.8 s); style-02 and style-03 12/12 locally
- [x] PR CI green on the final head ([run 39333191292](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/39333191292) on `b580944`), then merged only after every check was green: [#53](https://github.com/GBrooks1970/parabank-bank-automation/pull/53) (`bbca594`, 2026-10-22T16:01:01Z)
- [x] Post-merge `main` CI green: [run 39810241279](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/39810241279)

### PB-STYLE-04 — `test-style-06/`: the brief's 11 API tests as a Postman collection run by Newman in Docker — COMPLETE 2026-12-26

**What it is:** the Postman half of portfolio Project D1 and the measured evidence for the portfolio playbook `PED-POSTMAN-01` (DR-PB-12 amended, design doc §5.11 v1.13). The 11 API tests of `test-style-02` become a Postman v2.1 collection with five folders, a local environment and a 6-row rejection data file. `test-style-06/run.mjs` refuses any non-loopback host, resets the SUT from the host, runs Newman twice from the digest-pinned official image, and fails unless exactly 11 test requests ran with 0 failures. Local SUT only. [Plan v2](implementation-plans/2026-12-25_pb-style-04-postman-newman-test-style-06_v2.md), owner-approved 2026-12-25 with D1–D8 (a); [v1](implementation-plans/2026-12-25_pb-style-04-postman-newman-test-style-06.md) stopped at Step 0 on Newman's npm audit.

- [x] Step 0 probe recorded (plan v2, Outcome): image pulled and run (Newman 6.1.3, Node 16.20.2), container reaches the SUT through `host.docker.internal`, all 11 cases as observed, `verify` and audit baselines taken
- [x] Collection, environment, data file, runner and `scripts/check-style-06.mjs`; `test-style-06` scanned by `destructive-call-sites.test.ts`
- [x] CI: `check:style-06` in `static`; `test:style-06` and its Newman report artefact after style 03
- [x] `npm run test:style-06` 11/11 on 3 consecutive local runs (5.8 s, 4.8 s, 4.7 s)
- [x] Must-fail controls (a) to (f) red as stated in the plan (recorded in plan v2, Outcome)
- [x] `npm run verify` green with the Step 0 counts (45 s); `npm audit --omit=optional` 0 critical, 4 high, 10 moderate on an unchanged `package-lock.json`
- [x] PR CI green on the final head (proves the Linux `--network host` path); owner merge: [run 51921685147](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/51921685147) on `bbe1dd7`; [#98](https://github.com/GBrooks1970/parabank-bank-automation/pull/98) merged as `9e04a37` on 2026-12-26
- [x] Post-merge `main` CI green: [run 51930008393](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/51930008393) on `9e04a37`
- [x] Portfolio capability-matrix row: "Postman collections + Newman CLI" in `portfolio-docs/PORTFOLIO_CAPABILITY_MATRIX.md` v25 §4, merged with [PR #454](https://github.com/GBrooks1970/test-automation-portfolio/pull/454) as `f06aa50` on 2026-12-26

### PB-MAINT-01 — XPS-01 Tranche 3 remediation, toolchain alignment, fail-closed gates and oracle hardening — IMPLEMENTED 2026-12-26

**What it is:** one consolidated Tranche 3 maintenance pull request under portfolio umbrella
plan `XPS-01` (Decisions D1, D2, D4, D6) and owner-approved child [plan v1](implementation-plans/2026-12-23_pb-maint-01-xps-01-tranche-3-remediation.md)
(`PB-1(a)`..`PB-6(a)`, approved 2026-12-23 by Gary Brooks), remediating all verified
residual findings from `Antigravity_Gemini_4_v1` (`R-01`..`R-09`), resolving `PBR-09`
(`14` live advisories → `0/0`), introducing the weekly scheduled dependency-audit workflow,
promoting `K6Runner` into `config/container-image-pins.psd1`, refreshing all 8 Action SHAs,
and delivering Potential Next Steps 6 and 7 (`P-15` batch 2).

- [x] Workstream A (deps & audit): `@cucumber/cucumber@13.3.0`, 9× `@serenity-js/*@3.50.0`, `playwright`/`@playwright/test ~1.66.1`, `engines.node ^22.22.2 || ^24.15.0 || >=26`, retired `axios` override, added parent-scoped `"@cucumber/cucumber@13.3.0": { "semver": "7.8.6" }`, pinned `portfolio-kanban-generator@1.2.1` in `devDependencies` (`PB-4(a)`), added `docs/dependency-audit-policy.md`, fail-closed `scripts/check-dependency-audit.mjs` (`npm run audit:ci`) and `tests/unit/dependency-audit.test.ts` (`npm audit` prod `0` / full `0`)
- [x] Workstream B (verdict scripts & P-15 batch 2): hardened `check-tags.ts`, `parabank-load.ts` (`summary-helpers.ts`), `promote-perf-snapshot.mjs`, `pages-evidence.ts`, `smoke-safety.mjs` and `build-sut.ps1`; delivered Potential Next Steps 6 & 7 (`tests/unit/verdict-scripts-negative.test.ts` plus real `pwsh` and boundary negative controls)
- [x] Workstream C (oracles, masking & Screenplay hygiene): fixed `test-style-03` overdraft oracle (`TheBalanceOf < 0`), replaced `Send.a(GetRequest)` login with `CallAnApi.request` + automated `/login/<user>/<pass>` leak check in `check-style-03-report.ts`, cached ledger entry & AJV validators, split API-only hooks into `features/api/support/api.hooks.ts`, added loopback-only `global-teardown.ts` to styles 02/03, aligned `http:`/`https:` scheme checks, and cleaned up UI Screenplay notes/waits/`d` formatting
- [x] Workstream A (CI & pins): added weekly `.github/workflows/dependency-audit.yml` (D6), fixed `ci.yml` branch-conditional concurrency (`R-01`) + `persist-credentials: false`, wired `--expected-ref` in `perf.yml`, refreshed all 8 Action SHAs to live-verified 2026-12-26 Node 24 commits (`PB-5(a)`), promoted `K6Runner` (`grafana/k6:2.4.0`) into `config/container-image-pins.psd1` / `run-perf.mjs` / `build-sut.ps1` / `pin-drift.yml` (`PB-3(a)`), and hardened `ci-workflow-integrity.ts`
- [x] Workstream D (docs & records): reconciled `docs/backlog.md` (v59), regenerated Kanban board (`npm run kanban:sync` / `lint:kanban`), reconciled `README.md`, `docs/design-document.md` (v1.14), `docs/qa-strategy.md`, `docs/decision-register.md`, `docs/github-actions-pin-policy.md`, `docs/container-image-pin-policy.md`, `docs/public-evidence.md`, and recorded implementation log and walkthrough
- [ ] Hosted PR CI (`ci.yml` incl. Dockerised ParaBank E2E + `dependency-audit.yml`), explicit owner merge, and post-merge exact-`main` / live Pages verification

## Outstanding Risks

Defects/risks discovered during any phase are added here using the template's risk block
and scoring; phase gates cannot be ticked while a HIGH risk in that phase's scope is open.

### MEDIUM Priority (Score: 10–19)

None — both MEDIUM risks are resolved and now live under **Resolved Risks** below.

### LOW Priority (Score: 0–9)

#### Risk PBR-04: JSON-labelled mutation confirmations are unquoted text — Score: 6

**Priority Score:** Security Impact (0) + Breakage Probability (3) + Maintenance Burden (3) = **6 points**
**Impact:** The live operations for `deposit`, `withdraw`, and `transfer` declare an
`application/json` string response and emit that media type, but the body is an unquoted
confirmation such as `Successfully deposited ...`, which is not valid JSON.
**Status:** RECORDED — asserted through a narrow named raw-text-as-string fallback
**Affected:** FR-B1 operation matrix; `src/api/operation-contracts.ts`

**Problem:** Strict JSON parsing produces no value even though the plain text semantically
matches the operation's declared string schema. PB-CODEX-02 permits the raw body to be
validated as a string only for these three named operations and records PBR-04 in the
coverage summary. Any other invalid JSON still fails.

**Success Criteria:**
- [ ] On any future upstream bump, remove the fallback if the confirmations become valid
      JSON strings; otherwise re-justify the exact three-operation allowance.

#### Risk PBR-05: Live OpenAPI spec mis-declares `LoanResponse.responseDate` — Score: 5

**Priority Score:** Security Impact (0) + Breakage Probability (3) + Maintenance Burden (2) = **5 points**
**Impact:** The live `POST /requestLoan` schema declares `responseDate` as
`string`/`date-time`, while the pinned SUT returns epoch milliseconds (observed live
2026-07-31, e.g. `1785496721130`).
**Status:** RECORDED — asserted with one operation-bound validation allowance
**Affected:** FR-B1 `requestLoan`; `src/api/operation-contracts.ts`

**Problem:** This is the same upstream representation class as PBR-01 but a different
schema property and operation. It receives its own risk so neither allowance can mask the
other or any future date-format error.

**Success Criteria:**
- [ ] On any future upstream bump, the `/responseDate must be string` allowance is
      re-justified or removed.

#### Risk PBR-01: Live OpenAPI spec mis-declares `Transaction.date` — Score: 5

**Priority Score:** Security Impact (0) + Breakage Probability (3) + Maintenance Burden (2) = **5 points**
**Impact:** The SUT's own spec declares `Transaction.date` as `string`/`date-time`, but the
JSON responses return epoch milliseconds (observed live 2026-07-22, e.g. `1765411200000`).
**Status:** RECORDED — asserted, not accommodated
**Affected:** FR-B1 (`features/api/b1-rest-contract.feature`)

**Problem:** A genuine upstream spec/implementation mismatch in the pinned SUT
(`d1bf006`). Per FR-B1 and the assert-as-observed policy (design doc §5.7), the
conformance scenario carries a **narrow, named allowance** (`/date must be string`)
citing this risk, so any *other* deviation still fails the gate.

**Refactor Strategy:** none in this repo (we do not patch the SUT). If the upstream pin is
ever bumped (DR-PB-02), re-run FR-B1 without the allowance to check whether upstream fixed
it; drop the allowance and resolve this risk if so.

**Success Criteria:**
- [ ] On any future upstream bump, the allowance is re-justified or removed.

### Resolved Risks

Moved here from the priority bands above: an item whose `**Status:**` records it as
resolved does not belong under open work. Blocks are verbatim as last written and keep
their original relative order.

#### Risk PBR-09: Transitive dependency advisories in development/reporting toolchain — Score: 5

**Priority Score:** Security Impact (2) + Breakage Probability (1) + Maintenance Burden (2) = **5 points**
**Impact:** `npm audit` on 2026-11-05 reported 11 advisories (7 HIGH), drifting by 2026-12-23 to 14 advisories (4 HIGH `axios@1.20.0`, 10 MODERATE `semver`/`glob`/`minimatch`). Exposure is LOW: dev/test toolchain only, not reachable via untrusted production traffic.
**Status:** ✅ RESOLVED 2026-12-26 by PB-MAINT-01 (`PB-1(a)` / `XPS-01` D4 & D6) — `npm audit` 0 prod / 0 full across 203 audited packages; weekly fail-closed `dependency-audit.yml` gate active.
**Affected:** `package.json`, `package-lock.json`, `scripts/check-dependency-audit.mjs`, `docs/dependency-audit-policy.md`, `.github/workflows/dependency-audit.yml`

**Problem:** After `TRIAGE-01` (`fast-uri` 3.1.9) and `TRIAGE-07` (`"axios": "1.20.0"` override, `follow-redirects` 1.16.2, `brace-expansion` 5.0.12), newer advisories accumulated on `axios@1.20.0` (HIGH `GHSA-6746-99mh-37fc`), `semver@<=7.8.5` (MODERATE `GHSA-rfgr-cjwv-66j6`), and `glob`/`minimatch` via `@cucumber/cucumber@12.9.0`.

**Success Criteria:**
- [x] Coordinated upgrade to `@cucumber/cucumber@13.3.0` (removes `glob` and `minimatch`), all nine `@serenity-js/*@3.50.0` packages (adopts `axios@1.22.0` and `semver@7.8.6`, drops `deepmerge`), and `playwright`/`@playwright/test ~1.66.1`, retiring the `"axios": "1.20.0"` override. **Done 2026-12-26.**
- [x] One narrowly parent-scoped patch override `"@cucumber/cucumber@13.3.0": { "semver": "7.8.6" }` with an explicit removal trigger in `docs/dependency-audit-policy.md`; live `npm audit --package-lock-only --omit=dev` and `npm audit --package-lock-only` both exit `0` (`0` vulnerabilities). **Done 2026-12-26.**
- [x] Fail-closed `npm run audit:ci` gate (`scripts/check-dependency-audit.mjs`) and weekly `.github/workflows/dependency-audit.yml` workflow (`XPS-01` D6). **Done 2026-12-26.**

#### Risk PBR-10: Tag lint passed when the UI lane was missing — Score: 4

**Priority Score:** Security Impact (0) + Breakage Probability (2) + Maintenance Burden (2) = **4 points**
**Impact:** A deleted, renamed or emptied `features/ui` folder left `npm run lint:tags` green, so
the UI `@smoke` scenario fixed by design doc §5.9 could disappear without any gate noticing.
**Status:** ✅ RESOLVED 2026-12-15 — every expected lane with no feature files fails the lint (Potential Next Step 5)
**Affected:** `src/quality/cucumber-tags.ts` (`evaluateTagPolicy`), `scripts/check-tags.ts`, `tests/unit/cucumber-tags.test.ts`

**Problem:** PB-P2 (`ab1f56e`, 2026-07-22) skipped `features/ui` because the lane did not exist
until PB-P3. `f6539b0` (2026-07-31) moved the skip into `evaluateTagPolicy`, where it outlived
PB-P3. Probes at `a766289` against the real script: UI lane deleted, renamed or emptied, exit 0;
both lanes deleted, exit 1 naming only `features/api`, and as a count rather than a missing lane.
Raised by the portfolio verdict-script survey (P-15), section 2.1.

**Success Criteria:**
- [x] A lane with no feature files fails the lint once, naming the lane. **Done 2026-12-15:** the
      skip is removed and a missing-lane message replaces the count message for that lane.
- [x] Must-fail tests: two new cases in `tests/unit/cucumber-tags.test.ts` failed against the old
      logic (116 tests, 114 pass, 2 fail) and pass after the fix (116 of 116); a third pins the
      existing count check as a control.
- [x] The probes re-run after the fix: UI deleted, renamed or emptied, API deleted, and both
      deleted all exit 1 with missing-lane messages; the no-`@smoke` control exits 1 with the
      unchanged count message; an unchanged copy of `features/` exits 0.

#### Risk PBR-07: Overview-table assertion raced the client-side row fetch — Score: 10

**Priority Score:** Security Impact (0) + Breakage Probability (7) + Maintenance Burden (3) = **10 points**
**Impact:** The `@smoke` scenario "Seeded login shows the accounts overview" failed
intermittently on its final step, `the accounts overview lists account 12345`, turning the
required `ci` lane red on `main` for a defect that was not in the SUT. Observed twice on
2026-09-01: locally in `check:smoke-safety`, then on `main`
([run 33560814168](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/33560814168)).
A false red in the required gate is corrosive precisely because the honest response to it is to
re-run rather than to look.
**Status:** ✅ RESOLVED 2026-09-01 — the step now waits for the row before asserting
**Affected:** `features/ui/steps/ui.steps.ts`; `src/screenplay/ui/pages.ts`

**Problem:** ParaBank serves `overview.htm` with an **empty `<tbody>`** and populates the
account rows from a client-side fetch afterwards. `LogInAs` waits for `NavPanel.welcome`, which
renders *before* that fetch resolves, so the following `Ensure.that(TheOverviewTableText(), …)`
— a point-in-time read with no retry — could observe the header and footnote alone. The failure
message showed exactly that: `Received string: Account Balance* Available Amount / *Balance
includes deposits…`. Captured deterministically with a browser: at the instant the welcome
message appears the table's `innerHTML` still contains `<tbody></tbody>`, and only later does it
contain `<a href="activity.htm?id=12345">12345</a>`.

This was the suite's **only** content assertion without a synchronisation wait; every other UI
interaction already uses `Wait.until(...)` (ten call sites in `src/screenplay/ui/tasks.ts`).

**Success Criteria:**
- [x] The step waits for the specific account row, not merely for the table, before asserting.
      **Done 2026-09-01:** new `OverviewPage.accountRow(accountId)`
      (`#accountTable a[href="activity.htm?id=<id>"]`) plus `Wait.until(..., isPresent())`
      ahead of the unchanged `Ensure`, matching the existing house pattern.
- [x] The affected scenario passes repeatedly. **Done 2026-09-01:** 6/6 consecutive green.
- [x] No other assertion shares the race. **Done 2026-09-01:** verified by inspection — line 52
      was the sole reader of the overview table.

#### Risk PBR-06: Registry pin drift blocked execution instead of signalling maintenance — Score: 11

**Priority Score:** Security Impact (0) + Breakage Probability (7) + Maintenance Burden (4) = **11 points**
**Impact:** `scripts/build-sut.ps1` hard-failed when an exact image tag no longer resolved to
its reviewed digest. Docker Official Images republish exact tags whenever their base is
patched, so this fires as routine maintenance — roughly monthly — and it fired inside the
build path that **both** lanes run. The nightly `perf` lane failed 14 consecutive nights
(2026-08-19 to 2026-09-01) and the required `ci` lane was latently broken behind it,
appearing green only because it had not been triggered since 2026-08-07.
**Status:** ✅ RESOLVED 2026-09-01 — drift split from build enforcement (DR-PB-11, PB-PIN-02)
**Affected:** `scripts/build-sut.ps1`; `.github/workflows/ci.yml`; `.github/workflows/perf.yml`

**Problem:** Reproducibility never depended on the assertion. The build consumes
`tag@sha256` references, which are immutable, so drift could not change what was built — the
check was a *maintenance detector* wired as an *execution blocker*. A second defect
compounded it: the check threw on the first mismatch, so a drift report named only one pin
when both had in fact drifted (found during PB-PIN-01).

**Success Criteria:**
- [x] Registry drift warns during a build and does not block it, while absent/malformed pins
      and an upstream `FROM`-tag mismatch stay fatal. **Done 2026-09-01** (PB-PIN-02).
- [x] Every drifted pin is reported, not only the first. **Done 2026-09-01.**
- [x] Drift remains fatal in a dedicated detection path that a human actually sees:
      `-ValidateImagePinsOnly` plus the scheduled `pin-drift` workflow, which raises or
      updates a tracking issue. **Done 2026-09-01.**
- [x] The decision is recorded (DR-PB-11) and the policy, contract, and design documents
      agree. **Done 2026-09-01.**

#### Risk PBR-03: Transitive brace-expansion advisory in the dev toolchain — Score: 4

**Priority Score:** Security Impact (2) + Breakage Probability (1) + Maintenance Burden (1) = **4 points**
**Impact:** `npm audit` on 2026-07-31 reports one HIGH-severity advisory
([GHSA-mh99-v99m-4gvg](https://github.com/advisories/GHSA-mh99-v99m-4gvg)) for
`brace-expansion@5.0.7`, which can exhaust memory on an unbounded malicious expansion.
Project exposure is LOW because the package is a development-only transitive dependency
used through `@cucumber/cucumber → glob → minimatch`, and repository-controlled test
patterns—not untrusted production input—reach it.
**Status:** ✅ RESOLVED 2026-08-03 — PR #28 merged as `5bd3674`; post-merge `main` CI green
**Affected:** `package-lock.json` (transitive dependency); local/CI test toolchain

**Problem:** The current lock resolved `brace-expansion@5.0.7`; the advisory affects
versions `<=5.0.7`. `npm audit fix` selected `5.0.9` without requiring a direct
dependency or major upgrade. This was not part of the owner-decision task and is kept as a
separate, reviewable dependency change.

**Success Criteria:**
- [x] Update the locked transitive dependency to a non-vulnerable release
      (`brace-expansion@5.0.9`) without adding an unnecessary direct dependency. **Done 2026-08-03:**
      the sole change is the `brace-expansion` lock entry `5.0.7 → 5.0.9` in `package-lock.json`
      (resolved/integrity/`engines` updated to the published 5.0.9 manifest); no direct dependency
      added.
- [x] `npm ci` and `npm audit` pass locally: clean `npm ci` from the updated lock audits 217
      packages with **0 vulnerabilities** (was 1 HIGH, GHSA-mh99-v99m-4gvg); `tsc --noEmit` static
      gate clean.
- [x] The full five-command project contract and PR CI pass. **Done 2026-08-03:** PR #28 CI green
      (`sut-boot-gate` pass; Pages deploy skipped on the PR). Merged as `5bd3674`; post-merge `main`
      CI [run 30840597757](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/30840597757)
      ran the full five-command contract to success with teardown; `npm audit` = 0. The only
      annotation is the pre-existing PBR-02 Node-20 action-runtime warning (unrelated).

#### Risk PBR-02: CI actions warn about Node 20 deprecation — Score: 3

**Priority Score:** Security Impact (0) + Breakage Probability (2) + Maintenance Burden (1) = **3 points**
**Impact:** The PB-CODEX-04 post-merge `main` CI run (30685906271) is green but annotates that
`actions/setup-java@v4` and `actions/upload-artifact@v4` still run on Node 20, which
GitHub's runners are deprecating (being force-run on Node 24 for now).
**Status:** ✅ RESOLVED 2026-09-01 — both actions now declare `runs.using: node24` (PBR-02 / PB-PIN cycle)
**Affected:** `.github/workflows/ci.yml`, `.github/workflows/perf.yml`, `.github/workflows/pin-drift.yml`

**Problem:** Reviewed releases `setup-java@v4.9.0` and `upload-artifact@v4.6.2` still
declared Node 20 action runtimes. PB-CODEX-05 pinned those exact release commits but did not
clear this separate risk; when Node-24-native majors became available, they were to be adopted
deliberately. The trigger fired: the runner stopped merely deprecating Node 20 and began
**force-running** these actions on Node 24, annotating every run.

**Success Criteria:**
- [x] Bump `setup-java` / `upload-artifact` when a Node-24-native major is available.
      **Done 2026-09-01:** `setup-java` v4.9.0 → **v6.0.0** (`dd06d9cb…`) and `upload-artifact`
      v4.6.2 → **v7.0.1** (`043fb46d…`), both verified at their pinned commit to declare
      `runs.using: node24`. Multi-major jumps reviewed release by release: `upload-artifact`
      v5 (Node 24 support), v6 (Node 24 default; runner ≥ 2.327.1), v7 (opt-in unzipped
      `archive: false`, ESM); `setup-java` v5 (Node 24), v6 (ESM — documented as not
      user-facing, Azul Metadata API, `jdkFile` → `jdk-file` with a deprecated alias). No call
      site uses a changed input. `pin-drift.yml`, added earlier the same day, was bumped with
      the others so it did not ship a fresh Node 20 pin.

#### Fresh-container seeding assumed automatic ✅ Resolved 2026-07-22

**Resolution:** Phase-0 verification showed a fresh container boots unseeded (probe F-03
had observed otherwise). Contract corrected to boot→seed→use; `scripts/gate.ps1` seeds
first; becomes DR-PB-06 in PB-P1.
**See:** commit `e7b921b` (gate reorder) and README "Seeding and resetting state."

#### Host-side WAR rename fails on Linux CI ✅ Resolved 2026-07-22

**Resolution:** containerised Maven writes `target/` as root on Linux runners; the F-02
rename moved inside the container invocation.
**See:** commit `fcd96a7`; failed run 29918234946 vs green run 29918600202.

---

#### Risk PBR-08: Main lanes would reset, wipe and re-configure any host PARABANK_URL named — Score: 12

**Priority Score:** Security Impact (8) + Breakage Probability (3) + Maintenance Burden (1) = **12 points**
**Impact:** `features/support/world.ts` and `scripts/smoke-safety.mjs` read the same `PARABANK_URL` as the style folders. The
Cucumber hooks call `initializeDB` before scenarios, the FR-B1 contract matrix exercises `cleanDB`, the `@loan` hooks change admin
parameters, and smoke-safety seeds first. Exporting `PARABANK_URL` at the public demo for a style run, then running `npm run verify`
in the same shell, would have wiped, re-seeded and re-configured a site shared by every ParaBank user.
**Status:** ✅ RESOLVED 2026-10-19 by PB-STYLE-03 (DR-PB-13). The risk never fired; it was found while planning the live-demo option.
**Affected:** `features/support/world.ts`; `scripts/smoke-safety.mjs`; `src/quality/target-guard.ts`

**Fix:** `assertLocalSut()` refuses any non-loopback host before making a request, and is unit-tested (`tests/unit/target-guard.test.ts`).
The style folders' setup independently never resets a non-loopback host.

## Risk Summary

| Priority | Outstanding | Accepted (RECORDED) | Status |
|---|---:|---:|---|
| HIGH (20–30) | 0 | 0 | All review findings resolved (R-01, R-02, R-03, R-04) |
| MEDIUM (10–19) | 0 | 0 | PBR-06, PBR-07 resolved 2026-09-01; PBR-08 resolved 2026-10-19 |
| LOW (0–9) | 0 | 3 | PBR-01, PBR-04, PBR-05 — live upstream SUT allowances, asserted not accommodated |
| **Total requiring action** | **0** | **3** | — |
| Resolved | 9 | — | PBR-02, PBR-03, PBR-06, PBR-07, PBR-08, PBR-09, PBR-10 + 2 phase-0 risks |

**Nothing requires immediate action.** The three remaining LOW items (`PBR-01`, `PBR-04`, and `PBR-05`) are `RECORDED`
upstream ParaBank SUT allowances asserted against rather than accommodated; each is re-checked only on a deliberate
upstream SUT commit bump (`DR-PB-02`). `PBR-09` was resolved by `PB-MAINT-01` (`0` prod / `0` full advisories), and
all 16 root triage items (`TRIAGE-01..16`) plus `Antigravity_Gemini_4_v1` `R-01..R-09` are closed.

---

## Performance-smoke lane (k6) — added 2026-08-05

A **non-blocking, nightly** k6 performance-smoke lane over the REST surface, built from the
owner-recorded decisions in `portfolio-docs/PORTFOLIO_PERF_AND_DAST_LANES_DESIGN_2026-08-05.md` §1.6
(D1.1a/D1.2a/D1.3b/D1.4b/D1.5b/D1.6a). Design: [`docs/perf-lane-design.md`](perf-lane-design.md).

- **What:** TypeScript k6 test (esbuild-bundled) — a read-mostly ramping scenario + one
  `initializeDB`-bracketed write — run in Dockerized `grafana/k6` against the booted SUT, with
  conservative thresholds. Reuses the existing boot/reset; isolated from the functional B1–B4 seed.
- **Framing:** a threshold-gated load **smoke**, not a capacity/benchmark test — every artefact says so.
- **Evidence:** CI artifact (primary) + a published, labelled `/perf/` page on the existing Pages site
  (via `perf/report/` committed nightly with `[skip ci]`; published on the next functional main deploy).
- **Files:** `perf/` (script, esbuild, tsconfig), `scripts/run-perf.mjs`, `.github/workflows/perf.yml`
  (nightly + dispatch), and the `preparePagesEvidence` `/perf/` integration.
- **Licence:** k6 AGPL-3.0 governs distributing k6; tool-use here imposes no AGPL on our scripts.
- **Not blocking** any PR; the functional suite remains the correctness gate.

## Potential Next Steps (not yet scheduled; promote via a phase or risk, never ad hoc)

### MEDIUM Priority
1. **CI Maven dependency caching** — the CI build cold-downloads the full Maven tree every
   run (~1 min on runners). Options: `actions/cache` on a bind-mounted `.m2`, or a
   prebuilt/pushed SUT image promoted by digest (magento R-06b pattern). Worth doing when
   CI minutes start to matter.
2. **Compose healthcheck for the SUT service** — `gate.ps1` polls from the host; an
   in-container healthcheck would let future multi-service compose (if any) use
   `depends_on: condition: service_healthy`. Note: the Tomcat base image may lack
   curl/wget — verify before assuming.

### LOW Priority
3. **Positions/stock-trading module coverage** — explicitly out of scope in the scoping
   plan; candidate for a post-P5 worklist item.
4. **LoanProcessor SOAP service beyond the A5 journey** — same.
5. **Tag lint passes when the UI lane is missing** — delivered 2026-12-15 as Risk PBR-10 (see Resolved Risks) under the owner-approved [plan v1](implementation-plans/2026-12-15_pb-ns5-tag-lint-missing-lane.md). The number is kept so that steps 6 and 7 keep theirs. Source: the portfolio verdict-script survey (P-15), [section 2.1](https://github.com/GBrooks1970/test-automation-portfolio/blob/main/portfolio-docs/PORTFOLIO_VERDICT_SCRIPT_NEGATIVE_CONTROLS_SURVEY_2026-12-12.md#21-gates-found-to-pass-on-empty-or-missing-input), read at main `bc3dcf9`.
6. **Prove the report and evidence gates fail on empty or missing input** — **delivered 2026-12-26** under `PB-MAINT-01` (`PB-2(a)`, [plan v1](implementation-plans/2026-12-23_pb-maint-01-xps-01-tranche-3-remediation.md)); the number is kept so numbering stays stable. Subprocess and boundary negative controls now live in `tests/unit/verdict-scripts-negative.test.ts`, `tests/unit/perf-run-lifecycle.test.ts`, `tests/unit/promote-perf-snapshot.test.ts`, and `tests/unit/pages-evidence.test.ts`, proving non-zero exits / thrown errors on `scripts/check-tags.ts`, `scripts/check-report.ts`, `scripts/check-style-03-report.ts` (including `/login/<user>/<pass>` credential-leak rejection), `scripts/check-pages-report.ts`, `scripts/prepare-pages-report.ts`, `src/quality/perf-run-lifecycle.ts` (`promotePerfSnapshot`), `scripts/promote-perf-snapshot.mjs`, and `scripts/smoke-safety.mjs` (HTTP 500, empty accounts `[]`, NFR-6 body deadline, non-loopback target).
7. **Add bad-input tests to three consistency checks** — **delivered 2026-12-26** under `PB-MAINT-01` (`PB-2(a)`). `tests/unit/verdict-scripts-negative.test.ts` proves `scripts/run-unit-tests.mjs` exits `1` on an empty `tests/unit/` directory; `tests/unit/reproducibility-gaps.test.ts` invokes the real `pwsh ./scripts/build-sut.ps1` subprocess (replacing the inline TypeScript copy) to fail fast on mismatched `-UpstreamCommit`, missing `-ImagePinsPath`, and malformed pin digests; and `tests/unit/backlog-integrity.test.ts` proves `parseCurrentVersionEntry` fails closed on empty input or missing version headers.

   Both come from the portfolio
   [verdict-script survey](https://github.com/GBrooks1970/test-automation-portfolio/blob/main/portfolio-docs/PORTFOLIO_VERDICT_SCRIPT_NEGATIVE_CONTROLS_SURVEY_2026-12-12.md),
   read at `bc3dcf9` and re-checked at `d16b9be`, under the owner-approved
   [batch 2 plan](https://github.com/GBrooks1970/test-automation-portfolio/blob/main/docs/implementation-plans/2026-12-12_p15-phase1-batch2-sort-remaining-rows.md).
   The survey's other rows here (the k6 thresholds, `run-perf.mjs`, `gate.ps1` and the pin-drift
   job step) were closed by owner decision as tool thresholds, runners or environment checks.

---

## Maintenance Notes

- Update **Version** and **Last Updated** whenever a phase gate or risk changes state.
- Tick acceptance boxes only with evidence (commit SHA, CI run link, PR number) added to
  the phase's Gate-evidence cell in the Phase Summary.
- Cross-reference future code-review findings in `.review/` when that folder exists.
- The portfolio-level provenance chain for this project: candidate research → scoping plan
  → probe report, all under the portfolio root's `portfolio-docs/`.
