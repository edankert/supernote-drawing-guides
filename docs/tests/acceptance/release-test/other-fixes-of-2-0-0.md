---
type: "[[reference]]"
title: "Procedure — Other fixes of 2.0.0"
status: active
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
section: "Other fixes of 2.0.0"
requires:
  9: [8]
  10: [8]
  11: [10]
  14: [13]
  15: [14]
  20: [19]
  24: [23]
setup_for:
  usb: all
  marks: all
  from: all
  page-h: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
  figure: [12]
  page-g: [13, 14, 15, 16, 17, 18]
  page-d: [19, 20]
  pdf: [21]
  ruled: [22]
  blank: [23, 24, 25]
related: ["[[TST-0020-Other-Fixes-Of-2-0-0-On-Device]]", "[[TASK-0096-Run-The-Fixes-On-The-Tablet]]"]
tags: [release-test, procedure]
---

# Procedure — Other fixes of 2.0.0

Every step of TST-0020: the fixes that no other check asks about. The steps without the USB cable come last.

## Setup

- [usb] Keep the Supernote connected by USB until the last group. The agent takes a screenshot of the plugin's page in Settings, the lasso menu, the "Layer" page and the "Panel edges" page; keep each open until it has one.
- [marks] Draw every mark with Smart Straight Line: hold the pen still at the end of a stroke until the line straightens.
- [from] "Draw guides from" marks means: lasso them, tap "Perspective guides" in the lasso menu, then tap "Draw".
- [page-h] Page H is a new page of the copied Sketchbook note, with its usual template. On "Main Layer", draw an X near the middle and, beside it, a closed square of four straight lines. Add a layer "Sketch" with one stroke, then make "Main Layer" current.
- [figure] The Figure Guides plugin is installed. Without it, skip this step and record that it was not run.
- [page-g] Page G is the page of the last section, with boxes 2, 3 and 4 empty.
- [page-d] Page D is the page of the last section, with box 1 split and boxes 2 and 3 joined.
- [pdf] Use the PDF of the first section, with the small X.
- [ruled] Have three new pages: one with the ruled template, one with the dotted template and one with the grid template. The next section uses the ruled page again.
- [blank] Use a blank page with three Xs on it, far apart.

## Steps

### Settings and the lasso menu

Start: the Supernote's Settings are open.

1. Open Apps → Plugins and tap "Drawing Guides".
   - `TST-0020.1`
2. On page H, lasso the X and tap "⋯" in the lasso menu.
   - `TST-0020.2`

### The pages behind the rows

Start: the lasso menu of page H is open.

3. Tap "Perspective guides", then tap the "Layer" row.
   - `TST-0020.3`
4. Tap ‹, then tap the "Panel edges" row.
   - `TST-0020.4`
5. Tick "Background Layer", "Main Layer" and "Sketch", and tap ‹.
   - `TST-0020.5`

### A closed square on page H

Start: the guides screen is open on page H.

6. Set "Line width" to 0.05. Untick "Sketch" under "Panel edges", tap ‹, and tap "Draw".
   - `TST-0020.6`
   - `TST-0020.7`
7. Lasso the X, untick "Main Layer" under "Panel edges", tap ‹, and tap "Draw".
   - `TST-0020.8`

### Layers on page H

Start: page H has the layers "Guides" and "Sketch".

8. In the Layers panel, add layers until it refuses another.
9. Lasso the X, tap the "Layer" row, scroll its list to the end, and close the screen.
   - `TST-0020.9`
10. In the Layers panel, delete the middle one of the three layers above "Main Layer". Make "Main Layer" current.
11. Lasso the X, tap the "Layer" row, tap "+ New layer", tap ‹, and tap "Draw".
   - `TST-0020.10`

### A figure on the guides' layer

Start: a new page is open.

12. Draw a figure with Figure Guides on layer "Guides". Beside it, draw guides from an X twice, with Replace.
   - `TST-0020.11`

### Leaning lines and widths on page G

Start: page G is open.

13. In box 2, draw a long line that leans a few degrees, and a shorter line straight across it.
14. Lasso both lines, tap "Perspective guides", and read the text above the rows.
   - `TST-0020.12`
15. Tap "Draw".
   - `TST-0020.13`
16. In box 3, draw two long lines crossing at about 50 degrees. Lasso them, tap "Perspective guides", read, and close.
   - `TST-0020.14`
17. In box 4, draw guides from an X at 0.5. Beside a guide, draw a pen line at 0.5.
   - `TST-0020.15`
18. Draw guides from the same X at 0.05. Tap undo once, then redo once.
   - `TST-0020.16`

### Two sources on page D

Start: page D is open and "Layer 2" is current.

19. Tick only "Background Layer" and "Main Layer". Draw guides from the Xs in the left half of box 1.
20. Draw guides from the Xs in the joined boxes 2 and 3.
   - `TST-0020.17`

### The PDF and template lines

Start: the PDF is open.

21. Draw guides from the X and tap undo once.
   - `TST-0020.18`
22. On the ruled, the dotted and the grid page, draw an X and draw guides from it.
   - `TST-0020.19`

### Without the cable

Start: the blank page with three Xs is open, and the USB cable is out.

23. Lasso the three Xs and tap "Perspective guides". Set "Number of lines" to 96 and "Lines" to "Curved".
24. Tap "Draw", put the tablet down, and do not touch it until the screen closes.
   - `TST-0020.20`
25. Tap "Perspective", tap "Draw Fan", and leave the tablet alone. Afterwards, put the USB cable back in.
   - `TST-0020.21`

## Not covered here

Every step of TST-0020 is covered. The rest of the floor grid and tilted horizon check, [[TST-0008-Floor-Grid-And-Tilted-Uprights-On-Device]], is not part of this session: it has a pass, and only its step 21 is asked for, which is the leaning line here.
