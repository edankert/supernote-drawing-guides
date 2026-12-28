---
type: "[[task]]"
id: TASK-0118
title: "Template lines thinner than 4 px or shorter than 48 px are no longer panel borders, so a ruled, dotted or grid page counts as having no panels"
status: done
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-24
source: ["Edwin, 2026-12-20, in the cockpit (recorded in comic-panels TASK-0021, \"Decision record\"): ISS-0003 → \"R1 (recommended): Template ink counts only where it is at least 4 px thick and 48 px long. Panel templates with borders under 4 px lose their panels. Changes three plugins at once.\" Asked whether he uses a panel template with borders under 4 px or turns 3 px panels into a template with Layer Tools: \"No: R1 is safe on this point.\"", "Edwin, 2026-12-20: \"I have the page open. (on the other open questions: yes if it would not cause unforeseen issues and yes, The panel lines also need to work like this for the other plugins but they cannot depend on the userdata as we have seen in the layers plugin)\""]
parent: "[[FEAT-0009-Panel-Edges-From-Several-Layers]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0102-Test-The-Kotlin-Decoder-On-The-Mac]]","[[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]]","[[RISK-0010-Copied-Panel-Files-May-Change-In-Their-Own-Repos]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]","[[TST-0014-Template-Tests-On-A-Built-Template-Picture]]","[[TST-0009-Panel-Edges-From-Several-Layers-On-Device]]"]
---

# Template lines thinner than 4 px or shorter than 48 px are no longer panel borders, so a ruled, dotted or grid page counts as having no panels

After this task, the rulings, dots and thin grid lines of a page's template no longer close off panels in this plugin. Template ink counts as a panel border only where it is at least 4 px thick and 48 px long. A panel template with borders 4 px or thicker keeps its panels. Lines drawn on the page's layers do not change. The rule is built in supernote-comic-panels, TASK-0032, and reaches this repo through the shared `src/pixels.ts` and the same change to `InkCells.kt`.

Edwin decided this in the cockpit on 2026-12-20, for all three plugins that find panels:

> [!note] Answered in the bar, asked by agent:claude — 2026-12-20 (user:edwin)
> 2 questions
> → Accept:
> 1. Which template lines should count as panel borders, so a ruled, dotted or grid page counts as empty? (ISS-0003) → R1 (recommended): Template ink counts only where it is at least 4 px thick and 48 px long. Panel templates with borders under 4 px lose their panels. Changes three plugins at once.
> 2. Do you use a panel template with borders under 4 px, or turn 3 px panels into a template with Layer Tools? → No: R1 is safe on this point.

His earlier words set the limit: "The panel lines also need to work like this for the other plugins but they cannot depend on the userdata as we have seen in the layers plugin". The rule reads only the template picture, so it uses no `userData` (the hidden tag text each element carries).

## What to do
The design, the two constants and the unit tests are in supernote-comic-panels, `docs/features/one-main-page/plan/tasks/TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders.md` ("The rule", "Where the rule lives"). Wait for that task's `src/pixels.ts` and `InkCells.kt` to pass there, then take them here.

