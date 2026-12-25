---
version: 1
created: 2026-12-25T08:04Z
updated: 2026-12-25T21:25Z
project: parabank-bank-automation
type: implementation-plan
item: PB-STYLE-04
status: superseded
superseded-by: 2026-12-25_pb-style-04-postman-newman-test-style-06_v2.md
approved: "2026-12-25"
approved-by: Gary Brooks
merge-authority: owner
delivered: pending
language: en-GB
---

# Implementation plan: PB-STYLE-04 v1 - `test-style-06/`, the fund-transfer brief as a Postman collection run by Newman

**Goal.** Add a third side-by-side test style (DR-PB-12) in a new `test-style-06/` folder. It implements the 11 API tests of the `sdet-technical-task` fund-transfer brief as a Postman collection (v2.1 format) and runs it headless with Newman against this project's pinned, resettable Docker SUT. It is the Postman half of portfolio Project D1 and supplies the measured evidence for the portfolio playbook `PED-POSTMAN-01`. That plan was approved on 2026-12-25 (decision 1 (a)), and its step 2 is this plan.

  - **In scope:**
    - the collection, a local environment file, an iteration-data file for the rejection cases, a guarded Node runner, a static check script and `npm` scripts
    - a separate CI step with a JUnit artefact
    - DR-PB-13 call-site scanning extended to the new folder
    - the README, backlog, decision register, naming conventions and Kanban regeneration
  - **Out of scope:**
    - the UI test of the brief (Postman doesn't drive a browser), so the lane runs 11 of 12 tests
    - the Java lanes `test-style-04` and `test-style-05`
    - any change to `npm run verify` or its counts
    - the public demo as a target
    - Postman cloud workspaces, accounts or API keys
    - third-party Newman reporters
    - merging
  - **Acceptance criteria:**
    - `npm run test:style-06` against a freshly booted SUT runs exactly 11 test requests with 0 failed assertions, three runs in a row.
    - `npm run check:style-06` passes.
    - `npm run verify` counts match the Step 0 baseline.
    - PR CI is green, with the new step and artefact present.
    - Every must-fail control below goes red as stated.

## Evidence gathered before planning

All reads only, on PC C (`DESKTOP-5DD0NB0`) on 25 December 2026, at `main` `9a568a3`. Nothing in the repository changed apart from this plan file. The SUT was not booted, so live probes are Step 0.

| Finding | Consequence for the plan |
|---|---|
| `test-style-02/tests/fund-transfer-api.spec.ts` holds the 11 API tests: 1 valid transfer, 6 rejections (`INVALID_CASES`: unknown source, unknown destination, missing source, non-numeric source, non-numeric amount, missing amount), 3 assert-as-observed acceptances (negative amount, same account, overdraft) and 1 ledger debit. The 12th test is the UI transfer. | The collection mirrors these 11 tests one for one, with the same statuses and bodies observed at `d1bf006`, and reconfirms them in Step 0. Facts move between styles; code doesn't (DR-PB-12). |
| DR-PB-12 says each style folder has "its own config, tsconfig and `typecheck:style-NN` / `test:style-NN` scripts". | A Postman lane has no TypeScript. DR-PB-12 needs an amendment: TypeScript styles carry a tsconfig and typecheck, while a non-TypeScript style carries `check:style-NN` (Decision D6). |
| `tests/unit/destructive-call-sites.test.ts` scans `src`, `features`, `scripts`, `perf/src`, `test-style-02` and `test-style-03` for `initializeDB`, `cleanDB` and `setParameter`, but only in `.ts`, `.mjs`, `.js` and `.ps1` files. | A collection `.json` that named `initializeDB` would escape the DR-PB-13 architecture test. The plan adds `test-style-06` to `SCANNED_ROOTS`, keeps the reset in the guarded runner (Decision D4), and makes `check:style-06` reject any destructive operation in the collection. |
| `test-style-02/global-setup.ts` resets only a loopback host and lets a remote host run without a reset (DR-PB-13). | The runner reimplements the loopback check (no shared code). Under Decision D2 it refuses a non-loopback host outright rather than running there. |
| CI uses `node-version: 24`. Node `v24.22.3` and Docker `29.10.1` are on PC C. Newman isn't installed. | Step 0 confirms that the Newman version chosen supports Node 24 and records its exact version and `npm audit` delta. No version is assumed here. |
| `lint:kanban` drift-gates the board against `docs/backlog.md` in the `static` CI job. | Adding the PB-STYLE-04 backlog item requires `npm run kanban:sync` in the same PR. |
| Portfolio Project D1 names the folders `test-style-04` (REST Assured), `test-style-05` (Karate) and `test-style-06` (Postman + Newman). | This lane takes `test-style-06` so the Java lanes keep their reserved numbers. The item is `PB-STYLE-04`, the next in this project's style series. |

## Proposed design

```
test-style-06/
├── README.md                                    # purpose, mapping to the brief, run commands, Postman-app import notes
├── parabank-fund-transfer.postman_collection.json
│     Setup/                 login → customerId; accounts → first CHECKING and first SAVINGS (collection variables)
│     Direct transfer/       valid transfer: 200 + exact plain-text body
│     Rejections/            one request driven by iteration data: status + body per row
│     Observed acceptance/   negative amount, same account, overdraft (assert-as-observed)
│     Transaction history/   snapshot ids → transfer 13.57 → exactly one new Debit entry
├── local.postman_environment.json               # baseUrl http://localhost:8090, seeded john/demo
├── rejections.data.json                         # 6 rows: name, params, expected status, body pattern
├── run.mjs                                      # guard → reset → two Newman library runs → count gate
└── newman/                                      # JUnit output (gitignored)
```

  - **Runner (`run.mjs`).**
    1. Read `PARABANK_URL` (default `http://localhost:8090`). Refuse any non-loopback host before sending a request.
    2. `POST /parabank/services/bank/initializeDB`, expecting 204, with a clear fast failure when the SUT is down.
    3. Run Newman through its library API twice:
        - pass 1: folders `Setup`, `Direct transfer`, `Observed acceptance` and `Transaction history`
        - pass 2: folders `Setup` and `Rejections`, with `-d rejections.data.json`, so 6 iterations
    4. Use the `cli` and `junit` reporters only.
    5. Count executed test requests (requests outside `Setup` that carry assertions). Fail unless the count is exactly 11 and no assertion failed.
  - **Collection scripts.**
    - Expectations use `pm.test` and `pm.expect` with exact status codes and bodies, as observed.
    - Money is compared in integer cents.
    - Collection variables only; no globals.
    - No destructive operation appears anywhere in the collection.
  - **Static check (`scripts/check-style-06.mjs`).** Runs in the `static` CI job, so `verify` is unchanged. It checks that:
    - the collection and environment files parse
    - the five expected folders exist
    - `rejections.data.json` has 6 rows with the required fields
    - no destructive operation name appears in any `test-style-06/*.json`
    - the environment's `baseUrl` is loopback

### Risks

  - **Newman's dependency tree and audit findings.** Pin the exact version and record the `npm audit --audit-level=high --omit=optional` delta in Step 0. If a high finding has no fix, stop and put it to the owner.
  - **Order dependence inside a Newman run.** This is inherent to Postman: Setup sets variables that later folders read. It's contained by resetting before each lane run and keeping each test request self-sufficient after Setup. The README states it as a property of the style.
  - **Postman-app drift.** People edit collections in the app and re-export them. The README documents a re-export check: `check:style-06` must still pass.

## Steps

1. After explicit owner approval, record the decision here and in `_index.md`, and commit on branch `feat/pb-style-04-test-style-06` from `main` before any other edit.
2. **Step 0 probe**, with the local SUT booted, reset-bracketed and no repository change:
    - Record the baseline `npm run verify` counts.
    - Re-observe the 11 cases' statuses and bodies.
    - Install the candidate Newman version in a scratch folder.
    - Record its exact version, Node 24 support, and the audit result.

    If any observation contradicts this plan, stop and put it to the owner.
3. Add `newman` as an exact-pinned root devDependency and refresh `package-lock.json`. Add the scripts `test:style-06` (`node test-style-06/run.mjs`) and `check:style-06` (`node scripts/check-style-06.mjs`). Add `/test-style-06/newman/` to `.gitignore`.
4. Create the `test-style-06/` files above, then `scripts/check-style-06.mjs`.
5. Extend `tests/unit/destructive-call-sites.test.ts`: add `test-style-06` to `SCANNED_ROOTS`, and allow `test-style-06/run.mjs` with its loopback-refusal marker.
6. CI (`.github/workflows/ci.yml`):
    - In `static`, run `npm run check:style-06`.
    - In `sut-boot-gate`, after style-03, run `npm run test:style-06` and upload `test-style-06/newman` using the already-pinned `upload-artifact` SHA (`if: always()`).

    No new actions are added.
7. Docs:
    - `test-style-06/README.md`
    - the root README section "Additional test styles": three folders, and the 11-of-12 note
    - DR-PB-12 amendment (D6) and the member list
    - the `docs/backlog.md` PB-STYLE-04 item and a version entry, then `npm run kanban:sync`
    - a `docs/naming-conventions.md` note for `*.postman_collection.json` and `*.postman_environment.json`
    - the plan index row
8. Run the verification below. Open the PR and stop for owner merge authority.
9. After the merge, write the implementation log and walkthrough (`docs/walkthroughs/`) with the measured counts, timings and SHAs, and append the Outcome here. The portfolio capability-matrix row goes in the `PED-POSTMAN-01` portfolio PR.

## Verification

  1. Run `npm run check:style-06` and `npm run test:unit` (including the extended DR-PB-13 test). Both pass.
  2. Run `npm run test:style-06` three times in a row on a booted SUT. Each run reports 11 test requests, 0 failures. Record durations.
  3. Run `npm run verify`. Counts equal the Step 0 baseline.
  4. **Must-fail controls**, done locally, reverted and never committed, with outputs recorded:
      - (a) Change the ledger's expected amount to `13.58`. The run goes red at the Transaction history test.
      - (b) Set `PARABANK_URL=https://parabank.parasoft.com`. The runner refuses before any request, and Newman never starts.
      - (c) Rename the `Rejections` folder. The count gate fails with "expected 11, ran 5".
      - (d) Add `initializeDB` to a request URL in the collection. `check:style-06` fails.
      - (e) Stop the container. The runner fails fast at the reset with a clear message.
  5. Run `git diff --stat`. Only these change: `test-style-06/`, `scripts/check-style-06.mjs`, `tests/unit/destructive-call-sites.test.ts`, `package*.json`, `.gitignore`, `ci.yml`, `README.md` and `docs/`.
  6. PR CI is green on the final head. After the merge, `main` CI is green.

## Delivery

  - **This repository:** branch `feat/pb-style-04-test-style-06` in `GBrooks1970/parabank-bank-automation`, one PR (code, CI and docs together). Gary Brooks merges; no self-merge or auto-merge.
  - **Portfolio follow-up:** the measured runs feed `PED-POSTMAN-01` step 3 and its playbook PR, which also carries the capability-matrix row.

## Rollback

Revert the PR's merge commit. That removes `test-style-06/`, the scripts, the CI steps and the dependency, and restores the DR-PB-13 test list. Rerun `npm ci`, `npm run test:unit` and `npm run verify`, and check the Step 0 counts.

## Decisions put to the owner

| Decision | Options | Recommended | Owner's answer |
|---|---|---|---|
| **D1 Dependency** | (a) exact-pinned root devDependency; (b) `npx newman` unpinned at run time; (c) separate `test-style-06/package.json` and lockfile | **(a)**. One lockfile and one audit surface, the same as PB-STYLE-01 D1. | **(a)**, 2026-12-25 (Gary Brooks) |
| **D2 Target** | (a) local SUT only, refusing any non-loopback host; (b) as styles 02 and 03, allow a remote host without a reset | **(a)**. Simplest and safest; this lane exists for evidence, not interview rehearsal. | **(a)**, 2026-12-25 (Gary Brooks) |
| **D3 Rejection cases** | (a) one request driven by `rejections.data.json` (6 iterations); (b) six separate requests | **(a)**. It shows Postman's data-driven runs, which the playbook teaches. | **(a)**, 2026-12-25 (Gary Brooks) |
| **D4 Reset location** | (a) guarded Node runner, covered by the DR-PB-13 test; (b) first request in the collection with a pre-request guard | **(a)**. Keeps every destructive call in reviewed, scanned code; the collection stays non-destructive. | **(a)**, 2026-12-25 (Gary Brooks) |
| **D5 CI** | (a) separate failing step after style-03, plus `check:style-06` in `static` and a JUnit artefact; (b) local-only | **(a)**. Matches DR-PB-12 and gives CI evidence for the playbook. | **(a)**, 2026-12-25 (Gary Brooks) |
| **D6 DR-PB-12 amendment** | (a) TypeScript styles keep tsconfig and typecheck, and non-TypeScript styles carry `check:style-NN`; (b) a new decision record for non-TypeScript styles | **(a)**. One rule for all style folders. | **(a)**, 2026-12-25 (Gary Brooks) |
| **D7 Names** | (a) item `PB-STYLE-04`, folder `test-style-06` (04 and 05 stay reserved for the Java lanes); (b) folder `test-style-04` | **(a)**. Keeps the portfolio's D1 numbering. | **(a)**, 2026-12-25 (Gary Brooks) |

## Owner authorisation

Gary Brooks approved `PB-STYLE-04` v1 on 25 December 2026:

> Approve PB-STYLE-04 v1

Decisions D1 to D7 were all set to (a) as recommended. Scope authorised: steps 1 to 9 above on branch `feat/pb-style-04-test-style-06`, ending in an unmerged PR. Gary Brooks keeps merge authority.

## Outcome

### Step 0 stop: Newman audit findings (2026-12-25)

Newman was installed in a scratch folder outside the repository on PC C. `npm view newman` reports the latest version, `6.2.3`, with `engines.node >=16`, which covers CI's Node 24. `npx newman --version` printed `6.2.3`.

Running `npm audit --omit=optional` on that install reported 20 findings: 1 critical, 12 high and 7 moderate.
  - Critical: `handlebars` 4.7.8, through `postman-runtime`.
  - High, by package: `@faker-js/faker`, `flatted`, `httpntlm`, `lodash` 4.17.21, `node-forge`, `underscore` and `uvm`, plus the `postman-*` packages and `newman` itself, which inherit them.
  - npm's only offered fix is `newman@4.6.1`, a breaking downgrade.

For comparison, ParaBank's current root baseline is 14 findings: 0 critical, 4 high (`@serenity-js/playwright-test`, `@serenity-js/rest`, `@serenity-js/serenity-bdd`, `axios`) and 10 moderate.

The plan's risk rule ("if a high finding has no fix, stop and put it to the owner") applies. No repository file was changed apart from this record, and the SUT probe and baseline were not run.

### Superseded by v2 (2026-12-25)

This plan is superseded by [v2](2026-12-25_pb-style-04-postman-newman-test-style-06_v2.md), which runs Newman from a digest-pinned Docker image. Gary Brooks chose "Run Newman in Docker" after the Step 0 stop above and approved v2 on 25 December 2026. Nothing from this version was implemented.
