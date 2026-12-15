---
version: 2
created: 2026-12-15T08:14Z
updated: 2026-12-15T14:31Z
project: parabank-bank-automation
type: implementation-plan
item: Potential Next Step 5, promoted as Risk PBR-10
status: implemented
approved: "2026-12-15"
approved-by: project owner
merge-authority: owner, given separately for each PR
delivered: "2026-12-15"
delivered-by: project owner
pull-request: https://github.com/GBrooks1970/parabank-bank-automation/pull/94
merge-commit: 8cdd37e4e84d989fddba1a7af9ecf80788c2b887
language: en-GB
---

# Potential Next Step 5: fail the tag lint when a lane has no feature files

**Goal.** `npm run lint:tags` must fail when an expected lane folder (`features/api` or
`features/ui`) is missing, renamed, empty or unreadable. Today it passes when this happens to
`features/ui`, so the UI smoke scenario required by design doc §5.9 can disappear unnoticed.

  - **In scope:**
    - `evaluateTagPolicy` in `src/quality/cucumber-tags.ts`;
    - its unit tests;
    - the records in `docs/`.
  - **Unchanged:**
    - the @smoke/@mutates rule;
    - the fixed smoke counts (2 API, 1 UI);
    - `scripts/check-tags.ts`;
    - every feature file, the CI workflow and the other gates.
  - **Acceptance:**
    - with the real feature files, the lint still passes;
    - in each probe below where a lane is missing, renamed or empty, the lint exits 1 and
      names the lane;
    - the new unit tests fail against the current code and pass after the change.

## Evidence gathered before planning

All reads and runs were made in worktree `C:\_dev\GitHub\pb-plan` at `origin/main` `a766289`,
with Node 24.22.3, after `npm ci`.

  - **Baseline:**
    - `npm run lint:tags` prints "Tag lint OK" and exits 0;
    - `npm run test:unit` reports 113 tests, 113 pass.
  - **The skip has a history:**
    - `ab1f56e` (PB-P2, 22 July 2026) added the lint before the UI lane existed. It skipped
      `features/ui` with the comment "features/ui does not exist until PB-P3".
    - `f6539b0` (31 July 2026) moved the logic into `evaluateTagPolicy` and kept the skip as
      `if (!laneExists && lane === 'features/ui') continue;`.
    - PB-P3 delivered the UI lane long ago. `features/ui` now holds five feature files
      (A1 to A5), so the skip only hides a missing lane.
  - **Path to the fault:**
    - `scripts/check-tags.ts` returns no files for a folder it cannot read, because of the
      `try`/`catch` around `readdirSync`;
    - `evaluateTagPolicy` therefore receives no UI documents and skips the UI count check.
  - **Probes.** Each probe ran the real `scripts/check-tags.ts` against a copy of `features/`
    in the scratchpad:

    | Probe | Exit | Output |
    |---|---|---|
    | `features/ui` deleted | 0 | Tag lint OK |
    | `features/ui` renamed to `web` | 0 | Tag lint OK |
    | `features/ui` emptied | 0 | Tag lint OK |
    | UI files kept, `@smoke` removed (control) | 1 | `features/ui: 0 @smoke scenario(s), … fixes 1` |
    | `features/api` deleted (control) | 1 | `features/api: 0 @smoke scenario(s), … fixes 2` |
    | both lanes deleted | 1 | reports `features/api` only; the missing UI lane is not mentioned |

  - **Two smaller faults the probes show:**
    - a missing API lane is reported as a wrong smoke count, not as a missing lane;
    - when both lanes are missing, the UI lane is not mentioned.
  - **Existing tests.** `tests/unit/cucumber-tags.test.ts` has three tests:
    - tag inheritance;
    - an inherited @smoke/@mutates conflict with count drift;
    - an accepted API lane.

    None of them passes a lane with no documents.
  - **Backlog rule.** The Potential Next Steps heading says "promote via a phase or risk, never
    ad hoc". The project is resting, so this plan's approval is the owner's record of the
    exception.

