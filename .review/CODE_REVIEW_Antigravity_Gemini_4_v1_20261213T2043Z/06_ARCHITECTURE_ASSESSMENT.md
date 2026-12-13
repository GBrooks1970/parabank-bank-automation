# Architecture Assessment

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2043Z.md) | [Next: Migration Plans ->](07_MIGRATION_PLANS.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T20:43Z
**Baseline Commit:** `49f03aedabac3a9b9d4e317a9ea3c06ea70520e9` (`main`)

---

## 1. Test Pyramid

- **Alignment:** Well-proportioned inverted-risk / classic pyramid for a test-automation harness against a third-party SUT:
  - **Base (fast, SUT-independent unit & architecture layer):** 113 unit tests across 21 files (`tests/unit/`) run in the `static` CI job before any Docker build, testing framework invariants, parsers, currency math, contract resolution, deadlines, safety guards, and Screenplay seams.
  - **Middle (API & cross-protocol integration layer):** 14 Cucumber API scenarios (`features/api/`) covering live OpenAPI contract conformance, stateful flows, amount boundaries, REST <-> SOAP parity, and observed negative paths, plus 11 API tests in each comparison style (`test-style-02`, `test-style-03`).
  - **Top (focused browser E2E layer):** 8 Serenity/JS UI journeys (`features/ui/`, plus 1 UI journey each in `test-style-02` and `test-style-03`), keeping UI journeys narrow and cross-checking money movement via REST rather than fragile UI scraping.
  - **Auxiliary non-blocking layer:** Nightly k6 load smoke (`perf/`).
- **Gap:** CLI verdict scripts (`scripts/check-*.ts`, `scripts/prepare-pages-report.ts`, `scripts/smoke-safety.mjs`, `scripts/run-unit-tests.mjs`, `scripts/build-sut.ps1`) sit just outside the unit base without subprocess negative-control tests (R-02).

## 2. SOLID Principles

- **Single Responsibility Principle (SRP):** Strong across `src/api/` (`client.ts`, `operation-contracts.ts`, `request-deadline.ts`, `reset.ts`, `soap.ts`, `spec-conformance.ts`) and `src/quality/` (11 small, focused modules). Minor violation in [hooks.ts](features/support/hooks.ts) (mixing shared reset hooks with API-only OpenAPI loading and `Actor('Tess')` setup; R-08) and in [tasks.ts](src/screenplay/tasks.ts) (at 502 lines, bundling 21 domain and verification Tasks into a single file, though each class itself is focused).
- **Open/Closed Principle (OCP):** Excellent in [operation-contracts.ts](src/api/operation-contracts.ts) and [spec-conformance.ts](src/api/spec-conformance.ts) -- adding a new `ParaBankRestClient` method requires adding one declarative `OperationContract` entry (enforced by TypeScript `satisfies`), without modifying validation control flow. Similarly, `INVALID_CASES` data tables in `test-style-02` and `test-style-03` extend negative coverage cleanly without duplicating test bodies.
- **Liskov Substitution Principle (LSP):** Well respected. `CallParaBankRest` and `CallParaBankSoap` cleanly extend Serenity's `Ability` (`src/screenplay/abilities.ts`) so `CallParaBankRest` works seamlessly in both the hand-rolled Lane B `Actor` and Serenity/JS's `Paula`.
- **Interface Segregation Principle (ISP):** Good. Lane B's hand-rolled `core.ts` defines minimal `Task` (`performAs`) and `Question<T>` (`answeredBy`) interfaces without forcing browser or Serenity dependencies onto API-only code. `UINotes` and `ParaBankNotes` define narrow typed Scenario/Notepad contracts (save for the unused `billAmount` property in [notes.ts](src/screenplay/ui/notes.ts), line 23).
- **Dependency Inversion Principle (DIP):** Good in test/quality libraries (`withRequestDeadline` accepts an injected `request` callback and `AbortSignal`; `assessPerfEvidence` injects `now: Date`; `SpecConformance.fromDocument` decouples AJV validation from live HTTP fetch; `validateBacklogPending` injects `mergedPrs: Set<number>`). Minor gap in `scripts/check-report.ts`, `scripts/check-tags.ts`, and `scripts/smoke-safety.mjs`, which hard-code filesystem/process paths at module top level, making subprocess or library-level negative testing harder (R-02).

## 3. KISS (Keep It Simple, Stupid)

- **Alignment:** Strong pragmatic restraint. Native Node `fetch` replaces Axios in `src/api/client.ts`; hand-built XML envelopes in `src/api/soap.ts` avoid a heavy SOAP dependency for four scalar fields (DR-PB-07); reset uses ParaBank's native `POST /initializeDB` instead of database snapshot tooling (DR-PB-03); `scripts/promote-perf-snapshot.mjs` uses zero third-party dependencies so the `publish` job runs clean without `npm ci`.
- **Gap:** Four separate loopback-URL checks (`target-guard.ts`, `gate.ps1`, `parabank-load.ts`, `test-style-02`/`03/playwright.config.ts`) and two separate snapshot-promotion functions (`src/quality/perf-run-lifecycle.ts` and `scripts/promote-perf-snapshot.mjs`) introduce modest duplication whose edge-case rules have drifted slightly (R-04, R-09).

## 4. YAGNI (You Aren't Gonna Need It)

- **Alignment:** Disciplined scope control throughout: `positions/stock-trading`, WS-Security/JMS, direct HSQLDB port mapping (DR-PB-04), parallel multi-container orchestration, and automated pin-bumping PRs were all consciously excluded with explicit revisit triggers recorded in [decision-register.md](docs/decision-register.md).
- **Gap:** Minor unused artefacts remain from iterative development: `billAmount` in [notes.ts](src/screenplay/ui/notes.ts) (line 23), `USES_REGEX` in [ci-workflow-integrity.ts](src/quality/ci-workflow-integrity.ts) (line 26), and unused `this.actor` / `PBWorld.spec` initialisation during `--profile ui` runs in [hooks.ts](features/support/hooks.ts) (R-08, R-09).

## 5. REST + OpenAPI

- **Alignment:** Standout portfolio implementation of contract conformance. Rather than checking a stale committed spec or validating detached component schemas, [spec-conformance.ts](src/api/spec-conformance.ts) fetches `/parabank/services/bank/openapi.json` live from the pinned SUT, binds every client method (`14/14`) to its live operation path/method/response/media/schema pointer, validates OpenAPI numeric and standard JSON Schema formats, logs exercised vs intentionally excluded live operations, and isolates ParaBank's three upstream spec/runtime bugs into explicit, auditable risk allowances (`PBR-01`, `PBR-04`, `PBR-05`).
- **Gap:** Minor caching inefficiency in `schemaValidator()` ([spec-conformance.ts](src/api/spec-conformance.ts), lines 252-255; R-09).

## 6. ISTQB Strategies

- **Alignment:** Explicit, traceable application of ISTQB techniques documented in [qa-strategy.md](docs/qa-strategy.md) and linked to live scenarios:
  - *Equivalence partitioning & boundary value analysis:* Positive transfer/deposit, zero (`0`), minimum-positive (`$0.01`), exact available balance (dynamically captured), exceeding-balance overdraft, non-numeric (`"abc"`), negative amount (`-50`), same-account, and missing-parameter partitions across `b2`, `b4`, `test-style-02`, and `test-style-03`.
  - *State transition testing:* `b2-stateful-flow.feature` verifies transitions `login -> createAccount -> deposit -> transfer -> ledger` using dynamically captured IDs.
  - *Decision table testing:* `a5-request-loan.feature` pins deterministic admin parameters (`local`, `down`, `20%`) and exercises both Approved and Denied branches.
  - *Use-case & intra-SUT integration testing:* Lane A journeys `A1`..`A5` execute realistic banking user goals while cross-checking monetary state via REST; `B3` verifies REST <-> SOAP consistency over the shared datastore.
- **Gap:** One minor doc/code mismatch: [qa-strategy.md](docs/qa-strategy.md) (line 35) states the k6 smoke asserts `error rate = 0`, whereas [parabank-load.ts](perf/src/parabank-load.ts) (line 58) sets `rate<0.01` (R-05).

## 7. Pedagogical Comments

- **Alignment:** Exceptional educational quality. Files explain *why* constraints exist and cite exact decision IDs, probe findings, and historical failure modes (for example, `OverviewPage.accountRow` explaining ParaBank's empty `<tbody>` client fetch in [pages.ts](src/screenplay/ui/pages.ts) lines 34-36; the `Accept: application/json` empty-iteration lesson in [parabank-load.ts](perf/src/parabank-load.ts) lines 26-28, 97-99; and the F-02 container-side WAR rename in [build-sut.ps1](scripts/build-sut.ps1) lines 222-224).
- **Gap:** A few comments lag recent refactors (e.g., [report.mjs](scripts/report.mjs) line 4 still names `scripts/check-report.mjs`, and [design-document.md](docs/design-document.md) Section 5.1 still lists pre-implementation class names; R-05, R-09).

---

## Focused Operational Assessments

### Runtime Lifecycle, Isolation, Waits, and Stability

- **Serial execution + symmetric reset bracket:** All suites run single-worker against one containerised HSQLDB datastore. Main lanes re-seed before and after `@mutates`, `@loan`, and `@contract-matrix` via `POST /initializeDB` (204), preventing cross-scenario state pollution. `check:smoke-safety` disables in-lane resets via `PARABANK_SEED_OWNER=smoke-safety` and compares customer 12212's accounts and transactions after each lane.
- **Waits and synchronisation:** Zero fixed sleeps in functional tests (only a bounded 2 s retry interval inside the 120 s `seedDatabase`/`gate.ps1` readiness pollers and intentional user-think `sleep(0.5)`/`sleep(1)` in k6 load profiles). Explicit `Wait.until(..., isVisible()/isPresent())` guards all async ParaBank views and selects, with only `TransferFundsUI` omitting a wait for `toOption` (R-08).
- **Bounded network calls:** Shared 10 s `AbortController` deadlines cover REST, SOAP, and live OpenAPI consumption; `gate.ps1` bounds all four probes with `-TimeoutSec 5`/`10`. Only `scripts/smoke-safety.mjs:37` reads `res.json()` outside its deadline wrapper (R-07).

### Data Setup and API / Token / Auth Assumptions

- **No hardcoded created IDs; loopback-only destructive guards:** Created customers (`pb-<base36>`), payees (`Payee-<base36>`), and accounts capture IDs dynamically; `test-style-02`/`03` discover funded `CHECKING` (`>= $100`) and `SAVINGS` accounts at runtime. Destructive endpoints (`initializeDB`, `cleanDB`, `setParameter`) refuse any non-loopback URL via `assertLocalSut` and an architecture unit test (`destructive-call-sites.test.ts`).
- **Auth and credential hygiene:** ParaBank's demo REST API passes credentials in path segments (`/login/{username}/{password}`); `request-deadline.ts` redacts that route in timeout errors, and main-lane UI tasks plus `test-style-03` UI login wrap passwords in `Masked.valueOf(...)`. Only `test-style-03` API discovery (`DiscoverTheStandardCustomer`) leaves the login password unmasked in Serenity step logs (R-03).

### CI, Security, Dependency, and Licence Posture

- **CI workflow design:** Three well-scoped workflows (`ci.yml`, `perf.yml`, `pin-drift.yml`), all 40-char SHA-pinned, least-privilege defaults, fast `static` job gating `sut-boot-gate`, isolated `deploy-pages` and `publish` write jobs. Main defect: unconditional top-level `cancel-in-progress: true` in `ci.yml:16` undermining `deploy-pages` protection on `main` (R-01).
- **Security & dependencies:** Zero secrets or host-path leaks in 194 tracked files; MIT licence cleanly declared and compatible with build-time-fetched Apache-2.0 ParaBank and tool-used AGPL-3.0 k6. Two moderate dev-only advisories (`glob`, `minimatch`; 0 high/critical) require PBR-09 reconciliation and optional in-range `glob@13.0.7` update (R-06). See [Annex](ANNEX/DEPENDENCY_SECURITY_LICENCE_AND_METRICS.md) for full tables.

---

[<- Previous: Recommendations](05_RECOMMENDATIONS.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2043Z.md) | [Next: Migration Plans ->](07_MIGRATION_PLANS.md)
