# Potential Next Step 5 (Risk PBR-10): the tag lint fails when a lane has no feature files — 2026-12-15

## Session Summary

The goal was to stop `npm run lint:tags` passing when `features/ui` is missing, renamed or empty.
The leftover PB-P3 skip in `evaluateTagPolicy` is removed: every expected lane with no feature files
now fails once with a missing-lane message. Two new unit tests failed against the old logic and pass
now, a third pins the existing count check, and all six probes against the real script behave as
planned. The work is on `fix/pb-ns5-tag-lint-missing-lane`, stacked on plan PR #93. Its merge is
still to come.

---

## Objectives

1. ✅ Record the owner's approval of plan v1 (D1 to D5 as recommended) before implementing.
2. ✅ Write the lane tests first and see them fail against the old logic.
3. ✅ Change `evaluateTagPolicy` so a lane with no documents fails, not skips.
4. ✅ Re-run the six probes against the real `scripts/check-tags.ts`.
5. ✅ Reconcile the backlog (v53, Risk PBR-10), the QA strategy, the plan and the index.

---

## Test Results

Worktree `C:\_dev\GitHub\pb-plan`, base `origin/main` `a766289`, Node 24.22.3, after `npm ci`.

| Stack | Suite | Before | After | Status |
|---|---|---|---|---|
| TypeScript | `npm run test:unit` | 113/113 | 116/116 | ✅ PASS |
| TypeScript | Must-fail: new tests on the old logic (`8803d41`) | — | 116 tests, 114 pass, 2 fail | ✅ red as planned |
| TypeScript | `npm run typecheck` | — | exit 0 | ✅ PASS |
| Tag lint | `npm run lint:tags` (real tree) | "Tag lint OK", exit 0 | "Tag lint OK", exit 0 | ✅ PASS |

Probes: the real script run against a scratch copy of `features/`.

| Probe | Before (`a766289`) | After (`eca7b03`) |
|---|---|---|
| `features/ui` deleted | exit 0, "Tag lint OK" | exit 1, `features/ui: no .feature files found …` |
| `features/ui` renamed to `web` | exit 0, "Tag lint OK" | exit 1, `features/ui: no .feature files found …` |
| `features/ui` emptied | exit 0, "Tag lint OK" | exit 1, `features/ui: no .feature files found …` |
| UI files without `@smoke` (control) | exit 1, count message | exit 1, the same count message |
| `features/api` deleted | exit 1, a count message | exit 1, `features/api: no .feature files found …` |
| both lanes deleted | exit 1, naming `features/api` only | exit 1, naming both lanes |
| unchanged copy | — | exit 0, "Tag lint OK" |

The two failing tests before the fix were "evaluateTagPolicy fails when an expected lane has no
feature files" (actual `[]`) and "evaluateTagPolicy names every missing lane once when no feature
files are found" (actual: only the `features/api` count message).

---

## Changes Implemented

### Change 1 — the tests, written first

**Files changed:**
- `tests/unit/cucumber-tags.test.ts` — three tests against `{ 'features/api': 2, 'features/ui': 1 }`:
  - only API documents: one missing-lane failure for `features/ui`;
  - no documents: one missing-lane failure per lane, API first;
  - UI documents with no `@smoke`: the unchanged count failure (control).

### Change 2 — report a lane with no documents

**Files changed:**
- `src/quality/cucumber-tags.ts` — `if (!laneExists && lane === 'features/ui') continue;` is replaced
  by a missing-lane failure for any lane with no documents, followed by `continue`. So each fault is
  reported once. Lanes with documents are checked as before.

`scripts/check-tags.ts` is unchanged (D4): a missing or unreadable folder already yields no
documents, which the policy now rejects.

---

## Technical Decisions

All five decisions are recorded in the plan and were approved as recommended on 2026-12-15:

| Decision | Rationale | Alternatives rejected |
|---|---|---|
| D1 Promote to Risk PBR-10 (LOW, 4) | The backlog promotes candidates only through a phase or risk; a risk is the lighter route | A new delivery cycle |
| D2 No opt-out for a lane | Removing a lane is a §5.9 amendment already; an opt-out would bring back the silent pass | An optional-lanes parameter or environment flag |
| D3 One missing-lane message in place of the count message | One clear cause per lane | Both messages |
| D4 Library tests plus recorded probes; no script refactor | The script needs no change | Move the folder walk into the library and test it with temporary folders |
| D5 Three PRs: plan, implementation, record | Same shape as recent portfolio changes | Combining implementation and record |

---

## Documentation Updates

- `docs/backlog.md` — v53:
  - Risk PBR-10 added under Resolved Risks;
  - the Risk Summary resolved count goes from 7 to 8;
  - Potential Next Step 5 is marked delivered, keeping its number.
- `docs/qa-strategy.md` — the unit tier lists tag-lint lane presence; the count goes from 113 to 116.
- `docs/implementation-plans/2026-12-15_pb-ns5-tag-lint-missing-lane.md` — the approval is recorded
  on the plan branch; status in-progress here.
- `docs/implementation-plans/_index.md` — the row is updated.
- `docs/walkthroughs/2026-12-15_pb-ns5-tag-lint-missing-lane.md` — new.

---

## Lessons Learned

- **Scaffolding outlives its phase.** A skip added "until PB-P3" stayed four months after PB-P3,
  because nothing tied it to the phase gate. A temporary guard should say what removes it, and the
  phase that ends its need should check for it.
- **Test what an empty input does, not just a wrong one.** The existing tests covered a wrong count
  and a conflict, never an absent lane, the case the skip existed for.

---

## Recommendations / Next Steps

- [ ] The owner merges plan PR #93, then the implementation PR, with authority for each.
- [ ] A record PR fills in the Outcome, the merge commits and the main CI run.
- [ ] Potential Next Steps 6 and 7 remain candidates, not scheduled.

---

*Session logged: 2026-12-15. Author: Claude Code (Claude Opus 5.5), for the project owner.*
