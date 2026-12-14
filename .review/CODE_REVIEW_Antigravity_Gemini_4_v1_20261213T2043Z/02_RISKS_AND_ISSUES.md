# Risks and Issues

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2043Z.md) | [Next: Project Review ->](03_PROJECT_REVIEWS/PROJECT_001_parabank_bank_automation.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T20:43Z
**Baseline Commit:** `49f03aedabac3a9b9d4e317a9ea3c06ea70520e9` (`main`)

Findings are ordered from highest to lowest priority using the project's backlog scoring model (`Security Impact [0-10] + Breakage Probability [0-10] + Maintenance Burden [0-10]`: HIGH 20-30, MEDIUM 10-19, LOW 0-9). Zero HIGH-severity defects were identified at `49f03ae`.

---

## Summary Table

| ID | Severity | Score | Title | Backlog Alignment |
|---|---|---:|---|---|
| R-01 | MEDIUM | 14 | Workflow-level `cancel-in-progress: true` in `ci.yml` can cancel `deploy-pages` mid-flight on `main` | **Contradicts** `docs/backlog.md` PB-EVID-01 (lines 682-684) and v49 |
| R-02 | MEDIUM | 13 | Tag lint silently passes when `features/ui` is missing or unreadable; script-level bad-input tests missing | Recorded as unscheduled LOW Potential Next Steps 5-7 (`docs/backlog.md` lines 1096-1118) |
| R-03 | MEDIUM | 12 | `test-style-03` overdraft oracle checks delta instead of negative balance, and logs unmasked API login URL | **Contradicts** `docs/backlog.md` line 782 and `test-style-03/README.md` parity claim |
| R-04 | MEDIUM | 11 | Perf HTML omits quote escaping / URL scheme checks; `promote-perf-snapshot.mjs` skips SHA/status validation; k6 image outside pin registry | Not recorded in `docs/backlog.md` |
| R-05 | MEDIUM | 11 | `docs/backlog.md`, `README.md`, `docs/design-document.md`, and `docs/qa-strategy.md` contain internal contradictions and stale claims | **Directly contradicts** multiple sections of `docs/backlog.md` |
| R-06 | LOW | 6 | Two moderate transitive vulnerabilities (`glob`, `minimatch`); `glob@13.0.7` clears one advisory in-range | **Contradicts** `docs/backlog.md` PBR-09 (lines 883-885) version/GHSA details |
| R-07 | LOW | 6 | `scripts/smoke-safety.mjs` executes `res.json()` outside `withRequestDeadline` | Diverges from `docs/design-document.md` NFR-6 (lines 203-205, 345-346) |
| R-08 | LOW | 5 | Shared Cucumber hooks instantiate unused API state during UI runs; minor UI Screenplay and style-suite isolation rough edges | Not recorded in `docs/backlog.md` |
| R-09 | LOW | 4 | Minor guard-consistency, validator caching, and test-hygiene items | Not recorded in `docs/backlog.md` |

---

## Detailed Findings

### R-01 (MEDIUM - Score: 14) - Top-level `ci.yml` `cancel-in-progress: true` overrides `deploy-pages` mid-deployment protection on `main`

- **Score Breakdown:** Security Impact (2) + Breakage Probability (7) + Maintenance Burden (5) = **14 points**
- **Risk Description/Explanation:** TRIAGE-15 added a top-level workflow concurrency group to `ci.yml` with unconditional `cancel-in-progress: true`. In GitHub Actions, workflow-level `cancel-in-progress: true` cancels an entire in-progress workflow run whenever a newer run enters the same group (`ci-refs/heads/main`) -- even when a downstream job (`deploy-pages`) declares its own `concurrency: { group: pages, cancel-in-progress: false }`. Worse, `ci-workflow-integrity.ts` and `ci-workflow-integrity.test.ts` currently require unconditional `cancel-in-progress: true` and fail if it is changed.
- **Evidence Outline:**
  - [ci.yml](.github/workflows/ci.yml) (lines 14-16) and (lines 163-165):
```yaml
# .github/workflows/ci.yml (lines 14-16)
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

# .github/workflows/ci.yml (lines 163-165)
    concurrency:
      group: pages
      cancel-in-progress: false
```
  - [ci-workflow-integrity.ts](src/quality/ci-workflow-integrity.ts) (lines 122-130) asserts `/cancel-in-progress:\s*true/` globally without anchoring to the top-level block.
  - [ci-workflow-integrity.test.ts](tests/unit/ci-workflow-integrity.test.ts) (lines 15-19, 57-69) locks in unconditional `cancel-in-progress: true`.
  - **Contradiction with `docs/backlog.md`:** [backlog.md](docs/backlog.md) (lines 682-684, PB-EVID-01) specifies *"a concurrency policy that does not cancel a valid deployment midway"*, and [backlog.md](docs/backlog.md) (line 19, v49) describes TRIAGE-15 as cancelling superseded PR runs, whereas the actual YAML cancels `main` pushes and Pages deployments too.
- **Impact Analysis:** If two PRs merge to `main` within the ~3.5-minute CI window (or a push occurs while `deploy-pages` is running), GitHub Actions cancels the first `main` workflow run mid-flight, potentially aborting `deploy-pages` and leaving the `github-pages` deployment queue or run history in an aborted state.
- **Refactor Recommendation and Strategy:**
  - Replace line 16 of [ci.yml](.github/workflows/ci.yml) with `cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}` (or `${{ github.event_name == 'pull_request' }}`). Superseded PR runs still cancel immediately, while `main` verification and `deploy-pages` runs queue cleanly without mid-deployment cancellation.
  - Update [ci-workflow-integrity.ts](src/quality/ci-workflow-integrity.ts) (lines 121-130) and [ci-workflow-integrity.test.ts](tests/unit/ci-workflow-integrity.test.ts) to parse/anchor the top-level concurrency block and assert branch-conditional cancellation (`github.ref != 'refs/heads/main'` or `github.event_name == 'pull_request'`), while preserving `cancel-in-progress: false` inside `deploy-pages`.

---

### R-02 (MEDIUM - Score: 13) - Tag lint silently passes when `features/ui` is missing or unreadable, and CLI verdict scripts lack empty/malformed-input tests

- **Score Breakdown:** Security Impact (1) + Breakage Probability (6) + Maintenance Burden (6) = **13 points**
- **Risk Description/Explanation:** `npm run lint:tags` runs in the fast `static` CI job and in `npm run verify` to guarantee the design doc Section 5.9 invariant (2 API + 1 UI `@smoke` scenarios, disjoint from `@mutates`). However, `scripts/check-tags.ts` catches and ignores directory-read errors, and `evaluateTagPolicy` contains a legacy PB-P2 bypass that skips the `features/ui` smoke-count check whenever zero UI documents are loaded. In addition, the project's verdict CLI scripts (`check-report.ts`, `check-style-03-report.ts`, `check-pages-report.ts`, `prepare-pages-report.ts`, `smoke-safety.mjs`, `run-unit-tests.mjs`) lack script-level tests proving non-zero exits on missing, empty, or malformed inputs, and `reproducibility-gaps.test.ts` tests a hand-copied TypeScript replica of `build-sut.ps1`'s compose-tag check rather than executing the PowerShell script.
- **Evidence Outline:**
  - [check-tags.ts](scripts/check-tags.ts) (lines 9-15):
```typescript
// scripts/check-tags.ts (lines 9-15)
function* featureFiles(dir: string): Generator<string> {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
```
  - [cucumber-tags.ts](src/quality/cucumber-tags.ts) (lines 71-75):
```typescript
// src/quality/cucumber-tags.ts (lines 71-75)
  for (const [lane, expected] of Object.entries(expectedSmokeCounts)) {
    const actual = smokeByLane[lane] ?? 0;
    const laneExists = documents.some((document) => document.lane === lane);
    if (!laneExists && lane === 'features/ui') continue;
```
  - [reproducibility-gaps.test.ts](tests/unit/reproducibility-gaps.test.ts) (lines 96-111): tests inline `function validateComposeTag(...)` rather than running [build-sut.ps1](scripts/build-sut.ps1).
  - **Backlog Alignment:** [backlog.md](docs/backlog.md) (lines 16-17, 1096-1125) records these as unscheduled LOW candidates (Potential Next Steps 5, 6, and 7) from the P-15 verdict-script survey. This review elevates the missing-UI-lane bypass to MEDIUM because it is an active defect inside a required static CI gate, not merely a missing unit test.
- **Impact Analysis:** If `features/ui/` is accidentally deleted, renamed, or emptied, the fast `static` CI job (`npm run lint:tags`) exits 0 (`Tag lint OK`) with zero UI smoke scenarios. CI then spends ~2-3 minutes building ParaBank before `check:report` catches the missing UI scenarios downstream. Similarly, regressions in CLI argument parsing, exit-code wiring, or empty-directory handling across report/evidence scripts could pass `npm run test:unit` undetected.
- **Refactor Recommendation and Strategy:**
  - Remove line 74 (`if (!laneExists && lane === 'features/ui') continue;`) from [cucumber-tags.ts](src/quality/cucumber-tags.ts) and remove the silent `catch { return; }` in [check-tags.ts](scripts/check-tags.ts) (lines 11-15) so an unreadable or empty lane directory fails fast with exit code 1.
  - Add a unit test in [cucumber-tags.test.ts](tests/unit/cucumber-tags.test.ts) passing zero `features/ui` documents and asserting failure.
  - Add lightweight subprocess negative tests (similar to `tests/unit/promote-perf-snapshot.test.ts:122-145`) for `check-report.ts`, `check-style-03-report.ts`, `check-pages-report.ts`, `prepare-pages-report.ts`, `run-unit-tests.mjs`, and `build-sut.ps1` (mismatched `-UpstreamCommit` parameter fails before any Docker/network call).

---

### R-03 (MEDIUM - Score: 12) - `test-style-03` overdraft oracle checks balance delta instead of negative balance, and logs unmasked API login credentials

- **Score Breakdown:** Security Impact (4) + Breakage Probability (5) + Maintenance Burden (3) = **12 points**
- **Risk Description/Explanation:** Three defects reduce parity and credential hygiene in `test-style-03/` compared with `test-style-02/` and the main UI lane:
  1. The overdraft test asserts `TheBalanceChangeOf('checking') < 0` (the signed change `now - before`), NOT `TheBalanceOf(idOf('checking')) < 0` (the resulting balance). Any ordinary debit (for example, $1 from a $500 balance leaving $499) satisfies `delta < 0`, so the assertion does not prove the account became overdrawn.
  2. `DiscoverTheStandardCustomer` sends `GetRequest.to(\`${BANK}/login/${encodeURIComponent(username)}/${encodeURIComponent(password)}\`)` without Serenity `Masked.valueOf(...)`, embedding the raw password in Serenity BDD JSON/HTML step descriptions uploaded as the public `test-style-03-report` CI artefact (whereas `test-style-03` UI login at [tasks.ts](test-style-03/tests/screenplay/ui/tasks.ts) (line 17) explicitly masks the password).
  3. The transaction-history test issues five identical `GET /accounts/{id}/transactions` HTTP requests in a row across lines 176-180 because each `TheOnlyNewLedgerEntryOf(...)` question re-fetches over the network instead of storing the fetched entry once.
- **Evidence Outline:**
  - [fund-transfer-api.spec.ts](test-style-03/tests/fund-transfer-api.spec.ts) (lines 152-162) vs [fund-transfer-api.spec.ts](test-style-02/tests/fund-transfer-api.spec.ts) (line 133):
```typescript
// test-style-03/tests/fund-transfer-api.spec.ts (lines 158-161)
TransferViaTheApi({ fromAccountId: idOf('checking'), toAccountId: idOf('savings'), amount: AnOverdraftAmount() }),
Ensure.that(LastResponse.status(), equals(200)),
Ensure.that(TheBalanceChangeOf('checking'), isLessThan(0)) // BUG: checks delta, not resulting balance!
```
  - [questions.ts](test-style-03/tests/screenplay/api/questions.ts) (lines 46-51) confirms `TheBalanceChangeOf` returns `cents(now) - cents(before)`.
  - [tasks.ts](test-style-03/tests/screenplay/api/tasks.ts) (line 21):
```typescript
// test-style-03/tests/screenplay/api/tasks.ts (line 21)
Send.a(GetRequest.to(`${BANK}/login/${encodeURIComponent(username)}/${encodeURIComponent(password)}`).using({ headers: JSON_HEADERS })),
```
  - [ci.yml](.github/workflows/ci.yml) (lines 117-125) uploads `test-style-03/target/site/serenity` as the `test-style-03-report` CI artefact (outside `assertPublicArtifactSafe`, which scans only `target/pages/`).
  - **Contradiction with `docs/backlog.md`:** [backlog.md](docs/backlog.md) (line 782) and [README.md](test-style-03/README.md) (lines 3-4) claim style-03 implements *"style-02's titles, structure and assert-as-observed expectations"*, but the overdraft oracle is materially weaker than style-02's.
- **Impact Analysis:** A regression where ParaBank caps a transfer at $0.00 (preventing negative balance while still debiting funds) would fail `test-style-02` but pass `test-style-03` falsely. Separately, running `test-style-03` with a custom `PARABANK_PASSWORD` against another environment writes the plaintext credential into Serenity JSON/HTML artefacts.
- **Refactor Recommendation and Strategy:**
  - Change [fund-transfer-api.spec.ts](test-style-03/tests/fund-transfer-api.spec.ts) (line 160) to `Ensure.that(TheBalanceOf(idOf('checking')), isLessThan(0))` (importing `TheBalanceOf`), restoring strict parity with `test-style-02:133`.
  - Mask the password segment in [tasks.ts](test-style-03/tests/screenplay/api/tasks.ts) (line 21) using Serenity `q` + `Masked.valueOf(encodeURIComponent(password))` (or a named `Interaction.where` that omits the credential from its description).
  - Note the single new ledger entry once into `theNotes()` in `test-style-03/tests/fund-transfer-api.spec.ts` (lines 176-180) before asserting its four properties, reducing 5 HTTP GETs to 1.

---

### R-04 (MEDIUM - Score: 11) - Performance evidence HTML omits quote/scheme sanitisation, `promote-perf-snapshot.mjs` skips provenance format/status validation, and k6 image is outside the pin registry

- **Score Breakdown:** Security Impact (4) + Breakage Probability (3) + Maintenance Burden (4) = **11 points**
- **Risk Description/Explanation:** Three defence-in-depth gaps exist in the nightly k6 performance pipeline whose output is promoted to `perf/report/` under `permissions: contents: write` and subsequently copied verbatim into `target/pages/perf/` for public GitHub Pages hosting:
  1. `perf/src/parabank-load.ts` escapes `&`, `<`, and `>` in `esc()` but omits `"` and `'`, then interpolates `RUN_URL` directly into `<a href="${esc(RUN_URL)}">` without restricting the URL scheme to `https://`. Meanwhile, `assertLocalReferences` in `pages-evidence.ts` explicitly skips `javascript:` URLs (`line 329`).
  2. `scripts/promote-perf-snapshot.mjs` (used by the write-token `publish` job in `.github/workflows/perf.yml:104`) only checks that `provenance.generatedAt` and `provenance.sourceRef` are non-empty strings. Unlike `src/quality/perf-evidence.ts` (lines 21, 56-57) and `src/quality/perf-run-lifecycle.ts` (lines 127-134), it does not validate that `sourceRef` is a valid commit SHA (or equals `GITHUB_SHA`), does not check that `generatedAt` parses as an ISO date, and does not reject a source directory containing `failure-metadata.json` or `run-metadata.json` with `status !== 'success'` (notable because k6 executes `handleSummary()` even on exit-99 threshold breaches).
  3. `grafana/k6@sha256:e7eeddf...` is duplicated in `.github/workflows/perf.yml:29` and `scripts/run-perf.mjs:16` with no readable version tag (`grafana/k6:<ver>@sha256:...`) and is omitted from `config/container-image-pins.psd1`, so `pin-drift.yml` never monitors it.
- **Evidence Outline:**
  - [parabank-load.ts](perf/src/parabank-load.ts) (lines 192-194, 243):
```typescript
// perf/src/parabank-load.ts (lines 192-194)
function esc(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
// line 243:
}${RUN_URL ? ` ... <a href="${esc(RUN_URL)}">workflow run</a>` : ''}.
```
  - [promote-perf-snapshot.mjs](scripts/promote-perf-snapshot.mjs) (lines 39-48): checks only `typeof ... === 'string' && ...trim()`.
  - [pages-evidence.ts](src/quality/pages-evidence.ts) (lines 184-187, 329): copies `perf/report/` verbatim and skips `javascript:` links in `assertLocalReferences`.
  - [perf.yml](.github/workflows/perf.yml) (line 29) and [run-perf.mjs](scripts/run-perf.mjs) (line 16) duplicate `grafana/k6@sha256:e7eeddf1ce2361df6920d925297f487c0ba549c44be242c6a9c22f28d9b08efa` outside [container-image-pins.psd1](config/container-image-pins.psd1).
- **Impact Analysis:** Under current GitHub Actions execution (`GITHUB_SERVER_URL`/`GITHUB_RUN_ID`), `RUN_URL` is trusted and `publish` runs only when `perf-smoke` succeeds, so immediate exploitability is low. However, `promote-perf-snapshot.mjs` is the sole boundary protecting a `contents: write` commit to `main` (and later public Pages deployment); weak validation allows invalid provenance strings or manual misuse on a failed `perf/run-output/` folder to overwrite `perf/report/`. Unmonitored k6 pinning also breaks consistency with DR-PB-10/DR-PB-11.
- **Refactor Recommendation and Strategy:**
  - Update `esc()` in [parabank-load.ts](perf/src/parabank-load.ts) to escape `"` (`&quot;`) and `'` (`&#39;`), matching [pages-evidence.ts](src/quality/pages-evidence.ts) (lines 58-65), and emit the workflow link only when `/^https:\/\/github\.com\//.test(RUN_URL)`.
  - Tighten [promote-perf-snapshot.mjs](scripts/promote-perf-snapshot.mjs) to enforce `/^[0-9a-f]{7,40}$/i` on `sourceRef`, valid `Date.parse(generatedAt)`, optional `--expected-ref` matching `$GITHUB_SHA` in `perf.yml`, absence of `failure-metadata.json`, and `run-metadata.json` `status === 'success'`.
  - Flag `javascript:` URIs in [pages-evidence.ts](src/quality/pages-evidence.ts) (line 329) outside Serenity's own vendor scripts (or specifically inside generated root/perf HTML).
  - Record an explicit `K6Runner` entry (exact tag + digest) in [container-image-pins.psd1](config/container-image-pins.psd1) (or document the deliberate exclusion of k6 in [container-image-pin-policy.md](docs/container-image-pin-policy.md)).

---

### R-05 (MEDIUM - Score: 11) - `docs/backlog.md`, `README.md`, `docs/design-document.md`, and `docs/qa-strategy.md` contain self-contradictions and stale claims

- **Score Breakdown:** Security Impact (0) + Breakage Probability (3) + Maintenance Burden (8) = **11 points**
- **Risk Description/Explanation:** Despite the TRIAGE-05 reconciliation and TRIAGE-09 backlog integrity test, several authoritative documentation sections contradict `docs/backlog.md`'s own top-of-file history (`v50`-`v52`) or empirical repository state.
- **Evidence Outline:**
  1. **Backlog self-contradiction on TRIAGE-16:** [backlog.md](docs/backlog.md) (line 18, v50) marks *"ALL 16 TRIAGE ITEMS COMPLETE!"* (2026-11-10), yet [backlog.md](docs/backlog.md) (line 1058, `## Risk Summary`) still states: *"Active maintenance items (TRIAGE-16 remaining, LOW) are tracked in the root worklist."*
  2. **Backlog self-contradiction on active cycle and open risks:** [backlog.md](docs/backlog.md) (lines 128-134) still states *"The active cycle is **PB-PIN** (container-pin maintenance)... PBR-02, PBR-03 and PBR-06 are resolved, while PBR-01, PBR-04, and PBR-05 remain open on their recorded triggers"*, omitting PBR-07, PBR-08, PBR-09, PB-STYLE-01..03, and TRIAGE-01..16, and conflicting with both the Risk Summary table (lines 1048-1057) and the resting status in [README.md](README.md) (line 21).
  3. **Backlog PBR-09 version and advisory drift:** [backlog.md](docs/backlog.md) (lines 883-885) states `glob`/`minimatch` are *"required by `@cucumber/cucumber@^10.9.0`"* (and line 23 writes *"Cucumber.js 10"*), whereas [package.json](package.json) (line 36) declares `"@cucumber/cucumber": "^12.9.0"`. PBR-09 also cites obsolete GHSAs (`GHSA-52f3-5v77-6656`, `GHSA-f8mg-x85v-4845`) and lists `deepmerge@4.3.1` as a live LOW audit issue, contradicting live `npm audit` (see R-06).
  4. **Backlog structural glitch:** [backlog.md](docs/backlog.md) (lines 1030-1031) contains a doubled horizontal rule (`---\n---`) visually isolating `PBR-08` beneath `Resolved Risks`.
  5. **`README.md` omits delivered lanes and milestones:** [README.md](README.md) (lines 6-7) headlines only PB-P0..P5 and PB-CODEX-01..10, and [README.md](README.md) (lines 172-189) never mentions or links `docs/perf-lane-design.md`, `.github/workflows/perf.yml`, `npm run perf`, or `.github/workflows/pin-drift.yml`.
  6. **`docs/design-document.md` metadata and inventory drift:** Header lists `**Version:** v1.12` / `**Date:** 2026-11-08` ([design-document.md](docs/design-document.md), lines 13-14) while Document History has `v1.13` (2026-11-09, line 575) and omits `v1.8` from the table; Section 1 (line 66) still lists *"performance/load testing"* as out of scope; Section 5.1 (lines 258-264) still lists pre-implementation placeholder identifiers (`CallParaBank`, `AccountOverview.accounts()`, `ApiAccount.balance(id)`).
  7. **`docs/qa-strategy.md` inaccurate threshold claim:** [qa-strategy.md](docs/qa-strategy.md) (line 35) claims the k6 performance smoke *"asserts error rate = 0"*, whereas [parabank-load.ts](perf/src/parabank-load.ts) (line 58) asserts `http_req_failed: ['rate<0.01']` (and `checks rate>0.99`).
  8. **Scope limitation of `backlog-integrity.ts`:** [backlog-integrity.ts](src/quality/backlog-integrity.ts) (lines 21-59) parses only the top-most version line (`v52`), so stale text in the intro and Risk Summary passes all unit tests.
- **Impact Analysis:** Conflicting statements in the project's canonical status file (`docs/backlog.md`) mislead cold-starting agents and reduce reviewer confidence, especially when automated portfolio tools parse `docs/backlog.md` as the single source of truth.
- **Refactor Recommendation and Strategy:**
  - Reconcile [backlog.md](docs/backlog.md) lines 128-134, 874-889 (PBR-09), 1030-1031, and 1058 in a single docs PR.
  - Refresh [README.md](README.md) status banner and Documentation links to cover `docs/perf-lane-design.md`, `perf.yml`, `pin-drift.yml`, and the completed cycles.
  - Align [design-document.md](docs/design-document.md) header (`v1.13`), Section 1 out-of-scope note, and Section 5.1 Screenplay table; fix [qa-strategy.md](docs/qa-strategy.md) (line 35) to state `http_req_failed < 1%`.

---

### R-06 (LOW - Score: 6) - Two moderate transitive vulnerabilities (`glob`, `minimatch`); one advisory patchable in-range

- **Score Breakdown:** Security Impact (2) + Breakage Probability (1) + Maintenance Burden (3) = **6 points**
- **Risk Description/Explanation:** `npm audit --omit=optional` reports 2 moderate vulnerabilities (0 critical, 0 high, 0 low) in the dev/test-runner chain `@cucumber/cucumber@12.9.0 -> glob@13.0.6 -> minimatch@10.2.5`. Empirical `npm audit fix --dry-run` shows `glob` can advance in-range to `13.0.7` (clearing `GHSA-3g3m-2fjr-6pw4`) and `minimatch` to `10.2.6`, while the remaining four moderate advisories affect `glob <=14.0.5` and `minimatch 7.0.0 - 11.0.7` (requiring majors beyond `@cucumber/cucumber@12.9.0`'s `^13.0.0` constraint).
- **Evidence Outline:**
  - Live `npm audit --omit=optional` (exit 1) and `npm audit --audit-level=high --omit=optional` (exit 0) on 2026-12-13 (full details in [Annex](ANNEX/DEPENDENCY_SECURITY_LICENCE_AND_METRICS.md)).
  - [package.json](package.json) (line 36): `"@cucumber/cucumber": "^12.9.0"`; (line 57): `"overrides": { "axios": "1.20.0" }`.
  - [backlog.md](docs/backlog.md) (lines 883-885): PBR-09 misstates `@cucumber/cucumber@^10.9.0`, cites obsolete GHSAs, and still tracks `deepmerge@4.3.1` as an open LOW advisory even though `npm audit` currently reports 0 LOW vulnerabilities.
- **Impact Analysis:** Security exposure is LOW because `glob` and `minimatch` run exclusively in developer/CI test discovery over repository-controlled feature globs, never over untrusted production input. Keeping `glob@13.0.6` leaves one in-range patch (`13.0.7`) unapplied and keeps PBR-09 out of sync with live audit output.
- **Refactor Recommendation and Strategy:**
  - Update PBR-09 in [backlog.md](docs/backlog.md) with the exact current package versions (`@cucumber/cucumber@12.9.0`, `glob@13.0.6`, `minimatch@10.2.5`) and live GHSAs (`GHSA-3g3m-2fjr-6pw4`, `GHSA-qxr8-q827-836c`, `GHSA-c6wh-w8c3-cv3g`, `GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`).
  - Optionally apply a small lockfile-only refresh (`glob` 13.0.7, `minimatch` 10.2.6) to clear `GHSA-3g3m-2fjr-6pw4`, and re-evaluate `glob`/`minimatch` majors when a newer `@cucumber/cucumber` release supports `glob@15+` / `minimatch@12+`.

---

### R-07 (LOW - Score: 6) - `scripts/smoke-safety.mjs` consumes `res.json()` outside `withRequestDeadline`

- **Score Breakdown:** Security Impact (0) + Breakage Probability (3) + Maintenance Burden (3) = **6 points**
- **Risk Description/Explanation:** TRIAGE-16 added `withRequestDeadline` to `scripts/smoke-safety.mjs`, but `readJson()` awaits `res.json()` *after* `withRequestDeadline` has returned and cleared its timeout timer in `finally`. By contrast, `src/api/client.ts` (lines 61-72) and `src/api/spec-conformance.ts` (lines 50-61) consume response bodies inside the callback, as required by NFR-6 in `docs/design-document.md` (lines 203-205, 345-346). Additionally, `snapshot()` does not assert `accounts.length > 0`, so an empty account list would compare `[]` to `[]`.
- **Evidence Outline:**
  - [smoke-safety.mjs](scripts/smoke-safety.mjs) (lines 30-38):
```javascript
// scripts/smoke-safety.mjs (lines 30-38)
async function readJson(path, what) {
  const res = await withRequestDeadline(
    { headers: { Accept: 'application/json' } },
    { operation: `smoke-safety ${what}`, safePath: path },
    (signal) => fetch(`${SERVICES}${path}`, { headers: { Accept: 'application/json' }, signal })
  );
  if (res.status !== 200) throw new Error(`${what} snapshot -> HTTP ${res.status}`);
  return await res.json();
}
```
  - [smoke-safety.mjs](scripts/smoke-safety.mjs) (lines 53-58): running `check:smoke-safety` standalone also writes UI smoke Serenity JSON into `target/site/serenity/` (benign inside `npm run verify` only because `pretest:ui` deletes that directory immediately before `test:ui`).
- **Impact Analysis:** A stalled HTTP body stream during snapshot capture will not abort after 10 seconds, potentially hanging until the 30-minute CI job timeout. An empty snapshot response could mask an unseeded state before the UI smoke check fails.
- **Refactor Recommendation and Strategy:**
  - Move the HTTP 200 check and `await res.json()` inside the `withRequestDeadline` callback in [smoke-safety.mjs](scripts/smoke-safety.mjs) (lines 31-37).
  - Assert `Array.isArray(accounts) && accounts.length > 0` in `snapshot()` (line 42).

---

### R-08 (LOW - Score: 5) - Shared Cucumber hooks instantiate unused API state during UI runs; minor UI Screenplay and style-suite isolation rough edges

- **Score Breakdown:** Security Impact (0) + Breakage Probability (2) + Maintenance Burden (3) = **5 points**
- **Risk Description/Explanation:** Several small coupling and dead-state rough edges remain across the UI lane and additional test styles:
  1. [hooks.ts](features/support/hooks.ts) is required by both `api` and `ui` profiles ([cucumber.js](cucumber.js), lines 9, 17). During `--profile ui`, `BeforeAll` still fetches `openapi.json` and compiles AJV (`line 21`), and `Before` still instantiates the retired hand-rolled `this.actor = new Actor('Tess')` (`lines 30-33`), even though Lane A uses neither `PBWorld.spec` nor `this.actor`.
  2. `billAmount` is declared in [notes.ts](src/screenplay/ui/notes.ts) (line 23) and stored in [ui.steps.ts](features/ui/steps/ui.steps.ts) (line 200), but never read anywhere.
  3. [ui.steps.ts](features/ui/steps/ui.steps.ts) (lines 148-154) fetches `GET /accounts/{newAccountId}` three separate times in one step, and line 136 casts `type as 'CHECKING' | 'SAVINGS'` without runtime validation.
  4. [tasks.ts](src/screenplay/ui/tasks.ts) (lines 84-87) waits for `TransferPage.fromOption(fromAccountId)` but not for `toAccountId` in `#toAccountId` (unlike `test-style-02/tests/pages/transfer.page.ts:36-37` and `test-style-03/tests/screenplay/ui/tasks.ts:42-43`, which wait for both).
  5. [questions.ts](src/screenplay/ui/questions.ts) (lines 33, 46, 54, 62, 75) interpolates `accountId: Answerable<number>` via plain JS template strings instead of Serenity `d\`...\``; safe today only because all current call sites pass plain numbers.
  6. In [fund-transfer-api.spec.ts](test-style-02/tests/fund-transfer-api.spec.ts) (lines 123-134) and [fund-transfer-api.spec.ts](test-style-03/tests/fund-transfer-api.spec.ts) (lines 152-162), the overdraft test drains one of John's CHECKING accounts without re-seeding afterwards; subsequent tests (`Transaction history validation` and `fund-transfer-fe.spec.ts`) rely on John holding additional seeded CHECKING accounts with balance >= $100, and both suites leave the local container mutated on exit.
- **Evidence Outline:** See exact file paths and line numbers listed above.
- **Impact Analysis:** No active failure against the pinned SUT, but unnecessary network coupling (`openapi.json` outage fails UI-only runs), minor dead code, redundant REST calls, and implicit multi-account state dependence in style-02/style-03.
- **Refactor Recommendation and Strategy:**
  - Split `SpecConformance.fromLiveSpec` and `this.actor` creation into `features/api/support/api.hooks.ts` (loaded only by the `api` profile in `cucumber.js`), keeping shared timeout and reset hooks in `features/support/hooks.ts`.
  - Remove dead `billAmount` note, wait for both `fromOption` and `toOption` in `TransferFundsUI`, and use Serenity `d\`...\`` formatting in `src/screenplay/ui/questions.ts`.
  - Add a loopback-only `globalTeardown` reset (or move the overdraft case last) in `test-style-02` and `test-style-03`.

---

### R-09 (LOW - Score: 4) - Minor guard-consistency, validator-caching, and code-hygiene items

- **Score Breakdown:** Security Impact (0) + Breakage Probability (1) + Maintenance Burden (3) = **4 points**
- **Risk Description/Explanation:** Small maintainability inconsistencies observed during full-tree inspection:
  - [gate.ps1](scripts/gate.ps1) (lines 28-32), [playwright.config.ts](test-style-02/playwright.config.ts) (line 20), and [playwright.config.ts](test-style-03/playwright.config.ts) (line 26) check loopback hostnames without also validating the `http:`/`https:` scheme (unlike [target-guard.ts](src/quality/target-guard.ts) (line 21)).
  - [ci-workflow-integrity.ts](src/quality/ci-workflow-integrity.ts) (line 26) defines an unused `USES_REGEX` constant, and job-slicing regexes (lines 138, 176) assume fixed job ordering (`static` -> `sut-boot-gate` -> `deploy-pages`).
  - [spec-conformance.ts](src/api/spec-conformance.ts) (lines 252-255) calls `this.ajv.getSchema(pointer) ?? this.ajv.compile({ $ref: pointer })`; because `{ $ref: pointer }` carries no `$id`, repeated calls for the same pointer recompile instead of hitting cache.
  - [promote-perf-snapshot.test.ts](tests/unit/promote-perf-snapshot.test.ts) (line 14) uses `require('node:fs')` inside an ESM/TS test that already imports from `'node:fs'` on line 3.
  - [package.json](package.json) (line 45) declares `"@serenity-js/serenity-bdd": "^3.43.2"` while all other `@serenity-js/*` packages declare `3.44.1` (lockfile resolves `3.44.1`); [report.mjs](scripts/report.mjs) (line 4) still refers to `scripts/check-report.mjs` (now `.ts`).
  - [backlog-integrity.ts](src/quality/backlog-integrity.ts) (lines 164, 193) silently skips its live Git check on shallow clones (`--depth 1`, including GitHub Actions `static` job) or drives requiring Git `safe.directory` configuration.
- **Evidence Outline:** See exact file paths and line numbers listed above.
- **Impact Analysis:** Negligible operational impact; small cleanups improve readability and resilience against future refactors.
- **Refactor Recommendation and Strategy:** Batch these low-risk hygiene cleanups into any scheduled maintenance PR (aligned `^3.44.1`, remove `USES_REGEX`, top-level `mkdirSync` import, `Map<string, ValidateFunction>` cache in `SpecConformance`, fix comment in `report.mjs`, add `http`/`https` check in `gate.ps1` and style configs).

---

## Assessment of Deferred, Quarantined, and Planned-but-Unimplemented Coverage

Cross-checking [docs/backlog.md](docs/backlog.md), [docs/design-document.md](docs/design-document.md), and the live feature/spec trees:

- **Zero quarantined or skipped scenarios in the main lanes:** Dry-runs confirm 14/14 API scenarios (`features/api/`) and 8/8 UI scenarios (`features/ui/`) are active and bound, with zero `@skip`, `@wip`, or `@quarantine` tags.
- **One conditional runtime skip in additional styles (intentional, documented):** Both `test-style-02` and `test-style-03` run 12/12 tests locally and conditionally skip only the overdraft test (`test.skip(!IS_LOCAL_TARGET, 'live-skip: ...')`) when explicitly aimed at the public live demo (DR-PB-13).
- **Recorded upstream SUT allowances (active, asserted, not silently skipped):** PBR-01 (`Transaction.date` epoch-ms), PBR-04 (unquoted JSON strings on `deposit`/`withdraw`/`transfer`), and PBR-05 (`LoanResponse.responseDate` epoch-ms) are narrow, named allowances in [operation-contracts.ts](src/api/operation-contracts.ts) and remain properly trigger-gated on a future upstream SUT bump (DR-PB-02).
- **Explicitly unscheduled Potential Next Steps in [backlog.md](docs/backlog.md) (lines 1080-1125):**
  1. CI Maven dependency caching (MEDIUM, unscheduled) - confirmed absent from `ci.yml`/`perf.yml`; build uses Docker volume `parabank-m2` locally only.
  2. Compose healthcheck for `parabank` (MEDIUM, unscheduled) - confirmed absent from `docker-compose.yml`; readiness is polled by `gate.ps1` and `seedDatabase`.
  3. Positions/stock-trading module coverage (LOW, out of scope in design doc Section 1) - confirmed absent.
  4. `LoanProcessor` SOAP service beyond A5 UI journey (LOW, out of scope) - confirmed absent; SOAP lane covers `ParaBank` `getAccount` parity and unqualified-parameter fault only.
  5. Tag lint missing-UI-lane bypass (LOW in backlog; elevated to R-02 MEDIUM here) - confirmed present at `src/quality/cucumber-tags.ts:74`.
  6. Missing script-level bad-input tests for report/evidence/smoke-safety gates (LOW, unscheduled) - confirmed absent; included in R-02.
  7. Missing real-script bad-input tests for `run-unit-tests.mjs`, `build-sut.ps1`, and `backlog-integrity.ts` (LOW, unscheduled) - confirmed absent; `reproducibility-gaps.test.ts` tests an inline copy of `build-sut.ps1`'s compose-tag check.

---

[<- Previous: Executive Summary](01_EXECUTIVE_SUMMARY.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2043Z.md) | [Next: Project Review ->](03_PROJECT_REVIEWS/PROJECT_001_parabank_bank_automation.md)
