---
type: "[[task]]"
id: TASK-0181
title: "The oval screen opens for a rough oval close to the horizon"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2026-12-30"
source: ["Independent review of FEAT-0024, round 1, reviewer 1, 2026-12-30: the oval screen crashes for a large rough oval just below the horizon between two close vanishing points."]
parent: "[[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]]"
effort: "S"
due: ""
depends: ["[[TASK-0165-Read-A-Rough-Oval-And-The-Vanishing-Points-Of-The-Guides]]"]
blocks: []
related: ["[[TASK-0166-The-Oval-Screen-Puts-A-Rough-Oval-Right]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# The oval screen opens for a rough oval close to the horizon

A user who lassoes a large rough oval just below the horizon and taps "Oval" gets the corrected oval. Now the screen crashes: `TypeError: Cannot read properties of null (reading 'length')`. It needs two vanishing points that are close together, and happened for 5 of 6000 random ovals in the review.

## Cause
The oval fits below the horizon, but the square around it does not: one corner of that square would lie past the horizon, so it has no place on the page. `closestOn` in `src/roughOval.ts` still asks for the four corners with `side.corners(…)!`, gets null, and `ovalIn` in `src/ovals.ts` reads its length. The sums run while the screen is drawn, and nothing catches the error.

## Repair
The oval itself is right, so it is shown. `ovalIn` uses the corners only to work out how the flat square lands on the page (a 3 × 3 matrix). `sideOf` already has that map for its rectangle, so the oval, its four touching points and its centre can be worked out from the map without the corners. They all lie on or in the oval, on the near side of the horizon.
- Split `ovalIn` in two: from corners to a map, and from a map to the oval. `closestOn` hands over the map. The results for ovals that worked before stay the same to 0.01 pixel.
- No `!` stays on a value that can be null there.
- A side whose oval cannot be worked out is left out, as sides are now, and never throws.

## Acceptance
- [x] A rough oval centred at (1097, 1216), radii 258 × 175, tilt -0.146, with vanishing points at (406, 983) and (1065, 983), opens the oval screen and shows the corrected oval with two centre lines. A test of the screen shows it.
- [x] A test runs at least 1000 rough ovals from a fixed list of random numbers, also close to the horizon and with close vanishing points. None throws, and every result is a circle in perspective of its side.
- [x] The two tests fail without the repair.
- [x] A test fails when "Old guides: Replace" would remove ovals, for each of the two places in `src/plan.ts` that spare them (`isPerspectiveGuide` and `lassoVerdict`). The review broke both and no test it ran failed.
- [x] A test fails when the oval of the first box loses its side "Floor". Asked for by the round-two reviewer.
- [x] `npm test`, `tsc` and ESLint are clean.

## Outcome

**Added after build 2.0.6, tests only:** with the landing without corners switched off, the reported oval lost its side "Floor" and no test noticed. Now two tests do: 2 of 73 fail in `roughOval.test.ts` and `ovalScreen.test.tsx`, and all 73 pass with the code as it is.

The oval screen now opens for a rough oval whose square would reach past the horizon. When all four corners have a place on the page the sums go as before. When one has none, the oval is worked out from the map of its square, without corners. `ovalIn` in `src/ovals.ts` is now two steps, `landingOn` and `ovalAt`.

Before the repair, the screen test with the numbers above and the test with 1500 random ovals both failed with the reported `TypeError`. A one-off comparison found that 207 of those 1500 crashed the old code, and that the 2849 ovals the old code did work out are the same to 0 pixels.

The two "Replace" tests are in `__tests__/plan.test.ts`. Each fails when its own place in `src/plan.ts` stops sparing ovals. `npm test` passes 63 suites and 2332 tests, `tsc` is clean and ESLint has no errors. It is in build 2.0.6 (135), copied to the tablet on 2026-12-30 at 13:01. The owner tried it the same day and said "done": two rough ovals on a page with perspective guides opened the oval screen, each with two sides to choose from, and both were drawn. The log has no error. It does not show whether the old code would have crashed on these two.
