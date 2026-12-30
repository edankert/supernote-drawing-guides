---
type: "[[task]]"
id: TASK-0172
title: "The ovals in a box share one middle on the edge between them"
status: cancelled
phase:
owner: agent:claude
created: 2026-12-30
updated: "2026-12-30"
source: ["Edwin, 2026-12-30: \"I don't think the correct middle line was chosen for the ovals in the box. I am mainly concerned about the vertical middle line this seems to me wrong. Both sides should meet at the same middle? Review and suggest if this makes sense?\"", "Edwin, 2026-12-30, question dialog: \"Yes, share one middle (Recommended)\""]
parent: "[[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]]"
effort: "M"
due: ""
depends: ["[[TASK-0171-Ovals-Get-A-Lasso-Button-Of-Their-Own]]"]
blocks: []
related: []
tests: ["[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]", "[[TST-0024-Oval-Guides-On-Device]]"]
---

# The ovals in a box share one middle on the edge between them

**Cancelled on 2026-12-30: this was built and then undone, and none of it is in the plugin.** Each oval is right for the side as drawn. When two ovals in a box do not meet, the box is off. The help says that ovals can then look a little strange ([[TASK-0173-The-Help-Says-How-Ovals-In-A-Box-Meet]]).

> [!quote] Edwin, 2026-12-30
> Okay, in that case, the box is wrong and the ovals are correct, why did you agree updating the oval middle then?

> [!quote] As decided (Edwin, 2026-12-30, card 1c94a0d23c0a)
> Accept — option 1: Drop it, add a help line (Recommended): Ovals stay as in 2.0.1: each one touches the four lines you drew. The help says that both ovals in a box meet when its edges follow the guides. I stop the helper and undo its changes.

What the trial showed, in case the question comes back:
- It moved the ovals off the drawn lines, by about 10 pixels at most on Edwin's page.
- It also moved the corners of an exact box by up to about 4 pixels when its edges leaned by under 2 degrees, because the guides treat such edges as parallel.
- An oval that keeps touching its four drawn lines while its touching point slides to a shared middle does not work either. Its centre lines then no longer aim at the vanishing points.

The rest of this note is the design as it was before the decision.

Two ovals in neighbouring sides of a drawn box touch the shared edge at the same point, and their centre lines run the way the guides run. In build 2.0.1 each side has its own middle, so the two can lie well apart on the same edge.

> [!quote] As decided (Edwin, 2026-12-30)
> Yes, share one middle (Recommended): Both ovals touch the shared edge at one point and their middle lines follow the guides. They can miss your drawn lines slightly: about 10 pixels (under 1 mm) at most on this page. Single tiles stay as they are. I build and test it; no commit and no install until you say so.

## Cause
In a true box the three visible upright edges aim at one point. In a box drawn by hand they usually do not. The guides use the one point nearest to all three edges (`vanishingPoint` in `src/marks.ts`). The ovals do not: `ovalIn` in `src/ovals.ts` works from the four corners of one side only, so each side has a vanishing point of its own for the shared edge.

Measured on Edwin's page, from a screenshot, in page pixels:

| | Height where the oval touches the shared edge |
|---|---|
| Left side, as drawn | 813 |
| Right side, as drawn | 873 |
| Both sides, with the evened-out box | 827 |

The nearest point to the box's three upright edges is about (1064, -710). The upright guides on the page aim at about (1068, -704), so the guides do use that point.

## Design

### The evened-out box
Drawn sides that share an edge are taken as one box. The plugin works out the true box that lies closest to the drawn one, and puts the ovals in the sides of that box.
1. The edges of the box fall into three directions, linked as `takeFaces` links them: opposite edges of a side share a direction, and so does every side that uses the same line.
2. Each direction gets the vanishing point the guides get: `vanishingPoint` of its edges. When that is null, the edges count as parallel, and the direction is their average direction, longer edges counting for more.
3. Every corner of a true box is `O + a·V1 + b·V2 + c·V3` in homogeneous coordinates (a point with a weight as its third number), where each of the three terms is either there or not. That leaves five unknowns: the place of one corner (two numbers), and `a`, `b` and `c`. They are chosen so that the squares of the distances to all drawn corners add up to the least.
4. `ovalIn` gets the four corners of each side of that box. The function itself does not change.

