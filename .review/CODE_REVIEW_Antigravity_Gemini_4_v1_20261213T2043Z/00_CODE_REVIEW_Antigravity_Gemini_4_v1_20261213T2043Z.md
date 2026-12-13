# Code Review: parabank-bank-automation

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T20:43Z
**Baseline Commit:** `49f03aedabac3a9b9d4e317a9ea3c06ea70520e9` (`main`, synced with `origin/main`)
**Scope:** Full single-repository code review of `parabank-bank-automation` (API and UI Cucumber/Screenplay lanes, `test-style-02`, `test-style-03`, k6 performance-smoke lane, quality gate libraries and scripts, CI workflows, Docker/pin infrastructure, dependencies/security/licence, and documentation alignment against `docs/backlog.md`).

## Table of Contents

1. [Executive Summary](01_EXECUTIVE_SUMMARY.md) - Overall design and code quality verdict, key strengths, pedagogical value, and Docker-free validation results.
2. [Risks and Issues](02_RISKS_AND_ISSUES.md) - Prioritised risk register (R-01 to R-09) with file/line evidence, impact analysis, remediation strategies, backlog contradictions, and deferred-coverage audit.
3. [Project Review: parabank-bank-automation](03_PROJECT_REVIEWS/PROJECT_001_parabank_bank_automation.md) - Single-repository deep review covering architecture, code quality, test coverage, runtime lifecycle, CI, security, and documentation.
4. [Cross-Project Analysis](04_CROSS_PROJECT_ANALYSIS.md) - Cross-cutting intra-repository analysis across the main lanes, `test-style-02`, `test-style-03`, perf lane, CI workflows, scripts, logging/reporting, and documentation.
5. [Recommendations](05_RECOMMENDATIONS.md) - Actionable refactors, immediate next steps, long-term enhancements, and unattended owner questions.
6. [Architecture Assessment](06_ARCHITECTURE_ASSESSMENT.md) - Assessment against Test Pyramid, SOLID, KISS, YAGNI, REST + OpenAPI, ISTQB strategies, pedagogical value, runtime isolation, and CI/dependency posture.
7. [Migration Plans](07_MIGRATION_PLANS.md) - Targeted improvement plans for specification/gate consistency, Docker/container pin completeness, and CI workflow hardening.
8. [Annex: Dependency, Security, Licence and Metrics](ANNEX/DEPENDENCY_SECURITY_LICENCE_AND_METRICS.md) - Empirical `npm audit` output, lockfile dependency chains, licence inventory, secrets scan, and quantitative codebase metrics.

## Structure Summary

This review follows the portfolio single-repository code-review contract. Every finding is grounded in direct inspection of tracked files at `49f03ae` and fast, Docker-free local verification (`tsc --noEmit` across all four TypeScript configs, `npm run lint:tags`, 113 SUT-independent unit tests, `docker compose config --quiet`, Cucumber dry-runs, Playwright test discovery, and `npm audit`). Docker-backed builds and live ParaBank E2E/k6 runs were deliberately not executed in this review and are marked as skipped with full transparency.

## Key Findings

- **R-01 (MEDIUM) - Workflow-level `cancel-in-progress: true` in `ci.yml` can cancel `deploy-pages` mid-flight on `main`:** Unconditional workflow cancellation at [.github/workflows/ci.yml](.github/workflows/ci.yml) (lines 14-16) overrides the job-level `cancel-in-progress: false` safeguard on `deploy-pages` (lines 163-165), contradicting the PB-EVID-01 requirement in [docs/backlog.md](docs/backlog.md) (lines 682-684).
- **R-02 (MEDIUM) - Tag lint silently passes when `features/ui` is missing or unreadable:** A legacy PB-P2 exception in [src/quality/cucumber-tags.ts](src/quality/cucumber-tags.ts) (line 74) paired with silent `readdirSync` error handling in [scripts/check-tags.ts](scripts/check-tags.ts) (lines 9-15) allows the UI lane to disappear without failing `npm run lint:tags` (also noted as unscheduled Potential Next Step 5 in [docs/backlog.md](docs/backlog.md) (line 1096)).
- **R-03 (MEDIUM) - `test-style-03` overdraft oracle asserts balance delta (`< 0`) rather than negative balance (`< 0`) and logs unmasked API login credentials:** [test-style-03/tests/fund-transfer-api.spec.ts](test-style-03/tests/fund-transfer-api.spec.ts) (line 160) weakens parity with [test-style-02/tests/fund-transfer-api.spec.ts](test-style-02/tests/fund-transfer-api.spec.ts) (line 133), while [test-style-03/tests/screenplay/api/tasks.ts](test-style-03/tests/screenplay/api/tasks.ts) (line 21) puts raw password text into a Serenity-logged `GetRequest` URL.
- **R-04 (MEDIUM) - Performance HTML rendering omits quote escaping and snapshot promotion uses weaker provenance checks than `perf-evidence.ts`:** [perf/src/parabank-load.ts](perf/src/parabank-load.ts) (lines 192-194, 243) interpolates `RUN_URL` into `href="..."` without escaping quotes or checking the scheme, and [scripts/promote-perf-snapshot.mjs](scripts/promote-perf-snapshot.mjs) (lines 39-48) does not validate SHA/ISO format or reject failed-run metadata.
- **R-05 (MEDIUM) - `docs/backlog.md`, `README.md`, and `docs/design-document.md` contain self-contradictions and stale dependency/capability claims:** [docs/backlog.md](docs/backlog.md) still states `TRIAGE-16 remaining` (line 1058) and `active cycle is PB-PIN` (line 128) despite v50 completing all 16 triage items, and PBR-09 (lines 883-885) misattributes `glob`/`minimatch` to `@cucumber/cucumber@^10.9.0` (actual: `^12.9.0`) with stale GHSAs.

## Navigation Guide

- **Hiring managers and technical leads:** Start with [Executive Summary](01_EXECUTIVE_SUMMARY.md) and [Project Review](03_PROJECT_REVIEWS/PROJECT_001_parabank_bank_automation.md) for overall engineering maturity, portfolio strengths, and architectural trade-offs.
- **Engineers planning the next maintenance cycle:** Go directly to [Risks and Issues](02_RISKS_AND_ISSUES.md) and [Recommendations](05_RECOMMENDATIONS.md), then consult [Migration Plans](07_MIGRATION_PLANS.md) for sequencing.
- **Security and compliance reviewers:** See [Risks and Issues](02_RISKS_AND_ISSUES.md) (R-01, R-03, R-04, R-06) and [Annex: Dependency, Security, Licence and Metrics](ANNEX/DEPENDENCY_SECURITY_LICENCE_AND_METRICS.md).

---

[Next: Executive Summary ->](01_EXECUTIVE_SUMMARY.md)
