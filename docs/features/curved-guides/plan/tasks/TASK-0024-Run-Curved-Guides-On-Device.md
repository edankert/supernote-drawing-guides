---
type: "[[task]]"
id: TASK-0024
title: "Run the curved guides check on a Supernote"
status: done
phase:
owner: user:edwin
created: 2026-12-10
updated: "2026-12-17"
source: ["Chat, 2026-12-10, the answers about curved guides", "Chat, 2026-12-10, on the bend option"]
parent: "[[FEAT-0003-Curved-Guides]]"
effort: "S"
due: ""
depends: ["[[TASK-0023-Draw-Curves-And-Screen-Choices]]"]
blocks: []
related: ["[[ISS-0001-Curved-Guides-For-Four-Point-And-Fish-Eye]]", "[[RUN-SHEET-2026-12-17-Tablet-Steps-On-1.2.0]]"]
tests: ["[[TST-0004-Curved-Guides-On-Device]]"]
---

# Run the curved guides check on a Supernote

This task runs [[TST-0004-Curved-Guides-On-Device]] on the owner's Supernote and records what it shows. It needs the owner and the device.

## Definition of Done
- [x] Every step of [[TST-0004-Curved-Guides-On-Device]] is settled, with the version, the date and the draw time of step 13 written under its Evidence. Settled by two things together. The computer tests that TST-0004 names under "Where each step is checked" settle all 16 steps on the computer; they are in [[TST-0012-Screen-Tests-With-The-SDK-Mocked]], [[TST-0013-Draws-Against-An-In-Memory-Note]] and [[TST-0014-Template-Tests-On-A-Built-Template-Picture]] and run in CI. The owner's run of line 23 of [[RUN-SHEET-2026-12-17-Tablet-Steps-On-1.2.0]] settles the tablet part of step 13: the curves stop at the lines of a real template box.
- [x] Each "Expect" line either held, or has a follow-up task or issue. Settled after the 2026-12-17 run, from the Evidence of [[TST-0004-Curved-Guides-On-Device]].
- [x] The owner has seen a fish-eye grid and a four-point grid and said whether they look right. Evidence: 2026-12-10, version 0.0.25: both grids were tried and look right. See the Evidence table in [[TST-0004-Curved-Guides-On-Device]].

## Notes
- **Since 2026-12-17 ([[TASK-0089-Tablet-Checks-As-A-Cockpit-Release-Test]]):** the tablet steps of TST-0004 are tested in the cockpit's release test, section "Guides on the tablet", instead of from the run sheet. The run sheet's line numbers above still name the same steps. Each result goes to `docs/releases/ledgers/WORKING-supernote.json`, not to the check's Evidence table.
- Run in part on 2026-12-10 (0.0.25). Steps 2, 3, 6 and 8 and the four-cross message are not yet seen; the list is under Evidence in [[TST-0004-Curved-Guides-On-Device]].
- The draw time comes from the device log, after line 23 of the tablet sheet ([[TST-0004-Curved-Guides-On-Device]], "Timings"); 24 curves should take about 5 s or less ([[RISK-0002-Line-Insert-Speed]]).

## Outcome
2026-12-17, 1.2.0, release test REL-0003: TST-0004 is passed in the ledger on 1.2.0 (REL-0003, 2026-12-17). Its one hand step, step 13, passed: the curved guides stayed inside box 2 of the template and the draw at 15:16 made 60 lines. The other steps are covered by computer tests that run in CI. The agent checked step 13 from tablet screenshots and the device log while the owner did the steps. Every Expect line held or has no open follow-up: the extra findings of this run are on TST-0005 (ISS-0008, ISS-0009, ISS-0010), not on curved guides.

## Next Actions

Handoff (2026-12-10): 0.0.25 was tried on the device and the curved guides look right. The screenshot a local picture (not kept) shows Probe page 2 drawn correctly. Still to run on the device (TST-0004): bent spokes, a drawn large circle, curves stopping at template box lines, the draw times, the four-cross message, both "Two points" settings, and the page 4 boxes on 0.0.25. The owner has been given this list. The commit was approved: committed as 5da574e on branch curved-guides (not pushed; inbox/ and .cockpit/ left out). Then 4db3a5a ignores inbox/. Later, after a remark about boxes, "Two points: Both ends" was offered for two box points too (TASK-0027), installed as 0.0.26, not yet committed; the owner was asked whether to commit it. The device checks above should now be run on 0.0.26. A redesign of the guides screen was then requested (form layout, line-count widget, all colours, nicer Lines choice, Two points wording, a "Don't stop" option, choosing or naming the layer, notes without layers, removing the "No panel" and "only the first time" texts, closing after drawing, Draw button width). A 12-point proposal was sent; waiting for the owner's go-ahead before writing the notes and building it. and the probe clean-up (TASK-0021) is still waiting on the owner.
