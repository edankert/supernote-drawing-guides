---
type: "[[test]]"
id: TST-0017
title: "Undo a drawing on a Supernote"
status: active
owner: user:edwin
created: 2026-12-18
updated: 2026-12-22
source: ["Edwin, 2026-12-18: \"Can we include the open issues (I think ISS 0003 and 0001 are fixed?) and FEAT-0008 and FEAT-0015 into this release? I think we should have enough information now for ISS-0005 and ISS-0006 has also been implemented now?\""]
scope: feature
level: acceptance
entrypoint: "Perspective guides lasso button and the toolbar's Perspective button, then the Supernote's undo"
command: ""
last_verified: ""
covers: ["[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]"]
issues: []
tasks: ["[[TASK-0107-Guides-Go-On-The-Page-As-One-Sticker]]", "[[TASK-0108-Replace-Takes-Old-Guides-Away-With-The-Lasso]]", "[[TASK-0110-Run-Undo-Of-A-Drawing-On-Device]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[TST-0003-Guides-From-Marks-On-Device]]", "[[TST-0004-Curved-Guides-On-Device]]"]
area: "Note page"
after: ["[[TST-0003-Guides-From-Marks-On-Device]]"]
---

# Undo a drawing on a Supernote

## Purpose
Shows on the tablet that the Supernote's own undo takes a whole drawing of guides away in one step, that the next step brings back the guides a Replace took away, and that the user's own strokes from before the draw can still be undone.

## Setup
Drawing Guides 1.2.42 is installed. A standard note page with the comic template is open. The page has a "Guides" layer with guides from an earlier draw of this build, and Edwin draws one stroke of his own on "Main Layer" just before step 1. A USB cable for the device log helps: the note app logs its undo list as `RedoUndoStack … undoList <n>` (`../supernote-plugins-common/docs/reference/REF-0004-Notes-Lasso-And-SDK-Behaviour.md`, "Undo").

## Steps
1. Lasso marks for two-point guides and tap "Perspective guides" with "Old guides: Keep". Wait for the screen to close.
2. Tap undo until the new guides are gone, and count the taps. Look at the undo button.
3. Tap redo until the guides are back.
4. Tap "Perspective guides" again on the same marks with "Old guides: Replace". Wait for the screen to close.
5. Tap undo until the new guides are gone. Then tap undo until the old ones are back.
6. Tap undo until your own stroke goes, and look at the page after each tap.
7. Repeat step 1 with "Lines: Curved" and one point (fish-eye).
8. Repeat step 1 with "Line width" at 2.0.
9. On the toolbar's "Perspective" screen, tap "Draw Fan", then tap undo until the fan is gone.
10. On a layer that holds the user's own lines (a full page, where the guides go on the current layer), draw guides with "Old guides: Replace", then tap undo until those guides go.

## Expect
- Step 1: The screen closes by itself. The new guides are on the page, together with the old ones.
- Step 2: All new guides go at once, at the second tap. The undo button is still active.
- Step 3: The guides come back, all of them, and they stay on the "Guides" layer.
- Step 4: The screen closes by itself, and the new guides replace the old ones.
- Step 5: The new guides go all at once. After that, the guides that Replace took away come back.
- Step 6: The older guides go first, all at once. Then your own stroke from before the draws goes.
- Step 7: The curved guides keep their curves after the draw, after undo and after redo.
- Step 8: The wide guides keep their width after the draw and after redo.
- Step 9: The fan goes away all at once.
- Step 10: Your own lines on that layer are never removed. The screen closes by itself.

## More about the expected lines
The release test prints one short line for each step. What the longer lines said until 2026-12-22 is kept here. Steps 1 and 4 had no line.

- **Step 6 was corrected on 2026-12-22, before anyone ran it.** It said one tap, but the guides of step 1 are still a step of their own on the undo list, so the stroke goes with the second tap. The step shows that the history from before a draw survives the draw.
- **Step 10.** If the plugin could not tell its guides apart from the user's lines there, the draw worked the old way and the screen closed by itself. The device log's `PGLOG after draw:` line then says that undo will not take this drawing away (TASK-0117). Nothing on the screen says so.
- **Step 10 needs a full page with no "Guides" layer.** Only then do the guides start on the layer you are drawing on (`defaultLayerChoice` in `src/plan.ts`).

- **The number of taps was corrected on 2026-12-24, before anyone ran the steps.** Opening the guides' layer and going back are undo steps of their own, and they show nothing on the page ([[TASK-0139-The-Help-Says-How-Many-Undo-Taps-A-Drawing-Takes]]).

## Not this check
- Undo in a PDF or in a real-time recognition note: [[TST-0016-Guides-In-A-Recognition-Note-On-Device]] step 6 records it; a PDF page is recorded in [[TASK-0110-Run-Undo-Of-A-Drawing-On-Device]].
- Guides that carry the tag: [[TST-0003-Guides-From-Marks-On-Device]] through [[TASK-0096-Run-The-Fixes-On-The-Tablet]].
