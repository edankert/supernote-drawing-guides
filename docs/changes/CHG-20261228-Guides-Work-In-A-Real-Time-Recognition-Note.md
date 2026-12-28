---
type: "[[change]]"
id: CHG-20261228-Guides-Work-In-A-Real-Time-Recognition-Note
title: "Perspective guides also work in a real-time recognition note"
status: merged
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Edwin, 2026-12-17: \"I think if we allow to use guides on a pdf then we should also allow on a real-time note with the same layer limitations, suggest and create feature.\"", "Edwin, 2026-12-28: \"the text is still recoginsable. Undo works.\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: ["[[ISS-0014-A-Recognition-Note-Ignores-The-Panels-Of-Its-Template]]"]
features: ["[[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0104-A-Recognition-Note-Draws-Guides-As-A-PDF-Does]]", "[[TASK-0106-Run-Guides-In-A-Recognition-Note-On-Device]]"]
---

# Perspective guides also work in a real-time recognition note

## Summary
Perspective Guides 1.2.0 refused to draw in a real-time recognition note. Now both perspective screens draw there. The guides go on the page with the writing, because such a note has no layers, and undo takes them away. The panels of the note's template are not used: the guides cover the page, or the frame in the lasso ([[ISS-0014-A-Recognition-Note-Ignores-The-Panels-Of-Its-Template]]).

## Impact
- [[SUR-0001-Guides-Screen]]: In a real-time recognition note "Draw" works. The rows "Old guides", "Panel edges" and "Layer" are missing, and a sentence says why.
- [[SUR-0002-Fan-Screen]]: "Draw Fan" works in a real-time recognition note.

## Evidence
- Edwin drew twice in such a note on 2026-12-28 with build 1.2.42. The recognised text stayed readable and undo worked.
- "Draw Fan" was tried only by a computer test.

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: new
- issues: new
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: updated
- changes: new
- snapshot: updated
