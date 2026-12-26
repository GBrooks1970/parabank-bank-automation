<!--
  AUDIENCE: Engineers and AI agents implementing the test lanes of parabank-bank-automation.
  PURPOSE:  The PB-P1 design document — fixes scope, patterns, and policies BEFORE any test
            code exists. PB-P2/PB-P3 implement exactly what this document approves; anything
            done differently must be recorded as a deviation in the implementation log.
  LOCATION: docs/design-document.md
  TEMPLATE: portfolio templates/design-document.template.md (adapted: sections that do not
            apply to a greenfield test project are omitted or say N/A).
-->

# parabank-bank-automation — Design Document

**Version:** v1.14
**Date:** 2026-12-26
**Author:** Claude (Fable 5) + Codex with Gary Brooks (owner decisions §1/§11)
**Reviewer:** Gary Brooks (owner) — review vehicle is the PR; **merge = approval** (backlog PB-P1 gate)
**Status:** v1.0 approved by PR #2 (`906a00d`, 2026-07-22); v1.1 A/A/A amendment
approved by PR #14 (`08b0ad7`, 2026-07-31); v1.2 operation evidence merged by PR #15
(`d894e54`, 2026-07-31); v1.3 unit lane merged by PR #16 (`6a98237`, 2026-08-01);
v1.4 boundary evidence merged by PR #17 (`0ad6089`, 2026-08-01); v1.5 Actions hardening
merged by PR #18 (`545a13f`, 2026-08-01); v1.6 digest-pinned builder/runtime images
merged by PR #19 (`cf00434`, 2026-08-01); v1.7 records the PB-CODEX-07 request-deadline
policy, effective when its implementation merges; v1.8 records the DR-PB-11 pin-drift
split (NFR-5), effective when PB-PIN-02 merges; v1.9 adds §5.11, the second test style
(DR-PB-12), effective when PB-STYLE-01 merges; v1.10 extends §5.11 to
test-style-03 (PB-STYLE-02), effective when it merges; v1.11 adds the local-only guard
(§5.5) and remote style runs (§5.11, DR-PB-13), effective when PB-STYLE-03 merges;
v1.12 restates how §5.9's store-safety proof works and what it measures (TRIAGE-02),
effective when its implementation merges; v1.13 extends §5.11 to test-style-06, a Postman
collection run by Newman in Docker (PB-STYLE-04), effective when it merges; v1.14 reconciles
§1 performance-smoke scope, §2/§4 Node engine floor (`^22.22.2 || ^24.15.0 || >=26`),
§5.1 real Screenplay inventory, NFR-5 `K6Runner` pin consolidation, and the restored v1.8
history entry (PB-MAINT-01 / XPS-01 Tranche 3).

---

## 1. Executive Summary

### Purpose

