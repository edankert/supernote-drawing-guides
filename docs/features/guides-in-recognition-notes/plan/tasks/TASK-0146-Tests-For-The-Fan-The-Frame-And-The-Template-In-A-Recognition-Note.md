---
type: "[[task]]"
id: TASK-0146
title: "Computer tests draw a fan, a frame and a page with a template in a recognition note"
status: done
phase:
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Independent review of FEAT-0008, round 1, 2026-12-28"]
parent: "[[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0104-A-Recognition-Note-Draws-Guides-As-A-PDF-Does]]", "[[ISS-0014-A-Recognition-Note-Ignores-The-Panels-Of-Its-Template]]"]
tests: ["[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]", "[[TST-0013-Draws-Against-An-In-Memory-Note]]"]
---

# Computer tests draw a fan, a frame and a page with a template in a recognition note

Three things the plugin does in a real-time recognition note have no test. Both reviewers tried them with tests of their own, and all three work. Nobody has tried them on the tablet either, so a later change could break them unseen.

## Definition of Done
- [x] A test taps "Draw Fan" in a recognition note: the guides go on the page as one sticker, with no layer call, and the screen closes. It fails when the fan refuses such a note. ("Draw Fan" in `draw.test.tsx`; it fails with the button greyed out and with the draw refused)
- [x] A test draws in a recognition note on a page whose template has panels: the template is not read and the guides cover the page. It fails when the screen ticks the template there. When ISS-0014 is fixed, this test changes with it. (`template.test.tsx`; it fails without the guard)
- [x] A test draws in a recognition note with a frame in the lasso: every guide stays inside the frame. (`draw.test.tsx`; it fails when frames are ignored)
- [x] The test that a standard note and a PDF do not show the undo sentence looks after a draw too, so it can fail. Comments and test titles that say the sentence shows before a draw, or that a recognition note has no template, say what the code does now. (`screen.test.tsx`, four cases; each fails when a PDF or a standard note logs the sentence)
- [x] `npm test`, `npx tsc --noEmit` and eslint on the plugin's own files are clean. (45 suites, 1644 tests)
