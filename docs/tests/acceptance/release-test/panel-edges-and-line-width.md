---
type: "[[reference]]"
title: "Procedure — Panel edges and line width"
status: active
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
section: "Panel edges and line width"
requires:
  2: [1]
  3: [2]
  4: [2]
  5: [2]
  6: [5]
  7: [6]
  9: [8]
  12: [11]
  13: [11, 12]
  14: [11, 13]
  15: [11, 14]
  17: [16]
  19: [11, 13, 18]
  20: [11]
  22: [21]
  23: [22]
  24: [22]
  25: [21]
  29: [25, 26, 27, 28]
  30: [25]
  33: [32]
setup_for:
  usb: all
  marks: all
  from: all
  page-d: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  page-e: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20]
  page-old: [21, 22, 23, 24, 25, 26, 30, 31]
  page-f: [27, 29, 28]
  page-g: [32, 33]
related: ["[[TST-0007-Drawn-Panels-On-Device]]", "[[TST-0009-Panel-Edges-From-Several-Layers-On-Device]]", "[[TST-0010-Line-Width-On-Device]]", "[[TASK-0077-Run-Panel-Edges-From-Several-Layers-On-Device]]", "[[TASK-0080-Run-Line-Width-On-Device]]"]
tags: [release-test, procedure]
---

# Procedure — Panel edges and line width

Every step of TST-0007, TST-0009 and TST-0010. All pages use the comic template with four horizontal boxes, so the panels are easy to compare.

## Setup

- [usb] Keep the Supernote connected by USB. The agent takes screenshots of the "Line width" list and of the wide guides beside the pen lines; keep the screen open until it has them.
- [marks] Draw every mark with Smart Straight Line: hold the pen still at the end of a stroke until the line straightens.
- [from] "Draw guides from" marks means: lasso them, tap "Perspective guides" in the lasso menu, then tap "Draw". A "Panel edges" choice stays until a step changes it.
- [page-d] Page D is new. On "Main Layer", with a pen about as thick as the template lines, split box 1 into a left and a right half with a straight line from its top line to its bottom line. Cover the template line between boxes 2 and 3 with white pen, from edge to edge. Then add a layer "Layer 2" and make it current; every mark on this page goes there.
- [page-e] Page E is new. Add a layer "Panels 2" and above it a layer "Sketch". Make "Sketch" current.
- [page-old] The page with the guides that Perspective Guides 1.2.0 drew on 17 December. If its marks are gone, draw one X in that panel.
- [page-f] Page F is new, with an X in each of its four boxes.
- [page-g] Page G is new, and all its boxes are empty. The next section uses its other boxes.

## Steps

### Drawn panels on page D

Start: page D is open and "Layer 2" is current.

1. Draw two Xs in the left half of box 1. Lasso them and tap "Perspective guides".
2. Under "Panel edges", tick only "Main Layer". Tap ‹, then tap "Draw".
   - `TST-0007.1`
3. Draw one X in the right half of box 1, and draw guides from it.
   - `TST-0007.2`
4. Erase the marks in the left half. Draw two new Xs there and draw guides from them.
   - `TST-0007.3`
5. Draw two Xs in the joined boxes 2 and 3, and draw guides from them.
   - `TST-0007.4`
6. On "Layer 2", draw a straight line across the joined boxes. Draw guides from the same Xs again.
   - `TST-0007.5`
7. Lasso the same Xs and tap "Perspective guides". Read the "Panel edges" row, tap it, and then close the screen.
   - `TST-0007.9`
8. In box 4, draw a small freehand loop with an X on each side. Draw guides from the Xs.
   - `TST-0007.6`
9. Draw two Xs in box 4 away from the loop, and draw guides from them.
   - `TST-0007.7`
10. Draw two new Xs in the left half of box 1. Tick only "Background Layer", and draw guides from them.
   - `TST-0007.8`

### Panel edges from several layers on page E

Start: page E is open and "Sketch" is current.

11. Draw two crosses in box 2. Lasso them, tap "Perspective guides", and tap the "Panel edges" row.
   - `TST-0009.1`
12. Tick and untick a few lines. Leave only "Background Layer" and "Main Layer" ticked.
   - `TST-0009.2`
13. Close the screen. Split box 2 with a straight line on "Panels 2". On "Sketch", draw guides from the crosses.
   - `TST-0009.3`
14. Lasso the crosses, tick "Panels 2" as well, tap ‹, read the "Panel edges" row, and tap "Draw".
   - `TST-0009.4`
15. Lasso the crosses, untick "Background Layer", tap ‹, and tap "Draw".
   - `TST-0009.5`
16. On "Main Layer", draw a closed box of four straight lines that covers parts of boxes 3 and 4.
17. On "Sketch", draw a cross inside it. Lasso it, tick only "Main Layer", tap ‹, and tap "Draw".
   - `TST-0009.6`
18. On "Main Layer", paint white over part of the line that splits box 2.
19. On "Sketch", lasso the crosses. Tick "Background Layer", "Main Layer" and "Panels 2", tap ‹, and tap "Draw".
   - `TST-0009.7`
20. Lasso the crosses, untick everything, tap ‹, read the row, and tap "Draw".
   - `TST-0009.8`

### Line width over the old guides

Start: the page with the 1.2.0 guides is open.

21. Lasso the marks and tap "Perspective guides". Tick "Background Layer" and "Main Layer" under "Panel edges", and tap ‹.
22. Read the rows, then tap the box on the "Line width" row.
   - `TST-0010.1`
23. Scroll the list to its end.
   - `TST-0010.9`
24. Tap somewhere outside the list. Then tap the box again.
   - `TST-0010.10`
25. Pick 1.0. Choose "Horizon: Thick" and "Old guides: Replace", and tap "Draw".
   - `TST-0010.2`
26. Beside a guide, draw a straight line with the pen at 1.0. Beside the horizon, draw one at 1.5.

### More widths on page F

Start: page F is open.

27. Draw guides at 0.05 in box 1, at 0.075 in box 2, and at 0.1 in box 3.
   - `TST-0010.4`
28. Draw guides at 2.0 in box 4, with "Horizon: Thick".
   - `TST-0010.7`
29. Draw a pen line at 0.1 beside a guide in box 3, and one at 2.0 in box 4.
   - `TST-0010.3`

### Finding wide guides again

Start: the page with the 1.0 guides is open.

30. Lasso the marks again with some of the 1.0 guides inside the lasso, and draw at 0.3.
   - `TST-0010.5`
31. Tap "Perspective" in the toolbar, tap the "Line width" box, pick 0.5, and tap "Draw Fan".
   - `TST-0010.8`
32. On page G, draw a cross in box 1 in grey, with the pen at 0.5. Draw guides from it.
33. Draw guides from the same cross again, with "Old guides" on Replace.
   - `TST-0010.6`

## Not covered here

Every step of TST-0007, TST-0009 and TST-0010 is covered. TST-0007 ticks only "Main Layer" or only "Background Layer"; the drawing with both ticked, which TASK-0077 asks for, is a step of [[TST-0020-Other-Fixes-Of-2-0-0-On-Device]] in the next section.
