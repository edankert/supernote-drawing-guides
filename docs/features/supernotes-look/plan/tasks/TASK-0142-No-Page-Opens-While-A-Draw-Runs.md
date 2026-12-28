---
type: "[[task]]"
id: TASK-0142
title: "No page opens while a draw runs"
status: done
phase:
owner: user:edwin
created: 2026-12-24
updated: 2026-12-24
source: ["Independent review of FEAT-0021, round one, 2026-12-24"]
parent: "[[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]"
related: ["[[FEAT-0022-A-Help-Page-Behind-A-Question-Mark]]"]
---

# No page opens while a draw runs

## Why
While a draw runs, the user can tap the row "Layer" or the "?" and a page opens over the screen. On the composition screen that page has no message band, so nothing shows that a draw is running. The feature asks that the title says so.

The review also changed the sizes in the code (dotted lines to solid, frame, grey words, list corners), and every test it ran stayed green.

## Definition of Done
- [x] While a draw or a clear runs, no row opens a page and "?" does nothing, on the guides, fan and composition screens. So the title "Drawing…" or "Clearing…" and the band stay in view. A test for each screen.
- [x] Tests fail when one of these changes: the dotted lines between rows, the colour frame of 4, the opacity 0.4 of a grey word, the list corner of 5, and "Cancel" on the composition screen during a draw.
- [x] The comment on `PanelPicker` no longer says "under a line of status".
- [x] `npm test`, `npx tsc --noEmit` and eslint on the plugin's own files pass.

## Result (2026-12-24)
- Built in 1.2.41 (versionCode 117). Full test run, 2026-12-24, on the code of build 1.2.41: `npm test` 45 suites and 1608 tests pass; `npx tsc --noEmit` is clean; `npx eslint src __tests__ test-support App.tsx index.js` gives 0 errors and 4 old `no-bitwise` warnings; `./gradlew :app:testDebugUnitTest` passes.
- Each new test was seen to fail with its rule taken out of the code. One exception: the guard on "?" fails no test, because the progress squares already take the place of "?" during a draw.
- Not tried on the tablet.
