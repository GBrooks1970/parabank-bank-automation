---
version: 1
created: 2026-12-08T19:48Z
updated: 2026-12-08T20:08Z
project: parabank-bank-automation
type: implementation-plan
item: LIFECYCLE-P7-B1
status: implemented
approved: "2026-12-08"
approved-by: project owner
merge-authority: owner
delivered: "2026-12-08"
delivered-by: project owner
pull-request: https://github.com/GBrooks1970/parabank-bank-automation/pull/88
merge-commit: 111638dc01b5ff3a35914e056c3e2762a8935fe2
language: en-GB
---

# ParaBank development workflow

This local edition records the project scope of the design approved on 8 December
2026. The creation timestamp records when this edition was written.

## Goal and evidence

A contributor or agent working from one checkout should find the current item,
the applicable decision and checks, and know when to stop. At `ff2ffd3` the
[contract](../project-contract.md), [backlog](../backlog.md) and plan index exist.
The template uses free text for milestones. A local route keeps the workflow usable
when external guidance is unavailable.

The project is resting. Keep its completed phases, unscheduled improvements and
reviewed pins intact. The backlog determines phase readiness. The design records
observed behaviour. Link both and the decision register, Quickstart and public
evidence instructions. Preserve serial execution, reset boundaries and read-only smoke.

## Design and order

1. Save this edition, link it from the [index](_index.md) and commit the approval
   record before editing the workflow. Keep earlier entries.
2. Add **Development Workflow** to the [README](../../README.md). Link authoritative
   records and checks. Explain exemptions, revisions, resumption, separate merge
   authority and handover. Reference the contract to reduce duplicated instructions.
3. Adapt the [plan template](../templates/implementation-plan.template.md). Separate
   milestone states from decision and delivery evidence. Include risks, negative
   checks and rollback. Leave runtime behaviour, specifications, pins and CI unchanged.

## Verification

Use a clean checkout to check every new local link, including case. Rehearse an
indexed proposal and a replacement in a disposable copy. Missing or superseded
authority must stop implementation, including resumed or delegated work. Remove
the workflow heading and break the index path separately. Each defect must fail
the navigation check and each repair must pass. Check metadata, privacy and the diff.

Use Node 24, PowerShell 7, Chromium and JDK 21. On an isolated stack build the pinned
image, start Compose, run the seed and readiness gate, install locked dependencies
and Chromium, then run the full verification command. Tear down only that stack,
including on failure. Check CI for static checks, both additional test styles and
validated report content. Verify the applicable Pages deployment after merge.
Where local Docker is unavailable the owner accepts equivalent CI evidence for this
change. Record the local block, map each required step and hold any remaining gap.

## Delivery and rollback

Use `codex/lifecycle-p7-b1` and a draft PR. Record the tested revisions, failures,
skips and outstanding decisions. The owner decides each merge separately. Verify
the resulting main revision before marking delivery. If guidance proves unsafe,
withdraw the change or revert the README and template through review. Preserve
decisions, record the reason and repeat navigation and project checks.

## Owner authorisation

The project owner approved version 1 for this documentation scope on 8 December
2026. The maintainer holds the original decision. Request the exact authority
when needed. A local summary cannot grant permission for a different change.

## Outcome

### 8 December 2026

The local approval record is in `de31df4`. The README and template now
describe the workflow. Delivery remains open.

The locked install, all four type checks, tag lint and 113 unit tests passed
locally on Node 24. The smoke safety check could not connect to the local
service. Docker was unavailable. Review CI for the full stack, additional
styles, reports and teardown. The owner merge decision and main evidence
including Pages remain outstanding.

### Verified delivery on 8 December 2026

The owner confirmed integration. [#88](https://github.com/GBrooks1970/parabank-bank-automation/pull/88)
merged at 20:03:44 UTC. The main tree at `111638d` matches reviewed head `5bf9f13`.
The [main workflow](https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/48149366247)
passed. An isolated export of the merged tree resolved all 17 new link
occurrences with exact case. Both navigation defects failed as expected,
both repairs passed and the proposal and replacement rehearsal passed.

The stack built, started and passed readiness. Smoke safety passed in both
lanes. All 14 API and eight UI scenarios passed. Both additional styles
passed 12 tests each. Report content, Pages preparation, deployment and
teardown passed. The [published evidence](https://gbrooks1970.github.io/parabank-bank-automation/evidence.json)
identified the merge commit. This supplies the agreed evidence for the
unavailable local stack.

The shallow CI checkout passed 112 unit tests and skipped the live backlog
history check. On the merged revision with full history, all 113 passed locally
with zero skips. The failure-only stack log step did not apply.

The install reported two moderate advisories. Dependencies stayed unchanged.
The documentation scope is complete.
