# Walkthrough — Potential Next Step 5 (Risk PBR-10): the tag lint fails when a lane has no feature files

## Executive Summary

`npm run lint:tags` passed when `features/ui` was deleted, renamed or emptied, so the UI smoke
scenario fixed by design doc §5.9 could disappear unnoticed. The cause was a skip added in PB-P2,
before the UI lane existed, which outlived PB-P3. `evaluateTagPolicy` now fails once for each
expected lane with no feature files.

  - **Unit tests:** 116/116. The two new lane tests failed against the old logic.
  - **Probes:** all six behave as planned against the real script.
  - **Lint on the real tree:** still passes.
  - **Approval:** the owner approved plan v1, with D1 to D5 as recommended, on 2026-12-15.

## 1. Changes Implemented

**The policy**
- [`src/quality/cucumber-tags.ts`](../../src/quality/cucumber-tags.ts): `evaluateTagPolicy` no longer
  skips `features/ui` when it has no documents. Any expected lane with no documents gives
  `<lane>: no .feature files found — the lane folder is missing, renamed, empty or unreadable; design doc §5.9 expects <n> @smoke scenario(s) here`,
  in place of the count message.

**Tests**
- [`tests/unit/cucumber-tags.test.ts`](../../tests/unit/cucumber-tags.test.ts): 3 new tests:
  - the UI lane missing;
  - both lanes missing;
  - a control: UI files without `@smoke` still give the count message.

**Unchanged:**
- [`scripts/check-tags.ts`](../../scripts/check-tags.ts), the smoke counts, the feature files and CI.

**Docs:**
- [backlog](../backlog.md) v53: Risk PBR-10 is recorded and resolved, and Potential Next Step 5 is
  marked delivered;
- [QA strategy](../qa-strategy.md): the unit-test count is now 116;
- the [plan](../implementation-plans/2026-12-15_pb-ns5-tag-lint-missing-lane.md) and its
  [index](../implementation-plans/_index.md);
- the [implementation log](../implementation-logs/2026-12-15_pb-ns5-tag-lint-missing-lane.md).

## 2. Verification & Test Evidence

Worktree at base `a766289`, Node 24.22.3. Commits: tests `8803d41`, fix `eca7b03`.

| Command | Quality Gate / Suite | Status | Metrics (Passed/Total) | Duration |
|---|---|---|---|---|
| `npm run test:unit` (before, `a766289`) | Framework unit | ✅ | 113/113 | — |
| `npm run test:unit` (tests only, `8803d41`) | Must-fail | ✅ red | 114/116; the 2 lane tests fail (actual `[]`; actual API count message only) | — |
| `npm run test:unit` (fix, `eca7b03`) | Framework unit | ✅ | 116/116 | ~2.8 s |
| `npm run typecheck` | TypeScript | ✅ | exit 0 | — |
| `npm run lint:tags` (real tree) | Tag lint | ✅ | "Tag lint OK", exit 0 | — |

The probes ran the real `scripts/check-tags.ts` against a scratch copy of `features/`:

| Probe | Before | After |
|---|---|---|
| `features/ui` deleted | exit 0 | exit 1, `features/ui: no .feature files found …` |
| `features/ui` renamed to `web` | exit 0 | exit 1, `features/ui: no .feature files found …` |
| `features/ui` emptied | exit 0 | exit 1, `features/ui: no .feature files found …` |
| UI files without `@smoke` (control) | exit 1, count message | exit 1, same count message |
| `features/api` deleted | exit 1, count message | exit 1, `features/api: no .feature files found …` |
| both lanes deleted | exit 1, `features/api` only | exit 1, both lanes named |
| unchanged copy | — | exit 0 |

**Not run locally:**
- the SUT boot and `npm run verify`. The change does not touch the lanes.
- CI's `static` job (tag lint, unit tests) and `sut-boot-gate` job (`npm run verify`) cover them on
  the PR.

## 3. Delivery

  - **Plan PR:** [#93](https://github.com/GBrooks1970/parabank-bank-automation/pull/93), the plan and
    index, with the approval recorded in `f400b3d`.
  - **Implementation PR:** stacked on #93. The owner gives merge authority for each PR separately.
  - **Afterwards:** a record PR fills in the plan's Outcome, the merge commits and the main CI run.
  - **Rollback:** revert the implementation merge commit. The "`features/ui` deleted" probe then
    passes again, with exit 0.
