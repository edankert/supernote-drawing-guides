---
type: "[[test]]"
id: TST-0020
title: "The fixes of 2.0.0 that no other check asks about, on a Supernote"
status: active
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
source: ["Edwin, 2026-12-18: \"One sitting only: Everything is tried at the end in TASK-0096; a surprise there costs more rework.\""]
scope: feature
level: acceptance
entrypoint: "Perspective guides lasso button and the toolbar's Perspective button"
command: ""
last_verified: ""
covers: ["[[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]", "[[FEAT-0012-Guide-Lines-Carry-A-Tag]]"]
issues: []
tasks: ["[[TASK-0096-Run-The-Fixes-On-The-Tablet]]", "[[TASK-0077-Run-Panel-Edges-From-Several-Layers-On-Device]]", "[[TASK-0080-Run-Line-Width-On-Device]]", "[[TASK-0110-Run-Undo-Of-A-Drawing-On-Device]]", "[[TASK-0115-Lasso-Menu-Item-Says-Perspective-Guides]]", "[[TASK-0118-Thin-Template-Lines-Are-Not-Panel-Borders]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[TST-0005-Redesigned-Guides-Screen-On-Device]]", "[[TST-0007-Drawn-Panels-On-Device]]", "[[TST-0008-Floor-Grid-And-Tilted-Uprights-On-Device]]", "[[TST-0010-Line-Width-On-Device]]", "[[TST-0017-Undo-A-Drawing-On-Device]]"]
area: "Guides screen"
after: ["[[TST-0003-Guides-From-Marks-On-Device]]", "[[TST-0007-Drawn-Panels-On-Device]]"]
---

# The fixes of 2.0.0 that no other check asks about, on a Supernote

## Purpose
Several tasks of 2.0.0 ask for a look on the tablet that no acceptance check held. This check collects those looks, so the release test prints them and each gets a result. Every step comes from a task that is still open; the table below names it.

## Setup
- Drawing Guides 1.2.42 is installed on the Supernote.
- Page H uses the template of Edwin's Sketchbook note, in a copy of that note. On "Main Layer" it holds an X near the middle and, beside it, a closed square of four straight lines. A layer "Sketch" holds one stroke.
- Page G uses the comic template with four horizontal boxes, and all four are empty.
- Page D is the page of [[TST-0007-Drawn-Panels-On-Device]]: box 1 is split by a straight line, and boxes 2 and 3 are joined with white pen.
- There is one page each with the ruled, the dotted and the grid template, and a PDF with a blank page.
- The Figure Guides plugin is installed, for step 11.
- A USB cable connects the tablet to the computer, except in steps 20 and 21. The agent takes screenshots and reads the device log over it.
- "Draw guides from" a mark means: lasso it, tap "Perspective guides" in the lasso menu, then tap "Draw".

## Steps
1. Open Settings → Apps → Plugins and tap "Drawing Guides".
2. On page H, lasso the X and tap "⋯" in the lasso menu.
3. Tap "Perspective guides", then tap the "Layer" row.
4. Tap ‹, then tap the "Panel edges" row.
5. Tick "Background Layer", "Main Layer" and "Sketch", and tap ‹.
6. Untick "Sketch" under "Panel edges", tap ‹, and tap "Draw".
7. Look at the outer edge of the same guides.
8. Lasso the X, untick "Main Layer" under "Panel edges", tap ‹, and tap "Draw".
9. Add layers in the Layers panel until it refuses another. Lasso the X, tap the "Layer" row, and scroll its list to the end.
10. In the Layers panel, delete the middle one of the three layers above "Main Layer". Lasso the X, tap the "Layer" row, tap "+ New layer", tap ‹, and tap "Draw".
11. On a new page, draw a figure with the Figure Guides plugin on the layer "Guides". Draw an X beside it, and draw guides from the X twice with "Old guides: Replace".
12. In an empty box of page G, draw a long line that leans a few degrees, and a shorter line straight across it. Lasso both and tap "Perspective guides".
13. Tap "Draw".
14. In another empty box, draw two long lines that cross at about 50 degrees. Lasso them and tap "Perspective guides".
15. In another empty box, draw an X and draw guides from it with "Line width" at 0.5. Beside a guide, draw a straight line with the Supernote pen at 0.5.
16. Draw guides from the same X with "Line width" at 0.05. Tap undo once, then redo once.
17. On page D, with "Background Layer" and "Main Layer" ticked under "Panel edges", draw guides in the left half of box 1, and then in the joined boxes 2 and 3.
18. In a PDF, draw guides from an X and tap undo once.
19. On a page with the ruled template, one with the dotted template and one with the grid template, draw an X and draw guides from it.
20. Take the USB cable out. Lasso three Xs, set "Number of lines" to 96 and "Lines: Curved", tap "Draw", and leave the tablet alone.
21. Tap "Perspective", tap "Draw Fan", and leave the tablet alone. Then put the cable back in.

