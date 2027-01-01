---
type: "[[issue]]"
id: ISS-0004
title: "A long leaning horizon line with one line across it gives no tilt"
status: fixed
phase:
owner: user:edwin
created: 2026-12-15
updated: 2026-12-24
source: ["Chat, 2026-12-15, two messages", "Chat, 2026-12-18, about the open issues, FEAT-0008 and FEAT-0015", "Cockpit card 54e942c19747, 2026-12-18"]
reported_by: "user:edwin"
severity: low
component: "src/marks.ts"
parent: "[[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]"
related: ["[[FEAT-0007-Floor-Grid-And-Tilted-Uprights]]", "[[TASK-0055-Tilted-Horizon-From-The-Flatter-Bar-Of-A-Cross]]", "[[TASK-0111-A-Long-Leaning-Horizon-Line-Sets-The-Tilt]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]"]
---

# A long leaning horizon line with one line across it gives no tilt

## Problem
A one-point horizon tilts only when the mark is a small cross, with both bars at most 250 px long. A horizon drawn all the way across the panel, with one line crossing it, gives the same vanishing point but a level horizon, whatever its lean. The long line's lean was expected to set the tilt. 1.2.0 kept the rule as it is. On 2026-12-18 the open issues were included in 1.3.0, so the fix is planned there as [[TASK-0111-A-Long-Leaning-Horizon-Line-Sets-The-Tilt]], under [[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]. That reverses the decision of 2026-12-15 to keep it for later. The rule under Next Actions was agreed on 2026-12-18, to be built in 1.3.0.

> [!note] Reported — 2026-12-15 (user:edwin)
> Question: why is there a limit on the length of a cross at all? Expected: a line from one side of the panel to the other sets the tilt of the horizon just as a small cross does.

> [!note] Decided — 2026-12-15 (user:edwin)
> The rule for a cross stays as it is. The idea is kept for later.

## Repro
Draw a "+" whose flatter bar is longer than 250 px and leans a few degrees (the owner's on 2026-12-15: a 285 px bar leaning -5 degrees through a 238 px upright bar). Lasso it and draw guides with build 1.1.15.

## Expected
The horizon leans with the flatter line, as it does for a small cross.

## Actual
The horizon, the fan, the floor grid and the vertical lines are level. `takeXMarks` in `src/marks.ts` takes two lines as a cross only when both are at most `X_MAX_LINE_LENGTH` (250 px). Longer lines are read as two crossing lines, which give the point but no tilt.

## Evidence
- The measurement is in [[TASK-0055-Tilted-Horizon-From-The-Flatter-Bar-Of-A-Cross]], "Found on the device (2026-12-15, build 1.1.15)".

## Why the limit exists
The 250 px limit keeps small crosses (one point each) apart from long lines, which are read together as a horizon with lines crossing it. Without a limit, a long horizon and the first line across it would be taken as a cross before the horizon rule runs, and the other crossing lines would be read wrongly.

## Next Actions
- [x] The rule suggested on 2026-12-15, agreed on 2026-12-18 for 1.3.0 (cockpit card 54e942c19747): two lines that cross within both lengths at roughly right angles (within about 20 degrees of square) count as a "+" at any length, and the flatter one sets the tilt. It applies only when exactly two lines are left after boxes and small crosses, so a horizon with two or more lines across it still reads as two points. Small crosses keep the 250 px limit. Two lines meeting at a sharp angle, such as two road edges, still give no tilt.
- [x] Plan a task: [[TASK-0111-A-Long-Leaning-Horizon-Line-Sets-The-Tilt]], in 1.3.0 (decided 2026-12-18).
- [ ] Build the rule: [[TASK-0111-A-Long-Leaning-Horizon-Line-Sets-The-Tilt]].

## Fixed (2026-12-24)
The rule is built in `src/marks.ts` ([[TASK-0111-A-Long-Leaning-Horizon-Line-Sets-The-Tilt]]) and covered by the leaning "+" tests in `__tests__/marks.test.ts`. The tablet did not show it: no long leaning horizon was drawn there. The one unticked box under Next Actions, "Build the rule", is done by that task.
