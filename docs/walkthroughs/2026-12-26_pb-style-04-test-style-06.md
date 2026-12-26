# Walkthrough — PB-STYLE-04: `test-style-06/`, the fund-transfer brief as a Postman collection run by Newman in Docker

## Executive Summary

The 11 API tests from test-style-02 now also run as a Postman v2.1 collection, in
[`test-style-06/`](../../test-style-06/README.md). Newman executes it from the official `postman/newman:6.1.3-alpine` image, pinned by digest, so
the project gains no npm dependency and `package-lock.json` is unchanged. The lane was 11 of 11 on three local runs, on PR CI and on post-merge
`main` CI. The owner merged PR [#98](https://github.com/GBrooks1970/parabank-bank-automation/pull/98) as `9e04a37` on 2026-12-26. Only the
portfolio capability-matrix row is still open, and it belongs to the `PED-POSTMAN-01` PR.

## 1. Changes Implemented

**Suite (`test-style-06/`, new)**
- [`parabank-fund-transfer.postman_collection.json`](../../test-style-06/parabank-fund-transfer.postman_collection.json): five folders.
  - Setup: log in, then find the first CHECKING account with a balance of at least 100 and the first SAVINGS account.
  - Direct transfer: $25.00.
  - Rejections: one request driven by the data file. The pre-request script builds the query and takes a balance snapshot, and the test also proves no money moved.
  - Observed acceptance: a negative amount, the same account on both sides, and an overdraft.
  - Transaction history: 13.57, expecting exactly one new "Funds Transfer Sent" debit of 1357 cents.
- [`rejections.data.json`](../../test-style-06/rejections.data.json): 6 rows, each with an expected status and a body pattern.
- [`local.postman_environment.json`](../../test-style-06/local.postman_environment.json): `baseUrl` `http://localhost:8090`.
- [`run.mjs`](../../test-style-06/run.mjs):
  - It refuses any non-loopback `PARABANK_URL` before starting Docker (DR-PB-13), then resets the SUT from the host.
  - It runs Newman twice: pass 1 runs the four fixed folders, and pass 2 runs Rejections with `-d`.
  - It fails unless exactly 11 test requests ran with 0 failures. It counts each request once per iteration, because `pm.sendRequest` adds extra executions to Newman's report.
  - Linux uses `--network host`, and Docker Desktop uses `host.docker.internal`.

**Checks and CI**
- [`scripts/check-style-06.mjs`](../../scripts/check-style-06.mjs) checks:
  - the JSON parses, and the collection uses the v2.1 schema with its 5 folders
  - the data file has 6 complete rows
  - no destructive operation is named
  - the environment is loopback-only
  - the image is pinned by `@sha256`
- [`tests/unit/destructive-call-sites.test.ts`](../../tests/unit/destructive-call-sites.test.ts): now scans `test-style-06`. The two new files are allowed, and `run.mjs` must contain its refusal markers.
- [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml):
  - `check:style-06` runs in `static`.
  - `test:style-06` runs in `sut-boot-gate` after style 03.
  - The Newman reports upload as the `test-style-06-newman` artefact.

**Wiring and docs**
- `package.json`: `test:style-06` and `check:style-06` added. `.gitignore`: `/test-style-06/newman/` added.
- `README.md`: the additional test styles section now lists three styles.
- Decision register: DR-PB-12 amended, so non-TypeScript styles carry `check:style-NN`.
- Design document v1.13, §5.11.
- `docs/naming-conventions.md`.
- `docs/container-image-pin-policy.md`: new subsection "Test-tool images pinned in their runners".
- Backlog v56.

The merge brought in 19 files, 1,265 insertions and 18 deletions (`git diff --stat 9e04a37^1 9e04a37`).

## 2. Verification & Test Evidence

| Command | Quality Gate / Suite | Status | Metrics (Passed/Total) | Duration |
|---|---|---|---|---|
| `npm run test:style-06` (local, PC C, 3 runs) | test-style-06 | PASS | 11/11 each, 0 failures (pass 1: 5, pass 2: 6) | 5.8 s, 4.8 s, 4.7 s |
| `npm run check:style-06` + `npm run test:unit` (local) | static checks | PASS | OK; 120/120 | not timed |
| `npm run verify` (local) | main lanes | PASS | smoke-safety, API 14 scenarios, UI 8 scenarios, report check with HTML | 45 s |
| `npm audit --omit=optional` (local) | advisory audit | recorded | 0 critical, 4 high, 10 moderate; lockfile unchanged | not timed |
| Must-fail controls (a) to (f) (local) | negative proofs | all red as planned, then reverted | 6/6 exit 1 | (e) 0.7 s |
| PR CI [run 51921685147](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/51921685147) on `bbe1dd7` | `static`, `sut-boot-gate` | PASS | style-06 11/11 on Linux, `--network host` | 16 s; 2 min 47 s |
| `main` CI [run 51930008393](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/51930008393) on `9e04a37` | `static`, `sut-boot-gate`, Pages | PASS | style-06 11/11 | 17 s; 2 min 40 s; 11 s |

Output from the PR CI `sut-boot-gate` log (Linux runner):

```text
test-style-06: SUT reset at http://localhost:8090 (204)
test-style-06: docker run --rm --network host --user 1001:1001 ... postman/newman:6.1.3-alpine@sha256:d9b5e780ead0026bbb37f3759cd7b10fc8a88cd4030c8266a7c5e343d75a5198 run ...
test-style-06: pass1 ran 5 test requests, 0 failures
test-style-06: pass2 ran 6 test requests, 0 failures
test-style-06: PASS - 11 of 11 test requests, 0 failures
Artifact test-style-06-newman has been successfully uploaded! Final size is 35452 bytes. Artifact ID is 17901822518
```

On the PR run, the lane ran from 08:30:03.41 to 08:30:07.58 UTC, about 4.2 s, including the digest pull, which took about 1.8 s.
The `main` run printed the same `PASS - 11 of 11` line at 09:47:52 UTC.

Must-fail outputs (each exited 1; full text in the plan's Outcome):
- (a) "expected 1357 to equal 1358"
- (b) "Test style 06 refuses PARABANK_URL=… Docker was not started (DR-PB-13)"
- (c) "expected 11 test requests, ran 5"
- (d) "names a destructive operation"
- (e) "the SUT is not reachable at http://localhost:8090"
- (f) "must pin DEFAULT_NEWMAN_IMAGE by @sha256 digest"

## 3. Operational State & Invariants

- The owner (`GBrooks1970`) merged PR #98 into `main` as merge commit `9e04a37` at 2026-12-26T09:44:44Z. The head was `bbe1dd7`.
- These close-out records are on branch `docs/pb-style-04-closeout`, cut from `9e04a37`.
- `package-lock.json` has 0 diff lines, and no npm dependency was added.
- The Newman image runs Node 16.20.2, which is end of life. It runs only against the loopback SUT, with the collection mounted read-only.
- The DR-PB-13 loopback guard is enforced by `run.mjs` and checked by the destructive call-site test.
- On PC C, Docker data is on `D:\_DockerData`. D: was converted from FAT32 to NTFS during Step 0, because the 4 GiB file limit had made Docker's disk read-only. The images were rebuilt after that.
- Documentation is in en-GB.

## 4. Recommended Next Actions

1. **Recommended:** carry out `PED-POSTMAN-01` steps 3 to 7 in the portfolio worktree (`docs/ped-postman-01-playbook`). That covers three measured runs each of styles 02, 03 and 06, the playbook, the README row, and the capability-matrix row that closes this item's last backlog box.
2. Stop the local SUT with `docker compose down` when it is no longer needed.
3. Review the Newman image when Postman publishes a release on a supported Node version, under the pin policy.
