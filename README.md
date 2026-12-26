# parabank-bank-automation

Test automation against **ParaBank** — Parasoft's open-source (Apache-2.0) Java/Spring
banking demo application — run as a local, Docker-backed, resettable system under test.

> **Status: delivery complete (`PB-P0…PB-P5`), review remediation complete
> (`PB-CODEX-01…10`, `TRIAGE-01…16`, `PB-MAINT-01` / `XPS-01` Tranche 3), public evidence
> live (`PB-EVID-01`), and additional test styles delivered (`PB-STYLE-01…04`).** The delivered
> **API lane** contains 14 scenarios covering FR-B1 operation-aware live-spec conformance,
> FR-B2 stateful flow, FR-B3 REST↔SOAP parity, and FR-B4 negative paths asserted as observed.
> The delivered **Serenity/JS + Playwright + Cucumber UI lane** contains 8 scenarios covering
> FR-A1 register/login, FR-A2 open account, FR-A3 transfer, FR-A4 bill pay, and deterministic
> approved/denied FR-A5 loans. The A2–A4 monetary state outcomes are cross-checked through the
> REST client; A1 and A5 use their specified UI oracles. All 22 scenarios run behind
> `npm run verify`, alongside the 143-test SUT-independent unit suite, store-safe `@smoke`
> proof (seeded customer 12212's accounts and transactions, compared after each lane with no
> reset in between), and content-verified Serenity report. **The completed delivery gates,
> completed remediation evidence, and current outstanding risks live in
> [`docs/backlog.md`](docs/backlog.md)** — any agent picking this project up starts there.

## Development Workflow

The project is resting. Preserve completed phases and deferred work. Start with the
[design](docs/design-document.md) and [decision register](docs/decision-register.md).
Each phase needs evidence for the previous exit gate. Keep observed behaviour,
reviewed pins, serial execution and the reset and seed rules. Smoke must stay read-only.

Use the [project contract](docs/project-contract.md) for local rules and gates.
An engineer or agent starting, resuming or delegating work should answer these questions.

  - **Which item is current?** Reconcile the [backlog](docs/backlog.md), branch,
    open PRs, latest handover and [plan index](docs/implementation-plans/_index.md).
    Resolve conflicting evidence first.
  - **Does it need a design?** Plan every substantive change, including documentation
    policy and dependencies. Within existing authority, investigation, planning,
    meaning-preserving typos, factual status updates and routine records are exempt.
    Record the reason. Keep local checks and publication rules.
  - **Who approved this version?** Use the [template](docs/templates/implementation-plan.template.md).
    Save and index the design, present it in full and stop. Record explicit owner approval
    for that version. Commit the approved plan and index before implementation.
    Ask the maintainer for missing evidence. Keep confidential material private.
  - **May work continue?** Check the item, version, scope and approval commit each time.
    A worklist alone is insufficient. Stop on missing, stale or superseded authority.
    Respect blocked, deferred, rejected and cancelled decisions.
    Present material changes as a linked revision for fresh approval. Unattended
    workers must report blockers and skip dependent work.