Fix the design of a two-lane test-automation project against ParaBank (Parasoft's open-source
banking demo) before implementation: Serenity/JS + Playwright + Cucumber UI journeys (the
portfolio's magento/orangehrm house style) and API-first stateful screenplay BDD with
REST↔SOAP parity (extending the calculator house style). One SUT, one datastore, two proven
disciplines.

### Scope — **owner decision 2026-07-22: FULL scope**

**In scope (Lane A — UI journeys, Serenity/JS + Playwright + Cucumber):**

| ID | Journey |
|---|---|
| A1 | Register a new customer, then first login with the new credentials |
| A2 | Open a new account (checking/savings) funded from an existing account |
| A3 | Transfer funds between accounts; verify balances and transaction history |
| A4 | Bill pay to a payee; verify the resulting transaction |
| A5 | Request a loan; assert the approval/denial rendering (pinned deterministic — §5.6) |

**In scope (Lane B — API screenplay BDD):**

| ID | Scenario shape |
|---|---|
| B1 | REST contract conformance against the SUT-served OpenAPI 3.0.1 spec |
| B2 | Stateful multi-step flow: login → create account → deposit → transfer → verify balances + transactions |
| B3 | REST↔SOAP parity: the same read after a mutation must agree across both protocols |
| B4 | Negative paths asserting observed behaviour (plain-text 400s, invalid amounts, insufficient funds) |

**Out of scope** (unchanged from the scoping plan): bookstore/WS-Security endpoints,
JMS/ActiveMQ, direct HSQLDB access (port 9001), Parasoft DTP/Jtest/SOAtest tooling, the
positions/stock-trading module, capacity/SLA load-benchmark testing (a separate
non-blocking nightly k6 performance **smoke** lane is documented in
[`docs/perf-lane-design.md`](perf-lane-design.md)), and upstream-version chasing.

### Key Decisions

Recorded in [`docs/decision-register.md`](decision-register.md): DR-PB-01…05 (adopted from
the portfolio scoping plan) plus **DR-PB-06 boot→seed→use** and **DR-PB-07 lightweight SOAP
Ability** (new in v1.0), then the review-remediation decisions **DR-PB-08 comprehensive
FR-B1 operation coverage**, **DR-PB-09 executable amount boundaries**, and **DR-PB-10
end-to-end immutable execution inputs** (owner-selected 2026-07-31).

### Success Criteria

- PB-P2 and PB-P3 implement every FR below with zero scope additions or silent removals.
- The backlog's phase gates (PB-P2/PB-P3 acceptance criteria) pass without amending this
  document; any amendment is a versioned change with owner re-approval.

---

## 2. Problem Analysis

### Current State

Phase 0 delivered a build/boot/gate scaffold (green in CI) and no test code. The SUT is
fully characterised by the executed probe
(`portfolio-docs/PORTFOLIO_PARABANK_DOCKER_PROBE_2026-07-22.md`, findings F-01…F-07) and the
Phase-0 refinement (explicit seeding). This document turns that characterisation into a
bounded implementation contract.

### Constraints and Assumptions

**Technical constraints:**
- The SUT is pinned (`parasoft/parabank@d1bf0068a961e10f0d2d65c84b9a10dc7bd2c8b1`) and its
  behaviour is asserted **as observed**, including unconventional API behaviour (§5.7). We
  test the demo app that exists, not the API we might prefer.
- Single container, single datastore: UI, REST, and SOAP mutate the same state. Test
  isolation therefore comes from the reset contract (DR-PB-06), not from parallelism.
  **Scenarios run serially in v1** (same lesson as calculator CAL-01 `fullyParallel:false`).
- SUT startup ~18 s + explicit seed; suites must poll readiness, never sleep.

**Assumptions:**
- Docker and pwsh 7+ available locally and on ubuntu CI runners (proven in Phase 0).
- Node LTS (`^22.22.2 || ^24.15.0 || >=26`, target 24 to match portfolio CI convention) for the test toolchain.

### Stakeholders

| Stakeholder | Role | Interest |
|---|---|---|
| Gary Brooks | Owner | Portfolio-quality showcase; honest claims; phase gates respected |
| AI agents | Implementers | Unambiguous scope + policies; no re-derivation needed |

---

## 3. Requirements

Requirement IDs reuse the journey/shape IDs (FR-A1…FR-A5, FR-B1…FR-B4) so the backlog,
this document, and the feature files stay traceable by a single vocabulary.

### Lane A — UI journeys (all Must Have)

**FR-A1: Register + first login**
- Given the SUT is freshly seeded, When a new customer registers via the UI with generated
  unique details And logs in with those credentials, Then the account overview page greets
  the new customer by name.
- Note: registration mutates state → reset-bracketed (§5.5). Username uniqueness comes from
  the run-scoped data factory (§5.8), not from reset alone.

**FR-A2: Open a new account**
- Given a logged-in seeded customer, When they open a new CHECKING (and, in a second
  scenario, SAVINGS) account funded from an existing account, Then the new account appears
  in the overview with the transferred opening balance, And the funding account's balance
  decreased accordingly — the balance assertions verified **via the Lane B REST client**
  (§5.4), not only via the UI.

**FR-A3: Transfer funds**
- Given a logged-in seeded customer with two known accounts, When they transfer a fixed
  amount between them, Then the UI confirms the transfer And both balances and the two
  transaction records are verified via the REST client.

**FR-A4: Bill pay**
- Given a logged-in seeded customer, When they pay a bill to a generated payee from a known
  account, Then the UI confirms payment And the debit transaction is verified via the REST
  client.

**FR-A5: Request a loan**
- Given a logged-in seeded customer And the loan decision environment is pinned (§5.6),
  When they apply for a loan with amount/down-payment chosen to guarantee the pinned
  outcome, Then the UI shows exactly that outcome (approved: new loan account visible;
  denied: denial message).

### Lane B — API scenario shapes (all Must Have)

**FR-B1: REST contract conformance**
- Given the spec fetched **live** from `/parabank/services/bank/openapi.json` (never a
  checked-in copy — the SUT pin pins the spec), When the in-scope endpoints (§5.4 client
  surface) are exercised, Then responses conform to the spec's schemas/status codes, And
  deviations discovered are recorded as backlog risks, not silently accommodated.

**FR-B2: Stateful multi-step flow**
- Given a seeded SUT, When one scenario runs login → createAccount → deposit → transfer →
  read balances + transactions, Then every intermediate state assertion holds using only
  ids captured from earlier responses (no hardcoded created-entity ids).
- A reset-bracketed transfer outline covers zero, the currency minimum-positive `$0.01`,
  and the exact live available source balance. It asserts the observed response plus both
  balance deltas; the exact-available value is captured from reset state, never hardcoded.

**FR-B3: REST↔SOAP parity**
- Given a mutation performed via REST (e.g. a transfer), When the affected account is read
  via REST `GET /accounts/{id}` and via SOAP `getAccount`, Then the two reads agree on id,
  customerId, type, and balance. (Probe F-04/F-05 proved the mechanism.)

**FR-B4: Negative paths (observed behaviour)**
- Unknown account read → **400** with plain-text `Could not find account #…` (not 404, not
  JSON).
- Transfer with a non-numeric / missing amount → the observed 4xx.
- Transfer exceeding available funds → assert **whatever the SUT actually does** (the seed
  contains negative balances — overdraft may be permitted); the first implementation run
  fixes the expected value in the feature file with a comment citing the observing run.

### Non-functional requirements

- **NFR-1 Determinism:** full suite green twice consecutively with no manual intervention
  (backlog PB-P2 gate); no fixed sleeps anywhere — poll with timeouts.
- **NFR-2 Single entry point:** `npm run verify` runs everything the CI runs for the lanes.
- **NFR-3 Reporting:** Lane A produces a Serenity living-documentation report whose
  **content** is machine-verified (backlog PB-P3 gate; magento lesson).
- **NFR-4 Store safety:** `@smoke` scenarios are side-effect-free (§5.9).
- **NFR-5 Immutable execution inputs:** the ParaBank source commit, executed GitHub Actions,
  Maven builder, and relevant SUT runtime base images are immutable inputs. Human-readable
  versions remain beside full action SHAs/image digests, and every refresh is a deliberate,
  reviewed full-gate change (DR-PB-10; implemented by PB-CODEX-05/06). Action selection,
  SHA resolution, permission review, and refresh evidence follow
  [`github-actions-pin-policy.md`](github-actions-pin-policy.md). Builder/runtime image
  selection, multi-platform digest resolution, drift handling, and refresh evidence
  follow [`container-image-pin-policy.md`](container-image-pin-policy.md). Because the build
  consumes immutable `tag@sha256` references, registry drift is a maintenance signal rather
  than a correctness failure: it warns in the build and fails in the dedicated `pin-drift`
  lane (DR-PB-11; implemented by PB-PIN-02).
- **NFR-6 Bounded API tooling:** general REST calls, SOAP calls, and the live OpenAPI
  bootstrap share a 10-second abort-backed deadline that covers response consumption.
  Timeout diagnostics name the method, logical operation, safe route template, and limit,
  never credentials or query values. The reset poller retains its separate 120-second
  overall and 5-second per-attempt bounds because readiness deliberately retries.

---

## 4. Design Overview

### Architecture

```
features/ (Gherkin: a1…a5, b1…b4)
    │
    ├── Lane A steps ──► Serenity/JS Screenplay ──► Ability: BrowseTheWeb (Playwright)
    │                         │
    │                         └───────────► cross-checks via ──┐
    │                                                          ▼
    └── Lane B steps ──► Screenplay ──► Ability: CallParaBankRest (fetch-based client)
                                   └──► Ability: CallParaBankSoap (XML envelope over HTTP)
                                                          │
                                                          ▼
                                    ParaBank container (compose, :8090) — one datastore
```

- **One shared API client package** (`src/api/`) used by Lane B Abilities *and* Lane A
  verification steps — the client is written once in PB-P2 and reused in PB-P3.
- **Reset bracket** (§5.5) is a lane-agnostic helper around `initializeDB`.

### Technology Stack

| Layer | Technology | Justification |
|---|---|---|
| Language | TypeScript (Node `^22.22.2 \|\| ^24.15.0 \|\| >=26`, CI on 24) | Portfolio convention |
| Lane A | Serenity/JS + Playwright + Cucumber | House style (magento, orangehrm); living documentation |
| Lane B | Cucumber-js + hand-rolled screenplay over the shared client | Matches API-first house style without dragging browser deps into the API lane |
| REST client | Native `fetch` wrapper (no axios) | Zero-dependency, sufficient (probe-proven surface) |
| SOAP client | Hand-built XML envelopes over `fetch` (DR-PB-07) | Probe-proven; avoids a heavyweight SOAP stack |
| Assertions | Serenity ensure / node:assert per lane norms | Consistency with each lane's house style |

### Design principles

- **Assert reality, not convention** — the SUT is a pinned demo app; its quirks are the
  spec (§5.7).
- **Screenplay throughout** — interactions are Tasks, checks are Questions; step
  definitions stay one line thick.
- **DRY across lanes** — one API client, one reset helper, one data factory.

---

## 5. Detailed Design

### 5.1 Screenplay inventory — Lane A (Serenity/JS)

| Kind | Name | Notes |
|---|---|---|
| Ability | `BrowseTheWebWithPlaywright` | Serenity/JS Playwright browser ability (`@serenity-js/playwright`) |
| Ability | `CallParaBankRest` | Serenity `Ability` wrapper over the shared `ParaBankRestClient` (granted to Paula in `features/ui/support/serenity.setup.ts`, `TRIAGE-13`) |
| Ability | `TakeNotes` | Typed scenario memory (`UINotes` / `theNotes()` in `src/screenplay/ui/notes.ts`, masking secrets) |
| Tasks | `StartOnHomePage`, `RegisterCustomer`, `LogInAs`, `LogOut`, `OpenNewAccount`, `TransferFundsUI`, `PayBill`, `RequestLoanUI`, `PinTheLoanEnvironment` | One per journey interaction / admin loan pin (`src/screenplay/ui/tasks.ts`) |
| Questions (UI) | `TheWelcomeMessage`, `TheOverviewTableText`, `TheContentTitle`, `TheNewAccountId`, `TheTransferResultText`, `TheTransferResultAmount`, `TheBillPayResultText`, `TheBillPayResultAmount`, `TheLoanStatus`, `TheNewLoanAccountId` | UI-side reads (`src/screenplay/ui/questions.ts`) |
| Questions (REST) | `TheRestAccount`, `TheRestAccountBalance`, `TheRestAccountCustomerId`, `TheRestTransactions`, `TheRestTransactionDescriptions` | REST-side cross-check verification reported as named Serenity child activities (`src/screenplay/ui/questions.ts`) |

Selector norms inherited from orangehrm-pim-automation: no `:has()` pseudo-selectors;
`isPresent` + `Click` pattern for below-fold elements; explicit waits on rendered state.

### 5.2 Screenplay inventory — Lane B

| Kind | Name | Notes |
|---|---|---|
| Ability | `CallParaBankRest` | Wraps the shared REST client; captures last response for Questions |
| Ability | `CallParaBankSoap` | DR-PB-07 envelope client; exposes typed `getAccount`, extendable per parity need |
| Tasks | `Login`, `CreateAccount`, `Deposit`, `Transfer`, `RequestLoan(api)` | Mutations via REST (query-param style, §5.7) |
| Questions | `TheAccount(id)`, `TheTransactions(accountId)`, `TheSoapAccount(id)`, `TheLastResponse.status()/text()` | Reads + negative-path assertions |
| Helper | `SpecConformance` | Fetches live `openapi.json`, validates in-scope responses against its schemas |

### 5.3 SOAP Ability (DR-PB-07)

Hand-built document-literal envelopes over `fetch`:

```ts
// src/api/soap.ts (shape, not final code)
const NS = 'http://service.parabank.parasoft.com/';
export async function soapCall(base: string, op: string, params: Record<string, string>) {
  const body =
    `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:par="${NS}">` +
    `<soapenv:Body><par:${op}>` +
    Object.entries(params).map(([k, v]) => `<par:${k}>${v}</par:${k}>`).join('') +
    `</par:${op}></soapenv:Body></soapenv:Envelope>`;
  // POST text/xml to /parabank/services/ParaBank; parse response; SOAP fault → typed error
}
```

Constraints (probe F-04): parameters **must** be namespace-qualified; unqualified params
produce an unmarshalling fault — the fault path is itself asserted in one B4 scenario.
Response parsing uses a minimal XML text extraction (no DOM library) — parity checks read
four scalar fields; if this grows past `getAccount`-class reads, revisit DR-PB-07.

### 5.4 Shared REST client surface (`src/api/`)

**Owner decision DR-PB-08 (2026-07-31): FR-B1 covers the full public
`ParaBankRestClient` surface.** “Full” means every public client method present at the
v1.1 amendment baseline (`main` at `1d8e0a3`): 14 methods, comprising 13 live-spec
operations plus the `openapi()` bootstrap. A new public client method must add a matrix row
and executable FR-B1 evidence in the same change.

All paths below are relative to `/parabank/services/bank`. The pinned live specification
declares a `default` response rather than numeric response keys for these operations.
PB-CODEX-02 must therefore resolve the operation's `default` response for the observed
success status while still asserting the observed numeric status. `application/json` is
the selected representation because the client sends `Accept: application/json`.

| Client method | Live operation | Required success evidence | State / reuse | Named allowance or special rule |
|---|---|---|---|---|
| `login` | `GET /login/{username}/{password}` | 200 · `application/json` · `Customer` | Read-only seeded identity; existing B1 can be reused | None |
| `customer` | `GET /customers/{customerId}` | 200 · `application/json` · `Customer` | Read-only seeded customer | None |
| `accounts` | `GET /customers/{customerId}/accounts` | 200 · `application/json` · `Account[]` | Read-only seeded customer; existing B1 can be reused | None |
| `account` | `GET /accounts/{accountId}` | 200 · `application/json` · `Account` | Read-only seeded account; existing B1/B3 can be reused | None |
| `transactions` | `GET /accounts/{accountId}/transactions` | 200 · `application/json` · `Transaction[]` | Read-only seeded account; existing B1/B2 can be reused | PBR-01 only: live spec says `date-time`, SUT returns epoch milliseconds |
| `createAccount` | `POST /createAccount` | 200 · `application/json` · `Account` | `@mutates`; reuse the B2-created account | None |
| `deposit` | `POST /deposit` | 200 · `application/json` · string | `@mutates`; reuse B2 state | PBR-04 only: JSON-labelled body is an unquoted confirmation string |
| `withdraw` | `POST /withdraw` | 200 · `application/json` · string | `@mutates`; operate on a captured account id | PBR-04 only: JSON-labelled body is an unquoted confirmation string |
| `transfer` | `POST /transfer` | 200 · `application/json` · string | `@mutates`; reuse B2 transfer | PBR-04 only: JSON-labelled body is an unquoted confirmation string |
| `requestLoan` | `POST /requestLoan` | 200 · `application/json` · `LoanResponse` | `@mutates`; pin the §5.6 loan environment first | PBR-05 only: live spec says `responseDate` is `date-time`, SUT returns epoch milliseconds |
| `setParameter` | `POST /setParameter/{name}/{value}` | 204 · no body or Content-Type; documented response has no schema | `@mutates`; reuse the loan-fixture setup and restore by reset | None |
| `initializeDB` | `POST /initializeDB` | 204 · no body or Content-Type; documented response has no schema | Reset lifecycle operation; evidence may be captured by the reset bracket | None |
| `cleanDB` | `POST /cleanDB` | 204 · no body or Content-Type; documented response has no schema | Destructive lifecycle case; immediately follow with `initializeDB` even on failure | None |
| `openapi` | `GET /openapi.json` | 200 · `application/json` · parseable OpenAPI 3.0.1 document with `paths` | FR-B1 bootstrap and boot gate | The document does not list its own `/openapi.json` route, so presence/version/shape replace operation-response resolution |

**Intentional exclusions.** FR-B1 does not expand to every path in the 27-path live
specification: operations without a public `ParaBankRestClient` method remain outside this
requirement. In particular, `/billpay` remains an A4 UI journey whose resulting transaction
is read via the covered `transactions` method; it is not a hidden REST-client obligation.
FR-B4 retains targeted negative/error evidence—FR-B1 requires one deterministic success
contract per matrix row, not every error permutation.

The client normalises nothing: it returns status + raw body + parsed JSON when parseable,
so the operation-aware proof can assert the SUT's observed quirks. PB-CODEX-02 must produce
an exercised/excluded coverage summary from this matrix and must not weaken PBR-01 or the
assert-as-observed policy.

All REST operations, SOAP operations, and the separate live OpenAPI bootstrap execute
inside `src/api/request-deadline.ts`. Its single 10-second policy supplies the fetch abort
signal and remains active until the response body is consumed, not merely until headers
arrive. Diagnostics use the operation matrix route template for REST—especially
`/login/{username}/{password}`—and fixed safe paths for SOAP/OpenAPI, stripping origins,
queries, fragments, and known login credential segments defensively. Caller cancellation
is forwarded unchanged rather than mislabelled as a deadline. The reset helper in
`src/api/reset.ts` remains outside this policy so its bounded retry lifecycle is preserved.

### 5.5 Reset bracket (DR-PB-06)

**Local-only guard (DR-PB-13):** the Cucumber lanes and `check:smoke-safety` refuse any non-loopback
`PARABANK_URL` before making a request (`assertLocalSut`, `src/quality/target-guard.ts`), because this
bracket resets, wipes and re-configures its target. The destructive operations also guard themselves
(`ParaBankRestClient.initializeDB` / `cleanDB` / `setParameter`, `seedDatabase()`), as do `gate.ps1` and the perf
lane. An architecture unit test keeps every destructive call site on a reviewed, guarded list.

```
beforeEach mutating scenario:  POST initializeDB  → expect 204
afterEach mutating scenario:   POST initializeDB  → expect 204 (TRIAGE-11 symmetric bracket)
   (read-only scenarios skip the bracket and are taggable @smoke, §5.9)
```

Implemented once (`src/api/reset.ts`), used by both lanes' hooks via tags: scenarios tagged
`@mutates` (or `@loan` / `@contract-matrix`) get the symmetric bracket automatically: re-seeding before execution ensures clean initial state, and re-seeding after execution ensures subsequent read-only scenarios observe true seed state regardless of scenario execution order. A single `After('@mutates or @loan or @contract-matrix')` hook avoids duplicate resets and subsumes admin parameter restoration. A scenario without `@mutates` that fails a
seed-state precondition fails loudly, pointing at a missing tag.

### 5.6 Pinning the A5 loan decision

ParaBank's admin parameters control loan processing. The A5 hook sets, via the admin
surface (`POST /parabank/services/bank/setParameter/{name}/{value}`), the loan provider
and threshold values the feature file documents, making the approved and denied cases
deterministic. The exact parameter names/values are fixed during PB-P3 implementation from
the admin page's own options and recorded in the feature file + implementation log. If
determinism cannot be achieved, A5 falls back to asserting the *decision page renders a
valid outcome* and a backlog risk records the gap — that fallback requires owner sign-off
at the PB-P3 gate, not silent adoption.

### 5.7 API quirks policy (assert-as-observed)

The following are **the spec** for this SUT (probe F-05/F-07) and must be asserted as-is,
each with a comment linking here:

1. Mutations take query parameters, not JSON bodies.
2. Some success responses are plain text (e.g. transfer confirmation string).
3. Errors are plain text with unconventional codes: unknown account → **400**.
4. Seed data contains negative balances; no assertion may assume balance ≥ 0.
5. The framing in all public docs: these are *observed behaviours of a pinned demo app*,
   not endorsed API design.
6. Deposit, withdraw, and transfer confirmations carry `Content-Type: application/json`
   but contain unquoted plain text (PBR-04); operation conformance validates the value as
   the declared string only through that named fallback.
7. `LoanResponse.responseDate` is epoch milliseconds although the live schema declares a
   string/date-time (PBR-05), parallel to the narrower Transaction mismatch in PBR-01.

### 5.8 Test-data policy

- Created entities (customers, accounts, payees, loans): ids/usernames **captured from
  responses**, never hardcoded; usernames generated unique per run (`pb-<runid>-<n>`).
- Seeded identities (`john`/`demo`, customer 12212, accounts 12345/12456/…): used
  **read-only** outside `@mutates` scenarios; inside `@mutates` scenarios the bracket
  guarantees their state.
- No test writes admin parameters except the A5 hook (§5.6), which restores defaults after.

### 5.9 Tag strategy

| Tag | Meaning |
|---|---|
| `@ui` / `@api` | Lane membership (feature-level) |
| `@mutates` | Scenario mutates SUT state → reset bracket runs |
| `@smoke` | **Store-safe** (side-effect-free) fast subset — read-only scenarios only; never combined with `@mutates` |
| `@soap` | Touches the SOAP surface |
| `@negative` | B4 shapes |

**Smoke set (fixed here, count = 3):** ① UI seeded login + account overview renders
(read-only A1 half); ② REST seeded login + accounts read (B1 subset); ③ SOAP `getAccount`
on a seeded account (B3 read half). The PB-P3 gate (`npm run check:smoke-safety`) proves
store-safety **without** an intervening reset: the runner seeds once and owns the seed state
(`PARABANK_SEED_OWNER=smoke-safety`, so neither lane's hooks re-seed, and any reset hook that
would fire fails the gate). After **each** lane, before the next one runs, it compares the
measured state with the seeded snapshot and fails naming the lane (TRIAGE-02, v1.12). The
measured state is seeded customer 12212's accounts and each of those accounts' transactions;
admin parameters, other customers and customers registered during a run are not measured, so
the proof is of that scope, not of universal datastore immutability. Changing the smoke
set or count is a design-doc amendment, not a drive-by edit (magento C-01 lesson).

### 5.10 Verify entry point & gates

From PB-P2 the project gate becomes:

```
npm run verify   =  typecheck (tsc --noEmit)
                  + SUT-independent framework unit tests
                  + tag/smoke-safety policy gates
                  + lane B suite + lane A suite + report content check
```

`docs/project-contract.md` names this; CI runs boot gate → `npm run verify`. The compose
boot + `gate.ps1` remain the SUT-readiness precondition, not part of `verify` itself.

### 5.11 Additional test styles (DR-PB-12)

`test-style-02/` re-implements a fund-transfer brief (UI transfer, valid/invalid direct
`/transfer`, source-ledger debit) in `@playwright/test` style: page objects, an
`APIRequestContext` helper and `test.extend` fixtures. It reuses this document's policies and
none of its code: §5.5 reset (global `initializeDB` seed), §5.7 assert-as-observed (accepted
negative, same-account and overdraft transfers are annotated `sut-quirk`), §5.8 test data
(accounts discovered, never hard-coded) and the §5.1 selector norms. It sits outside the
§5.10 `verify` contract and runs in CI as its own step after it. See `test-style-02/README.md`.

`test-style-03/` (PB-STYLE-02) holds the same 12 tests, with identical titles and expectations, in **Serenity/JS Screenplay on
Playwright Test** (`@serenity-js/playwright-test`). The integration's default actor can `BrowseTheWebWithPlaywright`,
`CallAnApi` (`@serenity-js/rest`) and `TakeNotes`. Discovered account IDs live in the actor's notepad, and Given/When/Then are
named Tasks. Its Serenity BDD report goes to `test-style-03/target/site/serenity`, kept apart from the main lane's report
and the Pages evidence, and is content-checked by `scripts/check-style-03-report.ts`. See `test-style-03/README.md`.

**Remote runs (DR-PB-13):** either style can target a remote host when explicitly directed through `PARABANK_URL`, for example
the public demo. Their `global-setup.ts` never resets a non-loopback host, and the overdraft test is skipped there. The style-03
report check is evidence for local runs only, and CI runs local only.

`test-style-06/` (PB-STYLE-04) holds the brief's **11 API tests** as a **Postman collection** (v2.1), run headless by **Newman**
from Postman's official image pinned by digest, so Newman is not an npm dependency. It is not TypeScript, so its static check is
`npm run check:style-06` instead of a typecheck. Its runner refuses any non-loopback host and resets from the host before Newman starts;
the collection never resets. The same §5.7 observed statuses and bodies apply, and a count gate requires exactly 11 test requests with
0 failures. It runs local only. See `test-style-06/README.md`.

---

## 6. Implementation Plan

Phases and their gates live in [`docs/backlog.md`](backlog.md) (PB-P2, PB-P3) — this
document does not duplicate them. Build order within PB-P2: shared client → reset bracket →
B2 → B1 → B4 → SOAP ability → B3. Within PB-P3: Serenity wiring → A3 (core journey, proves
the cross-check pattern) → A2 → A1 → A4 → A5 → report content verification.

### Risk register (design-time)

| Risk | Prob. | Impact | Mitigation |
|---|---|---|---|
| A5 loan decision not deterministic via setParameter | Med | Med | §5.6 fallback path with owner sign-off |
| Registration form validation differs from probe-era behaviour | Low | Low | A1 asserts observed validation; deviations → backlog risk |
| OpenAPI spec has schema gaps vs actual responses | Med | Low | FR-B1 records deviations as risks; assert-as-observed wins |
| Serenity/JS + Playwright version drift vs orangehrm reference | Low | Med | Pin versions in package.json at PB-P2/P3 time; note in implementation log |

---

## 7. Refactoring Strategy

N/A — greenfield. (The only inherited code is Phase-0 infrastructure, which is out of scope
for the lanes and changes only via its own PRs.)

---

## 8. Testing Strategy (for the test code itself)

- **Static:** `tsc --noEmit` in `verify`; cucumber step binding is enforced by each lane
  (undefined steps fail the gate).
- **Framework unit lane:** Node's test runner through `tsx`, before any E2E work, covers
  normal SOAP envelope/parsing, OpenAPI operation and named-deviation selection, inherited
  Cucumber tag policy, exact Serenity JSON scenario evidence, and request deadline/abort
  diagnostics without a live SUT.
- **Determinism:** the PB-P2 twice-in-a-row rule; CI re-runs on every PR.
- **Report integrity:** PB-P3's automated Serenity report content check (scenario names +
  counts present in the generated report artefact).
