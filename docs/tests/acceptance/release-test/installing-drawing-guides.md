---
type: "[[reference]]"
title: "Procedure — Installing Drawing Guides"
status: active
owner: user:edwin
created: 2026-12-22
updated: 2026-12-27
section: "Installing Drawing Guides"
requires:
  2: [1]
  6: [5]
  8: [7]
  10: [9]
  15: [14]
setup_for:
  old: all
  old-b: all
  marks: [5]
  page: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13]
  fresh: [14, 15, 16]
  pdf: [17]
related: ["[[TST-0018-Drawing-Guides-On-Device]]", "[[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]"]
tags: [release-test, procedure]
---

# Procedure — Installing Drawing Guides

The steps of TST-0018. They come first, because they need the old Perspective Guides and the separate Composition Guides plugin still installed. Every later section uses the build installed here.

## Setup

- [old] Before you install anything, find the page with the guides that Perspective Guides 1.2.0 drew on 17 December. Draw nothing on it. "Panel edges and line width" needs it, and only 1.2.0 can make it again.
- [old-b] Also before you install: on a page with a comic template, draw a cross in a panel at the page's edge, and draw guides from it. Use Perspective Guides 1.2.10 or later. "Guides as pen strokes" needs this page.
- [marks] Draw every mark with Smart Straight Line: hold the pen still at the end of a stroke until the line straightens.
- [page] Copy a note that uses a comic template with a tall panel, a wide panel and a panel at the edge of the page. Page 1 of the copy needs one empty panel. Do not use the template with four horizontal boxes: a later step needs that one unread.
- [fresh] Have two pages of a note that have no layer "Guides".
- [pdf] Have a PDF on the tablet with a small X drawn on a blank page. Two later sections use it too.

## Steps

### Swapping the plugins

Start: the old Perspective Guides and Composition Guides are both installed.

1. On each page you keep with composition guides, open Composition Guides, tap "Clear all", then tap "Draw".
2. Under Settings → Apps → Plugins, uninstall Composition Guides.
   - `TST-0018.1`
3. In the same place, install `DrawingGuides.snplg` and read the plugin list.
   - `TST-0018.2`

### Both kinds of guides in one panel

Start: page 1 of the copied note is open.

4. Tap "Composition guides" in the toolbar and close it. Then tap "Perspective" and close it.
   - `TST-0018.3`
5. In the empty panel, draw two crosses on a horizon. Lasso them and read the lasso menu.
6. Tap "Perspective guides", then tap "Draw".
   - `TST-0018.4`
7. Lasso something in the same panel, tap "Composition", and look at the picture.
8. Tap "Guides", tick "Rule of thirds", tap ‹, and tap "Draw".
   - `TST-0018.5`
9. Lasso the crosses again, with some of the new lines inside the lasso, and tap "Perspective guides".
10. Change "Number of lines", keep "Old guides" on Replace, and tap "Draw".
   - `TST-0018.6`
11. Tap "Perspective", keep Replace, and tap "Draw Fan". Tap undo until it is gone, then redo until it is back.
   - `TST-0018.7`
12. Tap "Composition guides", pick the panel, change its guide to "Golden section", and tap "Draw".
   - `TST-0018.8`
13. Tap "Composition guides" again, tap "Clear All", and tap "Draw".
   - `TST-0018.9`

### A page without the layer "Guides"

Start: a page without the layer "Guides" is open, on Main Layer.

14. Draw two crosses, lasso them, tap "Perspective guides" and "Draw". Then hide the layer "Guides".
   - `TST-0018.11`
15. Show the layer again. Tap undo, look at page and layer list, and do both once more.
   - `TST-0018.12`
16. On the other such page, draw with "Composition guides", hide the layer, then undo twice.
   - `TST-0018.13`

### The PDF

Start: the PDF is open.

17. Look at the plugin's buttons in the toolbar.
   - `TST-0018.10`

## Not covered here

Every step of TST-0018 is covered.