## Expect
- Step 1: The plugin's page shows the whole description, down to "Composition: in a note, tap Composition guides."
- Step 2: The list shows "Perspective guides" whole, with the box icon.
- Step 3: The bar is white and has only ‹, about as big as the ‹ on the Supernote's own pages.
- Step 4: This page too has a white bar with only ‹.
- Step 5: The "Panel edges" row names the ticked sources on one line.
- Step 6: The guides stay out of the closed square.
- Step 7: The guides fill the frame of the Sketchbook template and stop at it.
- Step 8: The guides run through the closed square.
- Step 9: If "▼ More below" shows, it covers no text, and it is gone at the end of the list.
- Step 10: The guides are on the new layer, and no error shows.
- Step 11: The second draw takes the first guides away, and the figure stays.
- Step 12: The text above the rows says "Tilted horizon", with the lean of the long line.
- Step 13: The horizon runs along the long line, and the upright lines stand at right angles to it.
- Step 14: No sentence about a tilted horizon shows.
- Step 15: The guide and the pen line look the same width.
- Step 16: The guides come back, as thin as they were.
- Step 17: The first guides stay in the left half of box 1. The second fill boxes 2 and 3 as one panel.
- Step 18: Write down what the undo takes away: one line, every guide, or something else.
- Step 19: Each time the guides cover the whole page, and no strip or square between template lines stops them.
- Step 20: The draw runs to its end, and the screen closes by itself.
- Step 21: The fan runs to its end, and the screen closes by itself.

## What the agent records over USB
Nobody at the tablet needs to do anything for these, except keep a screen open until its screenshot is taken.

- **Step 1:** a screenshot. The page has the Supernote's own back icon, to compare with the plugin's ‹.
- **Step 2:** a screenshot, to replace `docs/images/lasso-draw-guides.png`. If the old label "Draw guides" still shows, restart the plugin and look again.
- **Steps 3, 4 and 9:** a screenshot of each page. The size of ‹ goes in [[TASK-0096-Run-The-Fixes-On-The-Tablet]]. Until 2026-12-23 step 3 compared ‹ with the ✕ of the guides screen; [[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]] took the ✕ away and gave ‹ the size of Supernote's own.
- **Step 10:** the id of the new layer, from the device log. It also goes in `../supernote-plugins-common/docs/reference/REF-0002-Layers.md`.
- **Step 11:** the log line that counts the removed guides with a tag (`PGLOG removed`).
- **Step 15:** a screenshot, and the draw times at 0.05 and at 2.0.
- **Step 19:** the `PGTIME` lines with the time of the first template read.
- **Steps 20 and 21:** `PGTIME awake: asked for` and `PGTIME awake: released` around both draws, with no pause in the step times between them. A draw that ends before the tablet would fall asleep does not show that the request works; write that down when it happens.

## Where the steps come from

| Steps | Task |
| - | - |
| 1, 2 | [[TASK-0115-Lasso-Menu-Item-Says-Perspective-Guides]] |
| 3, 4, 9 | [[TASK-0096-Run-The-Fixes-On-The-Tablet]], for [[ISS-0008-Sub-Pages-Show-Close-As-Well-As-Back]], [[ISS-0011-Back-Button-Smaller-Than-Close-And-System-Back]] and [[TASK-0112-More-Below-Bar-Follows-The-Shared-Rule]] |
| 5, 17 | [[TASK-0077-Run-Panel-Edges-From-Several-Layers-On-Device]] |
| 6, 8 | [[TASK-0096-Run-The-Fixes-On-The-Tablet]], for [[TASK-0092-A-Line-That-Closes-Nothing-Off-Does-Not-Stop-Guides]] |
| 7, 19 | [[TASK-0118-Thin-Template-Lines-Are-Not-Panel-Borders]] |
| 10, 11 | [[TASK-0096-Run-The-Fixes-On-The-Tablet]]; step 11 is for [[TASK-0073-Guide-Lines-Carry-A-Tag]] |
| 12 to 14 | [[TASK-0096-Run-The-Fixes-On-The-Tablet]], for [[TASK-0111-A-Long-Leaning-Horizon-Line-Sets-The-Tilt]]; they are step 21 of [[TST-0008-Floor-Grid-And-Tilted-Uprights-On-Device]] |
| 15 | [[TASK-0080-Run-Line-Width-On-Device]] |
| 16, 18 | [[TASK-0110-Run-Undo-Of-A-Drawing-On-Device]] |
| 20, 21 | [[TASK-0096-Run-The-Fixes-On-The-Tablet]], for [[TASK-0070-A-Draw-Keeps-The-Tablet-Awake]] |

## Not this check
- The guides screen's other rows: [[TST-0005-Redesigned-Guides-Screen-On-Device]].
- The other steps about the floor grid and a tilted horizon: [[TST-0008-Floor-Grid-And-Tilted-Uprights-On-Device]].
- Undo in a standard note: [[TST-0017-Undo-A-Drawing-On-Device]].
- The composition guides: [[TST-0019-Composition-Guides-On-Device]].