Follow [Quickstart](#quickstart) on an isolated stack. Use PowerShell 7, Node 24,
Chromium and JDK 21 for full reporting. Verify the configured Docker storage first.
Build the pinned image with `pwsh ./scripts/build-sut.ps1`, run `docker compose up -d`
and seed and check readiness with `pwsh ./scripts/gate.ps1`. Run `npm ci`,
`npx playwright install chromium` and `npm run verify`. Always tear down the stack
you started with `docker compose down`. Leave shared stacks alone.

Check [CI](.github/workflows/ci.yml) for static checks, all three additional test styles
(`test-style-02`, `test-style-03`, `test-style-06`) and the contents of the Serenity report.
Follow the [public evidence rules](docs/public-evidence.md) to verify Pages on main.
A skipped local HTML report still needs positive evidence from a run with Java.

Work on a branch. Report passed, failed, blocked and skipped checks against the
tested revision.
Open a draft PR within authority. The owner decides each merge separately. Verify the
resulting commit and CI before recording delivery. Append the actual outcome and any
differences to the plan. Reconcile the index and affected records.

For handover, cite the revision, [implementation logs](docs/implementation-logs/),
[walkthroughs](docs/walkthroughs/) and outstanding evidence. State the next permitted
action and any decision the owner still needs to make.

## The system under test

| Fact | Value |
|---|---|
| Upstream | [`parasoft/parabank`](https://github.com/parasoft/parabank) (Apache-2.0) |
| Pinned commit | `d1bf0068a961e10f0d2d65c84b9a10dc7bd2c8b1` (see `scripts/build-sut.ps1`) |
| Pinned builder | Maven 3.9.16 / Temurin 17 by reviewed multi-platform digest |
| Pinned runtime | Tomcat 10.1.57 / Temurin JRE 21 by reviewed multi-platform digest |
| Pinned k6 runner | Grafana k6 `2.4.0` by reviewed multi-platform OCI index digest |
| Runtime | Single container: Tomcat 10.1 / JRE 21, embedded HSQLDB (seeded explicitly via `initializeDB` — DR-PB-06) |
| App URL | http://localhost:8090/parabank/ |
| Surfaces | Web UI · REST (`/parabank/services/bank/*`, serves its own OpenAPI 3.0.1 spec) · SOAP (`/parabank/services/ParaBank`, `/parabank/services/LoanProcessor`) |
| Seeded identity | `john` / `demo` (customer 12212) |

Upstream is a demo app pinned at `5.0.0-SNAPSHOT`; upstream bumps are deliberate,
reviewed changes, never implicit (portfolio decision DR-PB-02). Builder/runtime tags and
digests live in [`config/container-image-pins.psd1`](config/container-image-pins.psd1) and
follow the [container image pin policy](docs/container-image-pin-policy.md).

## Quickstart

Requires Docker (Desktop on Windows) and PowerShell 7+ (`pwsh`); no Java/Maven needed to
build the SUT — the WAR is built inside a Maven container.

```bash
pwsh ./scripts/build-sut.ps1        # fetch pinned upstream, build WAR + image (~4 min cold)
docker compose up -d                # boot (~18 s)
pwsh ./scripts/gate.ps1             # verify UI/REST + OpenAPI + SOAP + reset
npm ci                              # test toolchain (Node ^22.22.2 || ^24.15.0 || >=26; CI on 24)
npx playwright install chromium     # browser for the UI lane
npm run verify                      # fast unit lane + both E2E lanes + report checks
npm run audit:ci                    # fail-closed lockfile dependency audit gate
npm run perf                        # optional Dockerised k6 performance smoke (local SUT)
```

`npm run verify` = typecheck → SUT-independent framework unit tests → tag lint → `@smoke`
store-safety proof (scope: design doc §5.9) → API lane (14 scenarios) → UI lane (8 scenarios) → Serenity report
generation → report content check. The Serenity **HTML** report needs a JDK; without one the report step is a no-op
locally and the JSON artefacts are still content-verified (CI installs the JDK and
enforces the HTML).

Useful subsets: `npx cucumber-js --profile api --tags "@smoke"` /
`--profile ui --tags "@smoke"` (store-safe read-only), `--profile api --tags "@negative"`
(FR-B4 observed error contract), `--profile ui` (UI journeys only).

### Additional test styles (`test-style-02/`, `test-style-03/`, `test-style-06/`)

Three folders implement the same fund-transfer interview brief against the same pinned SUT, as a
side-by-side comparison with the main lanes. Styles 02 and 03 have the same 12 tests: 1 UI transfer with a REST
cross-check, 1 valid API transfer, 6 rejected requests, 3 flagged assert-as-observed quirks and
1 ledger debit.

- [`test-style-02/`](test-style-02/README.md) uses plain **`@playwright/test`**: page objects,
  `APIRequestContext`, fixtures and `test.step`.
- [`test-style-03/`](test-style-03/README.md) uses **Serenity/JS Screenplay on Playwright Test**
  (`@serenity-js/playwright-test`, `CallAnApi`). It produces its own content-checked Serenity BDD
  report.
- [`test-style-06/`](test-style-06/README.md) is a **Postman collection run by Newman** in a digest-pinned Docker image.
  It covers the 11 API tests (11 of 12: the UI transfer is out of scope), runs against the local SUT only, and needs no npm
  dependency.

All three sit outside `npm run verify` and run in CI as their own steps (DR-PB-12):
`npm run test:style-02`, `npm run test:style-03 && npm run report:style-03 && npm run check:style-03-report`, and
`npm run test:style-06` (with `npm run check:style-06` in the static job).
Styles 02 and 03 can also run against the live public demo when directed: set `PARABANK_URL=https://parabank.parasoft.com`.
A remote host is never reset and the overdraft test is skipped there. The main Cucumber lanes refuse any non-local
`PARABANK_URL` (DR-PB-13).

### Seeding and resetting state (important)

- **Always seed after boot:** a fresh container does not reliably self-seed. `gate.ps1`
  does it for you; manually it is
  `POST http://localhost:8090/parabank/services/bank/initializeDB` → **204** — the same
  call is also the deterministic in-place reset back to the built-in seed data.
- A container **restart is not a reset** — HSQLDB persists inside the container
  (`WEB-INF/db/`). For a pristine environment: `docker compose down && docker compose up -d`
  and seed again.

## CI

Four least-privilege, full-SHA-pinned GitHub Actions workflows govern this repository
(see [GitHub Actions pin policy](docs/github-actions-pin-policy.md)):

- [`.github/workflows/ci.yml`](.github/workflows/ci.yml) — runs on every push/PR with
  branch-conditional concurrency (`cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}`)
  so superseded PR runs cancel immediately while `main` verification and `deploy-pages` never
  abort mid-deployment. A fast `static` job runs `npm ci`, `lint:tags`, `lint:kanban`, all
  four TypeScript checks, `test:unit`, `check:style-06`, and fast dependency audit before
  `sut-boot-gate` builds/boots the pinned ParaBank SUT, runs `gate.ps1`, `npm run verify`,
  styles `02`/`03`/`06`, and `prepare:pages`/`check:pages`. Only a successful `main` push
  uploads and deploys the Pages artefact under `pages: write` and `id-token: write`.
- [`.github/workflows/dependency-audit.yml`](.github/workflows/dependency-audit.yml) — runs
  weekly (Mondays `06:00 UTC`), on dispatch, and on dependency-touching PRs under
  `contents: read` (`persist-credentials: false`, `cancel-in-progress: false`), executing the
  fail-closed `npm run audit:ci` gate and uploading 7-day JSON audit evidence.
- [`.github/workflows/perf.yml`](.github/workflows/perf.yml) — non-blocking nightly/dispatched
  k6 performance smoke (`docs/perf-lane-design.md`) consuming the reviewed `K6Runner` pin from
  `config/container-image-pins.psd1`; `perf-smoke` runs read-only (`contents: read`), and a
  separate token-gated `publish` job verifies provenance (`--expected-ref "${{ github.sha }}"`)
  without executing third-party code before refreshing `perf/report/` with `[skip ci]`.
- [`.github/workflows/pin-drift.yml`](.github/workflows/pin-drift.yml) — weekly/dispatched
  registry drift detector running `scripts/build-sut.ps1 -ValidateImagePinsOnly` across all
  three reviewed container image pins (`MavenBuilder`, `ParaBankRuntime`, `K6Runner`).

## Public test evidence

The canonical Pages target is
[`https://gbrooks1970.github.io/parabank-bank-automation/`](https://gbrooks1970.github.io/parabank-bank-automation/).
It identifies the exact tested `main` commit and links to the content-verified Serenity report.
This is the latest successfully published static snapshot, not live CI health. The ParaBank
Docker SUT and its REST/SOAP APIs are **not hosted** on GitHub Pages.

The same snapshot publishes the implementation Kanban board at
[`/kanban/`](https://gbrooks1970.github.io/parabank-bank-automation/kanban/). The board,
[`parabank-bank-automation_implementation-kanban_v1.html`](parabank-bank-automation_implementation-kanban_v1.html),
is generated from [`docs/backlog.md`](docs/backlog.md) by the pinned dev-dependency
`portfolio-kanban-generator@1.2.1` (`risk-block` dialect). After editing the backlog, run
`npm run kanban:sync` and commit the board; the `static` CI job runs `npm run lint:kanban`, which
fails when the committed board is out of step with the backlog.

With a Java-backed report already present, package and re-check it locally using the same full
commit ref:

```powershell
$sourceRef = git rev-parse HEAD
npm run prepare:pages -- --source-ref $sourceRef
npm run check:pages -- --source-ref $sourceRef
```

See [`docs/public-evidence.md`](docs/public-evidence.md) for the safety boundary, publication
ownership and recovery procedure.

## Documentation

- [`docs/design-document.md`](docs/design-document.md) — the approved design (scope,
  requirements FR-A1…A5 / FR-B1…B4, screenplay inventory, policies).
- [`docs/decision-register.md`](docs/decision-register.md) — DR-PB-01…13 with rationale.
- [`docs/qa-strategy.md`](docs/qa-strategy.md) — ISTQB levels, types, techniques, exit criteria.
- [`docs/naming-conventions.md`](docs/naming-conventions.md) — files, Gherkin, screenplay, git.
- [`docs/github-actions-pin-policy.md`](docs/github-actions-pin-policy.md) — immutable action
  pins, least-privilege policy, and the reviewed refresh procedure.
- [`docs/container-image-pin-policy.md`](docs/container-image-pin-policy.md) — immutable
  builder, runtime, and k6 runner digests, drift enforcement, and the reviewed refresh procedure.
- [`docs/dependency-audit-policy.md`](docs/dependency-audit-policy.md) — fail-closed npm
  audit thresholds, lockfile override removal triggers, and weekly audit workflow governance.
- [`docs/perf-lane-design.md`](docs/perf-lane-design.md) — non-blocking k6 performance-smoke
  lane design, thresholds, diagnostics isolation, and `/perf/` publication rules.
- [`docs/public-evidence.md`](docs/public-evidence.md) — Pages snapshot semantics, local
  packaging, public-data safety, ownership and recovery.
- [`docs/backlog.md`](docs/backlog.md) — phased delivery plan, gate status, and open risks
  (**start here to resume the project**).
- [`docs/implementation-logs/`](docs/implementation-logs/) — append-only build history
  (what was built, decided, broke, learned).

## Provenance

- Candidate selection: portfolio `portfolio-docs/PORTFOLIO_CANDIDATE_PROJECTS_RESEARCH_2026-07-20.md`
- Executed feasibility probe (findings F-01…F-07 cited in the scripts):
  `portfolio-docs/PORTFOLIO_PARABANK_DOCKER_PROBE_2026-07-22.md`
- Scoping plan and phase gates: `portfolio-docs/PORTFOLIO_PARABANK_SCOPING_PLAN_2026-07-22.md`

## Licence

This repository's own content is **MIT-licensed** (see [`LICENSE`](LICENSE); owner
decision 2026-07-22, recorded in the design document §11). The upstream ParaBank
application is Apache-2.0 (Parasoft) and is never committed here — `scripts/build-sut.ps1`
fetches it at build time at the pinned commit; the Apache-2.0 licence travels with that
checkout (`target-app/`, gitignored) and the built image.
