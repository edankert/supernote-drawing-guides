---
type: "[[task]]"
id: TASK-0127
title: "Curved guides get enough points to look round"
status: done
phase:
owner: user:edwin
created: 2026-12-22
updated: 2026-12-24
source: ["Edwin, 2026-12-22: \"Implement FEAT-0020 fully'\""]
parent: "[[FEAT-0020-Guides-Drawn-As-Pen-Strokes]]"
effort: "M"
due: ""
depends: []
blocks: ["[[TASK-0128-Run-Pen-Stroke-Guides-On-The-Tablet]]"]
related: ["[[FEAT-0003-Curved-Guides]]", "[[RISK-0002-Line-Insert-Speed]]"]
tests: ["[[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]]"]
---

# Curved guides get enough points to look round

After this task arcs, bent spokes and the golden spiral look round on the page, also when the Supernote draws a pen stroke as straight pieces from point to point. Nobody knows yet whether it rounds a pen stroke (open question 1 of [[FEAT-0020-Guides-Drawn-As-Pen-Strokes]]), so the curve must be right either way. The code is written by implementer agents. Only `src/guides.ts`, `src/composition/guides.ts` and their tests change, so it can be built beside the other two tasks.

## Why
Today an arc has 33 points and a spiral 24 per quarter circle. With straight pieces between them, a wide arc would be up to about 1.8 px off and turn 5.6 degrees at each point. That may show. Too many points are bad as well: points are rounded to whole pixels, so points that lie close together make a small arc look jagged.

## The rule
A curve gets as many points as keep its straight pieces within 0.25 px of the true curve, and not more. A piece of a circle with radius r that turns by angle a is off by r × (1 - cos(a / 2)).

## Functions to change
**`src/guides.ts`**
- `arcThrough` chooses its number of points by the rule, in place of `CURVE_POINTS`. Keep the number odd: with an odd number the arc passes exactly through its middle point `m`.
- `fishEyeGuides`: the bent spokes, in place of `BENT_SPOKE_POINTS`.
- The curves of a box (`greatCircle`, thinned within `SIMPLIFY_PX`, 0.3 px) already follow such a rule. They stay as they are.

**`src/composition/guides.ts`**
- `unitSpiral` and `ARC_STEPS`: the largest quarter circle gets the most points and each next one fewer. The total stays about the same as today (8 × 24). The spiral is worked out once in a unit square and then placed in the panel, sometimes stretched. The rule must hold on the page, for the largest panel, a full page.

## Definition of Done
- [x] Tests measure the largest distance between the straight pieces and the true curve. It is at most 0.25 px for arcs, bent spokes and the spiral, in a small panel and on a full 1920 x 2560 page, before the points are rounded.
- [x] An arc still starts, passes its middle and ends exactly where it did.
- [x] A small arc gets fewer points than a large one, and a nearly straight arc is still a straight pair.
- [x] The spiral keeps its start, its end and its corners from square to square. Its total number of points is within a quarter of today's 193.
- [x] The number of guides in a draw does not change, only the points in each.
- [x] The tests that count on 24 steps per quarter (`ARC_STEPS` in `__tests__/composition/guides.test.ts`) find the corners between squares in another way.
- [x] Notes says how many points the largest arc on a full page now has.
- [x] `npx jest --testPathIgnorePatterns /node_modules/ /tools/ .claude/worktrees` passes, `npx tsc --noEmit` is clean, and `npx eslint` is clean on the changed files.

## Notes
- A PDF and a recognition note get the same curves as straight line elements with more points. Such an element has been tried with 17 and 33 points only ([[TASK-0021-Probe-Curves-From-Straight-Pieces]]), so [[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]] draws a curve in a PDF.
- The cost is small: 41 points took about 6 ms a line more than 2 (REF-0015, linked in [[FEAT-0020-Guides-Drawn-As-Pen-Strokes]]).
- Points now, on a 1920 x 2560 page, counted before the cut to the panel. The largest arc measured has 91 points: half a circle of radius 1600, which is half the page's diagonal. A one-point draw at the page's middle has at most 49 points in a piece, a four-point draw between the page's side edges 69, and a fish-eye circle of radius 1600 83. The spiral has 230 points (193 before), in 57, 45, 35, 28, 22, 17, 14 and 11 straight pieces a square.
- The spiral has 57 pieces in its first square, not the 48 first guessed. Stretched to fill a full page with the first square cut off the short side, that quarter circle's longer radius is 2560 px. With 48 pieces it would be up to 0.34 px off.
- A bent spoke is no circle, so its number of pieces comes from the largest second derivative of the spoke, which is at its outer end. A spoke along either axis does not turn and is now a straight pair.
- The fixtures saved before TASK-0061 and TASK-0063 hold the old number of points. Their tests now check that each curve stays within 3.5 px of the saved one. The 3 px cases are cut ends that move along the panel's edge.
- Tests on 2026-12-22: with HEAD plus only this task's four files, all 39 suites and 1404 tests pass. In the shared working tree the full run had 20 failures in 4 suites (`device-checks/draw`, `device-checks/pen-strokes`, `device-checks/two-kinds`, `progress`) while TASK-0125 and TASK-0126 were still being written, so the last box waited. With all three tasks finished, the same day, all 40 suites and 1468 tests pass. `npx tsc --noEmit` and `npx eslint` on the changed files are clean.

## Outcome
Arcs, bent spokes and the golden spiral now have as many points as keep their straight pieces within 0.25 px of the true curve. `curveSteps` in `src/guides.ts` holds the rule, and both halves use it. Not yet seen on the tablet ([[TASK-0128-Run-Pen-Stroke-Guides-On-The-Tablet]]).

## Handoff (2026-12-24)
- Done: the code and its computer tests are finished. On the tablet, pen-stroke guides were drawn, replaced and cleared on 2026-12-23 (1.2.30); what was not looked at is in [[FEAT-0020-Guides-Drawn-As-Pen-Strokes]], "Verification".
