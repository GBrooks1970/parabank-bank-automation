---
version: 2
created: 2026-12-25T10:40Z
updated: 2026-12-26T10:05Z
project: parabank-bank-automation
type: implementation-plan
item: PB-STYLE-04
supersedes: 2026-12-25_pb-style-04-postman-newman-test-style-06.md
status: implemented
approved: "2026-12-25"
approved-by: Gary Brooks
merge-authority: owner
delivered: "2026-12-26"
delivered-by: Gary Brooks
pull-request: https://github.com/GBrooks1970/parabank-bank-automation/pull/98
merge-commit: 9e04a37cd251b65925734ed42ce6762fab3ebd2f
language: en-GB
---

# Implementation plan: PB-STYLE-04 v2 - `test-style-06/`, the fund-transfer brief as a Postman collection run by Newman in Docker

**Changes in v2.**
  - Newman now runs from a digest-pinned Docker image, as the perf lane runs k6. It is no longer an npm devDependency, so v1's D1 is replaced by D1 and D8 below.
  - The runner derives the container's address for the SUT itself, and reads Newman's JSON report for the count gate.
  - Step 0 now pulls and probes the image.
  - Everything else is as in v1, which was approved on 2026-12-25 and stopped at Step 0, where Newman's npm audit found 1 critical and 12 high issues with no fix ([v1 Outcome](2026-12-25_pb-style-04-postman-newman-test-style-06.md#outcome)).
  - On 2026-12-25 the owner chose "Run Newman in Docker" from the options v1's stop presented. v1's approval does not carry over to this design.

**Goal.** Add a third side-by-side test style (DR-PB-12) in a new `test-style-06/` folder. It implements the 11 API tests of the `sdet-technical-task` fund-transfer brief as a Postman collection (v2.1 format) and runs it headless with Newman against this project's pinned, resettable Docker SUT. Newman runs inside a container, so it adds no npm dependencies. This is the Postman half of portfolio Project D1, and it supplies the measured evidence for the portfolio playbook `PED-POSTMAN-01`.

  - **In scope:**
    - the collection, a local environment file, an iteration-data file, a guarded Node runner that starts the Newman container, a static check script and `npm` scripts
    - the image pin and its record in the pin policy
    - a separate CI step with a JUnit artefact
    - DR-PB-13 scanning of the new folder
    - the README, backlog, decision register, naming conventions and Kanban regeneration
  - **Out of scope:**
    - the brief's UI test, so the lane runs 11 of 12 tests
    - the Java lanes `test-style-04` and `test-style-05`
    - any change to `npm run verify` or its counts
    - the public demo as a target
    - Postman cloud workspaces or keys
    - third-party reporters
    - Newman as an npm package
    - merging
  - **Acceptance criteria:**
    - `npm run test:style-06` runs exactly 11 test requests with 0 failed assertions, three runs in a row, both locally on Windows (Docker Desktop) and in Linux CI.
    - `npm run check:style-06` passes.
    - `npm run verify` counts match the Step 0 baseline.
    - `npm audit` totals are unchanged from the baseline (14 findings: 0 critical, 4 high, 10 moderate).
    - PR CI is green with the new step and artefact.
    - Every must-fail control below goes red as stated.

## Evidence gathered before planning

v1's evidence still holds (11 API tests in `test-style-02`, the DR-PB-12 wording, the DR-PB-13 scanner gaps, the Kanban drift gate, the D1 folder numbering). The rows below are new. They were gathered on PC C (`DESKTOP-5DD0NB0`) on 25 December 2026. Nothing was pulled or run in Docker, and nothing in the repository changed apart from the plan records.

