---
type: "[[task]]"
id: TASK-0151
title: "The screen behind the toolbar button \"Perspective\" has a \"Floor grid\" row"
status: done
phase:
owner: user:edwin
created: 2026-12-28
updated: "2026-12-28"
source: ["Edwin, 2026-12-28: \"Btw. just noticed that we don't have a way to specify the floor lines with the fan?\""]
parent: "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[FEAT-0007-Floor-Grid-And-Tilted-Uprights]]", "[[TASK-0054-Floor-Grid-Row-And-Draw]]", "[[SUR-0002-Fan-Screen]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]"]
---

# The screen behind the toolbar button "Perspective" has a "Floor grid" row

"Draw Fan" can also draw lines across the floor. The screen "One-Point Perspective", behind "Perspective" in the toolbar, gets the row "Floor grid" that the lasso screen already has. With it on, the fan comes with lines across the floor below the horizon, closer together toward the horizon.

> [!quote] The decision (Edwin, 2026-12-28, question dialog)
> "Yes, before 2.0.0 (Recommended)": The same Off/On row, starting Off. It uses the floor lines that the lasso screen already draws for one vanishing point, so it is a small change. It needs one new build and one fan from you on the tablet.

## What changes
- The fan screen shows "Floor grid" with the same sentence and the same switch as the lasso screen, under "Horizon". It starts Off, and the last choice is remembered in the way the fan screen remembers its other rows.
- The row shows wherever the other rows of the fan show: in a note, in a real-time recognition note and in a PDF.
- With the row on, "Draw Fan" adds the lines of `floorGrid` (`src/grid.ts`) for the fan's one vanishing point, over the whole page, with the "Number of lines" of the screen. They have the colour and width of the guides and the tag part `grid`, as on the lasso screen.
- The help topic on "Draw Fan" and the README name the row.

## What does not change
- The fan itself: its rays, its horizon and its vanishing point are the same with the row on or off.
- `src/grid.ts`, the lasso screen and the composition half.

## Definition of Done
- [x] With the row on, a fan has the same lines as before plus the lines across, all of them below the horizon and on the page, and with it off it has exactly the lines of before. (`draw.test.tsx`, "TASK-0151" and "TASK-0152" blocks: 24 lines and "Vertical lines" off give 33 lines, the end points and parts of 1.2.46, and 51 with the grid)
- [x] The row starts Off and is remembered like the other rows of the fan screen. It shows in a note, a recognition note and a PDF. (`draw.test.tsx`, "starts Off…"; the row lists in `screen.test.tsx` and `plan.test.ts`)
- [x] The lines across carry the tag part `grid`. A later "Draw Fan" with "Old guides: Replace" takes them away with the rest, and undo takes the whole drawing away. (`draw.test.tsx`, "TASK-0151"; undo of the whole sticker is the same as before and was seen on 1.2.46)
- [x] The help and the README name the row, within the limits of the help (5 steps, 20 words). (`helpTopics.test.ts` and the README section)
- [x] `npm test`, `npx tsc --noEmit` and eslint are clean, and a build has it. (2026-12-28: 45 suites and 1684 tests pass, tsc clean, eslint 0 errors; build 1.2.47)
- [x] Edwin has seen a fan with the floor grid on the tablet. (Edwin, 2026-12-28, on 1.2.48: "All three checks done"; the log shows 75 lines drawn, which is a fan of 24 with the grid)

## Outcome (2026-12-28)
Done in build 1.2.48, seen on the tablet by Edwin.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:edwin)
> 2 questions
> → Accept:
> 1. Which other options should the "Draw Fan" screen get, besides "Floor grid"? → All four, before 2.0.0 (Recommended): Lines (Straight/Curved), Spokes, Bend and Vertical lines. The fan then offers what one cross on an empty page offers. The drawing rules exist already, so it goes into the same build as the floor grid. You draw two fans on the tablet: one straight, one curved.
> 2. If the fan gets "Vertical lines", should it start On or Off? → On, as on the lasso screen (Recommended): Both screens start the same and share your last choice. A default fan then also has 24 vertical lines, which it does not have today.
