---
type: "[[change]]"
id: CHG-20261220-A-Dropped-Sticker-Draws-Through-The-Notes-File
title: "A sticker the Supernote drops is drawn through the note's file, and the screen closes whenever the guides reached the page"
status: merged
owner: user:edwin
created: 2026-12-20
updated: 2026-12-22
source: ["Edwin, 2026-12-20, on cockpit card 566c0ca88434: \"N of M lines and The guides being in the wrong place. I think are crazy errors that we should not even consider. Review and suggest options.\"", "Edwin, 2026-12-20: \"I will also go with option b\"", "Edwin, 2026-12-20: \"Yes, drop the sentences: Close in all five cases; the sentences are no longer shown anywhere, only written to the device log\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0117-A-Dropped-Sticker-Draws-Through-The-Notes-File]]", "[[TASK-0114-A-Draw-Waits-For-The-Page-After-It-Opens-The-Guides-Layer]]", "[[TASK-0115-Lasso-Menu-Item-Says-Perspective-Guides]]", "[[TST-0013-Draws-Against-An-In-Memory-Note]]", "[[TST-0017-Undo-A-Drawing-On-Device]]"]
---

# A sticker the Supernote drops is drawn through the note's file, and the screen closes whenever the guides reached the page

## Summary
Build 1.2.25 puts the guides on the page when the Supernote drops the guides' sticker, and closes the guides screen by itself whenever the guides reached the page. Before, a sticker that got no selection after two sends ended the draw with "The guides may be in the wrong place" although nothing was on the page. Now the draw goes through the note's file (`insertElements` and one `reloadFile`; in a recognition note `insertPageElements`), with undo lost for that draw. The two rare error sentences are replaced by sentences that say what the Supernote refused.

## Impact
- [[SUR-0001-Guides-Screen]]: The screen closes by itself after every draw that reached the page, also with "Old guides: Keep".
- A refused insert shows "The Supernote refused the guides, so nothing was drawn.", with " The old guides were already taken away." when Replace had removed some. "N of M lines were not drawn" is gone. The SDK's text goes to the device log as `PGERR insertElements failed: …` or `PGERR insertPageElements failed: …`.
- Guides left in the middle of the page (a selection came, and both `resizeLassoRect` and `deleteLassoElements` were refused) show "The Supernote did not let the guides be moved into place, so they are in the middle of the page. Close this screen and tap undo to take them away." The screen stays open.
- The screen now closes by itself in the five cases that kept it open: "Old guides: Keep"; undo lost; old guides in the panel that could not be removed; the user's own layer that could not be opened again; a template or strokes read that failed. The old sentence is written to the device log as one line, `PGLOG after draw: …`, and shown nowhere. The screen still stays open when nothing was drawn, when the guides are in the middle of the page, and when the note could not be reloaded.
- Device log: `PGLOG draw: by way of the file, because no selection came for the sticker after two sends`, and in a recognition note the same with `insertPageElements`. With Replace, the note is saved before the insert in the file only when the lasso took old guides away.
- README lines 19, 21, 53, 65 and 81 and the acceptance notes TST-0005 (steps 15 and 16), TST-0016 (steps 3 and 6) and TST-0017 (step 10) say the screen closes.
- Not known, and not forced on the tablet: a late sticker could land after the plugin gave up, and the page could then hold both the sticker's guides and the file's. The `PGLOG` line above says this route ran if Edwin ever sees guides twice.

## Evidence
- `npx jest --testPathIgnorePatterns /node_modules/ /tools/ /.claude/`, 2026-12-20: 21 suites, 852 of 852 tests pass. `npx tsc --noEmit` is clean. The tests use the stand-in SDK, which gained `dropStickers(times)` and an `after` count on `fail`.
- Built as 1.2.25. Not on the tablet: adb found no device at 12:59 on 2026-12-20, so the tablet still holds 1.2.24. Edwin cannot make the Supernote drop a sticker on purpose, so the computer tests are the evidence for the dropped-sticker route.
- Code written by implementer agents on Opus 5.5.
