---
type: "[[task]]"
id: TASK-0168
title: "The owner tries the ovals on the tablet"
status: done
phase:
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["Chat, 2026-12-29: options 1 and 2 are built, option 3 waits"]
parent: "[[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]]"
effort: "S"
due: ""
depends: ["[[TASK-0171-Ovals-Get-A-Lasso-Button-Of-Their-Own]]", "[[TASK-0164-The-Ovals-Row-Draws-An-Oval-In-Each-Drawn-Square]]", "[[TASK-0166-The-Oval-Screen-Puts-A-Rough-Oval-Right]]", "[[TASK-0167-The-Help-And-The-README-Explain-Ovals]]"]
blocks: []
related: []
tests: ["[[TST-0024-Oval-Guides-On-Device]]"]
---

# The owner tries the ovals on the tablet

A short check by the owner on the tablet, at a time still to be chosen. Decided 2026-12-29: no test yet, so nothing is installed for now.

It goes into one build with [[TASK-0160-Slanted-Template-Borders-Are-Panel-Borders]], [[TASK-0161-The-Band-Can-Keep-Room-For-Two-Lines]] and [[TASK-0162-The-Order-Of-The-List-Says-Which-Line-Is-On-Top]], so the owner tests once.

## Definition of Done
- [x] The go-ahead for the test was given. Then `npm run build:plugin` makes the build, and the owner gets its version number. Evidence: the install was requested on 2026-12-29, with the tablet connected. Build 2.0.1 (versionCode 130), md5 `a6af07db8930b6c8d545f65b0ff82dd9` on both sides, copied at 21:52.
- [x] The owner did the steps of [[TST-0024-Oval-Guides-On-Device]], and the result is recorded. Evidence: all steps done on 2026-12-29 and the ovals work. See Outcome.
- [~] Not captured, the log holds no such circle: what a circle made by Snap looks like in the device log is written down: its type, its radii and its angle.
- [~] Not captured, Android dropped the lines of the plugin around the 22:10 draw: the device log says how long the read of the page and the sums for the ovals took, with many guides on the page. It is written down here.
- [x] It is written down whether the guides on a PDF page and in a real-time recognition note can be read back. Evidence: the report above, for the step that does this in both. The log has no trace of it.
- [x] Nothing was reported as not working. Anything that does not work there is fixed, or the screen says plainly that it does not work there.

## Outcome
The owner tested build 2.0.1 on the Manta on 2026-12-29: every step was done and the ovals work. Decided: the work is committed on main.

What the device log shows (22:03 to 22:17):
- 22:04: a tile of four lines was read, and an oval with two centre lines was drawn with a working undo.
- 22:08: guides were drawn, with the walls of the template read natively.
- 22:10: an oval of about 170 by 170 pixels was drawn. The start of this one is missing, because Android dropped the plugin's lines there ("chatty … expire").
- 22:12: guides were drawn again with "Replace". It removed the 89 old guides and left 12 strokes of the plugin. Those are the four ovals, each with two centre lines: three in the box and the one of 22:10.

What it does not show, so these rest on the report alone: the draws in a PDF and in a recognition note, and a circle made by Snap. Still unknown are the time a rough oval takes on a full page, the unit of a stored circle's angle, and whether one undo takes an oval away in a PDF. A later log can answer them; the lines "PGTIME oval: …" stay in the code.

## Notes
- Three things here cannot be tested on the computer: a stored circle from Snap, reading guides in a PDF, and a recognition note. Snap has to be installed for the first. Without it, leave that step out and say so.
- The README says a draw in a PDF cannot be undone, and an older note says it can (REF-0004 in supernote-plugins-common). One tap on undo there answers it.
