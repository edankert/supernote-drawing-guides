---
type: "[[task]]"
id: TASK-0165
title: "The plugin can read a rough oval, and find the vanishing points of the guides on the page"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-29
source: ["Edwin, 2026-12-29: \"Okay, build Option 1 and 2! Leave 3 for later but probably not since there are many issues with this potentially.\""]
parent: "[[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]]"
effort: "L"
due: ""
depends: ["[[TASK-0163-Oval-Maths-And-The-Corners-Of-Drawn-Shapes]]"]
blocks: ["[[TASK-0166-The-Oval-Screen-Puts-A-Rough-Oval-Right]]"]
related: []
tests: ["[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# The plugin can read a rough oval, and find the vanishing points of the guides on the page

This task gives the plugin what it needs to put a rough oval right: the ellipse the user meant, the vanishing points of the guides on the page, and the corrected oval for each side. Nothing changes on a screen yet. The design is in [[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]], "Option 2".

## Definition of Done
**The rough oval**
- [x] Tests for every part. The reads and the later changes had failing tests first; the two maths files were written before their tests (see the Outcome).
- [x] An ellipse is fitted to all points of all lassoed pen strokes together. It works for one stroke, for an oval drawn in several strokes, for one that does not quite close, and for one that goes round twice.
- [x] A straight line, a letter, a square and a scribble are refused as not oval enough. The limit is one named constant with its reason.
- [x] A stored circle and a stored ellipse (`GEO_circle`, `GEO_ellipse`) give their own ellipse, with the angle of the ellipse.
- [x] The plugin's own guides in the lasso, of both kinds, are not part of the rough oval, and neither are strokes in white.

**The vanishing points**
- [x] The points come back from guides made by the plugin's own `guideLines` and rounded to whole pixels, for one point, two points, and either with a point above or below. How far off they may be is written in the test, as the change it makes to the corrected oval.
- [x] The same holds for guides cut to a small panel, for points far off the page, for a whole drawing that was moved, and for horizons that lean.
- [x] Both kinds of element are read: pen strokes, and the straight line elements of a PDF and a recognition note.
- [x] Lines with the part "oval" are left out. A drawing that holds only ovals is no drawing of guides.
- [x] With several drawings, the one whose lines lie around the oval is taken. When several do, it is the one painted last: the later place in the list from `getElements`.
- [x] Curved guides, three or more points on the horizon, and only a point above or below each give their own refusal.
- [x] With one point, the horizon's direction comes from the horizon line, then the floor grid, then the vertical guides (at right angles to them), then level. The main session settled this on 2026-12-29 and told Edwin: without the vertical guides, a leaning drawing with no horizon line would give an oval that leans wrongly.

**The corrected oval**
- [x] For each side, the result is the oval that lies closest to the rough one, of all ovals that [[TASK-0163-Oval-Maths-And-The-Corners-Of-Drawn-Shapes]] gives in a shape whose sides run in the two directions of that side. "Closest" counts from the rough oval to the result and back.
- [x] The longest radius of the result is between two thirds and one and a half times that of the rough oval, for rough ovals all over the page, near the horizon and far to the side too. A side where even the closest oval is outside that range gives no result.
- [x] An oval that already is a true circle in perspective comes back unchanged, for each side.
- [x] A side gives no result when the ellipse touches or crosses the line where that side disappears: the horizon for the floor, and the upright line through the point for a wall. A vanishing point inside the ellipse is one of the tests.
- [x] The side whose result lies closest to the rough oval comes first.

**The reads in `src/supernote.ts`**
- [x] One read of the lasso gives the marks and the points of the strokes. The strokes are read before the lasso's elements are released.
- [x] The elements of the page are read only when the lasso holds no straight marks, and the note is saved only after the lasso is read. A save closes the selection.
- [x] Finding the vanishing points takes a bounded amount of work, also with the largest "Number of lines", two points and guides cut into many pieces. A test counts the comparisons; the Supernote runs this code many times slower than a Mac.
- [x] `npm test`, `npx tsc --noEmit` and eslint on the changed files are clean, with the counts and the date written here.

## Notes
- `readLassoShapes` keeps only shapes today. It drops the pen strokes and then releases every element, so their points are gone afterwards.
- `lassoMarks` leaves out tagged guides. Untagged guides of 1.2.0 and earlier are left out by `isPluginGuide` in `readMarks`. Test "no straight marks" after both.
- The newest drawing cannot be found from the tag. The first four characters of its number are the time in milliseconds, counted from zero again after 36 x 36 x 36 x 36 ms, which is 28 minutes.
- All lines to all points have the same part "guide", so they have to be sorted by the point they run to. A drawing with one line of more than two points, ovals left out, is a curved one: every fish-eye drawing has arcs.
- How `ellipseAngle` counts (degrees or radians, which way round) is not known. The tablet check looks at it.
- On a busy page `getElements` took about 6 s ([[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]]).

## Outcome
Reviewed by the main session on 2026-12-29. It ran all tests itself (1965 of 1965 in 57 suites) and looked at 20 corrected ovals drawn as a picture, for one and for two points: they keep their place and size.

2026-12-29. The plugin can now read a rough oval and the guides on the page; no screen uses it yet. The ellipse and the corrected ovals are in `src/roughOval.ts`, the vanishing points in `src/vanishingPoints.ts`, and the read in `readOvalSources` (`src/supernote.ts`). `npm test`: 1935 of 1935, 56 of 56 suites. `npx tsc --noEmit` and eslint on the changed files clean.

**Failing tests first** is not ticked: the tests of the reads and of the bounded work were written and seen to fail before the code, but the two maths files were first written before their tests.

**The corrected oval** is now the closest one of the whole family for a side, found over four numbers (centre and two radii in the shape where both directions are straight). The four touching lines only give one of the places the search starts from.

**Size and distance**, for rough ovals a person would draw: a true circle in perspective with the radii stretched by 15 % and turned by 0.17 radians, at places all over a Manta page, near the horizon and far to the side.

| Guides | Side | Drawn and kept | No side left | Longest radius, corrected over rough | Furthest from the rough oval |
|---|---|---|---|---|---|
| one point | floor | 75 of 75 | 0 | 0.88 to 1.14 | 19 px, 0.16 of the radius |
| one point | wall | 84 of 84 | 0 | 0.88 to 1.13 | 21 px, 0.16 |
| one point, one below | floor | 75 of 75 | 0 | 0.88 to 1.14 | 19 px, 0.16 |
| one point, one below | wall | 84 of 84 | 0 | 0.88 to 1.13 | 20 px, 0.16 |
| two points | floor | 75 of 75 | 0 | 0.87 to 1.13 | 19 px, 0.15 |
| two points | left wall | 105 of 105 | 0 | 0.87 to 1.14 | 16 px, 0.16 |
| two points | right wall | 105 of 105 | 0 | 0.87 to 1.14 | 17 px, 0.16 |
| two points, one below | floor | 75 of 75 | 0 | 0.87 to 1.13 | 19 px, 0.15 |
| two points, one below | left wall | 105 of 105 | 0 | 0.87 to 1.14 | 16 px, 0.16 |
| two points, one below | right wall | 105 of 105 | 0 | 0.87 to 1.14 | 17 px, 0.16 |

The test in the repository runs a smaller grid of the same kind. For ellipses of any shape (240 by 90 px at four angles, 560 cases) no side was left in 49: in 14 every side's vanishing line is reached, and in 35 the closest oval's longest radius was 0.64 to 0.66 of the rough one, just under two thirds. All 35 lay diagonally. The limits were not widened.

**The vanishing points**, as the change to the outline of the corrected oval, with guides rounded to whole pixels: under 0.5 px in every case of the test except points far off the page, 0.9 px. Cut in up to 20 pieces per line with 96 lines it stays under 0.1 px.

**Bounded work.** Pieces of one line are joined first, then guesses come from 32 lines spread over the directions and are counted over at most 120. `MAX_COMPARISONS` is 1,600,000: at most 1,200,000 to join, 24,000 for the horizon and 250,000 to find the points. The test cases count 28,000 to 220,000.

**Limits**
- Strokes are refused above a root mean square distance of 0.07 of the ellipse's size (`MAX_ROUGHNESS`). A square comes to about 0.1.
- Two more limits were needed: an arc fits an ellipse exactly, so at most 100 degrees may be left open (`MAX_OPEN_DEG`); and an ellipse thinner than 8 px from middle to side is a line or a dot (`MIN_RADIUS_PX`).
- A letter "O" is an oval and is accepted.

**Not known.** The unit and direction of `ellipseAngle`. It is taken as degrees, clockwise on the page, in `storedAngleRadians` (`src/roughOval.ts`), the one place to change.

**Readings chosen**
- "Longest radius" is half the longest diameter of the ellipse.
- When no drawing's lines lie around the oval, the one painted last is taken.
- Where there is a horizon line, a point is on the horizon when that line passes through it; without one, the plugin's own rule for a point above or below is used.
- The stroke points are read only when the lasso holds no straight mark.
