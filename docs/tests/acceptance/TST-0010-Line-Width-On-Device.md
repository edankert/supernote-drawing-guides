---
type: "[[test]]"
id: TST-0010
title: "Line width on a Supernote"
status: active
owner: user:edwin
created: 2026-12-16
updated: 2026-12-22
source: ["Edwin, 2026-12-16: \"Create the following features: We need to be able to select the layers (including the template layer) used for the panels. This also means that we need to be able to ignore the template layer as well. We need to be able to specify the thickness of the lines (this needs to be standardised across the plugins).\""]
scope: feature
level: acceptance
entrypoint: "Perspective guides lasso button, Line width row"
command: ""
last_verified: ""
covers: ["[[FEAT-0010-Line-Width]]"]
issues: []
tasks: ["[[TASK-0080-Run-Line-Width-On-Device]]", "[[TASK-0113-Line-Width-Is-A-Drop-Down]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[TST-0005-Redesigned-Guides-Screen-On-Device]]"]
area: "Guides screen"
after: ["[[TST-0005-Redesigned-Guides-Screen-On-Device]]"]
---

# Line width on a Supernote

## Purpose
Shows on the device that the "Line width" row draws guides at every Supernote pen size and at 0.05 and 0.075, that each size is as wide as the Supernote's pen of that size, that the plugin still finds and replaces its own wide lines, and that it never takes a wide guide for a mark or a panel edge.

## Setup
Drawing Guides 1.2.42 is installed. It has [[TASK-0079-Line-Width-Lists-Every-Pen-Size]] and [[TASK-0113-Line-Width-Is-A-Drop-Down]] in it. A note page with the comic template is open, on which Perspective Guides 1.2.0 drew guides in one panel (untagged, at 100 units). Such a page can only be made with 1.2.0, so keep one from the release test of 2026-12-17. "Line width" is still 0.05: the plugin remembers another choice until the Supernote restarts it.

## Steps
1. Lasso the marks in the panel with the 1.2.0 guides and tap "Perspective guides". Look at the rows, then tap the box on the "Line width" row.
2. Pick 1.0 from the list, set "Horizon: Thick" and "Old guides: Replace", and draw. Steps 9 and 10 come before this one, while the list of step 1 is open.
3. Beside a guide, draw a straight line with the Supernote pen at 1.0, and another at 1.5. Repeat with guides and pen lines at 0.1 and 2.0 in an empty panel.
4. In an empty panel, draw guides at 0.05, then at 0.075 in the next panel, then at 0.1 in the next.
5. Lasso the marks of step 2 again, this time with some of the 1.0 guides inside the lasso, and draw at 0.3.
6. In an empty panel, draw a cross in grey with the pen at 0.5, lasso it and draw guides. Then draw again in that panel with Replace.
7. Draw with 2.0 and "Horizon: Thick".
8. Open the fan screen from the toolbar, tap the box on the "Line width" row, pick 0.5, and draw.
9. With the list of step 1 open, scroll it to its end.
10. Tap somewhere outside the list. Tap the box again.

## Expect
- Step 1: A "Line width" row follows "Line colour". Its box reads "0.05" and ▾. A tap opens a list over the screen, and no new page.
- Step 2: The 1.2.0 guides are gone. The new guides are wide. The horizon is one size wider (1.5) and darker. No failed lines are reported.
- Step 3: Each guide and the pen line of the same size look the same width; the 1.5 pen line matches the horizon.
- Step 4: The three panels show three different widths, thinnest first; 0.05 looks like the guides of 1.2.0.
- Step 5: The screen finds the same vanishing points as for the 1.0 draw, and the 0.3 guides replace the 1.0 ones.
- Step 6: The cross is read as a mark, and it is still there after the redraw.
- Step 7: The horizon is the same width as the 2.0 guides and darker.
- Step 8: The fan has the same "Line width" box; its list opens in place, the pick closes it, and the fan is drawn at 0.5.
- Step 9: The list holds 0.05, 0.075, every tenth from 0.1 to 1.0, 1.5 and 2.0, with a round tick on 0.05.
- Step 10: The tap outside closes the list, and the box still reads "0.05". The second tap opens the list again.

## More about the expected lines
The release test prints one short line for each step. What the longer lines said until 2026-12-22 is kept here. Steps 9 and 10 were the second half of step 1.

- **Step 1.** The list opens below the box or above it. Which one it was goes in [[TASK-0080-Run-Line-Width-On-Device]].
- **Step 5.** The same vanishing points as before mean that the guides in the lasso were not read as marks.
- **Step 9.** The sizes are 0.05, 0.075, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.5 and 2.0, and every size can be reached.

## Not this check
- Which layers make panel edges: [[TST-0009-Panel-Edges-From-Several-Layers-On-Device]].
- The tag's form and Layer Tools reading it: [[TASK-0073-Guide-Lines-Carry-A-Tag]].
