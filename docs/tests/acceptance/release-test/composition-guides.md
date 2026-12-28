---
type: "[[reference]]"
title: "Procedure — Composition guides"
status: active
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
section: "Composition guides"
requires:
  5: [4]
  6: [5]
  7: [5]
  9: [5, 8]
  10: [9]
  11: [9]
  13: [12]
  15: [14]
  16: [15]
  19: [18]
  22: [21]
setup_for:
  usb: all
  page: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]
  ruled: [21, 22]
  drawing: [23]
  recognition: [24]
related: ["[[TST-0019-Composition-Guides-On-Device]]", "[[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]"]
tags: [release-test, procedure]
---

# Procedure — Composition guides

Every step of TST-0019, on page 2 of the note that the first section copied.

## Setup

- [usb] Keep the Supernote connected by USB. The agent reads the times from the device log.
- [page] Page 2 of the note from the first section uses the comic template with a tall panel, a wide panel and a panel at the edge. On "Main Layer", draw a small cross of two short straight lines in the wide panel and a dark area in the tall panel. On a second layer, draw one straight line that divides another panel in two. Make "Main Layer" current again.
- [ruled] Use the ruled page of the last section.
- [drawing] Have a page with a drawing in which one box is closed on all sides and takes about an eighth of the page.
- [recognition] Have a real-time recognition note with a few lines of handwriting that it has turned into text, and free room below them. The next section uses it too.

## Steps

### Picking panels and guides

Start: page 2 is open, and "Main Layer" is current.

1. Draw one stroke by hand. Tap "Composition guides", and tap a panel as soon as the picture shows.
   - `TST-0019.1`
2. Tap the panel again, then tap outside every panel. Look at the picture, the rows and "Draw".
   - `TST-0019.2`
3. Open "Panel layers", tick the second layer, tap ‹, and tap one half of the divided panel.
   - `TST-0019.3`
4. Tap that half again. Then pick the tall panel and the wide panel, and tap "Guides".
5. Tick "Rule of thirds" and "Golden spiral", and set "Fit" to "On the cross". Look at the list's foot.
   - `TST-0019.4`
6. Scroll the list to its end.
   - `TST-0019.5`
7. Tap ‹ and look at the picture.
   - `TST-0019.6`

### One draw and undo

Start: the picture shows guides in the tall and the wide panel.

8. Pick the panel at the edge and tap "Guides". Untick what is ticked, tick "Armature", and tap ‹.
9. Tap "Draw".
   - `TST-0019.7`
10. Tap undo until the guides are gone, then redo until they are back.
   - `TST-0019.8`
11. Tap undo until your first stroke is gone too, then redo until all is back.
   - `TST-0019.9`

### Other guides in a panel

Start: the note shows the guides of all three panels.

12. Tap "Composition guides", pick the tall panel, tap "Guides", tick only "Golden triangles", and tap ‹.
13. Choose White under "Line colour" and 0.3 under "Line width", and tap "Draw".
   - `TST-0019.10`
14. On layer "Guides", draw one stroke across the wide panel's guides, inside that panel. Make "Main Layer" current again.
15. Give the wide panel "Golden section", keep "Old guides" on Replace, and tap "Draw".
   - `TST-0019.11`
16. Tap undo twice. If something goes, tap redo until it is back.
   - `TST-0019.12`

### Clearing

Start: the note shows guides in all three panels.

17. Tap "Composition guides", pick the edge panel, and tap "Clear". Pick it again. Tap "Cancel" and look at the note.
   - `TST-0019.13`
18. Tap "Composition guides", pick the edge panel and the tall panel, tap "Clear", and tap "Draw".
   - `TST-0019.14`
19. Tap undo until the guides are back. If undo is greyed out, write that down.
   - `TST-0019.15`
20. Give the edge panel "Grid", set "Old guides" to Keep, and tap "Draw".
   - `TST-0019.16`

### Pages without panels

Start: the ruled page is open.

21. Tap "Composition guides". Look at the picture and the message.
   - `TST-0019.17`
22. Tap "Guides", tick only "Rule of thirds", tap ‹, and tap "Draw". Then hide the layer "Guides".
   - `TST-0019.18`
23. On the page with the drawing, tap "Composition guides". Tap inside the box, then tap outside it.
   - `TST-0019.19`
24. Open the recognition note and tap "Composition guides".
   - `TST-0019.20`

## Not covered here

Every step of TST-0019 is covered. What the computer tests cover instead is listed in the check, under "Not this check".