## Proposed design

Change one function and leave the script alone:

  - **In `evaluateTagPolicy`:**
    - remove the `features/ui` special case;
    - for every lane in `expectedSmokeCounts` with no documents, add one failure:
      `features/ui: no .feature files found — the lane folder is missing, renamed, empty or
      unreadable; design doc §5.9 expects 1 @smoke scenario here`;
    - skip the count message for that lane, so each fault is reported once;
    - lanes that have documents are checked as now.
  - **Why the script stays unchanged.** A missing or unreadable folder already yields no
    documents, and the policy now rejects that, so the fault is fixed with no change to file
    handling. The `try`/`catch` stays so the gate prints a readable message, not a stack trace.
  - **Why there is no opt-out.** Removing a lane changes the smoke set. Design doc §5.9 already
    makes that an amendment: edit `EXPECTED_SMOKE_COUNTS` and the design doc together.
  - **Risk:**
    - a future run with a deliberately partial `features/` tree, such as an API-only sparse
      checkout, would now fail the lint;
    - no CI job or script does that today: every workflow uses a plain `actions/checkout`
      with no sparse checkout.

## Steps

1. **Commit the plan.** After approval, record it here (v1, approved), update the index row
   and commit both on the plan branch.
2. **Write the tests first.** Cut `fix/pb-ns5-tag-lint-missing-lane` from the approved plan
   branch. Add three tests to `tests/unit/cucumber-tags.test.ts`:
   - only API documents with both lanes expected: one failure naming `features/ui`
     as having no feature files;
   - no documents at all: two failures, one per lane, each naming the missing lane;
   - UI documents with no `@smoke` scenario: the existing count failure still fires (a
     control, so the new check does not hide it).
3. **See them fail.** Run `npm run test:unit` and record the failures: the first two tests
   should fail and the control should pass.
4. **Change `evaluateTagPolicy`.** Make the change in `src/quality/cucumber-tags.ts` as
   designed, then re-run the unit tests, the typecheck and the lint.
5. **Re-run the six probes.** Record each exit code and its output.
6. **Reconcile the records:**
   - `docs/backlog.md` v53:
     - Risk PBR-10 (LOW) recorded and resolved;
     - the Risk Summary resolved count goes from 7 to 8;
     - Potential Next Step 5 is marked delivered, keeping its number so steps 6 and 7 keep
       theirs;
   - `docs/qa-strategy.md`: the unit-test count goes from 113 to 116;
   - this plan;
   - `docs/implementation-plans/_index.md`;
   - an implementation log and a walkthrough.
7. **Record the outcome** after the merges, in a short record PR.

## Verification

  - `npm run typecheck`: exits 0.
  - `npm run test:unit`: 116 tests pass. Before the fix, the two new lane tests fail.
  - `npm run lint:tags` on the real tree: "Tag lint OK", exit 0.
  - The probes, re-run after the fix:
    - `features/ui` deleted, renamed or emptied: exit 1, naming `features/ui`;
    - `features/api` deleted: exit 1, naming `features/api` as missing;
    - both lanes deleted: exit 1, naming both lanes;
    - the no-`@smoke` control: exit 1 with the unchanged count message.
  - **CI on the PR:**
    - the `static` job runs the tag lint and the unit tests;
    - the `sut-boot-gate` job runs `npm run verify`.
  - **Not covered:**
    - no SUT boot is needed locally, because the change does not touch the lanes;
    - CI's boot gate covers the full run.

## Delivery and rollback

  - **PRs:**
    1. The plan PR: this file and the index row.
    2. The implementation PR, stacked on the plan branch.
    3. A record PR after both merge.
  - **Merges:** the owner gives authority for each merge separately.
  - **Publication:** no Pages or evidence change.
  - **Rollback:** revert the implementation merge commit. The lint then returns to the
    current behaviour. Confirm with the "`features/ui` deleted" probe, which should exit 0
    again.

