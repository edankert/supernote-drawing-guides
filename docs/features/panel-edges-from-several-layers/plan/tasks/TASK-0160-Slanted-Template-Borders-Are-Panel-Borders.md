---
type: "[[task]]"
id: TASK-0160
title: "Slanted borders of a template are panel borders"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-28
source: ["Edwin, 2026-12-28, recorded in comic-panels REF-0006, point 3, and its TASK-0138"]
parent: "[[FEAT-0009-Panel-Edges-From-Several-Layers]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0118-Thin-Template-Lines-Are-Not-Panel-Borders]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]"]
---

# Slanted borders of a template are panel borders

After this task, the guides stop at a slanted panel border of the page's template. The template reader also keeps straight slanted ink at least 144 px long and about 5 px thick. Level and upright ink is kept as before.

The rule is designed and tested in supernote-comic-panels, TASK-0138. It changes `src/pixels.ts`, `InkCells.kt`, `InkCellsTest.kt`, the new fixture `ink-slant-fixture.txt`, `__tests__/slantedWalls.test.ts`, `__tests__/slantedFixture.test.ts` and the recorded hash in `__tests__/shared-files.test.ts`.

## Definition of Done
- [x] The files are in this repo, and `cmp` is silent for `src/pixels.ts` against supernote-comic-panels.
- [x] `npm test`, `npx tsc --noEmit` and `./gradlew :app:testDebugUnitTest` pass here.
- [x] On the tablet, at the next install: the guides stop at a slanted border of a panel template. Evidence: Edwin did the step with build 2.0.1 on 2026-12-29: "All steps done, ovals work". The device log shows the template's walls read in 672 ms.

## Outcome
The files were copied in on 2026-12-28 at 20:37 from the Comic Panels session. `npm test` passed 1766 of 1766, the Kotlin tests 17 of 17, and `tsc` is clean. `src/pixels.ts` is byte-identical with supernote-comic-panels. No version was raised, nothing was built and nothing is committed.

## Handoff
Reviewed in the main session of this repo on 2026-12-29: both readers follow the same rule, and level and upright borders are read as before. The Kotlin tests ran again, 17 of 17, and `npm test` 1777 of 1777.

Nothing is open. Edwin did the step on the tablet with build 2.0.1 on 2026-12-29: "All steps done, ovals work, commit it on main".
