---
type: "[[feature]]"
id: FEAT-0012
title: "Every guide line carries a tag that names its drawing and its part"
status: done
phase:
owner: user:edwin
created: 2026-12-17
updated: 2026-12-24
source: ["Edwin, 2026-12-16, in the Layer Tools project: \"We can update the other plugins, please suggest\"; and to the question whether Tone Fill and Perspective Guides take the shared tag: \"1. yes\"", "Edwin, 2026-12-17, cockpit card 99d4db789a1d, on what goes into 1.3.0: \"And FEAT 0012 and possibly more.\""]
goal: "Each new guide line says that it is a Perspective Guides line, which draw it came from and what kind of line it is, so Layer Tools can move or remove only some of the guides."
requirements: []
tasks: ["[[TASK-0073-Guide-Lines-Carry-A-Tag]]", "[[TASK-0141-Draw-Fan-Takes-Away-Only-Perspective-Guides]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0013-Draws-Against-An-In-Memory-Note]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ["independent-reviewer (claude-opus-5-6, fresh context, reviewer 1)", "independent-reviewer (claude-opus-5-6, fresh context, reviewer 2)", "independent-reviewer (claude-opus-5-6, fresh context, round 2)"]
review_date: 2026-12-24
review_verdict: approved
review_round: 2
related: ["[[FEAT-0004-Guides-Screen-Redesign]]", "[[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]", "[[FEAT-0010-Line-Width]]"]
---

# Every guide line carries a tag that names its drawing and its part

This feature holds [[TASK-0073-Guide-Lines-Carry-A-Tag]]. Edwin planned it into this release on 2026-12-17. The build order across all of 2.0.0 is in the plan of [[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]: TASK-0073 comes after the four fixes and before [[FEAT-0010-Line-Width]], which needs the tag to know its own wide lines. The look on the tablet is in [[TASK-0096-Run-The-Fixes-On-The-Tablet]]. The task was first filed under [[FEAT-0004-Guides-Screen-Redesign]]. It moved here on 2026-12-17, when FEAT-0004 was finished, because the tag is not part of the guides screen.

## Findings
- The form, the parts and what must keep working are in TASK-0073.
- Figure Guides already writes the same form with its own mark; its `src/tag.ts` is the working example.
- The form is explained in the Layer Tools repository, `docs/reference/REF-0001-Tagging-What-A-Plugin-Draws.md`.

## Open questions
- None. TASK-0073 is ready to build.


## Acceptance
Written on 2026-12-24 from the Definition of Done of [[TASK-0073-Guide-Lines-Carry-A-Tag]], because the review found none in this note.
- [x] Every line of a draw carries `pg1|<drawing id>|<part>`, with one drawing id for the whole draw, as a pen stroke in a note and as a straight line in a PDF or a recognition note. (`__tests__/device-checks/draw.test.tsx` and `pen-strokes.test.tsx`; pen strokes also in the tablet's log of 2026-12-23.)
- [x] "Old guides: Replace" on the guides screen removes lines with this tag and untagged lines in the old guide pen, and leaves lines with another plugin's tag. (`__tests__/plan.test.ts`; on the tablet 64 tagged guides went on 2026-12-23.)
- [x] "Draw Fan" with Replace follows the same rule, and leaves the user's strokes on the layer too ([[TASK-0141-Draw-Fan-Takes-Away-Only-Perspective-Guides]]). (`draw.test.tsx`, "with a stroke of the user's / a Figure Guides line / a composition guide on the layer"; not looked at on the tablet.)

Whether Layer Tools moves or removes only some guides is checked in that plugin's own repo.

## Review

Round 1, 2026-12-24: two independent reviewers, each in a fresh context, on packet review-packet-FEAT-0012-r1. One approved with a finding, one requested changes. Combined verdict: **changes-requested**.

| # | Finding | Evidence | What was done |
|---|---|---|---|
| 1 | The note had no acceptance criteria | Both reports | Written above, from TASK-0073 |
| 2 | Replace spares another plugin's lines, but not on the fan screen | `src/supernote.ts` looked only for composition tags before it emptied the layer | Code changed in [[TASK-0141-Draw-Fan-Takes-Away-Only-Perspective-Guides]] |

The rest holds: emptying `userData` failed at least 14 tests, and turning `isOtherPluginTag` around failed 4.

Round 2, 2026-12-24: one independent reviewer, fresh context, on packet review-packet-FEAT-0012-r2. Verdict: **approved**. Both findings are fixed. With the fan taking everything on its layer again, 6 tests failed; with the check for other plugins' tags off, 5 failed.

What was independent: fresh contexts, separate sessions, no sight of the author's reasoning. What was not: the model, which is probably the author's.

## Verification
Closed on 2026-12-24. Every new guide carries `pg1|draw id|part` in its `userData`; computer tests are in [[TASK-0073-Guide-Lines-Carry-A-Tag]] (`__tests__/tag.test.ts`, `__tests__/device-checks/draw.test.tsx`). On the tablet on 2026-12-23 11:11 (1.2.30) a draw "removed 64 old guides with the lasso, 64 with the pg1 tag". A figure guide on the same layer was not tried there. Since [[FEAT-0020-Guides-Drawn-As-Pen-Strokes]] the tag is on pen strokes too.

Full test run, 2026-12-24, on the code of build 1.2.41: `npm test` 45 suites and 1608 tests pass; `npx tsc --noEmit` is clean; `npx eslint src __tests__ test-support App.tsx index.js` gives 0 errors and 4 old `no-bitwise` warnings; `./gradlew :app:testDebugUnitTest` passes.
