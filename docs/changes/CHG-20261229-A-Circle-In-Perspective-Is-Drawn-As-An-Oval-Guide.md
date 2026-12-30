---
type: "[[change]]"
id: CHG-20261229-A-Circle-In-Perspective-Is-Drawn-As-An-Oval-Guide
title: "A circle in perspective can be drawn as an oval guide, in a drawn square or from a rough oval"
status: merged
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["Edwin, 2026-12-29: \"Okay, build Option 1 and 2! Leave 3 for later but probably not since there are many issues with this potentially.\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0163-Oval-Maths-And-The-Corners-Of-Drawn-Shapes]]", "[[TASK-0164-The-Ovals-Row-Draws-An-Oval-In-Each-Drawn-Square]]", "[[TASK-0165-Read-A-Rough-Oval-And-The-Vanishing-Points-Of-The-Guides]]", "[[TASK-0166-The-Oval-Screen-Puts-A-Rough-Oval-Right]]", "[[TASK-0167-The-Help-And-The-README-Explain-Ovals]]", "[[TASK-0171-Ovals-Get-A-Lasso-Button-Of-Their-Own]]", "[[TASK-0174-The-Oval-Screen-Says-When-A-Box-Is-Off]]"]
---

# A circle in perspective can be drawn as an oval guide

## Summary
Someone who wants a wheel, a cup rim or a round window in perspective can now let the plugin draw the oval, in two ways. The change is for version 2.1.0, which is not released. Edwin tried it on the tablet with build 2.0.1 on 2026-12-29 ([[TASK-0168-Try-The-Ovals-On-The-Tablet]]).

## Impact
No `SUR-*` notes exist in this project, so the screens are named in words.

- A new lasso button "Oval", in notes and documents, does everything with ovals. "Perspective" draws only guides, as in 2.0.0.
- Oval screen (new, titled "Oval Guides"): a lasso of shapes of four joined straight lines gets an oval with two centre lines in each. A lasso of a rough oval, on a page with straight guides, gets that oval put right and leaves the rough one.
- "Old guides" on "Replace" leaves ovals on the page. Undo right after the draw, or the eraser, takes one away.
- Help page: two new topics with a picture each. The "?" of the oval screen shows them at the top.
- Oval screen, added on 2026-12-30 and not in build 2.0.1: when drawn sides share an edge and their ovals touch it at clearly different points, the message band says that the lines are not in correct perspective ([[TASK-0174-The-Oval-Screen-Says-When-A-Box-Is-Off]]). The ovals do not change.
- Oval screen, repaired after build 2.0.5: it crashed for a large rough oval just below the horizon between two vanishing points close together. It now shows the corrected oval ([[TASK-0181-An-Oval-Close-To-The-Horizon-Opens]]).
- README: five buttons, and a section on ovals under "Perspective guides".

## Evidence
`npm test`, `npx tsc --noEmit` and eslint; the counts are in the Outcome of [[TASK-0171-Ovals-Get-A-Lasso-Button-Of-Their-Own]].

## Documentation Coverage (All Types Considered)

- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
