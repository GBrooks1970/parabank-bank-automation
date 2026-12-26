# test-style-06: Postman collection run by Newman in Docker

The `sdet-technical-task` fund-transfer brief's **11 API tests** as a **Postman collection** (v2.1 format), run headless by
**Newman** against this project's pinned Docker SUT. The brief's 12th test, the UI transfer, is out of scope for this style,
so it runs 11 of 12. It is the Postman half of portfolio Project D1 (PB-STYLE-04).

This is a third, **non-gating-by-`verify`** style beside the main lanes and `test-style-02` and `test-style-03` (DR-PB-12).
It shares their SUT, the reset contract and the observed statuses and bodies, and it never replaces them. CI runs it as its own
step after style 03.

## Run it

```bash
pwsh ./scripts/build-sut.ps1 && docker compose up -d && pwsh ./scripts/gate.ps1   # SUT up and seeded
npm run check:style-06                                                            # static check, no SUT needed
npm run test:style-06
```

Newman is **not** an npm dependency. `run.mjs` starts it from Postman's official image, pinned by digest:

```
postman/newman:6.1.3-alpine@sha256:d9b5e780ead0026bbb37f3759cd7b10fc8a88cd4030c8266a7c5e343d75a5198
```

What `run.mjs` does, in order:

1. Refuses any `PARABANK_URL` that is not loopback (default `http://localhost:8090`), before any request or Docker start (DR-PB-13).
2. Resets the SUT from the host (`POST …/initializeDB`, expects 204). If the SUT is down, it fails within seconds and says how to start it.
3. Works out the SUT address inside the container: `--network host` and the same URL on Linux, and `http://host.docker.internal:<port>` on Docker Desktop (Windows and macOS).
4. Runs Newman twice, with `--rm` and the folder mounted read-only:
   - pass 1: `Setup`, `Direct transfer`, `Observed acceptance`, `Transaction history`
   - pass 2: `Setup` and `Rejections`, with `-d rejections.data.json` (6 iterations)
5. Reads both JSON reports and fails unless **exactly 11 test requests** ran with **0 failures**.

Reports go to `test-style-06/newman/` (`pass1.json`, `pass1-junit.xml`, `pass2.json`, `pass2-junit.xml`), which is gitignored.

| Variable | Default | Use |
|---|---|---|
| `PARABANK_URL` | `http://localhost:8090` | Host-side origin of the local SUT; any non-loopback host is refused |
| `NEWMAN_IMAGE` | the digest above | Only for trying an image refresh; reviewed pins live in `run.mjs` |

## Files

| File | Role |
|---|---|
| `parabank-fund-transfer.postman_collection.json` | Five folders. `Setup` logs in and discovers the accounts as collection variables; the other four hold the 11 test requests |
| `local.postman_environment.json` | `baseUrl`, `username`, `password` for the local SUT (`run.mjs` overrides `baseUrl` for the container) |
| `rejections.data.json` | 6 rows: `name`, `params` (`CHECKING` and `SAVINGS` stand for the discovered ids), `expectedStatus`, `bodyPattern` |
| `run.mjs` | Guard, reset, two Newman passes, count gate. Node built-ins only |
| `../scripts/check-style-06.mjs` | Static check in the CI `static` job: JSON parses, 5 folders, 6 rows, loopback `baseUrl`, digest pin, no `initializeDB`, `cleanDB` or `setParameter` in the JSON |

## How it maps to the brief

| Brief | Folder | Test requests |
|---|---|---|
| Part 2: valid transfer | `Direct transfer` | 1: 200 and the exact plain-text confirmation |
| Part 2: invalid transfers | `Rejections` | 6 iterations: unknown source, unknown destination, missing source (400 with "Could not find account number …"), non-numeric source and amount (404, empty body), missing amount (500). Each also proves no money moved |
| Part 2: assert-as-observed | `Observed acceptance` | 3 SUT quirks: a negative amount (200, money moves in reverse), the same account (200), an overdraft (200, balance goes negative) |
| Part 3: ledger | `Transaction history` | 1: transfers $13.57 and finds exactly one new `Debit` "Funds Transfer Sent" for that amount |

Money is compared in integer cents. Statuses and bodies are asserted **as observed** on the pinned SUT `d1bf006`
(design doc §5.7), the same facts `test-style-02` asserts. Facts move between styles; code doesn't.

## Properties of this style

- **Order dependence inside a run.** `Setup` sets variables that later folders read, which is how Postman collections work.
  The runner resets before pass 1, and pass 2 re-runs `Setup` each iteration, so every test request stands on its own after `Setup`.
  Pass 2 may pick a different funded checking account, because pass 1's overdraft test leaves the first one negative.
- **One HTTP call can be several Newman executions.** Requests that also call `pm.sendRequest` (balance and ledger checks) appear more
  than once in Newman's report. The count gate counts each request once per iteration.
- **Local SUT only.** Unlike styles 02 and 03, this lane always resets, so it never runs against the public demo.

## The image, and its caveats

- Postman's `postman/newman` repository was last published on **2024-06-10**. `6.1.3-alpine` is its newest tag, and it bundles
  Newman 6.1.3 on **Node 16.20.2**, which is past end of life. Its bundled packages are likely to carry known advisories.
- Newman from npm (6.2.3) was rejected because its `npm audit` showed 1 critical and 12 high findings with no fix
  (PB-STYLE-04 v1, Step 0). Docker keeps those packages out of this project's lockfile and away from the host, but it **does not remove them**.
  The container only runs this collection, against loopback, with `--rm`, a read-only mount and the seeded demo user.
- Moving to current Newman means building our own image from a pinned Node base (PB-STYLE-04 v2, Decision D8 (b)). The pin is recorded in
  [`docs/container-image-pin-policy.md`](../docs/container-image-pin-policy.md).

## Open it in the Postman app

Import `parabank-fund-transfer.postman_collection.json` and `local.postman_environment.json`, select the environment, and reset the SUT
first (`pwsh ./scripts/gate.ps1`). Run the four non-rejection folders with Setup first, then run `Setup` and `Rejections` with
`rejections.data.json` as the iteration data. The collection itself never resets or wipes data.
