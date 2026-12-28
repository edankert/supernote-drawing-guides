---
type: "[[reference]]"
title: "Procedure — The new look"
status: active
owner: user:edwin
created: 2026-12-23
updated: 2026-12-23
section: "The new look"
requires:
  2: [1]
  3: [1]
  4: [1]
  5: [1]
  9: [8]
  10: [8]
  12: [11]
setup_for:
  usb: all
  page: all
  bold: [1]
  messages: [1, 6, 7]
related: ["[[TST-0022-Supernotes-Look-On-Device]]", "[[TST-0023-Help-Pages-On-Device]]", "[[TASK-0132-The-New-Look-Runs-On-The-Tablet]]"]
tags: [release-test, procedure]
---

# Procedure — The new look

The steps of TST-0022 and TST-0023. They come right after the installation, because every later section uses these screens. The other four plugins copy this look once it is approved here.

## Setup

- [usb] Keep the Supernote connected by USB. The agent takes a picture of each screen; keep each open until it has one.
- [page] Page 1 of the copied note of the last section is open. The two crosses are still in one of its panels.
- [bold] The names of the rows are bold as a trial. Say whether they should stay bold; a "no" does not fail the step.
- [messages] All messages now stand right under the title bar. Say whether that is the right place for them.

## Steps

### The guides screen and the pages behind its rows

Start: page 1 of the copied note is open.

1. Lasso the crosses and tap "Perspective guides". Read the whole screen at the distance you normally hold the tablet.
   - `TST-0022.1`
2. Tap the "Panel edges" row, tick and untick a line, and tap ‹.
   - `TST-0022.2`
3. Tap the "Layer" row, look at the page, and tap ‹.
   - `TST-0022.3`
4. Tap the "Line width" box, look at the list, and pick the value that has the ✓.
   - `TST-0022.4`
5. Tap "Cancel".
   - `TST-0022.5`

### During a draw

Start: page 1 of the copied note is open, and no plugin screen is.

6. Tap "Perspective", set "Number of lines" to 96, and tap "Draw Fan". Tap "Cancel" once while it draws.
   - `TST-0022.6`
7. Tap "Composition guides", pick a panel, tap "Guides", tick two guides, tap ‹, and tap "Draw".
   - `TST-0022.7`

### The help pages

Start: page 1 of the copied note is open, and no plugin screen is.

8. Tap "Perspective", set "Number of lines" to 48, and tap the "?" under "Draw Fan".
   - `TST-0023.1`
9. Read the whole page, down to its end.
   - `TST-0023.2`
10. Tap ‹, look at "Number of lines", and tap "Cancel".
   - `TST-0023.3`
11. Tap "Composition guides", tap a panel, and tap the "?" under "Draw".
   - `TST-0023.4`
12. Read the whole page, tap ‹, and tap "Cancel".
   - `TST-0023.5`

## Not covered here

Every step of TST-0022 and TST-0023 is covered.