A box that is drawn exactly comes out unchanged.

### What stays as it is
- A shape that shares no edge with another keeps the oval that touches its four drawn lines.
- Shapes that share edges but are not one box, such as a row of three tiles or a grid of tiles, keep one oval per shape as now. They are not one box when the edges do not fall into exactly three directions, or when two corners would be the same corner of the box.
- The rough oval, the guides and the drawn lines do not change. The preview still shows the lines as drawn.

### When the drawn lines are too far from a box
The nearest point can lie in or close to the box when the edges disagree strongly. The evened-out box is then not used if a corner moves by more than a tenth of the drawn box's longest side, or if one of its sides has a dent. Each side then keeps its own oval, and the message band says so in one short sentence. On Edwin's page the largest move is 23 pixels; the longest side is about 464.

## Acceptance
- [ ] With the corners measured on Edwin's page, both ovals touch the shared edge at the same point, within 0.01 pixel, at a height of 827 within 2 pixels. Evidence: `__tests__/evenBoxes.test.ts`: both at (930.16, 826.24); drawn, 813 and 873.
- [ ] In a box with three visible sides, each of the three shared edges has one middle. Evidence: `evenBoxes.test.ts`, a box drawn by hand with three sides and with its hidden lines.
- [ ] Every centre line aims at the vanishing point that the guides get from the same lines. Evidence: `evenBoxes.test.ts`, against the points `readMarks` gives for Edwin's box.
- [ ] A box drawn exactly gives the same ovals as before, within 0.01 pixel. So do a single tile, a row of three tiles and a grid.
- [ ] A box seen from the front (two directions parallel) works. Evidence: `evenBoxes.test.ts`.
- [ ] Lines too far from a box give one oval per side, and the band says why. Evidence: `evenBoxes.test.ts` and `device-checks/ovals.test.tsx`.
- [ ] The oval screen fits in windows of 1024 × 1365, 994 × 1325 and 749 × 998, also with the new sentence, and the ovals are right on a page of 1404 × 1872. Evidence: `device-checks/ovals.test.tsx` in the three windows and on a 1404 × 1872 page. Tests only; nothing was tried on a Supernote.
- [ ] The README, the help page and `docs/ARCHITECTURE.md` say that ovals in a box may lie slightly off the drawn lines. Evidence: the three texts were edited.
- [ ] All tests pass and `tsc` has no errors. Evidence: `npm test`: 59 suites, 2032 of 2032; `tsc`, eslint on the changed files and `validate-docs.sh` clean.
- [ ] Edwin sees one middle on the tablet.

## Outcome
The sides of a drawn box are now taken from the true box closest to the drawn one, so two ovals touch a shared edge at one point. Not built, not installed and not tried on a Supernote.

- `drawnFigures` in `src/marks.ts` says which shapes are sides of one box; `evenBoxes` in `src/ovals.ts` fits the box.
- On Edwin's box both ovals touch the shared edge at (930.16, 826.24). The corners move 23.2, 18.1, 7.4, 2.4, 15.9 and 16.2 pixels (shared top and bottom, left top and bottom, right top and bottom).
- The box "A box drawn exactly …" is not ticked. It holds within 0.01 pixel when each direction is either parallel or leans by 2 degrees or more, and for a single tile, a row of three and a grid. A box drawn exactly whose edges lean by under 2 degrees moves by up to about 4 pixels, because step 2 takes such edges for parallel, as the guides do.
- A row of two tiles with separate lines has three directions and no two corners alike, so by the Design's rule it is fitted as a box. Drawn exactly, it comes out unchanged.
