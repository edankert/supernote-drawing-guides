---
type: "[[task]]"
id: TASK-0147
title: "The composition half also has a test of a whole draw for its tag check"
status: done
phase:
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Independent review of FEAT-0015, round 2, 2026-12-28: a remark outside the verdict"]
parent: "[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0144-Undo-Of-A-Drawing-Is-Told-And-Tested-In-Full]]", "[[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]"]
---

# The composition half also has a test of a whole draw for its tag check

Before the composition half deletes old guides with the lasso, it checks that the lasso holds only its own guides. The code is right. But with that check cut down to the count alone, all 143 tests of the composition draw still passed. So a later mistake there could delete a stroke of the user and no test would tell. [[TASK-0144-Undo-Of-A-Drawing-Is-Told-And-Tested-In-Full]] closed the same gap in the perspective half.

## Definition of Done
- [x] A test in `__tests__/composition/draw.test.ts` has the right number of lines in the lasso, with one old guide missed and one stroke of the user caught. The stroke stays. It fails when `lassoVerdict` in `src/composition/plan.ts` checks only the count. (it is the only test that fails then)
- [x] `npm test`, `npx tsc --noEmit` and eslint on the plugin's own files are clean. (45 suites, 1644 tests)
