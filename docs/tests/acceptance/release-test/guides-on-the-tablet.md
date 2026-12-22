---
type: "[[reference]]"
title: "Procedure — Guides on the tablet"
status: active
owner: user:edwin
created: 2026-12-17
updated: 2026-12-22
section: "Guides on the tablet"
requires:
  8: [7]
  14: [13]
  16: [15]
  18: [11]
  20: [19]
  21: [19, 20]
  22: [19]
  25: [24]
  27: [26]
  28: [27]
  29: [27, 28]
  30: [27]
  31: [27, 30]
  32: [27, 30, 31]
setup_for:
  usb: all
  pen: all
  lasso: all
  rows: all
  page-a: all
  page-b: [23]
  pdf: [24]
  page-c: [26, 27, 28, 29, 30, 31, 32, 33, 34, 35]
related: ["[[TST-0003-Guides-From-Marks-On-Device]]", "[[TST-0004-Curved-Guides-On-Device]]", "[[TST-0005-Redesigned-Guides-Screen-On-Device]]", "[[TST-0017-Undo-A-Drawing-On-Device]]", "[[RUN-SHEET-2026-12-17-Tablet-Steps-On-1.2.0]]", "[[TASK-0089-Tablet-Checks-As-A-Cockpit-Release-Test]]", "[[TASK-0096-Run-The-Fixes-On-The-Tablet]]"]
tags: [release-test, procedure]
---

# Procedure — Guides on the tablet

The steps of TST-0003, TST-0004 and TST-0005 that only the tablet can show, and all of TST-0017, undo. The other steps of the first three checks run on the computer, in `npm test` and CI. The order lets later steps reuse the marks and layers of earlier ones.

## Setup

- [usb] Keep the Supernote connected by USB. The agent reads the draw times and the undo list from the device log, and you do nothing for them.
- [pen] Draw every mark with Smart Straight Line: hold the pen still at the end of a stroke until the line straightens.
- [lasso] "Lasso the X" means: lasso the X and tap "Perspective guides" in the lasso menu. "Draw guides from" marks means: lasso them, tap "Perspective guides", then tap "Draw".
- [rows] Change a row on the guides screen only when a step says so. If "Lines" shows "Curved" at the start, choose "Straight" once.
- [page-a] Copy your Sketchbook note. Page A is a new page of the copy, with its usual template; the frame of that template counts as the page edge. Draw a small X near the middle on "Main Layer", and keep the top and bottom quarters empty. Add a layer "Sketch" with a few strokes away from the X, then make "Main Layer" current again.
- [page-b] Page B of the same note uses the blank template. Draw one face of a box in perspective in the middle: its top and bottom edges slant towards each other.
- [pdf] Use the PDF of the last section, with the small X on a blank page.
- [page-c] Page C uses the comic template with four horizontal boxes. The plugin must not have read that template since it was installed. Draw a small X in box 1 and two crosses on a horizon in box 2.

## Steps

### The first guides on page A

Start: page A is open with the X and the "Sketch" layer, and "Main Layer" is current.

1. Lasso the X and tap "Draw".
   - `TST-0003.2`
2. Open the Layers panel.
   - `TST-0003.3`
3. Close the Layers panel and tap undo once.
   - `TST-0003.4`
4. Tap redo once.
   - `TST-0003.5`
5. In the Layers panel, hide "Guides".
   - `TST-0003.6`
6. Show "Guides" again and close the Layers panel.
   - `TST-0003.7`

### Replacing old guides

Start: page A shows the guides of the first draw.

7. In the top quarter, draw two long lines that would meet off the right edge. Draw guides from them.
8. Bottom quarter: draw a nearly level line, crossed near each end by a line. Draw guides from all three.
   - `TST-0003.10`
9. Lasso the X, tap the light grey square on "Line colour", and tap "Draw".
   - `TST-0005.7`
10. In the Layers panel, delete "Guides".
   - `TST-0003.8`

### The guides screen and its layers

Start: page A has no "Guides" layer, and the Layers panel is closed.

11. Lasso the X and tap "Draw".
12. Lasso the X and scroll the rows to the end.
   - `TST-0005.2`
13. Tap the "Layer" row, write down the order of its list, and close the screen.
14. Open the Layers panel and compare its order with the plugin's list.
   - `TST-0005.19`
15. Close the panel. Lasso the X, tap the "Layer" row, choose "Sketch", and tap "Draw".
16. In the Layers panel, hide "Sketch", then show it again.
   - `TST-0005.21`
17. Lasso the X, tap the "Layer" row, tap "+ New layer", and tap the name field. Then close the screen.
   - `TST-0005.23`
18. Tap "Perspective" in the toolbar and tap "Draw fan".
   - `TST-0005.30`
   - `TST-0005.31`

### A full page

Start: page A has the layers "Guides" and "Sketch".

19. In the Layers panel, delete "Guides" and add layers until it refuses another. Make "Main Layer" current.
20. Lasso the X, tap the "Layer" row, tap "+ New layer", choose "Main Layer", tap ‹, and tap "Draw".
   - `TST-0005.28`
21. Tap "Perspective" in the toolbar, read the "Layer" row, and tap "Draw fan".
   - `TST-0005.34`
22. Lasso the X, keep "Old guides" on Replace, and tap "Draw". Then tap undo twice.
   - `TST-0017.10`

### Page B and the PDF

Start: page B shows the box face.

23. Write a short word next to the box face. At once, lasso both, tap "Perspective guides", then "Draw".
   - `TST-0003.19`
24. Open the PDF. Lasso its X, tap "Perspective guides", read the screen, and tap "Draw".
25. Close the PDF and open it again.
   - `TST-0003.15`

### A template on page C

Start: page C is open, and "Main Layer" is current.

26. Lasso the X in box 1 and watch the line above "Draw". Then choose "Curved" on "Lines" and tap "Draw".
   - `TST-0004.13`
   - `TST-0005.9`

### Undo on page C

Start: page C shows the curved guides in box 1.

27. Draw one stroke by hand on "Main Layer". Draw guides from the crosses in box 2 with "Straight" and "Keep".
   - `TST-0017.1`
28. Tap undo once, and look at the undo button.
   - `TST-0017.2`
29. Tap redo once.
   - `TST-0017.3`
30. Draw guides from the same crosses with "Old guides" on Replace.
   - `TST-0017.4`
31. Tap undo once, look, and tap it once more.
   - `TST-0017.5`
32. Tap undo twice more, and look at the page after each tap.
   - `TST-0017.6`
33. Draw guides from the X in box 1 with "Curved" and "Keep". Tap undo once, then redo once.
   - `TST-0017.7`
34. Draw guides from the crosses with "Straight", "Keep" and "Line width" 2.0. Tap undo once, then redo once.
   - `TST-0017.8`
35. Tap "Perspective", set "Line width" to 0.05 and "Old guides" to Replace, and tap "Draw fan". Tap undo once.
   - `TST-0017.9`

### The guides screen as a whole

Start: page A is open.

36. Lasso the X, look at the guides screen, then close it.
   - `TST-0005.33`

## Not covered here

Every step these four checks owe by hand is covered. The other steps of TST-0003, TST-0004 and TST-0005 run on the computer; each check lists them under "Where each step is checked".