- Full detail: [`docs/qa-strategy.md`](qa-strategy.md).

---

## 9. Migration Path

N/A — no existing users or data. SUT lifecycle (build/boot/seed/reset) is Phase-0
infrastructure, unchanged by this design.

---

## 10. Alternatives Considered

1. **Serenity/JS for both lanes** — rejected: drags browser tooling into the API lane;
   calculator precedent shows a lean API lane reads better as a reference.
2. **Full SOAP client library (e.g. strong-soap)** — rejected (DR-PB-07): probe proved
   plain envelopes suffice for parity reads; a dependency tree for four scalar fields is
   bad economics. Revisit trigger recorded in the DR.
3. **Checked-in OpenAPI spec snapshot** — rejected: the SUT pin already pins the spec;
   fetching live prevents snapshot drift and asserts the SUT actually serves it (FR-B1).
4. **Parallel scenario execution** — rejected for v1: one shared datastore + reset bracket
   makes serial the only honest choice (calculator CAL-01 precedent). Revisit only with
   per-worker SUT containers.

---

## 11. Open Questions

None blocking.

### Resolved

- **Q1 Scope variant** — full A1–A5 + B1–B4. Resolved by owner, 2026-07-22 (recorded §1).
- **Q2 Licence** — MIT for this repository's own content. Resolved by owner, 2026-07-22
  (`LICENSE`, README §Licence).