## Definition of Done
- [x] `src/pixels.ts` is copied from supernote-comic-panels byte-identical; `cmp` is silent for `src/pixels.ts` and `src/panels.ts` against both other repos. `__tests__/shared-files.test.ts` gets the new SHA-256 of `src/pixels.ts` and the date it was copied.
- [x] `android/app/src/main/java/com/perspectiveguides/InkCells.kt` gets the same change as in supernote-comic-panels. Afterwards it differs from that copy only in the package line and the task number in its comment, as today; `TemplateDecoderModule.kt` calls it the same way. The JUnit test `android/app/src/test/java/com/perspectiveguides/InkCellsTest.kt` and the fixture `android/app/src/test/resources/ink-fixture.txt` take the same new cases.
- [x] The JavaScript fallback in this repo's `src/supernote.ts` gives the same filtered walls as the native reader, and the template read writes its time to the log with the prefix `PGTIME`, for the native reader and the fallback. The fallback calls `inkMapRows(raw, width, height, CELL)` directly, so it gets the filter from the shared file or calls it before the cells are built.
- [x] This repo's tests pass: `npm test` (including `__tests__/shared-files.test.ts`, `__tests__/comic-page.test.ts` on Edwin's page and `__tests__/ink-fixture.test.ts`), `npx tsc --noEmit`, `npm run lint` and `cd android && ./gradlew :app:testDebugUnitTest`. (2026-12-24, on the code of 1.2.41: 1591 tests pass, the type check is clean, and eslint gives no error on the plugin's own files. `npm run lint` over the whole folder still stops on 34 errors in `tools/cockpit`, which belongs to the cockpit and is not in the plugin.)
- [~] On the tablet, at the next install of this plugin: on Edwin's ruled, dotted and grid pages, a tap no longer finds a strip or a square between template lines; on the Sketchbook panel template the panels are found as before. The `PGTIME` lines give the time of the first template read. Not looked at on the tablet; left out on 2026-12-24 (Edwin asked for the minimum of testing). Computer tests: `__tests__/pixels.test.ts`, `__tests__/ink-fixture.test.ts`, `__tests__/comic-page.test.ts` and `InkCellsTest.kt`.

## Notes
- **What a user of this plugin notices.** On a ruled, dotted or grid page, the guides no longer stop at a ruling or a grid line. The panel search finds a region that reaches all four page edges, and the guides cover the page with the note "No panel around the marks, so the guides cover the page." (`src/supernote.ts`).
- **Where it goes in the 2.0.0 build order.** This repo builds 2.0.0 in the order of the plan of FEAT-0013, and 1.2.26 waits on the tablet. This task is not in that order yet. Edwin decides whether it goes into 2.0.0 or after it.
- **Building raises the version here.** `npm run build:plugin` raises the plugin version before it builds. The tests above do not build.
- **Focus.** This note does not change `focus` in `SNAPSHOT.yaml`: TASK-0114 to TASK-0117 are in flight there, and the document-first gate only needs some `focus.task` to be set. Set `focus.task` to this task when the work starts here.
- **No version change, no build in planning.** This note was written in preflight only. Building and installing follow this repo's own rules in CLAUDE.md.

## Outcome
What changed for the person using the plugin: on a ruled, dotted or grid page, the guides now cover the whole page. Before, the rulings or grid lines of the template closed off a strip or a square around the marks, and the guides stopped at its edges. Now the panel search finds an area that reaches all four page edges, and the screen says "No panel around the marks, so the guides cover the page." Template borders 4 px or thicker still close panels, so the Sketchbook panel template keeps its panels. Lines on ticked layers count at any width, as before.

How it is built:
- `src/pixels.ts` was copied from supernote-comic-panels (its TASK-0032). It holds the two limits, `TEMPLATE_WALL_MIN_THICKNESS_PX = 4` and `TEMPLATE_WALL_MIN_LENGTH_PX = 48`, and `templateWalls`, which turns the template's ink, one cell per pixel, into walls in 4 px cells. `__tests__/shared-files.test.ts` records its new SHA-256 with the date 2026-12-21. The recorded hashes of `src/panels.ts`, `src/DropDown.tsx` and `__tests__/dropDown.test.tsx` still match, so those files were not touched.
- `InkCells.kt`, `TemplateDecoderModule.kt` and `InkCellsTest.kt` got the same change as in supernote-composition-guides (its TASK-0031). They differ from the supernote-comic-panels copies only in the package line, the module name and the task numbers in comments. `ink-fixture.txt` is now the same file as in the other two repos; its fourth line holds the walls both readers must give.
- `src/supernote.ts`: the JavaScript fallback now calls `inkMapRows` at one cell per pixel and builds the walls with `templateWalls`. A native answer without `wallMs` (the filter's time) comes from a module built before this task, so it is refused and the JavaScript read runs instead.
- Both readers write the filter's time to the device log, for example `PGTIME template walls: native 1404x1872, 38 ms` or `PGTIME template walls: JavaScript 1920x2560, 1211 ms` (`templateWallsLine` in `src/plan.ts`).
- The reading chosen in supernote-comic-panels TASK-0032 ("Outcome") applies here too: the thickness is counted among the pixels of long runs only, so the crossing of two 1 px grid lines leaves no dot.

Evidence:
- `__tests__/native-decode.test.ts`: on a ruled page (1 and 2 px rulings, edge to edge), a dotted page and a grid page, the JavaScript reader finds no panel and the notes say the guides cover the page. Rulings 4 px thick still close a strip. A module answer without `wallMs` falls back to JavaScript. Both `PGTIME template walls` lines are checked. With the two limits set to 1 (no filter), the ruled and the grid tests fail; the dotted test passes either way, because dots never closed a panel here.
- `__tests__/ink-fixture.test.ts` gives the fixture of the other two repos byte for byte, and checks which of its bars stay walls.
- `npm test`: 39 suites, 1640 tests, 0 failed. That count includes 18 suites from the old worktree `.claude/worktrees/feat-0009-shared-rule-confirmed/`, which jest also finds. This repo's own suites alone (`npx jest --testPathIgnorePatterns .claude`): 21 suites, 859 tests, 0 failed. One earlier full run failed the worktree's copy of `native-decode.test.ts` as a whole suite; it passed alone and in the next full run, and that copy has none of this task's changes.
- `npx tsc --noEmit` prints nothing. `cd android && ./gradlew :app:testDebugUnitTest`: BUILD SUCCESSFUL, `InkCellsTest` 15 tests, 0 failures.
- `cmp` is silent for `src/pixels.ts` and `src/panels.ts` against supernote-comic-panels and supernote-composition-guides.

A change to a test from the work in flight: the "tiny box" template in `__tests__/device-checks/screen.test.tsx` (TASK-0116, "no guide line fits") was a ring 33 px across, so its sides fell under the 48 px limit and the test found the whole page. The ring is now 81 px across with the same 9 px hole, so the test still checks a panel too small for a curved guide.

Not done here:
- `npm run lint` (`eslint .`) exits 1 with 34 errors, all in `tools/cockpit/src/project_os_cockpit/static/cockpit.js` (32) and `sse-reload.js` (2). This task did not touch those files, so the fourth box stays open. `npx eslint` on the files this task changed gives no errors.
- The tablet step. No build or install was made, and the version is unchanged.
- Where this goes in the 2.0.0 build order: Edwin wrote on 2026-12-21, as relayed by the agent that started this work, "Updated perspective and composition guides need to be released together with the panels plugin, so that should go in now as well."

## Handoff (2026-12-24)
- The tablet box is left out at Edwin's request. The test and lint box stays open for the main session, so the task stays `doing`.
