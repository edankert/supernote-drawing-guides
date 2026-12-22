---
type: "[[reference]]"
title: "Procedure — A recognition note"
status: active
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
section: "A recognition note"
requires:
  2: [1]
  3: [1]
  4: [3]
  5: [3]
  6: [3, 5]
setup_for:
  usb: all
  note: all
  marks: [1]
related: ["[[TST-0016-Guides-In-A-Recognition-Note-On-Device]]", "[[TASK-0106-Run-Guides-In-A-Recognition-Note-On-Device]]"]
tags: [release-test, procedure]
---

# Procedure — A recognition note

Every step of TST-0016, in the real-time recognition note that the last section opened.

## Setup

- [usb] Keep the Supernote connected by USB. The agent reads from the device log which way the guides went in, and that decides whether a greyed-out undo passes.
- [note] The real-time recognition note of the last section is open, with a few lines of handwriting already turned into text and free room below them.
- [marks] Draw every mark with Smart Straight Line: hold the pen still at the end of a stroke until the line straightens.

## Steps

### Guides in the note

Start: the recognition note is open, and nothing was drawn in it by the plugin.

1. Draw two small crosses on a horizon, lasso them, and tap "Perspective guides".
   - `TST-0016.1`
2. Read the rows and the sentence.
   - `TST-0016.2`
3. Set "Lines" to "Straight" and tap "Draw". Wait for the screen to close, and look at the page.
   - `TST-0016.3`
4. Open the note's recognised text and read it.
   - `TST-0016.4`
5. Write one more word by hand below the guides, and wait until the note recognises it.
   - `TST-0016.5`
6. Tap undo once and look. Then tap it once more and look again.
   - `TST-0016.6`
7. Tap "Perspective" in the toolbar, read the rows, and tap "Draw fan".
   - `TST-0016.7`

## Not covered here

Every step of TST-0016 is covered.