- **Q3 FR-B1 breadth** — full 14-method `ParaBankRestClient` surface with the explicit
  `openapi()` bootstrap rule and exclusions in §5.4. Option A selected by owner, 2026-07-31
  (DR-PB-08).
- **Q4 Amount-boundary evidence** — add executable zero, minimum-positive, and
  exact-available-balance cases; do not narrow the QA claim. Option A selected by owner,
  2026-07-31 (DR-PB-09).
- **Q5 Meaning of “pinned SUT”** — include immutable CI actions and build/runtime images
  alongside the source commit. Option A selected by owner, 2026-07-31 (DR-PB-10).

---

## 12. Appendices

### References

1. Scoping plan: portfolio `portfolio-docs/PORTFOLIO_PARABANK_SCOPING_PLAN_2026-07-22.md`
2. Executed probe: portfolio `portfolio-docs/PORTFOLIO_PARABANK_DOCKER_PROBE_2026-07-22.md`
3. Delivery phases + gates: [`docs/backlog.md`](backlog.md)
4. Decisions: [`docs/decision-register.md`](decision-register.md)

---

## Document History

| Version | Date | Author | Changes |
|---|---|---|---|
| v1.0 | 2026-07-22 | Claude (Fable 5) + owner decisions | Initial design for PB-P1; scope + licence fixed by owner |
| v1.1 | 2026-07-31 | Codex + owner decisions | Record review-remediation A/A/A: comprehensive FR-B1 matrix, executable amount boundaries, immutable execution inputs |
| v1.2 | 2026-07-31 | Codex | Align the FR-B1 matrix with operation-aware implementation findings PBR-04/PBR-05 |
| v1.3 | 2026-07-31 | Codex | Add the PB-CODEX-03 SUT-independent framework unit lane to the verify contract |
| v1.4 | 2026-08-01 | Codex | Add executable DR-PB-09 zero, minimum-positive, and exact-available transfer evidence |
| v1.5 | 2026-08-01 | Codex | Record PB-CODEX-05 least privilege, full-SHA action pins, and the reviewed refresh procedure |
| v1.6 | 2026-08-01 | Codex | Record PB-CODEX-06 builder/runtime digest pins, drift enforcement, and refresh procedure |
| v1.7 | 2026-08-01 | Codex | Record PB-CODEX-07 central request deadline, safe diagnostics, and reset-poller boundary |
| v1.8 | 2026-09-01 | Claude (Opus 5.5) + owner decisions | Record DR-PB-11 pin-drift split in NFR-5: registry drift warns in build and fails in `-ValidateImagePinsOnly` / `pin-drift.yml` (PB-PIN-02) |
| v1.9 | 2026-10-19 | Claude (Opus 5.5) + owner decisions D1–D5 | Add §5.11: the second, plain-Playwright test style (DR-PB-12, PB-STYLE-01) |
| v1.10 | 2026-10-19 | Claude (Opus 5.5) + owner decisions D1–D6 | Extend §5.11 to test-style-03, Serenity/JS Screenplay on Playwright Test (PB-STYLE-02) |
| v1.11 | 2026-10-19 | Claude (Opus 5.5) + owner decisions D1–D4 (plan v2) | Local-only guard (§5.5) and remote style runs (§5.11), DR-PB-13 (PB-STYLE-03) |
| v1.12 | 2026-11-08 | Claude (Opus 5.5) + owner decisions D-T02-1 to D-T02-8 | §5.9 store-safety proof: runner-owned seed, per-lane comparison, measured scope stated (TRIAGE-02); smoke set and count unchanged |
| v1.13 | 2026-12-26 | Claude (Opus 5.5) + owner decisions | §5.5 symmetric reset bracket (TRIAGE-11, 2026-11-09) and §5.11 extension to `test-style-06` Postman/Newman in Docker (PB-STYLE-04, 2026-12-26) |
| v1.14 | 2026-12-26 | Antigravity + owner decisions `PB-1(a)`..`PB-6(a)` | Reconcile §1 perf-smoke scope, §2/§4 Node LTS floor (`^22.22.2 \|\| ^24.15.0 \|\| >=26`), §5.1 actual Lane A Screenplay inventory, and restore v1.8 history row (PB-MAINT-01 / XPS-01 Tranche 3) |

## Approval

| Role | Name | Vehicle | Date |
|---|---|---|---|
| Owner | Gary Brooks | PR review + merge of [PR #2](https://github.com/GBrooks1970/parabank-bank-automation/pull/2) (`906a00d`) | 2026-07-22 |
| Owner | Gary Brooks | Explicit A/A/A selection followed by merge of [PR #14](https://github.com/GBrooks1970/parabank-bank-automation/pull/14) (`08b0ad7`) | 2026-07-31 |
