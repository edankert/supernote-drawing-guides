---
type: "[[task]]"
id: TASK-0162
title: "After a lasso move, the guides still stop at the lines that show"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-29
source: ["Edwin, 2026-12-29, cockpit card 7675a6ffe64e: \"Yes, all three (Recommended)\"", "supernote-plugins-common REF-0020, \"The order of the items\""]
parent: "[[FEAT-0009-Panel-Edges-From-Several-Layers]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0160-Slanted-Template-Borders-Are-Panel-Borders]]"]
tests: []
---

# After a lasso move, the guides still stop at the lines that show

When a line was moved with the lasso, the plugin can take the wrong one of two crossing strokes as the one on top. Guides can then stop at a line that was painted over with white, or run through a line that shows. This was found by reading the code; nobody has seen it on a tablet.

## Cause
Both halves of the plugin sort the strokes of a layer by `numInPage`, the number the Supernote gives each item: `readPageStrokes` in `src/supernote.ts` and its counterpart in `src/composition/supernote.ts`. After a move with the lasso that number can run against the painting order. The Supernote paints in the order of the list that `getElements` returns (seen on one page, supernote-plugins-common REF-0020).

## What changes
- The painting order of a stroke is its place in the list from `getElements`, in both files.
- `numInPage` stays what names an item, for example to delete an old guide.
- No code in the shared files `src/pixels.ts` and `src/panels.ts` changes. One comment in `src/pixels.ts` said that `order` is `numInPage`; it is corrected here, and the Comic Panels session copies the file.

## Definition of Done
- [x] Failing tests first, one for each half: a dark straight line and a white stroke over it, with `numInPage` against the order of the list. The one later in the list wins, in both directions.
- [x] `npm test` (1777 of 1777), `npx tsc --noEmit` and eslint on the changed files are clean, 2026-12-29.
- [x] On the tablet, at the next install: a panel line that was moved with the lasso over a white stroke stops the guides. Evidence: Edwin did the step with build 2.0.1 on 2026-12-29: "All steps done, ovals work".

## Outcome
Written by an implementer agent and reviewed in the main session on 2026-12-29. The four new tests in `__tests__/paintOrder.test.ts`, two for each half, failed with the old code and pass now. The stand-in for the Supernote in `test-support/sdk.ts` sorted its answer by `numInPage`, so it hid this fault. It now answers in the order the note holds the items.

## Handoff
Nothing is open. Edwin did the step on the tablet with build 2.0.1 on 2026-12-29: "All steps done, ovals work, commit it on main".
