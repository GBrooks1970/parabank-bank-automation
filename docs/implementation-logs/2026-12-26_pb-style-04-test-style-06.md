<!--
  AUDIENCE: Engineers and AI agents reviewing development session history.
  PURPOSE:  Record what was built, what was decided, what broke, and what was learned
            during a development session. Immutable once written — append only.
  LOCATION: docs/implementation-logs/2026-12-26_pb-style-04-test-style-06.md
  TEMPLATE: docs/templates/implementation-log.template.md
-->

# PB-STYLE-04 — `test-style-06/`, the fund-transfer brief as a Postman collection run by Newman in Docker — 2026-12-26

## Session Summary

The goal was to express test-style-02's 11 API tests as a Postman collection, run by Newman, as measured evidence for the portfolio playbook
`PED-POSTMAN-01`. Plan v1 stopped at Step 0, because installing Newman from npm brought in 1 critical and 12 high advisories with no fix. Plan
v2, which the owner approved on 2026-12-25, runs Newman from the official image pinned by digest instead. That version is delivered here: 11 of
11 locally, on PR CI and on `main` CI, with no npm dependency added. The owner merged PR
[#98](https://github.com/GBrooks1970/parabank-bank-automation/pull/98) as `9e04a37` on 2026-12-26.

---

## Objectives

1. ✅ Step 0 probe: the image pulled by digest (Newman 6.1.3, Node 16.20.2), the container reached the SUT, and all 11 cases behaved as observed
2. ✅ Collection, environment, data file, runner and static check, with `test-style-06` added to the DR-PB-13 scan
3. ✅ CI wiring: `check:style-06` in `static`, `test:style-06` plus the report artefact in `sut-boot-gate`
4. ✅ Docs: README, DR-PB-12 amendment, design document v1.13, naming conventions, pin policy, backlog
5. ✅ Verification: 3 local runs, must-fail controls (a) to (f), `verify`, audit, PR CI and `main` CI
6. ⏸️ Portfolio capability-matrix row: deferred to the `PED-POSTMAN-01` PR, as the plan says

---

## Test Results

| Stack | Suite | Before | After | Status |
|---|---|---|---|---|
| ParaBank | `test:style-06` (local, 3 runs) | did not exist | 11/11 each (5.8 s, 4.8 s, 4.7 s) | ✅ PASS |
| ParaBank | `test:style-06` (PR CI run 51921685147, Linux) | did not exist | 11/11 (pass 1: 5, pass 2: 6) | ✅ PASS |
| ParaBank | `test:style-06` (`main` CI run 51930008393) | did not exist | 11/11 | ✅ PASS |
| ParaBank | `test:unit` | 120/120 | 120/120 | ✅ PASS |
| ParaBank | `verify` (API 14 scenarios, UI 8 scenarios, smoke-safety, report) | green | green (45 s) | ✅ PASS |
| ParaBank | `test:style-02` / `test:style-03` | 12/12 / 12/12 | not changed | ✅ PASS (baseline 3.8 s / 13.3 s) |

CI job timings:
- PR run: `static` 16 s, `sut-boot-gate` 2 min 47 s.
- `main` run: `static` 17 s, `sut-boot-gate` 2 min 40 s, Pages 11 s.

---

## Changes Implemented

### Postman collection, environment and data file

**Files changed:**
- `test-style-06/parabank-fund-transfer.postman_collection.json`:
  - The five folders are Setup, Direct transfer, Rejections, Observed acceptance and Transaction history.
  - Balances are compared in cents.
  - Each rejection takes a balance snapshot first and proves afterwards that no money moved.
  - The overdraft amount is computed as ceil(balance) + 1000.
- `test-style-06/rejections.data.json`: 6 rows. The 400s have "Could not find account number" bodies, the 404s have empty bodies, and the 500 has no body pattern.
- `test-style-06/local.postman_environment.json`: loopback `baseUrl`, plus the seeded demo user.

### Runner

**Files changed:**
- `test-style-06/run.mjs`:
  - It exports `DEFAULT_NEWMAN_IMAGE`, `EXPECTED_TEST_REQUESTS = 11`, `assertLoopback`, `containerTarget` and `summariseReport`.
  - It refuses non-loopback hosts before starting Docker.
  - It resets the SUT through `initializeDB` and expects a 204, with a 15 s timeout.
  - It runs two `docker run --rm` passes: the collection mount is read-only, the output folder is writable, and the container runs as `--user uid:gid` on POSIX.
  - It totals both JSON reports.

### Static check, scan and CI

**Files changed:**
- `scripts/check-style-06.mjs`: checks the schema, the folders and the data rows, refuses any destructive operation name, checks that the environment is loopback-only, and requires the digest pin.
- `tests/unit/destructive-call-sites.test.ts`: `test-style-06` added to the scanned roots, `newman` to the skipped directories, and the two new files to the allow-list, with markers.
- `.github/workflows/ci.yml`: the two steps, plus the `test-style-06-newman` artefact uploaded with `if: always()` using the pinned `upload-artifact` SHA.
- `package.json`: two scripts. `.gitignore`: `/test-style-06/newman/`.

---

## Technical Decisions

| Decision | Rationale | Alternatives rejected |
|---|---|---|
| Inline loopback check in `run.mjs` | Importing the `.ts` guard from `.mjs` printed a module-type warning on Node 24 and would fail on Node 20, which `engines` still allows | Importing `src/quality/target-guard.ts`; adding a build step |
| Count each request once per iteration | Newman writes one execution per HTTP call, including `pm.sendRequest`. The first run reported "ran 29" | Counting raw executions; counting assertions |
| Newman pin listed in a new pin-policy subsection | The "Current reviewed pins" table is derived from `config/container-image-pins.psd1`, and this image is pinned in its runner | Adding it to that table by hand |
| Design document v1.13 changed in the same PR | The decision register's amendment rule requires it whenever a DR changes | Leaving the design document for a later PR |

The plan's D1 to D8 and the DR-PB-12 amendment record the structural decisions.

---

## Documentation Updates

- `README.md`: the additional test styles section now lists three styles.
- `test-style-06/README.md`: new. It covers how to run the style, the folders, the count gate and the image.
- `docs/decision-register.md`: DR-PB-12 amended.
- `docs/design-document.md`: v1.13, §5.11.
- `docs/naming-conventions.md`: a style-06 note.
- `docs/container-image-pin-policy.md`: the Newman row.
- `docs/backlog.md`: v56 (in progress), then v57 (delivered).
- `docs/implementation-plans/`: v1 marked superseded, and v2's Outcome and index rows updated.
- `docs/walkthroughs/2026-12-26_pb-style-04-test-style-06.md`: new.

---

## Lessons Learned

- **Supply-chain cost:** a container image can keep a tool's supply-chain cost out of the project's lockfile. The price is an end-of-life runtime inside the image, so it is run read-only and against loopback only.
- **Newman's report:** counting executions is not the same as counting tests once scripts call `pm.sendRequest`. Dedupe by item id and iteration.
- **FAT32 on PC C:** Docker data on a FAT32 drive fails silently at the 4 GiB file limit. The symptoms were ext4 read-only errors and zeroed layer files, such as an empty apt keyring. Step 0 found this. D: was converted to NTFS, then the images, the build cache and the `parabank-m2` volume were rebuilt.
- **Baseline toolchain:** a full local baseline needs Playwright Chromium and a JDK for the Serenity HTML report. Both were installed on PC C during Step 0.
- **npm audit:** results changed between runs on an unchanged lockfile (14, then 17, then 14). Record the date with every audit count.

---

## Recommendations / Next Steps

- [ ] `PED-POSTMAN-01` steps 3 to 7, including the capability-matrix row that closes PB-STYLE-04's last box. Owner, next.
- [ ] Review the Newman image when a release on a supported Node version appears. Pin-policy review.
- [ ] Stop the local SUT (`docker compose down`) when it is not needed.

---

*Session logged: 2026-12-26. Author: Claude (Claude Code, Opus 5.5), for owner Gary Brooks.*
