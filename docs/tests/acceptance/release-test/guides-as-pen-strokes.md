---
type: "[[reference]]"
title: "Procedure — Guides as pen strokes"
status: active
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
section: "Guides as pen strokes"
requires:
  2: [1]
  3: [1]
  4: [3]
  5: [4]
  6: [5]
  7: [6]
  8: [7]
  10: [9]
  11: [10]
  13: [12]
  14: [13]
  15: [14]
  17: [8, 16]
setup_for:
  usb: all
  marks: all
  rows: all
  page-a: [1, 2, 3, 4, 5, 6, 7, 8, 16, 17]
  page-b: [9, 10, 11]
  page-c: [12, 13, 14, 15]
  pdf: [18]
related: ["[[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]]", "[[TASK-0128-Run-Pen-Stroke-Guides-On-The-Tablet]]"]
tags: [release-test, procedure]
---

# Procedure — Guides as pen strokes

Every step of TST-0021. Guides are now written like strokes of the pen, which is faster; this section looks at what that changes.

## Setup

- [usb] Keep the Supernote connected by USB. The agent reads the draw times from the device log.
- [marks] Draw every mark with Smart Straight Line: hold the pen still at the end of a stroke until the line straightens.
- [rows] Set "Line width" to 0.05 and "Lines" to Straight, and keep "Old guides" on Replace.
- [page-a] Page A is a new page with the blank template. Draw two crosses on one level, far apart, both well inside the page.
- [page-b] Page B is the page with guides of the old version that you prepared in the first section.
- [page-c] Page C is a new page with a comic template that has a panel at the edge of the page.
- [pdf] Use the PDF of the first section, with the small X.

## Steps

### Straight guides on page A

Start: page A is open, and "Main Layer" is current.

1. Lasso both crosses, tap "Perspective guides", set "Number of lines" to 24, and turn "Floor grid" on.
2. Tap "Draw".
   - `TST-0021.1`
3. Look closely at the guides, at the page's edge and where many meet at a cross.
   - `TST-0021.2`
4. Close the note and open it again.
   - `TST-0021.3`
5. Lasso both crosses with the guides under them, and tap "Perspective guides". Read the sentence, then tap "Draw".
   - `TST-0021.4`
6. Tap undo until the new guides are gone, then until the old ones are back.
   - `TST-0021.5`

### Curved guides on page A

7. Lasso one cross, tap "Perspective guides", and choose "Curved" under "Lines".
8. Tap "Draw", and look along the widest and the smallest curves.
   - `TST-0021.6`

### Guides of the old version on page B

Start: page B is open.

9. Lasso the cross in the panel with the old guides, tap "Perspective guides", and choose "Straight".
10. Tap "Draw".
   - `TST-0021.7`
11. Tap undo until the new guides are gone, then until the old ones are back.
   - `TST-0021.8`

### A spiral on page C

Start: page C is open.

12. Tap "Composition guides", pick the panel at the edge, and tick only "Golden spiral".
13. Tap "Draw", and look along the whole spiral.
   - `TST-0021.9`
14. Open "Composition guides" again, pick that panel, tap "Clear", and tap "Draw".
15. Tap undo until the spiral is back.
   - `TST-0021.10`

### The eraser, and a PDF

Start: page A is open.

16. Open the layer "Guides" and rub out a part of one guide. Go back to "Main Layer".
   - `TST-0021.11`
17. Lasso both crosses, tap "Perspective guides", choose "Straight", and tap "Draw".
   - `TST-0021.12`
18. In the PDF, lasso the X, tap "Perspective guides", choose "Curved", and tap "Draw".
   - `TST-0021.13`

## Not covered here

Every step of TST-0021 is covered.
