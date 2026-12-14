# Annex: Dependency, Security, Licence, and Quantitative Metrics

[<- Back to Index](../00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2043Z.md) | [<- Previous: Migration Plans](../07_MIGRATION_PLANS.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T20:43Z
**Baseline Commit:** `49f03aedabac3a9b9d4e317a9ea3c06ea70520e9` (`main`)

---

## 1. Dependency and Lockfile Inventory

Inspected from [package.json](package.json) and [package-lock.json](package-lock.json) on Node `v24.18.0` / npm `11.16.0`:

| Package | `package.json` Spec | Locked Version | Licence | Notes |
|---|---|---|---|---|
| `@cucumber/cucumber` | `^12.9.0` | `12.9.0` | MIT | `docs/backlog.md:885` incorrectly cites `^10.9.0` |
| `@playwright/test` | `~1.61.1` | `1.61.1` | Apache-2.0 | Pinned to match Serenity/JS 3.44.1 peer range |
| `playwright` | `~1.61.1` | `1.61.1` | Apache-2.0 | Aligned with `@playwright/test` |
| `@serenity-js/core` (and 6 siblings) | `^3.44.1` / `3.44.1` | `3.44.1` | Apache-2.0 | `playwright-test` and `rest` pinned exact `3.44.1` |
| `@serenity-js/serenity-bdd` | `^3.43.2` | `3.44.1` | Apache-2.0 | Minor range skew in `package.json:45`; locked aligned at `3.44.1` |
| `typescript` | `^7.0.2` | `7.0.2` | Apache-2.0 | Compiles cleanly with `NodeNext` / `bundler` |
| `tsx` | `^4.23.1` | `4.23.1` | MIT | Cucumber + script TypeScript loader |
| `ajv` / `ajv-formats` | `^8.20.0` / `3.0.1` | `8.20.0` / `3.0.1` | MIT | Live OpenAPI schema/format validation |
| `esbuild` | `^0.28.1` | `0.28.1` | MIT | Bundles `perf/src/parabank-load.ts` for k6 |
| `axios` (override) | `"overrides": { "axios": "1.20.0" }` | `1.20.0` | MIT | Overrides `@serenity-js/*` (`1.18.1`); clears HIGH advisories |
| `fast-uri` (transitive) | via `ajv@8.20.0` | `3.1.9` | BSD-3-Clause | Cleared prior HIGH advisories (TRIAGE-01) |
| `follow-redirects` (transitive) | via `axios` | `1.16.2` | MIT | Cleared prior advisories (TRIAGE-07) |
| `brace-expansion` (transitive) | via `minimatch` | `5.0.12` | MIT | Cleared prior advisories (TRIAGE-07) |
| `deepmerge` (transitive) | via `@serenity-js/playwright-test` | `4.3.1` | MIT | Not flagged by `npm audit` on 2026-12-13 |
| `glob` (transitive) | via `@cucumber/cucumber@^12.9.0` (`^13.0.0`) | `13.0.6` | BlueOak-1.0.0 | **Moderate** (`<=14.0.5`; `13.0.7` available in-range) |
| `minimatch` (transitive) | via `glob@13.0.6` (`^10.2.2`) | `10.2.5` | BlueOak-1.0.0 | **Moderate** (`7.0.0 - 11.0.7`; `10.2.6` available in-range) |

---

## 2. Empirical `npm audit` Output (2026-12-13)

- `npm audit --audit-level=high --omit=optional`: **EXIT 0** (0 critical, 0 high; 2 moderate reported).
- `npm audit --omit=optional`: **EXIT 1** (2 moderate, 0 low, 0 high, 0 critical):
  - `glob` (`<=14.0.5`, installed `13.0.6`):
    - `GHSA-3g3m-2fjr-6pw4` (`>=9.0.0 <13.0.7`): AbortSignal cancellation bypass allows post-timeout filesystem traversal.
    - `GHSA-qxr8-q827-836c` (`>=13.0.5 <=14.0.5`): `ignore` patterns lack the `braceExpandMax` limit applied to `pattern`.
    - `GHSA-c6wh-w8c3-cv3g` (`<=14.0.5`): Absolute `ignore` pattern silently bypassed when `root`/`cwd` path contains braces.
    - Also depends on vulnerable `minimatch`.
  - `minimatch` (`7.0.0 - 11.0.7`, installed `10.2.5`):
    - `GHSA-g3hv-75wg-m249` (`>=7.0.0 <11.0.1`): Potential denial of service via globparts amplification.
    - `GHSA-c859-jr93-m5j4` (`>=7.4.0 <=11.0.7`): `minimatch.escape()` output matches more or less than the literal input.
- `npm audit fix --dry-run`: proposes `minimatch 10.2.5 -> 10.2.6` and `glob 13.0.6 -> 13.0.7` (clearing `GHSA-3g3m-2fjr-6pw4`), while **2 moderate vulnerabilities remain** because `GHSA-qxr8-q827-836c`, `GHSA-c6wh-w8c3-cv3g`, `GHSA-g3hv-75wg-m249`, and `GHSA-c859-jr93-m5j4` require majors outside `@cucumber/cucumber@12.9.0`'s `glob@^13.0.0` range.

---

## 3. Security, Secrets, and Injection Surface Summary

- **Secrets and host-path scan:** Scanned all 194 tracked non-review files (excluding `package-lock.json`) for GitHub tokens (`gh[opsu]_`, `github_pat_`), AWS keys (`AKIA...`), PEM private keys, and Windows/Unix absolute user/runner paths. **Zero real secrets or host-path leaks found** (only the documented pattern illustration `C:\Users\` in `docs/audits/2026-07-22_public-readiness.md` and synthetic test fixtures in `tests/unit/pages-evidence.test.ts`).
- **Injection / escaping surfaces reviewed:**
  - REST query parameters: safe via `URLSearchParams` in [client.ts](src/api/client.ts) (lines 20-37); verified by 6 tests in `tests/unit/client-query-encoding.test.ts`.
  - SOAP XML envelopes: safe via strict XML name regex + 5-character escaping in [soap.ts](src/api/soap.ts) (lines 12, 25-62); verified by `tests/unit/soap.test.ts`.
  - Pages root HTML: safe via full HTML escaping (`&`, `<`, `>`, `"`, `'`) and strict 40-char SHA / repo regex in [pages-evidence.ts](src/quality/pages-evidence.ts) (lines 58-87).
  - Perf summary HTML: **gap (R-04)** -- `esc()` in [parabank-load.ts](perf/src/parabank-load.ts) (lines 192-194) omits `"` and `'` escaping and skips `https://` scheme validation on `RUN_URL`.
  - Destructive SUT operations: protected by `assertLocalSut` and audited across all roots by `tests/unit/destructive-call-sites.test.ts`.
  - Credential masking in reports: main UI lane masks passwords/SSN and enforces `assertPublicArtifactSafe` before Pages deploy; **gap (R-03)** -- `test-style-03/tests/screenplay/api/tasks.ts:21` embeds raw password text in a Serenity-logged GET URL uploaded as a CI artefact.

---

## 4. Licence Compliance

- **First-party repository licence:** MIT ([LICENSE](LICENSE), 21 lines, Copyright (c) 2026 Gary Brooks; `"license": "MIT"` in [package.json](package.json), line 6; `"private": true` prevents accidental npm publication).
- **Upstream SUT licence:** Parasoft ParaBank is Apache-2.0 and is never committed to this repository; `scripts/build-sut.ps1` clones it into gitignored `target-app/parabank` at build time.
- **Performance runner licence:** `grafana/k6` is AGPL-3.0; invoking k6 as a Dockerised CLI tool against this project's own SUT imposes no AGPL obligation on the repository's scripts (documented in `docs/perf-lane-design.md:121-124`).
- **npm devDependencies licences:** Predominantly MIT, Apache-2.0, BSD-3-Clause, ISC, and BlueOak-1.0.0; no copyleft runtime contamination identified.

---

## 5. Quantitative Repository Metrics (at `49f03ae`)

| Metric | Count | Evidence Source |
|---|---:|---|
| Tracked non-review files | 194 | `git ls-files` (excluding `.review/` and `package-lock.json` in secret scan) |
| Implementation plans indexed | 20 | [docs/implementation-plans/_index.md](docs/implementation-plans/_index.md) |
| Implementation logs | 37 | `docs/implementation-logs/*.md` |
| Walkthroughs | 4 | `docs/walkthroughs/*.md` |
| Decision records (`DR-PB-*`) | 13 | [docs/decision-register.md](docs/decision-register.md) |
| Unit test files / test cases | 21 / 113 | `npm run test:unit` (113 pass, 0 fail, 0 skip) |
| Main API scenarios / steps | 14 / 49 | `npx cucumber-js --profile api --dry-run` |
| Main UI scenarios / steps | 8 / 49 | `npx cucumber-js --profile ui --dry-run` |
| `@smoke` scenarios (API + UI) | 3 (2 + 1) | `npm run lint:tags` |
| `test-style-02` Playwright tests | 12 | `npx playwright test -c test-style-02/playwright.config.ts --list` |
| `test-style-03` Serenity/Playwright tests | 12 | `npx playwright test -c test-style-03/playwright.config.ts --list` |
| CI workflows / pinned external actions | 3 / 8 unique | `.github/workflows/*.yml`, `docs/github-actions-pin-policy.md` |
| Container images pinned (policy / total) | 2 / 3 | `config/container-image-pins.psd1` (2) + `perf.yml`/`run-perf.mjs` k6 (1) |

---

[<- Previous: Migration Plans](../07_MIGRATION_PLANS.md) | [Back to Index](../00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2043Z.md)
