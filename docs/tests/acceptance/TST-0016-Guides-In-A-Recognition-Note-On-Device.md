---
type: "[[test]]"
id: TST-0016
title: "Guides in a real-time recognition note on a Supernote"
status: active
owner: user:edwin
created: 2026-12-18
updated: 2026-12-22
source: ["Edwin, 2026-12-18: \"Can we include the open issues (I think ISS 0003 and 0001 are fixed?) and FEAT-0008 and FEAT-0015 into this release? I think we should have enough information now for ISS-0005 and ISS-0006 has also been implemented now?\""]
scope: feature
level: acceptance
entrypoint: "Perspective guides lasso button and the toolbar's Perspective button, in a real-time recognition note"
command: ""
last_verified: ""
covers: ["[[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]]"]
issues: []
tasks: ["[[TASK-0104-A-Recognition-Note-Draws-Guides-As-A-PDF-Does]]", "[[TASK-0106-Run-Guides-In-A-Recognition-Note-On-Device]]"]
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

# Guides in a real-time recognition note on a Supernote

## Purpose
Shows on the tablet that Perspective Guides draws its guides in a real-time recognition note the way it does in a PDF, that the note does not turn the guides into text, whether the sticker route (one undo) works there, and what one tap on undo does afterwards.

## Setup
A real-time recognition note with a few lines of handwriting that the note has already turned into text, and room on the page for marks. Drawing Guides 1.2.42 is installed. A USB cable for the device log is optional; the steps can be read without it.

## Steps
1. On a page of the recognition note, draw two small crosses on a horizon, lasso them and tap "Perspective guides".
2. Read the screen's rows and its sentence, then tap "Draw".
3. Wait for the screen to close and look at the page.
4. Open the note's recognised text (the note's text view) and read it.
5. Write one more word by hand below the guides and wait for it to be recognised.
6. Tap the Supernote's undo once.
7. Tap "Perspective" in the toolbar on the same page, read the rows, and tap "Draw Fan".

## Expect
- Step 1: The page "Perspective guides" opens.
- Step 2: "Old guides", "Panel edges" and "Layer" are missing. A sentence says the note has no layers, so guides go on the page. Nothing about undo.
- Step 3: The screen closes by itself, and the guides are on the page, as in a PDF.
- Step 4: The recognised text is the same as before the draw. No guide line has become a letter, a word or a shape in it.
- Step 5: The new word is recognised as usual, also where it crosses a guide.
- Step 6: Write down what undo takes away. The last word goes first, then all the guides in one tap; older writing stays.
- Step 7: The fan screen has no "Old guides" row, and the fan is drawn on the page.

## More about the expected lines
The release test prints one short line for each step. What the longer lines said until 2026-12-22 is kept here. Step 1 had no line. Whoever reads the device log judges steps 3, 6 and 7 with this text.

- **Step 2.** The refusal sentence of 1.2.0 ("These notes have no layers, so Perspective Guides can't draw in them") is gone.
- **Step 3.** The device log (`PGLOG draw:` lines) names the route: "recognition note, sticker placed; undo works" when the device accepted the sticker, or "by way of insertPageElements, because" followed by "the sticker route was refused" or "no selection came for the sticker after two sends". Write down which. The screen closes by itself after either route (TASK-0117). After the second route only, the device log has a `PGLOG after draw:` line that holds, word for word: "Drawing here clears undo, so writing from before the guides can't be undone."
- **Step 6.** After a sticker draw one undo takes away all the guides (and not the handwriting from before them); the word of step 5 comes off first if it was written after. After an `insertPageElements` draw, undo may be greyed out, which passes, because the device log said so (Edwin accepted a cleared undo for this release on 2026-12-18, [[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]] open question 4). If that draw leaves undo working, the sentence is untrue and is taken out before the release.
- **Step 7.** The fan is drawn by the same route as step 3, and the undo sentence shows after it only when that route was the second.

## Not this check
- Guides in a standard note or a PDF: [[TST-0005-Redesigned-Guides-Screen-On-Device]].
- Undo of a drawing in a standard note: [[TST-0017-Undo-A-Drawing-On-Device]].
