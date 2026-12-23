---
type: "[[plan]]"
title: "Guides are drawn as pen strokes: plan"
status: active
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
source: ["Edwin, 2026-12-22: \"Implement FEAT-0020 fully'\""]
implements: ["[[FEAT-0020-Guides-Drawn-As-Pen-Strokes]]"]
related: ["[[RISK-0002-Line-Insert-Speed]]", "[[RISK-0003-New-SDK-Calls]]", "[[RISK-0005-Drawing-On-A-Users-Layer]]", "[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]", "[[FEAT-0012-Guide-Lines-Carry-A-Tag]]", "[[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]]", "[[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]]", "[[ISS-0012-Two-Files-Hold-The-Calls-To-The-Supernote]]", "[[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]"]
---

# Guides are drawn as pen strokes: plan

Three code tasks and one tablet task bring pen-stroke guides into 2.0.0. The design and its reasons are in [[FEAT-0020-Guides-Drawn-As-Pen-Strokes]]. The code is written by implementer agents.

## Delivery sequence
1. [[TASK-0125-Perspective-Guides-Are-Drawn-As-Pen-Strokes]]: the shared file `src/penStrokes.ts`, the perspective guides and the fan, the stand-in for the SDK in the tests, and the time estimates. First, because step 2 uses the shared file.
2. [[TASK-0126-Composition-Guides-Are-Drawn-As-Pen-Strokes]]: the composition guides, with their own stand-ins and time estimates.
3. [[TASK-0127-Curved-Guides-Get-Enough-Points]]: more points in wide curves, fewer in small ones. It changes only the two `guides.ts` files, so it can be built beside steps 1 and 2.
4. [[TASK-0128-Run-Pen-Stroke-Guides-On-The-Tablet]]: one build of all three, the copy to the tablet, the release-test page, and Edwin's results. The build comes after all three code tasks, because Edwin has one session.

In the build order of 2.0.0 ([[docs/features/fixes-from-the-1-2-0-release-test/plan/PLAN|the plan of FEAT-0013]]) this work comes after step 20 and before step 21, the one tablet session.

## Dependencies
**Hard**
- TASK-0126 after TASK-0125. TASK-0128 after the other three.
- [[TASK-0123-Run-Drawing-Guides-On-The-Tablet]] and the other tablet tasks of 2.0.0 run on the build of TASK-0128.

**Soft**
- TASK-0127 before the tablet: without it pen-stroke curves may show corners.

## Impact analysis
There are no `REQ-*` notes in this project, so the features and decisions that limit this work were read instead. None contradicts it. Four need care:
- **Undo with the lasso ([[FEAT-0015-Undo-A-Drawing-With-One-Tap]]).** The Supernote selects a pen stroke only when it lies wholly inside the lasso, and guides often end on the edge of the page. If the lasso misses one, the count does not match. Replace then goes through the note's file: it still works, but undo is lost, and FEAT-0015 promises that undo. The two halves also differ: the perspective lasso goes 20 px past the right and bottom edges, and the composition lasso stops at the page on all sides. Only the tablet can tell: [[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]] steps 5, 8 and 10. Its finding that lines stay type 700 no longer holds for standard notes.
- **The tag ([[FEAT-0012-Guide-Lines-Carry-A-Tag]], [[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]]).** Straight-line guides in the old pen could be found without a tag. A pen stroke cannot, so the tag is now the only way to find such a guide. Each half reads only its own tag, as ADR-0002 says. A test must fail when a guide has none.
- **Recognition notes and PDFs ([[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]]).** They keep straight lines, so FEAT-0008 holds. The curves of TASK-0127 do reach them, with more points than the 17 and 33 that were tried in a straight-line element. TST-0021 step 13 draws a curve in a PDF.
- **One copy of the drawing code ([[ISS-0012-Two-Files-Hold-The-Calls-To-The-Supernote]]).** That issue waits until after 2.0.0, because joining the two files is a risk just before a release. This feature adds one new shared file and joins nothing else, so the issue stays open.

Other limits that hold:
- Panel edges and marks: a tagged guide is already passed over by `src/panels.ts`, white ones too, so the shared files need no change.
- Comic Panels' "Clear" removes a pen stroke on an edge layer where it kept a straight line (FEAT-0020, "Findings"). That is known and accepted there.

## Risk scan
- **Speed:** this is the mitigation of [[RISK-0002-Line-Insert-Speed]]. Drawing gets faster; reading old guides back adds calls, and the log times them.
- **New SDK calls:** `createElement(0)` and the three lists have run in supernote-event-probe, but not in this plugin. [[RISK-0003-New-SDK-Calls]] covers them.
- **A guide left behind:** a lost tag, or a guide rubbed out in part, stays on the page rather than something of the user's being removed. [[RISK-0005-Drawing-On-A-Users-Layer]] covers it.
- **No** new dependency, environment variable, path, permission, credential or licence. No new risk note is needed.

## Open questions
Kept in [[FEAT-0020-Guides-Drawn-As-Pen-Strokes]]. None of them holds up the code.
