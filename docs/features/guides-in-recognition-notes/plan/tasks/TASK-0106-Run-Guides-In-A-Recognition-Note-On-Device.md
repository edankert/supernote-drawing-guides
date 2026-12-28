---
type: "[[task]]"
id: TASK-0106
title: "Run guides in a recognition note on the Supernote, in the 2.0.0 tablet session"
status: done
phase:
owner: user:edwin
created: 2026-12-18
updated: 2026-12-28
source: ["Edwin, 2026-12-18: \"Can we include the open issues (I think ISS 0003 and 0001 are fixed?) and FEAT-0008 and FEAT-0015 into this release? I think we should have enough information now for ISS-0005 and ISS-0006 has also been implemented now?\""]
parent: "[[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]]"
effort: "S"
due: ""
depends: ["[[TASK-0104-A-Recognition-Note-Draws-Guides-As-A-PDF-Does]]"]
blocks: []
related: ["[[TASK-0096-Run-The-Fixes-On-The-Tablet]]", "[[TASK-0105-Try-Guides-In-A-Recognition-Note-On-The-Tablet-Early]]", "[[RISK-0003-New-SDK-Calls]]"]
tests: ["[[TST-0016-Guides-In-A-Recognition-Note-On-Device]]"]
---

# Run guides in a recognition note on the Supernote, in the 2.0.0 tablet session

Edwin runs every step of [[TST-0016-Guides-In-A-Recognition-Note-On-Device]] on the one 2.0.0 build, in the same session as [[TASK-0096-Run-The-Fixes-On-The-Tablet]]. This closes [[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]].

This is the first time the plugin draws in a recognition note on the tablet. Edwin chose one sitting only on 2026-12-18, so the checks of the cancelled early try, [[TASK-0105-Try-Guides-In-A-Recognition-Note-On-The-Tablet-Early]], are part of this task.

## Definition of Done
- [x] [[TST-0016-Guides-In-A-Recognition-Note-On-Device]] is set from `draft` to `active` before the session. (2026-12-22)
- [x] The steps of TST-0016 that answer the two device questions, on build 1.2.42, with one ledger entry in `docs/releases/ledgers/WORKING-supernote.json`.
- [x] (See "Outcome".) The device log (`adb logcat -d -s ReactNativeJS` for PGTIME lines, and `adb logcat | grep -E "RedoUndoStack|setUndoState"` for the undo list) is read after the run. Notes say whether the sticker went in (the `PGLOG draw:` line names the route), whether one undo then removes the guides and earlier writing stays undoable, whether `insertPageElements` answered with an error code, whether the recognised text changed, and what one undo took away.
- [x] (Undo was not cleared, and the screen says nothing about undo before the draw.) Step 6, undo, is judged against Edwin's answer to FEAT-0008 open question 4 ("Accept, say so"): undo may be cleared, as long as the screen said so in step 2. If undo was not cleared, the sentence about undo is untrue, and it is taken out before the release.
- [x] (Neither happened.) If the tablet refused the lines, or the note read them as handwriting: Edwin is asked whether to keep refusing recognition notes (the recommendation in FEAT-0008 open question 3), and TASK-0104 is taken back out of the release build if he agrees.
- [x] ([[ISS-0014-A-Recognition-Note-Ignores-The-Panels-Of-Its-Template]].) Anything that does not hold is fixed in this feature, or filed as an issue when its cause is not known.

## Notes
- The release test section "Guides on the tablet" (`docs/tests/acceptance/release-test/guides-on-the-tablet.md`) gets TST-0016 before the session, as TASK-0096 says for its own checks.

## Outcome (2026-12-28)
Edwin drew guides twice in a real-time recognition note with build 1.2.42, from two crosses. The device log says both times "recognition note, sticker placed; undo works" (10:49:59 and 10:53:43).

> On a recoginition note, the template is not taken into account but the text is still recoginsable. Undo works.

- **The Supernote takes the guides** as one sticker. The old way, `insertPageElements`, was not needed.
- **The recognised text stayed readable.**
- **Undo works.**
- **The screen** showed the rows of a PDF and the sentence "This is a real-time recognition note. It has no layers, so the guides go on the page with your writing." (picture of 10:49).
- **The template's panels are ignored.** Edwin asked to file it and not to fix it: [[ISS-0014-A-Recognition-Note-Ignores-The-Panels-Of-Its-Template]].
- **Not looked at:** a word written after the draw (step 5), and "Draw Fan" in such a note (step 7). The list of the undo steps in the device log was not read. Edwin asked for the minimum of testing on 2026-12-24.
