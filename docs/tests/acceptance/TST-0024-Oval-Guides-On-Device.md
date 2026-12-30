---
type: "[[test]]"
id: TST-0024
title: "Ovals in perspective on a Supernote, from a drawn square and from a rough oval"
status: active
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["Edwin, 2026-12-29: \"Okay, build Option 1 and 2! Leave 3 for later but probably not since there are many issues with this potentially.\""]
scope: feature
level: acceptance
entrypoint: "Oval lasso button"
command: ""
last_verified: 2026-12-30
covers: ["[[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]]"]
issues: []
tasks: ["[[TASK-0168-Try-The-Ovals-On-The-Tablet]]", "[[TASK-0171-Ovals-Get-A-Lasso-Button-Of-Their-Own]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[TST-0003-Guides-From-Marks-On-Device]]"]
area: "Guides screen"
after: ["[[TST-0003-Guides-From-Marks-On-Device]]"]
---

# Ovals in perspective on a Supernote, from a drawn square and from a rough oval

## Purpose
Shows on the tablet that both ways give an oval that looks right and is useful to draw over. It also shows three things a computer test cannot: a circle made by the plugin Snap, a PDF, and a real-time recognition note.

First done by Edwin on 2026-12-29 with build 2.0.1 ([[TASK-0168-Try-The-Ovals-On-The-Tablet]]). Step 9 came with build 2.0.5.

## Setup
The build of [[TASK-0168-Try-The-Ovals-On-The-Tablet]] is installed. A standard note with an empty page is open. Have a PDF and a real-time recognition note at hand. Snap is needed for step 6 only.

## Steps
1. Draw a floor tile with four straight lines, lasso it, tap "Oval", then "Draw".
2. Tap undo until the oval is gone.
3. Draw a box. Lasso it, tap "Oval" and "Draw". Lasso it again, tap "Perspective" and "Draw".
4. With the pen, draw a rough oval on the floor of those guides. Lasso it and tap "Oval".
5. Change "Lies on", look at the preview, change it back, and tap "Draw".
6. Make a circle with Snap over the guides, lasso it, and tap "Oval".
7. Do steps 1 and 4 on a page of a PDF.
8. Do steps 1 and 4 in a real-time recognition note.
9. Draw a clearly crooked box, lasso two sides that share an edge, and tap "Oval".

## Expect
- Step 1: One smooth oval touches all four sides of the tile. Two centre lines cross in it.
- Step 2: The oval goes away, and the four lines you drew stay.
- Step 3: Each side of the box that you see has its own oval, and the ovals stay when the guides are drawn.
- Step 4: A screen opens with your oval in grey, the corrected one in black, and "Lies on" on "Floor".
- Step 5: The preview changes with each choice. After "Draw" the corrected oval is on the page, and your own oval and the guides are still there.
- Step 6: The same screen opens, with an oval in the place of the circle.
- Steps 7 and 8: The same as in the note, or a plain message that says why not.
- Step 9: The band says that the lines are not in correct perspective, and "Draw" still works.

## Not this check
- The place of the oval to the pixel, and every message: computer tests cover those.
- Guides without ovals: [[TST-0003-Guides-From-Marks-On-Device]].
