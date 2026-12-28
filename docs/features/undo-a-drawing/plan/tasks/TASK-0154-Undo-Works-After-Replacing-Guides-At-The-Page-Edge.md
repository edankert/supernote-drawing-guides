---
type: "[[task]]"
id: TASK-0154
title: "Undo works after a draw that replaces guides at the edge of the page"
status: done
phase:
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Device log of the check of build 1.2.48 on 2026-12-28: \"lassoElements failed: Invalid selection area. Cannot call the API! (code 905)\""]
parent: "[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[REL-0004-v2.0.0]]", "[[TASK-0152-The-Fan-Screen-Has-The-Rows-One-Cross-Gives]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]"]
---

# Undo works after a draw that replaces guides at the edge of the page

After "Draw Fan" on a page that has a fan, the Supernote's undo does nothing. The same must hold for any draw that replaces perspective guides which reach the right or bottom edge of the page.

## Cause
The plugin takes old guides away with a lasso around them, a little wider than the guides. `oldGuidesLasso` in `src/plan.ts` keeps that lasso inside the page at the left and the top only. At the right and the bottom it goes past the page, and the Supernote refuses it. The device log of 2026-12-28, 15:01:33, says `lassoElements failed: Invalid selection area. Cannot call the API! (code 905)`. The plugin then removed the 71 guides through the note's file, which empties the undo list.

That the size is why the Supernote refused was concluded from the code. Build 1.2.49 confirmed it on the tablet: with the lasso kept inside the page, the Supernote took it. The composition half keeps all four sides inside the page (`lassoAround` in `src/composition/plan.ts`).

## Fix
The lasso of the perspective half stays inside the page on all four sides, as in the composition half.

## Definition of Done
- [x] For guides that reach the right and bottom edge, the lasso ends at the page's edge, and for guides inside the page it is the same as before. (`plan.test.ts`: guides at the edges on three page sizes, and the older test for guides inside the page)
- [x] A test draws a fan over a fan in the in-memory note, which refuses a lasso outside the page as the Supernote does, and the old fan goes with the lasso. (`draw.test.tsx`: straight and curved, each in portrait and landscape; before the fix, 9 tests failed against the stricter note)
- [x] `npm test`, `npx tsc --noEmit` and eslint are clean, and a build has it. (2026-12-28: 45 suites and 1691 tests pass, tsc clean, eslint 0 errors; build 1.2.49)
- [x] On the tablet: a fan over a fan, and undo brings the first fan back. (Edwin, 2026-12-28, on 1.2.49: "Fan over fan done, undo brings the first one back"; the device log of 15:51:09 says "lasso: holds 33, old guides 33: works")

## Outcome (2026-12-28)
Done in build 1.2.49 and seen on the tablet by Edwin. The Supernote's lasso also takes pen strokes that end at the edge of the page: it held all 33 guides of the old fan. The review of this fix goes together with [[TASK-0156-The-Screens-Warn-Before-A-Draw]], which works on the same functions.