| Finding | Consequence for the plan |
|---|---|
| `npm audit` on `newman@6.2.3` (latest) in a scratch folder: 20 findings, 1 critical (`handlebars`) and 12 high. The only fix npm offers is `newman@4.6.1`. | Newman stays out of `package.json`. The root audit baseline (0 critical, 4 high, 10 moderate) must not change. |
| Docker Hub `postman/newman` (Postman's official repository, about 47.9 million pulls) was last published on 2024-06-10. Its newest tag, `6.1.3-alpine` (also `6`, `alpine`, `latest`), is the multi-platform index `sha256:d9b5e780ead0026bbb37f3759cd7b10fc8a88cd4030c8266a7c5e343d75a5198`, at 67.6 MB for amd64 and 67.3 MB for arm64. | The image is pinned by digest (Decision D8). It holds Newman 6.1.3, older than npm's 6.2.3, so its bundled packages are likely to carry the same or older advisories. **Docker contains the risk; it doesn't remove it.** The container runs only our own collection, with `--rm`, a read-only mount and no credentials beyond the seeded demo user. |
| `scripts/run-perf.mjs` runs `grafana/k6` pinned by digest in a constant (`DEFAULT_K6_IMAGE`) with an env override (`K6_IMAGE`), `--network host`, `--user uid:gid` on POSIX only, and `assertLocalSut` before Docker starts. k6 is not in `config/container-image-pins.psd1` or the `pin-drift` lane. | The Newman runner follows the same shape: `DEFAULT_NEWMAN_IMAGE` and `NEWMAN_IMAGE`, a guard before `docker run`, and the same user handling. The pin is listed in the pin policy's "Current reviewed pins" table, without a drift lane, because the tag hasn't moved since 2024. |
| `--network host` reaches the host's `localhost` on Linux CI runners. Docker Desktop on Windows gives `host.docker.internal` for the host by default, and host networking there is an opt-in setting. | The runner checks the host-side `PARABANK_URL` is loopback, then derives the container's URL itself. On Linux it uses `--network host` with the same URL. Elsewhere it uses the default network with `http://host.docker.internal:<port>`. Step 0 proves the Windows path, and CI proves the Linux path. Users never supply the container URL. |
| Docker Engine `29.10.1` is running on PC C. Docker data is on `D:\_DockerData`, with 227.9 GiB free on D:. | The one-time 68 MB pull fits easily. |

## Proposed design

```
test-style-06/
├── README.md                                    # purpose, brief mapping, run commands, Postman-app import notes, image pin
├── parabank-fund-transfer.postman_collection.json
│     Setup/  Direct transfer/  Rejections/  Observed acceptance/  Transaction history/   (as in v1)
├── local.postman_environment.json               # baseUrl http://localhost:8090, seeded john/demo
├── rejections.data.json                         # 6 rows: name, params, expected status, body pattern
├── run.mjs                                      # guard → reset → two docker runs of Newman → count gate
└── newman/                                      # JUnit + JSON reports (gitignored)
```

  - **Runner (`run.mjs`).** No npm dependencies; it uses Node built-ins only.
    1. Read `PARABANK_URL` (default `http://localhost:8090`). Refuse any non-loopback host before sending a request or starting Docker.
    2. `POST /parabank/services/bank/initializeDB` from the host, expecting 204, and fail fast with a clear message if the SUT is down.
    3. Derive the container URL: Linux uses `--network host` and the same URL; any other OS uses `host.docker.internal`.
    4. Run `docker run --rm` twice with `-v test-style-06:/etc/newman:ro` and `-v test-style-06/newman:/out`. On POSIX it also passes `--user uid:gid`.
        - pass 1: `run parabank-fund-transfer.postman_collection.json -e local.postman_environment.json --env-var baseUrl=<container URL> --folder Setup --folder "Direct transfer" --folder "Observed acceptance" --folder "Transaction history"`
        - pass 2: `Setup` and `Rejections` with `-d rejections.data.json`
        - both passes use reporters `cli,junit,json` with exports under `/out`
    5. Parse both JSON reports. Count executed test requests (those outside `Setup` that carry assertions). Fail unless the count is exactly 11 and both passes show 0 failures. A non-zero exit from Newman fails the lane too.
  - **Collection scripts.** Exact statuses and bodies as observed. Money compared in integer cents. Collection variables only. No destructive operation anywhere in the collection.
  - **Static check (`scripts/check-style-06.mjs`).** Runs in the `static` CI job. It checks that:
    - the JSON files parse
    - the five folders exist
    - the data file has 6 rows with the required fields
    - no destructive operation appears in `test-style-06/*.json`
    - the environment `baseUrl` is loopback
    - `run.mjs` pins the image by `@sha256:` digest
  - **DR-PB-13.** `test-style-06` is added to `SCANNED_ROOTS`. `test-style-06/run.mjs` is allowed with its loopback-refusal marker.

### Risks

  - **Stale image and its advisories.** Mitigated by digest pinning, `--rm`, a read-only collection mount and running only our own collection on loopback. The README and the pin-policy row say this plainly. Moving to Newman 6.2.3 later means building our own image (Decision D8 (b)).
  - **Docker Desktop networking differs from Linux.** Covered by the derived URL. Step 0 and CI each prove one path.
  - **CI cost.** One pull of about 68 MB per CI run, on top of the existing k6 and SUT image work.
  - **Order dependence inside a Newman run.** As in v1: contained by a reset before each lane run, with Setup re-run in each pass.

## Steps

1. After explicit owner approval, record the decision here, mark v1 `superseded-by: v2` in its frontmatter, update `_index.md`, and commit on branch `feat/pb-style-04-test-style-06` before any other edit. This commit also carries v1's Step 0 Outcome.
2. **Step 0 probe**, reset-bracketed, with no repository change:
    - Boot the SUT and record the baseline `npm run verify` counts and `npm audit` totals.
    - Pull the image by digest (68 MB) and run `docker run --rm <image> --version`.
    - Prove that the container reaches the booted SUT through `host.docker.internal` on PC C.
    - Re-observe the 11 cases' statuses and bodies.

    If an observation contradicts this plan, stop.
3. Add the scripts `test:style-06` (`node test-style-06/run.mjs`) and `check:style-06` (`node scripts/check-style-06.mjs`) to `package.json`, with no dependency change. Add `/test-style-06/newman/` to `.gitignore`.
4. Create the `test-style-06/` files and `scripts/check-style-06.mjs`.
5. Extend `tests/unit/destructive-call-sites.test.ts`.
6. CI:
    - In `static`, run `npm run check:style-06`.
    - In `sut-boot-gate`, after style-03, run `npm run test:style-06` and upload `test-style-06/newman` with the already-pinned `upload-artifact` SHA (`if: always()`).

    No new actions are added.
7. Docs:
    - `test-style-06/README.md`
    - the root README "Additional test styles" section: three folders, and the 11-of-12 note
    - DR-PB-12 amendment (D6) and its member list
    - a pin row in `docs/container-image-pin-policy.md`
    - the `docs/backlog.md` PB-STYLE-04 item and version entry, then `npm run kanban:sync`
    - a `docs/naming-conventions.md` note
    - the plan index row
8. Run the verification below. Open the PR and stop for owner merge authority.
9. After the merge, write the implementation log and walkthrough with measured counts, timings and SHAs, and append the Outcome here. The portfolio capability-matrix row goes in the `PED-POSTMAN-01` PR.

## Verification

  1. Run `npm run check:style-06` and `npm run test:unit`. Both pass.
  2. Run `npm run test:style-06` three times in a row on PC C. Each run shows 11 test requests and 0 failures. Record durations, including the first run with a cold image.
  3. Run `npm run verify` and `npm audit --omit=optional`. Both equal the Step 0 baseline.
  4. **Must-fail controls**, done locally, reverted and never committed, with outputs recorded:
      - (a) Change the ledger's expected amount to `13.58`. The run goes red.
      - (b) Set `PARABANK_URL=https://parabank.parasoft.com`. The runner refuses, and `docker` is never started.
      - (c) Rename the `Rejections` folder. The count gate reports "expected 11, ran 5".
      - (d) Put `initializeDB` in a collection URL. `check:style-06` fails.
      - (e) Stop the container. The reset fails fast.
      - (f) Replace the image digest with a tag only. `check:style-06` fails.
  5. Run `git diff --stat`. Only these change: `test-style-06/`, `scripts/check-style-06.mjs`, `tests/unit/destructive-call-sites.test.ts`, `package.json`, `.gitignore`, `ci.yml`, `README.md` and `docs/`. `package-lock.json` is unchanged.
  6. PR CI is green on the final head, which proves the Linux `--network host` path. After the merge, `main` CI is green.

## Delivery

  - **This repository:** branch `feat/pb-style-04-test-style-06` in `GBrooks1970/parabank-bank-automation`, one PR. Gary Brooks merges; no self-merge or auto-merge.
  - **Portfolio follow-up:** the measured runs feed `PED-POSTMAN-01` step 3 and its PR, which carries the capability-matrix row. The playbook explains the npm-versus-Docker choice, with this plan's audit evidence.

## Rollback

Revert the PR's merge commit, then run `docker image rm` on the Newman digest locally if wanted. Rerun `npm run test:unit` and `npm run verify` and check the Step 0 counts. No dependency or lockfile change needs undoing.

## Decisions put to the owner

| Decision | Options | Recommended | Owner's answer |
|---|---|---|---|
| **D1 How Newman is provided** | (a) a Docker image pinned by digest, run by `run.mjs`; (b) npm devDependency (v1, stopped on audit) | **(a)**. The owner's choice of 2026-12-25; no npm dependency and an unchanged audit baseline. | **(a)**, 2026-12-25 (Gary Brooks) |
| **D2 Target** | (a) local SUT only, refusing any non-loopback host; (b) allow a remote host without a reset | **(a)**, as in v1 | **(a)**, 2026-12-25 (Gary Brooks) |
| **D3 Rejection cases** | (a) one request driven by `rejections.data.json`; (b) six separate requests | **(a)**, as in v1 | **(a)**, 2026-12-25 (Gary Brooks) |
| **D4 Reset location** | (a) guarded Node runner on the host; (b) in the collection | **(a)**, as in v1 | **(a)**, 2026-12-25 (Gary Brooks) |
| **D5 CI** | (a) a separate failing step, plus `check:style-06` in `static` and a JUnit artefact; (b) local-only | **(a)**, as in v1 | **(a)**, 2026-12-25 (Gary Brooks) |
| **D6 DR-PB-12 amendment** | (a) TypeScript styles keep tsconfig and typecheck, and non-TypeScript styles carry `check:style-NN`; (b) a new decision record | **(a)**, as in v1 | **(a)**, 2026-12-25 (Gary Brooks) |
| **D7 Names** | (a) `PB-STYLE-04`, `test-style-06`; (b) folder `test-style-04` | **(a)**, as in v1 | **(a)**, 2026-12-25 (Gary Brooks) |
| **D8 Which image** | (a) Postman's official `postman/newman:6.1.3-alpine@sha256:d9b5e780…a5198` (frozen since 2024-06-10); (b) our own image built from a digest-pinned `node:24-alpine` with `newman@6.2.3`, which adds a Dockerfile, a build step and an in-image lockfile | **(a)**. Simplest and from the official publisher. Its age is stated in the README and the pin policy, and (b) stays open as a later refresh. | **(a)**, 2026-12-25 (Gary Brooks) |

## Owner authorisation

Gary Brooks approved `PB-STYLE-04` v2 on 25 December 2026:

> Approve PB-STYLE-04 v2

Decisions D1 to D8 were all set to (a) as recommended, so Newman runs from Postman's official `postman/newman:6.1.3-alpine` image pinned by digest. Scope authorised: steps 1 to 9 above on branch `feat/pb-style-04-test-style-06`, ending in an unmerged PR. Gary Brooks keeps merge authority.

## Outcome

### Step 0 probe (2026-12-26, PC C `DESKTOP-5DD0NB0`)

  - **Docker storage repaired first.** The first SUT build on 2026-12-25 failed with "read-only file system". D: was a FAT32 USB stick, and Docker's `docker_data.vhdx` had reached 4,275,044,352 bytes, against FAT32's 4 GiB file limit. With the owner's approval:
    - D: was converted to NTFS in place on 2026-12-26, after `chkdsk D: /f` found no problems and cleared the dirty flag. Its health is now Healthy.
    - The write errors had zeroed files inside the stored layers, for example the Tomcat image's 3,607-byte `ubuntu-archive-keyring.gpg`, so `apt` failed with `NO_PUBKEY 871920D1991BC93C`. With the owner's approval, all images, the build cache (670.2 MB) and the `parabank-m2` volume were deleted.
  - **SUT:** `build-sut.ps1` rebuilt `parabank:d1bf006` in 156 s. `docker compose up -d` and `gate.ps1` passed in 11 s (initializeDB 204, REST login 12212, OpenAPI 3.0.1, SOAP WSDL).
  - **`verify` baseline, partial:**
    - `test:unit` passed 120 of 120.
    - `test:api` passed 14 scenarios and 49 steps in 3 s.
    - The UI smoke inside `check:smoke-safety` stopped because Playwright's `chromium_headless_shell-1228` is not installed on PC C. The full `verify` baseline waits for that browser.
  - **`npm audit --omit=optional`:** 17 findings (0 critical, 4 high, 13 moderate). On 2026-12-25 there were 14 (0, 4, 10). `package-lock.json` is unchanged, so the difference is newly published advisories. This is now the baseline Verification 3 compares against.
  - **Newman image:**
    - The digest pull took 6 s, and the image unpacks to 285,605,564 bytes (linux/amd64, created 2024-06-10T02:29:10Z).
    - `--version` reports 6.1.3. The image bundles Node v16.20.2, which is past end of life; the README and pin-policy row will say so.
  - **Container reachability:** from the container, `http://host.docker.internal:8090` answered a GET with 200 and account data, and a transfer POST returned "Successfully transferred $1.00 …". The SUT was then reset (204).
  - **The 11 cases, reset-bracketed, host-side** (customer 12212, checking 12567 at $100.00, savings 12678): every status and body matches the plan and `test-style-02`.
    - success 200
    - three 400 "Could not find account number …" bodies (99999 source, 99999 destination, 0 source)
    - non-numeric source and non-numeric amount 404 with an empty body
    - missing amount 500 with an HTML error page
    - no balance moved on any of these six
    - negative −50 gives 200 and +5000 cents
    - same account 200
    - overdraft 200, leaving the balance at −1000
    - ledger 13.57 gives exactly one new Debit "Funds Transfer Sent"
  - **Result:** no observation contradicts the design. Step 3 may start once the `verify` baseline is complete.

### `verify` baseline completed (2026-12-26)

  - With the owner's approval, `npx playwright install chromium` (Playwright 1.61.1) downloaded Chrome Headless Shell 149.0.7827.55 (`chromium-headless-shell` v1228, 113.6 MiB) in 16 s.
  - `npm run verify` then passed in 32 s (exit 0). This is the baseline Verification 3 compares against.
    - typecheck passed
    - `test:unit`: 120 of 120
    - `check:smoke-safety`: 2 scenarios and 6 steps, then 1 scenario and 4 steps
    - `test:api`: 14 scenarios and 49 steps
    - `test:ui`: 8 scenarios and 49 steps
    - `report` and `check:report` passed
  - Clarification: `report` printed "Java not found — skipping Serenity HTML generation (runs in CI)", so on PC C only the JSON artefacts were checked by `check:report`. The HTML report is covered by CI.
  - Step 0 is complete. Step 3 is next.

### Full toolchain baseline with Java (2026-12-26)

  - **Java installed:** with the owner's approval, `winget install EclipseAdoptium.Temurin.21.JDK` installed Temurin 21.0.13.1+2 (LTS) in 71 s, from a hash-verified Adoptium MSI. It matches CI's `setup-java` Temurin 21. No other required tool was missing: PowerShell 7.7.1, Node v24.22.3, gh 2.106.1 and git 2.56.1 were already present, and Maven isn't needed because the SUT builds in Docker.
  - **`npm run verify`:** passed in 46 s (exit 0), with the same counts as above. `report` fetched the pinned `serenity-cli` 4.3.4 jar from Maven Central and generated `target/site/serenity/index.html` (70,716 bytes). `check:report` printed: "all 8 ui scenarios present and SUCCESS; REST cross-checks verified; HTML report present". This replaces the JSON-only result above as the Verification 3 baseline.
  - **Additional styles, as CI runs them:**
    - `typecheck:style-02` passed in 1 s.
    - `test:style-02` passed 12 of 12 in 3.8 s.
    - `typecheck:style-03` passed in 1 s.
    - `test:style-03` passed 12 of 12 in 13.3 s.
    - `report:style-03` passed.
    - `check:style-03-report` printed: "all 12 scenarios present and SUCCESS; HTML report present".

### Steps 3 to 7 and local verification (2026-12-26, PC C)

  - **Commits:** `5ceb5fa` (steps 3 to 6: scripts, `.gitignore`, `test-style-06/` files, `scripts/check-style-06.mjs`, the DR-PB-13 scan, CI) and `3015a7a` (step 7: docs).
  - **Deviations from the plan, all small:**
    - `run.mjs` carries its own loopback check, with the same host list as `src/quality/target-guard.ts`, instead of importing the `.ts` guard. Importing works on Node 24 but prints a module-type warning, and `engines` still allows Node 20. The DR-PB-13 marker is the refusal text.
    - The count gate counts each request once per iteration, because Newman writes one execution per HTTP call. The balance and ledger checks use `pm.sendRequest`, so a request can appear up to three times. The first run, before this fix, reported "ran 29".
    - The decision register's amendment rule requires the design document to change in the same PR, so design document v1.13 extends §5.11. The plan's file list didn't name it.
    - The Newman pin sits in a new "Test-tool images pinned in their runners" subsection of the pin policy, not in the "Current reviewed pins" table, because that table is defined as derived from `config/container-image-pins.psd1`.
    - `npm run kanban:sync` reported "already in sync" (12 tickets). The `risk-block` dialect reads risks, not delivery items, so no ticket was added.
  - **Verification 1:** `check:style-06` OK, and `test:unit` 120 of 120.
  - **Verification 2:** `test:style-06` three runs in a row, each 11 of 11 with 0 failures (pass 1: 5 test requests, pass 2: 6), in 5.8 s, 4.8 s and 4.7 s. The image was already cached from Step 0, where the digest pull took 6 s.
  - **Verification 3:**
    - `verify` passed in 45 s with the baseline counts and the HTML report.
    - `npm audit --omit=optional` gave 14 findings (0 critical, 4 high, 10 moderate). The same unchanged lockfile gave 14 on 2026-12-25 and 17 earlier on 2026-12-26, so the advisory feed moved between runs, not the dependencies.
    - `package-lock.json` has 0 diff lines against `main`.
  - **Verification 4, must-fail controls, each reverted with `git checkout`:**
    - (a) A ledger expectation of 1358 cents gave "expected 1357 to equal 1358" and `FAILED - pass1: Newman exited 1; 1 failure(s)`, exit 1.
    - (b) `PARABANK_URL=https://parabank.parasoft.com` gave "Test style 06 refuses PARABANK_URL=… Docker was not started (DR-PB-13)", exit 1, and no `docker run` line was printed.
    - (c) Renaming `Rejections` gave "pass2: Newman exited 1; pass2: no JSON report written; expected 11 test requests, ran 5", exit 1.
    - (d) `initializeDB` in a collection URL made `check:style-06` fail with "names a destructive operation", exit 1.
    - (e) With the container stopped, the run failed in 0.7 s with "the SUT is not reachable at http://localhost:8090 … Start it with: …", exit 1. The container was then restarted, and `gate.ps1` passed.
    - (f) A tag-only image made `check:style-06` fail with "run.mjs must pin DEFAULT_NEWMAN_IMAGE by @sha256 digest", exit 1.
  - **Verification 5:** the diff against `main` touches 19 files. They are the planned ones plus `docs/design-document.md` and the plan records. There is no lockfile change.
  - **Then open:** Verification 6 (PR CI on Linux, then `main` CI) and step 9, both recorded below.

### Verification 6, merge and step 9 (2026-12-26)

  - **PR CI:** [run 51921685147](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/51921685147) on head `bbe1dd7` passed. `static` took 16 s and `sut-boot-gate` 2 min 47 s; Pages was skipped, as usual for a PR.
    - The Linux path works: `docker run --rm --network host --user 1001:1001 …` printed "pass1 ran 5 test requests, 0 failures", "pass2 ran 6 test requests, 0 failures" and "PASS - 11 of 11 test requests, 0 failures".
    - The lane took about 4.2 s, including a digest pull of about 1.8 s. The `test-style-06-newman` artefact uploaded at 35,452 bytes.
  - **Merge:** the owner (`GBrooks1970`) merged PR [#98](https://github.com/GBrooks1970/parabank-bank-automation/pull/98) as merge commit `9e04a37` at 2026-12-26T09:44:44Z.
  - **Post-merge `main` CI:** [run 51930008393](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/51930008393) on `9e04a37` passed. `static` took 17 s, `sut-boot-gate` 2 min 40 s (with "PASS - 11 of 11 test requests, 0 failures") and Pages 11 s.
  - **Step 9:** implementation log [`2026-12-26_pb-style-04-test-style-06.md`](../implementation-logs/2026-12-26_pb-style-04-test-style-06.md), walkthrough [`2026-12-26_pb-style-04-test-style-06.md`](../walkthroughs/2026-12-26_pb-style-04-test-style-06.md), and backlog v57.
  - **Still open:** the portfolio capability-matrix row goes in the `PED-POSTMAN-01` PR, as step 9 says.
