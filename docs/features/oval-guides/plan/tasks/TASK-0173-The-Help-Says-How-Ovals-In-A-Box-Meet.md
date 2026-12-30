---
type: "[[task]]"
id: TASK-0173
title: "The help says how the ovals in a box meet"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2026-12-30"
source: ["Edwin, 2026-12-30, cockpit card 1c94a0d23c0a: \"Accept — option 1: Drop it, add a help line (Recommended)\"", "Edwin, 2026-12-30: \"Just mention that the box is not drawn in perspective correctly, so the ovals might look a little strange .. in your own words\""]
parent: "[[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]]"
effort: "S"
due: ""
depends: ["[[TASK-0171-Ovals-Get-A-Lasso-Button-Of-Their-Own]]"]
blocks: []
related: ["[[TASK-0172-The-Ovals-In-A-Box-Share-One-Middle]]"]
tests: ["[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# The help says how the ovals in a box meet

**Replaced on 2026-12-30:** the remark left the help page again. The oval screen now shows it, and only when it applies ([[TASK-0174-The-Oval-Screen-Says-When-A-Box-Is-Off]]).

The help page and the README say that ovals can look a little strange when a box is not drawn in correct perspective. Each oval is still right for its own side, but two neighbours can then touch their shared edge at different points.

The first wording told the user to draw the edges along the guides. Edwin asked for a plain remark instead, the same day: "Just mention that the box is not drawn in perspective correctly, so the ovals might look a little strange .. in your own words".

## Design
- In `src/helpTopics.ts`, the topic "An oval in a drawn square" gets the step "If a box is not drawn in correct perspective, its ovals can look a little strange."
- A topic holds at most five steps, so the lasso step and the "Draw" step become one: "Lasso the shape, tap "Oval", then "Draw". Each shape gets an oval and centre lines. Your lines stay."
- The README says, in its section on drawn shapes: "If a box is not drawn in correct perspective, its ovals can look a little strange. Two neighbouring ovals may then touch the edge between them at different points."
- What the plugin draws does not change.

## Acceptance
- [x] The topic has the new step, at most five steps, and at most 20 words per step. Evidence: 5 steps of at most 18 words; `__tests__/helpTopics.test.ts`.
- [x] The help page fits in windows of 1024 × 1365, 994 × 1325 and 749 × 998, and stays under 400 drawn lines. Evidence: `device-checks/ovals.test.tsx` opens the help behind "?" in the three windows; `helpTopics.test.ts` keeps it under 400 drawn lines. Tests only.
- [x] The README says the same. Evidence: a paragraph under "An oval in a drawn square".
- [x] The tests that cover the help pass and `tsc` has no errors. Evidence: 7 suites, 132 of 132 passed; `tsc` clean.
