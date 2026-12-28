---
type: "[[task]]"
id: TASK-0159
title: "A dialog over the note says when a draw did not do what the screen promised"
status: backlog
phase: "[[PHASE-999-Parking-Lot]]"
owner: unassigned
created: 2026-12-28
updated: 2026-12-28
source: ["Message of the supernote-comic-panels session, 2026-12-28, which passes on Edwin's words there: \"make sure the dialog is communicated to the other plugins too\""]
parent: ""
origin: "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0158-New-Pictures-For-The-InkHub-Listing]]", "[[REL-0004-v2.0.0]]"]
tests: []
---

# A dialog over the note says when a draw did not do what the screen promised

After this task a draw that fails, or draws only a part, says so in the Supernote's own dialog over the note. Since 2.0.0 the screen closes after every draw, so a failed draw can look as if nothing happened.

The rule is for every plugin. It is written in REF-0008 in `docs/reference` of the repo `supernote-plugins-common`, right after the rule about the warning triangle.

## When
Not in 2.0.0, which is already released. Comic Panels builds the dialog first (its TASK-0144) and tells this project what Edwin saw on the Supernote. It is not known yet whether the dialog shows right after the screen has closed. Nothing is built here before that message.

## Definition of Done
- [ ] After a draw that changed nothing, drew only a part or failed, the screen closes and the dialog stands over the note. This holds for the perspective screen, the fan screen and the composition screen.
- [ ] The dialog says in at most three short sentences what happened, what is on the page now, and what the user can do.
- [ ] A draw that did what the screen said shows no dialog.
- [ ] Edwin has seen the dialog on the tablet.
