---
type: "[[test]]"
id: TST-0019
title: "The composition guides work on a Supernote: picking panels, drawing, undo and clear"
status: active
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
source: ["Edwin, 2026-12-22: \"Merge the composition guides into the perspective guides and name it drawing guides from now on. The next release is then 2.0.0 (Ink hub allows to change the title and I assume the package-file-name can be changed as well, is there anything in the plugin packaging that sets an id or something?)\""]
scope: feature
level: acceptance
entrypoint: "The toolbar button Composition guides and the lasso button Composition"
command: ""
last_verified: ""
covers: ["[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"]
issues: []
tasks: ["[[TASK-0120-Composition-Guides-Move-Into-This-Plugin]]", "[[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[RISK-0011-One-Plugin-Holds-Both-Kinds-Of-Guides]]", "[[TST-0018-Drawing-Guides-On-Device]]", "[[TST-0017-Undo-A-Drawing-On-Device]]"]
area: "Composition guides screen"
after: ["[[TST-0018-Drawing-Guides-On-Device]]"]
---

# The composition guides work on a Supernote: picking panels, drawing, undo and clear

## Purpose
Shows on the tablet that the composition guides find the panels, draw what is ticked, and can be undone, replaced and cleared. They came from the separate Composition Guides plugin, whose own tablet checks were never recorded as run. This one flow replaces them.

## Setup
Drawing Guides from [[TST-0018-Drawing-Guides-On-Device]] is installed. Use a copy of a note with:
- a comic template with a tall panel, a wide panel and a panel at the edge of the page;
- one straight line drawn by hand on a second layer that divides one panel in two;
- one small cross (two short straight lines) in the wide panel;
- one dark area in the tall panel.

A page of the ruled or dotted template and a real-time recognition note are needed for steps 17 and 18. A USB cable for the device log helps but is not needed.

## Steps
1. Draw one stroke by hand on Main Layer. Stay on Main Layer. Tap "Composition guides", and tap a panel as soon as the picture shows.
2. Tap the panel again, then tap outside every panel. Look at the whole page: the picture, the rows and Draw.
3. Open Panel layers, tick the second layer, tap ‹, and tap one half of the divided panel. Tap it again to take it away.
4. Pick the tall panel and the wide panel and tap Guides. Tick Rule of thirds and Golden spiral, and set Fit to On the cross. Look at the foot of the list.
5. Scroll the list to its end.
6. Tap ‹ and look at the picture.
7. Pick the panel at the edge and tap Guides. Untick what is ticked, tick Armature, tap ‹, and tap Draw.
8. Tap undo once, then redo once.
9. Tap undo twice, then redo twice.
10. Tap "Composition guides", pick the tall panel, tick only Golden triangles, choose White under Line colour and 0.3 under Line width, and tap Draw.
11. Open the layer "Guides" and draw one stroke by hand across the guides of the wide panel. Go back to Main Layer. Give the wide panel Golden section, with Old guides on Replace, and tap Draw.
12. Tap undo once. If something goes, tap redo once.
13. Open "Composition guides" again, pick the edge panel and tap Clear. Tap "Cancel" and look at the note.
14. Open it again, pick the edge panel and the tall panel, tap Clear and tap Draw.
15. Tap undo until the guides are back.
16. Give the edge panel Grid, set Old guides to Keep, and tap Draw.
17. On the ruled or dotted page, tap "Composition guides" and tap between two lines of the template.
18. In the recognition note, tap "Composition guides".

## Expect
- Step 1: The panel is shaded within about 2 seconds, and nobody has to tap twice.
- Step 2: The second tap takes the shade away, and the tap outside picks nothing. Everything on the page is in view without scrolling.
- Step 3: Only the half that was tapped is shaded.
- Step 4: "▼ More below" sits in a bar under the list and hides no text.
- Step 5: The bar is gone.
- Step 6: Both panels show their guides. In the wide panel the eye of the spiral is on the cross.
- Step 7: One draw puts in the guides of all three panels, and the plugin closes. The lines lie on the panel edges; nothing is shifted.
- Step 8: One undo takes the whole draw away, and redo brings it back.
- Step 9: The second undo takes your first stroke on Main Layer away too. Two redos bring both back.
- Step 10: The triangles replace the old guides in the tall panel only. They are white, show on the dark area, and are clearly thicker.
- Step 11: Golden section replaces the spiral and the thirds in the wide panel. The hand-drawn stroke and the cross stay.
- Step 12: Write down whether undo still works.
- Step 13: The old guides are painted over on the picture only. After "Cancel" the note still has them.
- Step 14: The guides in those two panels are gone from the note. The wide panel's guides, the strokes and the cross stay.
- Step 15: Undo brings the guides back.
- Step 16: The grid is added and the plugin closes.
- Step 17: No thin strip between two template lines is shaded.
- Step 18: A sentence says that such notes have no layers. Nothing is drawn.

## Where the steps come from
The notes named here are in `../supernote-composition-guides/docs/`. Until 2026-12-22 this check had 12 steps, and some of them had several expected lines. Each step now has one line, so there are 18. What the check asks is the same, except in step 14.

Step 14 was corrected on 2026-12-22, before anyone ran it. It said "Clear all". The hand stroke of step 11 lies between the wide panel's guides, so clearing that panel goes through the note's file and empties the undo list, and step 15 could not pass. "Clear all" is step 9 of [[TST-0018-Drawing-Guides-On-Device]].

| Step | Composition Guides note |
|---|---|
| 1 | its TST-0007 and TASK-0017 (template read in Kotlin), TST-0003 steps 1, 2 and 13 (TASK-0007, TASK-0010) |
| 2 | TST-0003 step 3; TST-0006 step 27 (TASK-0021) |
| 3 | TST-0003 steps 4 and 5 |
| 4 to 6 | TST-0006 steps 17 to 20 (TASK-0022, TASK-0023); TST-0005, spiral on the cross (TASK-0016) |
| 7 | TST-0002, first draw (TASK-0002); TST-0004 step 5; TST-0006 step 28, draw from Main Layer |
| 8 and 9 | TST-0004 steps 1 and 2 (TASK-0009) |
| 10 | TST-0004 step 3; TST-0005 (golden triangles); TST-0006 steps 10 and 14; its RISK-0002 |
| 11 and 12 | TST-0002, own strokes survive Replace; TST-0004 step 6 (TASK-0011); its RISK-0001 |
| 13 to 15 | TST-0006 steps 23, 24 and 29 to 31 |
| 16 | TST-0006 step 32 |
| 17 | TASK-0031, thin template lines |
| 18 | TST-0002, recognition note refused |

Recorded, not judged, when the log is read: "native decode N ms", and the times of the preview with three panels (its RISK-0003 and RISK-0004).

## Not this check
- Which lines each guide has, all 8 spiral settings, two crosses in a panel, and the rows of every drop-down. The computer tests in `__tests__/composition/` cover these.
- Undo of perspective guides: [[TST-0017-Undo-A-Drawing-On-Device]].