## Decisions put to the owner

  - **D1 Route.**
    - (a) Promote Potential Next Step 5 to Risk PBR-10, LOW. Score: security impact 0 +
      breakage probability 2 + maintenance burden 2 = 4. The implementation PR resolves it.
    - (b) Open a new delivery cycle for it.
    - Recommended: (a). It is the lighter of the two routes the backlog allows, and the same
      shape as PBR-02 and PBR-03.
  - **D2 Opt-out for a lane.**
    - (a) No opt-out. Removing a lane means editing `EXPECTED_SMOKE_COUNTS` and design doc §5.9.
    - (b) Add an optional-lanes parameter or environment flag.
    - Recommended: (a). Nothing needs a partial tree, and an opt-out would bring back the
      silent pass.
  - **D3 What a missing lane reports.**
    - (a) One "no .feature files found" message in place of the count message.
    - (b) Both messages.
    - Recommended: (a), one clear cause per lane.
  - **D4 Testing the script.**
    - (a) Unit tests on `evaluateTagPolicy`, plus the six probes against the real script,
      recorded before and after.
    - (b) Also move the folder walk into the library and test it with temporary folders.
    - Recommended: (a). The script needs no change, so a refactor would only add risk. A later item
      can revisit it if the script gains logic of its own.
  - **D5 Delivery shape.**
    - (a) Three PRs: plan, implementation and record, as under Delivery.
    - (b) Combine the implementation and record PRs.
    - Recommended: (a), the same as recent portfolio changes.

## Owner authorisation

  - **Decision:** the project owner approved this plan, version 1, "as recommended" on
    2026-12-15 at 08:17Z, in the working session.
  - **Scope approved:** D1 to D5, each option (a):
    - D1: promote to Risk PBR-10, LOW, score 4;
    - D2: no opt-out;
    - D3: one message for a missing lane;
    - D4: unit tests plus recorded probes, with no script refactor;
    - D5: three PRs.
  - **The project is resting.** This approval is the owner's recorded exception for the change.
  - **Not covered:** merge authority. The owner gives it separately for each of the three PRs.

## Outcome

- **Implementation, 2026-12-15:** on `fix/pb-ns5-tag-lint-missing-lane`, tests `8803d41` (must-fail: 116 tests, 114 pass, 2 fail) and fix `eca7b03` (116 of 116 pass; typecheck and lint exit 0; the six probes behave as planned). See the [implementation log](../implementation-logs/2026-12-15_pb-ns5-tag-lint-missing-lane.md) and [walkthrough](../walkthroughs/2026-12-15_pb-ns5-tag-lint-missing-lane.md). Merges and main CI are still to be recorded.
- **Version 2, 2026-12-15:** records delivery only; the approved design is unchanged.
- **Merges.** On the owner's authority ("Merge both once green"), each with `--match-head-commit` after its CI passed:

  | PR | Content | Head | Merge commit | Merged (UTC) |
  |---|---|---|---|---|
  | [#93](https://github.com/GBrooks1970/parabank-bank-automation/pull/93) | Plan v1 and index, with approval | `f400b3d` | `9cdc374` | 14:19:27 |
  | [#94](https://github.com/GBrooks1970/parabank-bank-automation/pull/94) | Tests, fix and records | `407703e` | `8cdd37e` | 14:19:40 |

- **Main CI.** [Run 49561419419](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/49561419419) at `8cdd37e` passed every job: fast static checks, the SUT boot gate and functional verification, and the GitHub Pages deploy. The run for `9cdc374` was cancelled by the newer push, as the CI concurrency rule intends.
- **Differences from the plan:** none.
- **Remaining:** Potential Next Steps 6 and 7 stay candidates, not scheduled. The project returns to resting.
