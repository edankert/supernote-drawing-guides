---
type: "[[issue]]"
id: ISS-0014
title: "In a real-time recognition note the guides ignore the panels of the template"
status: open
phase:
owner: unassigned
created: 2026-12-28
updated: 2026-12-28
source: ["Edwin, 2026-12-28, after two draws in a recognition note: \"On a recoginition note, the template is not taken into account but the text is still recoginsable.\"", "Edwin, 2026-12-28: \"Raise the template for recoginition notes as an issue, do not fix.\""]
reported_by: "user:edwin"
question: ""
severity: low
component: "src/PerspectiveScreen.tsx (the ticked sources), src/supernote.ts (prepareTemplateRegion, readTemplateInkMap)"
parent: ""
related: ["[[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]]", "[[FEAT-0009-Panel-Edges-From-Several-Layers]]", "[[TASK-0104-A-Recognition-Note-Draws-Guides-As-A-PDF-Does]]"]
tests: []
---

# In a real-time recognition note the guides ignore the panels of the template

## Problem
In a standard note the guides stop at the borders of the panel that holds the marks, also when those borders come from the template. In a real-time recognition note they run over the whole page. Edwin saw this on the tablet on 2026-12-28 with build 1.2.42.

## Cause
The plugin does this on purpose. It treats a recognition note as a PDF: no rows "Old guides", "Panel edges" and "Layer". `PerspectiveScreen.tsx` therefore ticks no source of panel borders in such a note, so the template is never read. [[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]], open question 2, chose this and said to look at it again if panels in recognition notes turn out to matter.

## Not known
Whether the Supernote gives the plugin the template of a recognition note. The plugin would ask with `getNotePageTemplate` and `generateNoteTemplatePng`. Neither needs layers, but neither has been tried in such a note.

## What helps until then
Draw a frame around the marks and lasso it with them. The guides stay inside the frame. (A computer test covers this for a standard note; it was not tried in a recognition note.)

## Next Actions
- [ ] Not to be fixed now, as Edwin decided on 2026-12-28.
- [ ] When it is picked up: try the two template calls in a recognition note first. If they answer, show "Panel edges" there with the template as its only line.
