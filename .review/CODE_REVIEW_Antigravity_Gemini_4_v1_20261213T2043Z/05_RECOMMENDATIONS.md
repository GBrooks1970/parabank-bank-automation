# Recommendations

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2043Z.md) | [Next: Architecture Assessment ->](06_ARCHITECTURE_ASSESSMENT.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T20:43Z
**Baseline Commit:** `49f03aedabac3a9b9d4e317a9ea3c06ea70520e9` (`main`)

---

## Recommended Refactors

- **Scope `ci.yml` top-level concurrency cancellation to non-`main` refs (R-01):** Change [.github/workflows/ci.yml](.github/workflows/ci.yml) (line 16) from `cancel-in-progress: true` to `cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}` so superseded pull-request runs cancel immediately while `main` verification and `deploy-pages` jobs never abort mid-deployment. Update [ci-workflow-integrity.ts](src/quality/ci-workflow-integrity.ts) and [ci-workflow-integrity.test.ts](tests/unit/ci-workflow-integrity.test.ts) to enforce top-level anchored branch-conditional cancellation and remove dead `USES_REGEX` (line 26).
- **Remove the legacy `features/ui` bypass in tag lint and add script-level negative controls (R-02):** Remove `if (!laneExists && lane === 'features/ui') continue;` from [cucumber-tags.ts](src/quality/cucumber-tags.ts) (line 74) and stop swallowing directory-read errors in [check-tags.ts](scripts/check-tags.ts) (lines 11-15). Add subprocess bad-input tests proving non-zero exits on empty/missing/malformed inputs across `check-tags.ts`, `check-report.ts`, `check-style-03-report.ts`, `check-pages-report.ts`, `prepare-pages-report.ts`, `run-unit-tests.mjs`, and real `build-sut.ps1` invocation.
- **Restore `test-style-03` overdraft parity and mask API login credentials (R-03):** Replace `TheBalanceChangeOf('checking')` with `TheBalanceOf(idOf('checking'))` at [fund-transfer-api.spec.ts](test-style-03/tests/fund-transfer-api.spec.ts) (line 160), wrap the password path segment in [tasks.ts](test-style-03/tests/screenplay/api/tasks.ts) (line 21) with Serenity `Masked.valueOf(...)`, and store the fetched ledger entry once so lines 176-180 make 1 HTTP GET instead of 5.
- **Harden perf HTML escaping and write-token snapshot promotion (R-04):** Escape `"` and `'` in `esc()` and require `^https://github\.com/` for `RUN_URL` in [parabank-load.ts](perf/src/parabank-load.ts) (lines 192-194, 243); enforce hex-SHA `sourceRef` (plus optional `--expected-ref $GITHUB_SHA`), parseable ISO `generatedAt`, absence of `failure-metadata.json`, and `run-metadata.json` `status === 'success'` in [promote-perf-snapshot.mjs](scripts/promote-perf-snapshot.mjs) (lines 39-48).
- **Isolate API-only Cucumber setup and move `smoke-safety.mjs` `res.json()` inside `withRequestDeadline` (R-07, R-08):** Move `SpecConformance.fromLiveSpec` and `this.actor` instantiation out of shared [hooks.ts](features/support/hooks.ts) into an API-profile-only support hook; move `res.json()` inside the deadline callback in [smoke-safety.mjs](scripts/smoke-safety.mjs) (lines 31-37) and assert non-empty `accounts`; remove dead `billAmount` note ([notes.ts](src/screenplay/ui/notes.ts), line 23); wait for `toOption` in `TransferFundsUI` ([tasks.ts](src/screenplay/ui/tasks.ts), lines 84-87).

## Next Steps

- **Step 1 - Triage R-01 through R-05 with the owner:** Decide which items stay parked (project is currently resting with 0 open authorised items in `docs/backlog.md`) versus which warrant a focused maintenance pass, following `README.md` Development Workflow (saved implementation plan -> owner approval -> PR).
- **Step 2 - Reconcile `docs/backlog.md` and operational docs (R-05, R-06):** In a clean docs/reconciliation PR, clear the stale `TRIAGE-16 remaining` (line 1058) and `active cycle is PB-PIN` (line 128) statements, remove the duplicate `---` divider (line 1031), update PBR-09 with accurate `@cucumber/cucumber@^12.9.0` and live moderate GHSAs, refresh `README.md` with `docs/perf-lane-design.md` / `perf.yml` / `pin-drift.yml`, align `docs/design-document.md` header (`v1.13`), and fix `docs/qa-strategy.md:35` (`< 1%` error rate).
- **Step 3 - Apply high-value guard fixes (R-01, R-02, R-03, R-04, R-07):** Land the small, high-leverage fixes to `ci.yml` concurrency, `check-tags.ts`/`cucumber-tags.ts`, `test-style-03` overdraft/masking, perf HTML/promotion guards, and `smoke-safety.mjs` body deadline in one or two focused PRs with full unit tests and green CI.
- **Step 4 - Evaluate optional lockfile refresh (`glob@13.0.7` / `minimatch@10.2.6`, R-06):** Decide whether to take the in-range `npm audit fix` lock update now (clearing `GHSA-3g3m-2fjr-6pw4` while 2 moderate advisories remain until `@cucumber/cucumber` supports `glob@15+`) or record the exact residual ranges in PBR-09 without touching `package-lock.json`.

## Future Project Ideas

- **Unify `grafana/k6` under `config/container-image-pins.psd1` and `pin-drift.yml` (R-04):** Add a `K6Runner` entry with an exact readable tag (`grafana/k6:<version>`) and multi-platform digest so `pin-drift.yml` monitors all three container images uniformly and `scripts/run-perf.mjs` / `perf.yml` consume one single source.
- **CI Maven dependency caching (Backlog Potential Next Step 1):** Persist `~/.m2` across `ci.yml` and `perf.yml` via SHA-pinned `actions/cache` keyed on the pinned `UpstreamCommit` SHA (or pre-bake the pinned `parabank:d1bf006` image to GHCR as in `magento-checkout-automation`) to shave ~1 minute off every SUT build.
- **Optional `docker-compose.yml` healthcheck (Backlog Potential Next Step 2):** Verify whether the pinned `tomcat:10.1.57-jre21-temurin-noble` image includes `curl` or use a lightweight Java/shell TCP probe so future multi-service orchestration can depend on `service_healthy` while retaining `gate.ps1` for deterministic seeding.
- **Extend `assertPublicArtifactSafe` to diagnostic CI artefacts:** Run a lightweight safety check against `test-style-03/target/site/serenity` prior to `actions/upload-artifact` in `ci.yml` so no future Screenplay change can accidentally publish unmasked credentials in public GitHub Actions artefacts.

## Recorded Questions for the Owner (Unattended Review)

Because this review ran unattended, the following owner decisions are recorded here without blocking review completion:

- **Q-01 (Scope of maintenance while resting):** The repository is currently marked `resting` in `portfolio-prompts/registry.yml` and `README.md` (line 21), with zero open authorised backlog items. Should R-01 (`ci.yml` `main` concurrency), R-02 (missing-UI-lane tag-lint bypass + Potential Next Steps 5-7), R-03 (`test-style-03` overdraft oracle + masked API login), R-04 (perf HTML/promotion hardening), and R-05 (backlog/README/design-doc reconciliation) be promoted into a short maintenance cycle, or recorded as deferred candidates while keeping the repository resting?
- **Q-02 (Container pin scope for `grafana/k6`):** Should `grafana/k6` be moved into `config/container-image-pins.psd1` with an explicit version tag so `pin-drift.yml` monitors it alongside `MavenBuilder` and `ParaBankRuntime`, or should `docs/container-image-pin-policy.md` explicitly document its exclusion?
- **Q-03 (In-range `glob@13.0.7` / `minimatch@10.2.6` lock refresh):** Given that `npm audit fix` clears `GHSA-3g3m-2fjr-6pw4` in-range while leaving the remaining `glob <=14.0.5` / `minimatch 7.0.0 - 11.0.7` moderate advisories pending an upstream `@cucumber/cucumber` major, do you prefer to apply the partial lock refresh now or wait and simply update PBR-09's version/GHSA record?

---

[<- Previous: Cross-Project Analysis](04_CROSS_PROJECT_ANALYSIS.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2043Z.md) | [Next: Architecture Assessment ->](06_ARCHITECTURE_ASSESSMENT.md)
