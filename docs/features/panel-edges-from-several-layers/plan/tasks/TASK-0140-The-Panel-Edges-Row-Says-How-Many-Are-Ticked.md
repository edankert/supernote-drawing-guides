---
type: "[[task]]"
id: TASK-0140
title: "The Panel edges row says how many are ticked"
status: done
phase:
owner: user:edwin
created: 2026-12-24
updated: 2026-12-24
source: ["Independent review of FEAT-0009, round one, 2026-12-24"]
parent: "[[FEAT-0009-Panel-Edges-From-Several-Layers]]"
related: ["[[FEAT-0017-More-Below-Bar-Leaves-Rows-Readable]]"]
---

# The Panel edges row says how many are ticked

## Why
On the guides screen the row "Panel edges" shows "Background Lay…" when "Background Layer" and "Main Layer" are ticked. So the user cannot see that Main Layer counts too. The feature's scope item 5 asks for the first name and a count when the names do not fit. The code only does that above 40 characters, and the row has room for fewer.

The review also found two rules that no test guards: a test stayed green when the rule was taken out of the code.

## Definition of Done
- [x] When the names do not fit the row's value column, the row shows the first name and a count, such as "Background Layer + 1", whole and without "…". Names that fit are still shown in full. The same shared cut-off may stay for the composition half if its row is wider.
- [x] A test fails when `readPageStrokes` in `src/supernote.ts` gives every stroke the same layer order. White on a higher ticked layer clears a line on a lower one, and white on a lower layer does not clear a line on a higher one, through a whole draw.
- [x] A test fails when the template is read although "Background Layer" is not ticked. The drawn box lies across the template's lines, and the guides fill the box and cross them.
- [x] A test draws one splitting line (not a closed square) on a second ticked layer, and the guides stop at it.
- [x] `src/plan.ts` has no copy of `showsMoreBelow` and its two constants any more; the tests use the one in `src/geometry.ts`, which the lists use ([[FEAT-0017-More-Below-Bar-Leaves-Rows-Readable]]).
- [x] The comment above `stopChoices` in `src/PerspectiveScreen.tsx` describes the ticks, not "Template only" and "None".
- [x] `npm test`, `npx tsc --noEmit` and eslint on the plugin's own files pass.

## Not in this task
- `src/ListWindow.tsx` and `src/PanelPicker.tsx` each have a list window. `PanelPicker.tsx` is shared with other plugins, so joining them is a separate clean-up.

## Result (2026-12-24)
- Built in 1.2.41 (versionCode 117). Full test run, 2026-12-24, on the code of build 1.2.41: `npm test` 45 suites and 1608 tests pass; `npx tsc --noEmit` is clean; `npx eslint src __tests__ test-support App.tsx index.js` gives 0 errors and 4 old `no-bitwise` warnings; `./gradlew :app:testDebugUnitTest` passes.
- Each new test was seen to fail with its rule taken out of the code. The width of "Background Layer + 1" in the row was not looked at on the tablet.
- Not tried on the tablet.
