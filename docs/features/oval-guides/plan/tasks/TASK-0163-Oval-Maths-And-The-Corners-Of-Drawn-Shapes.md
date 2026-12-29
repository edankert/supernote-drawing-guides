---
type: "[[task]]"
id: TASK-0163
title: "The plugin can work out the oval inside a drawn square"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-29
source: ["Edwin, 2026-12-29: \"Okay, build Option 1 and 2! Leave 3 for later but probably not since there are many issues with this potentially.\""]
parent: "[[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]]"
effort: "M"
due: ""
depends: []
blocks: ["[[TASK-0164-The-Ovals-Row-Draws-An-Oval-In-Each-Drawn-Square]]", "[[TASK-0165-Read-A-Rough-Oval-And-The-Vanishing-Points-Of-The-Guides]]", "[[TASK-0166-The-Oval-Screen-Puts-A-Rough-Oval-Right]]"]
related: []
tests: ["[[TST-0001-Geometry-Unit-Tests]]"]
---

# The plugin can work out the oval inside a drawn square

This task gives the plugin the sums for an oval, and the corners of the shapes the user drew. Nothing changes on a screen yet. The design is in [[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]], "The oval" and "Option 1".

## Definition of Done
- [x] Failing tests first, in a new `__tests__/ovals.test.ts` and in `__tests__/marks.test.ts`.
- [x] `src/ovals.ts` is pure: it imports nothing from `sn-plugin-lib`. From four corners it gives the oval's points, the four touching points, the place where the circle's centre lands, and the two centre lines.
- [x] A square seen straight on gives a circle, and its centre is the middle of the square.
- [x] For shapes with one, two and three vanishing points: every touching point lies on its side, the oval stays inside the shape, and the oval's direction at a touching point is that of the side.
- [x] The circle's centre lands where the diagonals cross. A test shows that this is not the middle of the oval on the page.
- [x] Each centre line runs through that place, from one touching point to the opposite one.
- [x] The corners can be given from any start and in either direction, and the oval is the same.
- [x] The oval's straight pieces stay within `CURVE_WITHIN_PX` of the true oval, for a small and a page-wide oval. The first and last point are the same.
- [x] A shape with a dent, a shape whose sides cross, and one with no area give no oval.
- [x] `readMarks` also returns the corners of each side of a box and each tile. A level rectangle on its own stays a panel and is not among them. The level front of a box in one-point perspective is.
- [x] A corner is where its two lines meet when made longer, also when the drawn ends miss each other by up to `FRAME_CORNER_GAP` (40 pixels).
- [x] What `readMarks` returned before is unchanged: the old tests in `marks.test.ts` pass as they are.
- [x] `npm test`, `npx tsc --noEmit` and eslint on the changed files are clean, with the counts and the date written here.

## Notes
- `takeFaces` in `src/marks.ts` has the corners already (`Face.corners`) and throws them away. Those are drawn ends, not where the lines meet.
- `curveSteps` takes the radius of a circle. Work out the oval's own middle and two radii first, then take points at even angles of that ellipse with the longest radius. Even steps on the flat square would crowd the points at the far side.
- A tile whose leaning sides are within 10 degrees of upright (`FRAME_TILT_DEG`) is read as a level rectangle, so as a panel. That is today's rule, and this task does not change it.

## Outcome
Reviewed by the main session on 2026-12-29, with a full run of its own: 1826 of 1826 in 51 suites.

2026-12-29. `src/ovals.ts` gives `ovalIn(corners)`, which returns the oval's points, the four touching points, the centre and the two centre lines, or null. `readMarks` returns the corners of each box side and tile as `faces`, a field that is there only when there is such a shape.

`npm test`: 1824 of 1824, 51 of 51 suites. `npx tsc --noEmit` clean. eslint on the changed files clean. One earlier full run had 50 suites pass with 1818 tests and one suite "failed to run", with no test failing. Its name was not kept, and two later full runs passed.

- A side whose two joining lines run within 2 degrees of each other gets no corners, because they meet nowhere reliable.
- An error result of `readMarks`, such as a box whose sides all run parallel, carries no `faces`.
- The test of the oval's direction at a touching point allows the straight piece there to turn by as much as a piece 0.25 pixel off the curve can (about 1 pixel over its length).
