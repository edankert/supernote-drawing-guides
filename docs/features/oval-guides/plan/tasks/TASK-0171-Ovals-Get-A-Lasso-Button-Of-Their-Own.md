---
type: "[[task]]"
id: TASK-0171
title: "Ovals get a lasso button of their own, and Perspective draws only guides again"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: "2026-12-29"
source: ["Edwin, 2026-12-29: \"Do we need a new right click option to create these ovals instead of doing this on the main perspective page? Review and suggest options.\"", "Edwin, 2026-12-29, cockpit card 01f5b8bdd517: \"Accept — option 1: Own button only (Recommended)\""]
parent: "[[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]]"
effort: "M"
due: ""
depends: ["[[TASK-0164-The-Ovals-Row-Draws-An-Oval-In-Each-Drawn-Square]]", "[[TASK-0166-The-Oval-Screen-Puts-A-Rough-Oval-Right]]", "[[TASK-0167-The-Help-And-The-README-Explain-Ovals]]"]
blocks: ["[[TASK-0168-Try-The-Ovals-On-The-Tablet]]"]
related: []
tests: ["[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# Ovals get a lasso button of their own, and Perspective draws only guides again

The lasso menu gets a button "Oval" that does everything with ovals. "Perspective" does what it did in 2.0.0. Two things were wrong with one shared button. An oval in a drawn square could not be had without drawing the guides again. And "Perspective" read the whole page to guess whether some pen strokes were a rough oval.

> [!quote] As decided (Edwin, 2026-12-29, card 01f5b8bdd517)
> Accept — option 1: Own button only (Recommended): A lasso button "Oval" does everything with ovals. Lasso a square or box you drew: only the ovals are added, no new guides. Lasso a rough oval: it is put right. The row "Ovals" leaves the Perspective screen. For a box with guides and ovals you lasso twice. The lasso menu gets a third button from this plugin.

The cockpit wrote the same answer into [[TASK-0170-A-Help-Figure-Can-Show-A-Picture]], because that task was in focus when the question was asked. It belongs here.

## Design

### The button
- `BUTTON_OVAL = 420` and `OVAL_BUTTON_NAME = 'Oval'` in `src/buttons.ts`. A lasso button (type 2) in NOTE and DOC, `editDataTypes: [0, 5]`, icon `assets/oval-icon.png` (drawn already, with its svg, @2x and @3x). It is registered last, so the order of the other four stays.
- `App.tsx` shows the oval screen for this button. The oval screen no longer opens from `PerspectiveScreen`.

### What the lasso holds decides what the screen shows
1. **A drawn shape of four joined lines.** Each shape gets an oval. When there are tiles or sides of a box, a level rectangle on its own beside them counts as the panel's border and gets none. When only level rectangles are there, each gets an oval. A stored polygon with four corners counts as a drawn shape too. No vanishing point is needed, so a shape with parallel sides works. A new function in `src/marks.ts` returns these shapes.
2. **No such shape, but pen strokes or a stored circle or ellipse.** This is the rough oval, as built in [[TASK-0166-The-Oval-Screen-Puts-A-Rough-Oval-Right]]. A straight line caught beside it no longer stops it.
3. **Neither.** A plain message says what to lasso.

**The page is read only in case 2.** A drawn square needs no guides on the page and no read of the page, so the screen is ready quickly.

### The screen
- The title is "Oval Guides", like "Perspective Guides" and "Composition Guides", from the first moment.
- Case 1: the preview shows the drawn shapes in grey and the ovals in black. There is no row "Lies on". The rows are Centre lines, Line colour, Line width, and Layer where the note has layers. The band says how many ovals Draw adds and that the drawn lines stay.
- Case 2 stays as it is.
- The ovals are cut to the page, in both cases. The screen looks for no panel.
- "Line colour", "Line width" and "Layer" behave as on the guides screen, and the colour and the width stay one shared memory with it. What both screens need for opening and closing is shared code, not a copy.

### The guides screen
- The row "Ovals", its memory and its drawing go away. So does the hand-over to the oval screen, and the page is no longer read for a possible rough oval. Pen strokes alone and a stored circle do again what they did in 2.0.0.
- **"Old guides: Replace" on the guides screen leaves ovals on the page.** Until now it took them away with the guides. With two buttons, a second draw of guides would then remove the ovals that were added with the other button. The README already states the rule this follows: each kind replaces only its own guides. An oval goes away with undo, right after its draw, or with the eraser on the guides layer.

## Definition of Done
- [x] The lasso menu has "Oval" (id 420) with its own icon; the other four buttons keep id, name, icon, types and order. Evidence: `__tests__/device-checks/buttons.test.tsx`: five buttons, id 420, the oval icon, the other four unchanged.
- [x] A lasso around a tile, a box, a level rectangle and a tile inside a panel border gives the ovals described above, and no guides, on a page with and without guides. Evidence: `__tests__/device-checks/ovals.test.tsx` (tile, box, level rectangle, two rectangles, tile in a border; with and without guides) and `drawnShapes` in `__tests__/marks.test.ts`.
- [x] For a drawn shape the page's elements are not read before the screen is ready. Evidence: `ovals.test.tsx` (no `getElements` call before ready) and `ovalReads.test.ts`.
- [x] A lasso around a rough oval works as before, also with a stray straight line in it. Evidence: `ovalScreen.test.tsx` and `ovalReads.test.ts`.
- [x] A lasso with neither gives a plain message, and "Draw" is off. Evidence: `ovals.test.tsx`, nothing-usable messages; the message takes at most two lines at 749 units.
- [x] The guides screen has no row "Ovals" and never opens the oval screen; what it reads, shows and draws is the same as in 2.0.0 plus the open tasks 0160 to 0162. Evidence: `ovals.test.tsx` (no row, pen strokes and a stored circle stay on the guides screen) and the 2.0.0 screen tests, all passing.
- [x] "Old guides: Replace" on the guides screen removes guides and leaves ovals. Evidence: `ovals.test.tsx` in a standard note and for the toolbar fan. In a PDF and a recognition note nothing old is removed, as in 2.0.0.
- [x] Code and texts that only the old way needed are gone. Evidence: A search for `showOvals`, `ovalLines`, `isOvalCase`, `hasStraightMarks` and faces on `MarksResult` finds nothing.
- [x] The oval screen fits, or scrolls, in windows of 1024 × 1365, 994 × 1325 and 749 × 998 units, and a draw on a page of 1404 × 1872 pixels is tested. Evidence: `ovals.test.tsx`: windows of 1024, 994 and 749 units wide, and a draw on 1404 × 1872. Tests only; nothing was tried on a Supernote.
- [x] The help, the README, `docs/ARCHITECTURE.md` and `LLM_BRIEF.md` describe five buttons and the button "Oval". Evidence: `__tests__/helpTopics.test.ts`; README, `docs/ARCHITECTURE.md` and `LLM_BRIEF.md` edited.
- [x] `npm test`, `tsc` and `validate-docs.sh` pass. Evidence: `npm test`: 58 suites, 2007 of 2007 passed. `tsc` clean, eslint clean on the changed files, `validate-docs.sh` OK.

## Steps
- [x] The button, the shape reader and the oval screen's own opening.
- [x] Take the row and the hand-over out of the guides screen.
- [x] Help, README and the two overviews.

## Outcome
The lasso button "Oval" now does everything with ovals, and "Perspective" draws only guides. Not built, not installed and not tried on a Supernote; [[TASK-0168-Try-The-Ovals-On-The-Tablet]] does that.

- `src/screenState.ts` is new. The guides screen, the fan screen and the oval screen share it for a press, the layers, the squares, the end of a draw and the line colour and width.
- `drawnShapes` in `src/marks.ts` returns the shapes an oval goes in, and leaves out the plugin's own guides.
- "Old guides: Replace" and its count leave lines with the part "oval" alone (`isPerspectiveGuide` in `src/plan.ts`).
- When an oval lies among the old guides, the lasso cannot remove the guides alone. Replace then goes through the note's file, so undo does not bring the old guides back, and the screen warns about that.
- The lasso gives each guide's tag. If reading the lassoed elements fails, only the pen rule keeps guides out of the drawn shapes.
- Each of the two help topics has one step more: the panel border in the first, taking an oval away in the second.

The last full run was before four unused imports and variables were removed and two hook dependency lists completed. After that, `tsc` and eslint were clean and the screen, help and device-check suites passed (13 suites, 473 tests).

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:edwin)
> When you redraw guides with "Old guides" on "Replace", should the ovals on the page stay?
> → Accept — option 1: Leave the ovals (being built): new guides never remove an oval. You remove one with undo right after its draw, or with the eraser on the guides layer. (proposed)
