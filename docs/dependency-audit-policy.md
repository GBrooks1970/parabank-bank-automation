# Dependency audit policy

This policy governs npm dependency auditing, lockfile overrides and scheduled advisory
monitoring for `parabank-bank-automation` under portfolio umbrella plan `XPS-01`
(Decisions D4 and D6) and `PB-MAINT-01`.

## Scope and thresholds

All repository npm packages are `devDependencies` (there are zero runtime production
dependencies). The fail-closed audit gate (`npm run audit:ci`, implemented in
`scripts/check-dependency-audit.mjs`) runs two lockfile checks:

| Gate | Command | Policy |
|---|---|---|
| Production dependency gate | `npm audit --package-lock-only --omit=dev --json` | **Zero tolerance** across all severities (`info`, `low`, `moderate`, `high`, `critical`). |
| Full lockfile gate | `npm audit --package-lock-only --json` | **Zero tolerance** for `critical` and `high`; **zero tolerance** for unexempted `moderate` and `low` advisories. |

Both checks **fail closed**: empty stdout, HTML/non-JSON output, an npm audit `error`
object, missing or non-numeric `metadata.vulnerabilities` fields, or a non-zero exit
without a valid zero-advisory payload all fail with exit code `1`.

## CI workflows and evidence

- **Dedicated audit workflow (`.github/workflows/dependency-audit.yml`):**
  - Triggers weekly on Mondays at `06:00 UTC` (`cron: '0 6 * * 1'`), on `workflow_dispatch`,
    and on `pull_request` when `package.json`, `package-lock.json`,
    `scripts/check-dependency-audit.mjs`, `docs/dependency-audit-policy.md`, or
    `.github/workflows/dependency-audit.yml` changes.
  - Runs under least privilege (`permissions: { contents: read }`,
    `persist-credentials: false`, `cancel-in-progress: false`, `timeout-minutes: 10`).
  - Executes `npm run audit:ci -- --evidence-dir audit-evidence` and uploads
    `audit-evidence/npm-audit-prod.json` and `audit-evidence/npm-audit-full.json` as a
    7-day artefact (`if: always()`, `if-no-files-found: error`).
- **Fast static CI check (`.github/workflows/ci.yml`):**
  - Retains the fast `npm audit --audit-level=high --omit=optional` step with
    `continue-on-error: true` so a transient npm registry outage cannot block unrelated
    functional PRs while `dependency-audit.yml` enforces the hard gate on schedule and on
    dependency-touching PRs.

## Active lockfile overrides

Overrides are temporary, narrowly parent-scoped patches and must record an explicit
removal trigger.

| Override | Scope | Reason | Removal trigger |
|---|---|---|---|
| `"@cucumber/cucumber@13.3.0": { "semver": "7.8.6" }` | Dev-only transitive dependency of `@cucumber/cucumber@13.3.0` | `@cucumber/cucumber@13.3.0` exact-pins `semver@7.8.5`, which carries moderate advisory `GHSA-rfgr-cjwv-66j6` (ReDoS in range parsing). `@serenity-js/core@3.50.0` already uses `semver@7.8.6`. | Remove this override in the first upgrade to a `@cucumber/cucumber` release that declares `semver >= 7.8.6`. |

### Retired overrides

- **`"axios": "1.20.0"` (added under `TRIAGE-07`, retired under `PB-MAINT-01`):** Upgrading
  all nine `@serenity-js/*` packages to `3.50.0` adopts `axios@1.22.0` natively, clearing
  `GHSA-6746-99mh-37fc` without an override.

## Exception governance

- No `critical` or `high` advisory may be waived in `scripts/check-dependency-audit.mjs`.
- Any temporary waiver for a dev-only `moderate` or `low` advisory requires:
  1. An explicit entry naming the exact package, maximum severity, rationale, backlog risk
     ID, and an ISO-8601 expiry date (`YYYY-MM-DD`).
  2. Automatic failure once the expiry date passes (no indefinite waivers).
  3. Documentation in this policy and `docs/backlog.md`.
- As of `PB-MAINT-01` (2026-12-26), there are **zero** active waivers (`0` prod / `0` full
  vulnerabilities).

## Offline Kanban generator pinning

Under `PB-4(a)`, `portfolio-kanban-generator@1.2.1` (zero runtime dependencies) is pinned
in `devDependencies` and audited in `package-lock.json` alongside the rest of the toolchain.
`npm run lint:kanban` and `npm run kanban:sync` invoke the local binary directly rather than
downloading from the npm registry via `npx --yes`.
