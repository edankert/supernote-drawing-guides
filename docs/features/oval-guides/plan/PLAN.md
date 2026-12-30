---
type: "[[plan]]"
title: "Oval guides: plan"
status: active
owner: user:edwin
created: 2026-12-29
updated: 2026-12-30
source: ["Edwin, 2026-12-29: \"Okay, build Option 1 and 2! Leave 3 for later but probably not since there are many issues with this potentially.\""]
implements: ["[[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]]"]
related: []
---

# Oval guides: plan

Six code and text tasks, then one short check on the tablet. The design is in [[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]]. The release is 2.1.0, with both options together.

## Delivery sequence
1. [[TASK-0163-Oval-Maths-And-The-Corners-Of-Drawn-Shapes]]: the maths in `src/ovals.ts`, and the corners of drawn shapes from `src/marks.ts`.
2. [[TASK-0164-The-Ovals-Row-Draws-An-Oval-In-Each-Drawn-Square]]: option 1 is complete, with the row "Ovals" and its draw.
3. [[TASK-0165-Read-A-Rough-Oval-And-The-Vanishing-Points-Of-The-Guides]]: the ellipse through a rough oval, and the vanishing points worked out from the guides on the page.
4. [[TASK-0166-The-Oval-Screen-Puts-A-Rough-Oval-Right]]: option 2 is complete, with its own screen.
5. [[TASK-0167-The-Help-And-The-README-Explain-Ovals]]: the help page and the README.
6. [[TASK-0171-Ovals-Get-A-Lasso-Button-Of-Their-Own]]: both options move to a lasso button "Oval" (Edwin, 2026-12-29, after tasks 1 to 5 were done).
7. [[TASK-0168-Try-The-Ovals-On-The-Tablet]]: Edwin tries both on the tablet.
8. [[TASK-0173-The-Help-Says-How-Ovals-In-A-Box-Meet]]: the help and the README say that ovals can look a little strange when a box is not drawn in correct perspective (Edwin, 2026-12-30). [[TASK-0172-The-Ovals-In-A-Box-Share-One-Middle]], which made them meet by evening out the box, was built and undone the same day.
9. [[TASK-0174-The-Oval-Screen-Says-When-A-Box-Is-Off]]: the remark moves from the help to the oval screen, which shows it only for a box that is off (Edwin, 2026-12-30).

## Dependencies
- **First:** [[TASK-0169-The-Composition-Page-Scrolls-On-A-Smaller-Supernote]], a repair of the composition page for a Nomad, comes before all of these. Its helper that measures a page in a test is used by tasks 2 and 4.
- **Hard:** task 2 needs task 1. Task 3 needs task 1. Task 4 needs tasks 1, 2 and 3. Task 5 needs tasks 2 and 4. Task 6 needs tasks 2, 4 and 5. Task 7 needs all of them.
- **Edwin's time:** task 7 waits until Edwin wants to test. Edwin, 2026-12-29: "I am not planning to test this now, so no need to install." Nothing is built or installed before that. Done later that day with build 2.0.1.
- **Same build:** task 7 goes into one build with TASK-0160, TASK-0161 and TASK-0162, which are written and wait for the same test.

## Open questions
None of these stops task 1. Each has a default, which is built unless Edwin says otherwise.
- **A leaning horizon with nothing on the page that shows it.** With one point, the horizon line and the floor grid can both be missing, for example when the horizon lies outside the panel. The design then takes a level horizon. The vertical guides are at right angles to the horizon, so they show its lean too. Default: use the vertical guides before falling back to level. This adds to the design ([[TASK-0165-Read-A-Rough-Oval-And-The-Vanishing-Points-Of-The-Guides]]). Settled on 2026-12-29 by the main session, and told to Edwin: the vertical guides are read first, and only without those is the horizon level.
- **Is a corrected oval safe from a later "Old guides: Replace"?** First default: no. Changed on 2026-12-29 with the button "Oval": yes, the guides screen leaves ovals alone ([[TASK-0171-Ovals-Get-A-Lasso-Button-Of-Their-Own]]).
- **What does "Centre lines" start on, on the oval screen?** Default: On, and the choice is remembered.
