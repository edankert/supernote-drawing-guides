---
type: "[[task]]"
id: TASK-0152
title: "The fan screen has Lines, Spokes, Bend and Vertical lines, as one cross gives on the lasso screen"
status: done
phase:
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Edwin, 2026-12-28: \"Do we need the other options as well for the Fan? straight/curved, vertical lines? (any others missing?)\""]
parent: "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0151-The-Fan-Screen-Has-A-Floor-Grid-Row]]", "[[SUR-0002-Fan-Screen]]", "[[SUR-0001-Guides-Screen]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]"]
---

# The fan screen has Lines, Spokes, Bend and Vertical lines, as one cross gives on the lasso screen

The user of "Perspective" in the toolbar can also draw a curved (fish-eye) fan, and a fan with vertical lines. Until now that needed a cross on the page and the lasso.

> [!quote] The decision (Edwin, 2026-12-28, cockpit card eced18c5f943, recorded in [[TASK-0151-The-Fan-Screen-Has-A-Floor-Grid-Row]])
> "All four, before 2.0.0 (Recommended): Lines (Straight/Curved), Spokes, Bend and Vertical lines. The fan then offers what one cross on an empty page offers. The drawing rules exist already, so it goes into the same build as the floor grid. You draw two fans on the tablet: one straight, one curved."
> "On, as on the lasso screen (Recommended): Both screens start the same and share your last choice. A default fan then also has 24 vertical lines, which it does not have today."

## What changes
- The fan screen shows "Lines", "Spokes", "Bend", "Vertical lines" and "Floor grid" by the same rules, in the same order and with the same sentences as the lasso screen with one level cross. "Spokes" shows for Curved, "Bend" for bent spokes, and "Vertical lines" for Straight.
- Both screens share the last choice of each row. "Vertical lines" starts On, "Floor grid" Off, "Lines" on Straight.
- "Draw Fan" draws what the lasso screen draws for one level cross at the fan's point with no panel on the page. The way to get there is one path for both: `planGuides` with that one point, and the lasso screen's own call for curves.
- The help topic and the README say which rows the fan has.

## What does not change
- The place of the vanishing point, and the name and place of the buttons.
- "Type" and "Panel edges" stay off the fan screen: the fan has one point and covers the page. "Layer" keeps its rule: it shows only when the page has no room for a "Guides" layer.
- What the lasso screen draws, and the composition half.

## Definition of Done
- [x] For every combination of the shared rows, the fan has the same lines, colours, widths and tag parts as the lasso screen gives for one level cross at the same point with no panel. (`draw.test.tsx`, "TASK-0152": the fan against a lasso draw of one level cross, straight, curved, and bent both ways, with and without the grid)
- [x] With "Vertical lines" Off, "Floor grid" Off and "Lines" on Straight, the fan has exactly the lines of build 1.2.46. (`draw.test.tsx`: end points and tag parts against the formula of 1.2.46; colour and width are in the comparison with the lasso screen)
- [x] The rows show and hide by the same rules as on the lasso screen, and a choice made on one screen is there on the other. (`plan.test.ts` and `draw.test.tsx`, "a choice made on the lasso screen is there on the fan screen". "Number of lines" and "Line colour" followed in TASK-0153)
- [x] A curved fan works in a note, a real-time recognition note and a PDF. "Old guides: Replace" takes an earlier fan away, straight or curved, and undo takes the new one away. (`draw.test.tsx`: a curved fan in a note, a PDF and a recognition note, and Replace. On the tablet undo worked for a fan on an empty page. It did not for the fan that replaced another: the Supernote refused the lasso around guides that reach the edge of the page, see [[REL-0004-v2.0.0]])
- [x] The help and the README name the rows, within the limits of the help (5 steps, 20 words). (`helpTopics.test.ts` and the README section)
- [x] `npm test`, `npx tsc --noEmit` and eslint are clean, and a build has it. (2026-12-28: 45 suites and 1684 tests pass, tsc clean, eslint 0 errors; build 1.2.47)
- [x] Edwin has seen one straight and one curved fan on the tablet. (Edwin, 2026-12-28, on 1.2.48: "All three checks done"; the log shows 75 and 71 lines drawn, both with "undo works")

## Outcome (2026-12-28)
Done in build 1.2.48, seen on the tablet by Edwin.
