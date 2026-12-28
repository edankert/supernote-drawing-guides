---
type: "[[issue]]"
id: ISS-0016
title: "Composition guides cannot be drawn in a PDF or in a real-time recognition note"
status: open
phase:
owner: unassigned
created: 2026-12-28
updated: 2026-12-28
source: ["Edwin, 2026-12-28: \"create an issue about composition guides, they should also work on a pdf and a real time recognition note.\""]
reported_by: "user:edwin"
question: ""
severity: medium
component: "index.js, src/composition/plan.ts, src/composition/supernote.ts, the composition screen"
parent: ""
related: ["[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]", "[[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]]", "[[TASK-0104-A-Recognition-Note-Draws-Guides-As-A-PDF-Does]]", "[[ISS-0014-A-Recognition-Note-Ignores-The-Panels-Of-Its-Template]]"]
tests: []
---

# Composition guides cannot be drawn in a PDF or in a real-time recognition note

## Problem
Composition guides work in standard notes only. Perspective guides also work in PDFs and in real-time recognition notes (notes that turn handwriting into text). Edwin wants composition guides to work in both as well.

## Cause
The plugin refuses both on purpose. In a PDF the "Composition" button is not there at all, because `index.js` registers both of its buttons for notes only. In a recognition note the button is there, but the screen says that it cannot draw. `src/composition/plan.ts` holds the two messages: composition guides are drawn "in notes only, not in a PDF", and a recognition note has "no layers, so Drawing Guides can't draw in them". The composition half came from Composition Guides, which always drew on a layer.

The perspective half met the same limit and got past it. In a PDF or a recognition note it draws on the page itself and leaves out the rows "Old guides", "Panel edges" and "Layer" ([[TASK-0104-A-Recognition-Note-Draws-Guides-As-A-PDF-Does]]).

## Expected
- In a PDF and in a recognition note, "Composition" opens the same screen and "Draw" puts the guides on the page.
- The user can pick the whole page. Panels can be picked too, where the plugin can find them.
- The rows that need layers are not shown, as on the perspective screens.

## Not known
- **How panels are found there.** In a standard note the plugin reads the layers and the template. A PDF has neither, and nobody has tried to read the template of a recognition note ([[ISS-0014-A-Recognition-Note-Ignores-The-Panels-Of-Its-Template]]). The whole page as the only choice may have to be the first step.
- **What the picture of the page can show** in a PDF.
- **Undo.** A perspective draw in a recognition note can be undone, and one in a PDF cannot. Composition guides probably do the same; this was not tried.

## What helps until then
Use a standard note for composition guides.

## Next Actions
- [ ] Try on the tablet what the plugin can read of a page in a PDF and in a recognition note.
- [ ] Decide with Edwin whether the whole page alone is enough for a first version.
- [ ] Change the limits in the README, the help page and the InkHub description when it works.
