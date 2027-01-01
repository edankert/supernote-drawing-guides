---
type: "[[task]]"
id: TASK-0012
title: "Run the guide check on a Supernote and record the results"
status: done
phase:
owner: user:edwin
created: 2026-12-09
updated: "2026-12-17"
source: ["Chat, 2026-12-09, after the owner's review"]
parent: "[[FEAT-0002-Two-And-Three-Point]]"
effort: "S"
due: ""
depends: ["[[TASK-0011-Guides-On-Own-Layer]]"]
blocks: []
related: ["[[RUN-SHEET-2026-12-17-Tablet-Steps-On-1.2.0]]"]
tests: ["[[TST-0003-Guides-From-Marks-On-Device]]"]
---

# Run the guide check on a Supernote and record the results

## Definition of Done
- [x] Every step of [[TST-0003-Guides-From-Marks-On-Device]] is settled, and its Evidence section holds what was seen and the draw time of step 2. Settled by two things together. The computer tests that TST-0003 names under "Where each step is checked" settle its steps on the computer; they are in [[TST-0012-Screen-Tests-With-The-SDK-Mocked]] and [[TST-0013-Draws-Against-An-In-Memory-Note]] and run in CI. The owner's run of lines 1 to 8 and 19 to 22 of [[RUN-SHEET-2026-12-17-Tablet-Steps-On-1.2.0]] settles the ten steps with a tablet part (2 to 8, 10, 15 and 19). Settled on 2026-12-17: every step with a tablet part has a result in the ledger entry for TST-0003 (a fail, because of step 10; steps 2 to 8, 15 and 19 passed), and the other steps are covered by the computer tests named in the check. The draw time of step 2 is in the device log, read over USB.
- [x] Anything that failed is fixed under [[FEAT-0002-Two-And-Three-Point]] or recorded as an open question in it. Settled after the 2026-12-17 run, from the Evidence of [[TST-0003-Guides-From-Marks-On-Device]]. Recorded as [[ISS-0007-Guides-Stop-At-A-Lone-Straight-Line-Inside-The-Panel]] (open): step 10 failed because the guides stop at the X's crossbar. Decided 2026-12-17: step 10 of TST-0003 counts as failed, because it has its own issue, and the feature can be closed.

## Notes
- **Since 2026-12-17 ([[TASK-0089-Tablet-Checks-As-A-Cockpit-Release-Test]]):** the tablet steps of TST-0003 are tested in the cockpit's release test, section "Guides on the tablet", instead of from the run sheet. The run sheet's line numbers above still name the same steps. Each result goes to `docs/releases/ledgers/WORKING-supernote.json`, not to the check's Evidence table.
Move [[TST-0003-Guides-From-Marks-On-Device]] from `draft` to `active` when the package with [[TASK-0011-Guides-On-Own-Layer]] is on the device.

## Handoff (2026-12-17)

- **Done:** the computer tests for this task's TST-0003 steps exist and pass locally: TST-0012 (screen tests), TST-0013 (draw tests), and 629 tests in all under `npm test`. The short run sheet is [[RUN-SHEET-2026-12-17-Tablet-Steps-On-1.2.0]] (24 lines). FEAT-0011's review round 1 found only that CI has not run these tests, because nothing has been pushed.
- **Waiting on the owner:**
  - (1) Run lines 1 to 8 and 19 to 22 of the run sheet on 1.2.0. The agent reads the draw time for line 1 over USB (`adb logcat -d | rg PGTIME`).
  - (2) Answer cockpit card 27a79af35fd5: push `main` now so CI runs the tests, or wait for 1.3.0.
- **Next:** write the owner's results into TST-0003's Evidence, then tick both boxes. Anything that failed becomes a fix or an open question under FEAT-0002.
- **Set aside:** driving the tablet by command (FEAT-0011 TASK-0081, 0083 to 0085, cancelled). Decided 2026-12-17: the manual checks are done by hand on the Supernote, and the automation covers whatever a computer can test.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-17 (user:edwin)
> Pushing main so that CI can run the automated tests (FEAT-0011). They pass locally (629 tests), but main is 31 commits ahead of GitHub, and a push normally goes with a release. The commits change tests and notes only, not the plugin.
> Decided: push main at once, without a release. When CI is green, FEAT-0011 can close after a short second review.
