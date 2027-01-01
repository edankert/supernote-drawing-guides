---
type: "[[task]]"
id: TASK-0125
title: "Perspective guides in a note are drawn as pen strokes"
status: done
phase:
owner: user:edwin
created: 2026-12-22
updated: 2026-12-24
source: ["Chat, 2026-12-22: FEAT-0020 is to be built in full"]
parent: "[[FEAT-0020-Guides-Drawn-As-Pen-Strokes]]"
effort: "L"
due: ""
depends: []
blocks: ["[[TASK-0126-Composition-Guides-Are-Drawn-As-Pen-Strokes]]", "[[TASK-0128-Run-Pen-Stroke-Guides-On-The-Tablet]]"]
related: ["[[ISS-0012-Two-Files-Hold-The-Calls-To-The-Supernote]]", "[[RISK-0002-Line-Insert-Speed]]", "[[RISK-0003-New-SDK-Calls]]", "[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]", "[[FEAT-0012-Guide-Lines-Carry-A-Tag]]"]
tests: ["[[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]]"]
---

# Perspective guides in a note are drawn as pen strokes

After this task the perspective guides and the fan reach the page of a standard note in less than half the time, because each guide is a pen stroke and no longer a straight line element. A PDF and a real-time recognition note still get straight lines. The code is written by implementer agents. This task comes first, because it makes the file that [[TASK-0126-Composition-Guides-Are-Drawn-As-Pen-Strokes]] also uses.

The reasons for each choice are in [[FEAT-0020-Guides-Drawn-As-Pen-Strokes]], "Design". Read that section before writing code.

## Functions to change
**New: `src/penStrokes.ts`**, used by both halves. It holds device calls.
- Make one stroke from points, page, layer, width, colour and tag, as "Design" describes. It checks the answers of `createElement` and of the three lists.
- Read the points of an element's stroke: `size()`, then `getRange(0, n)`.
- Read the points of all type 0 elements for which the caller's tag test says "mine", all at once, and keep them on each element in `guidePoints`.

**New: a pure helper** that gives an element's guide points: `geometry.points` for a straight line, `guidePoints` for a pen stroke. It cannot live in `src/penStrokes.ts`: both `plan.ts` files use it, and they must not import `sn-plugin-lib` (`docs/ARCHITECTURE.md`, "Rules the code keeps"). Give it another name than `guidePoints`, because `src/composition/guides.ts` already exports a function of that name.

**`src/supernote.ts`**
- `makeElements` (and `lineGeometry` beside it): pen strokes for a standard note, straight lines for a PDF and a recognition note. `drawSegments` calls it in three places, and only the one in `prepare` is a standard note. A recognition note also has a page number and no layer, so pass the kind; do not guess it from the layer.
- `readPageStrokes`, `listElements` and the `getElements` call in the `remove-in-panel` branch of `drawSegments`: read the points of our own strokes right after `getElements`, and log the time as a `PGTIME` line with the number of strokes read.

**`src/plan.ts`**
- `LayerElement` gets the field `guidePoints`.
- `elementsInsideRects`, `guideElementsToRemove` and `oldGuidesLasso` use the helper. `guideElementsToRemove` asks a tagged element for a `geometry` today, and a pen stroke has none.
- `lassoMarks` already passes over a tagged element that is not of type 700. It needs a test, and code only if the test fails.
- `MAKE_SECONDS_PER_GUIDE` becomes 0.03 and `INSERT_SECONDS_PER_GUIDE` 0.045 for a standard note. A PDF and a recognition note keep 0.083 and 0.175. `fanDrawSeconds` and the `make` step of `DRAW_STAGES` (8 s for 96 guides today) follow the same numbers.

**Tests and stand-ins**
- `test-support/sdk.ts`: `createElement(0)` gives an element with stroke lists that behave as in the SDK (`setRange` on an empty list inserts, fractions are cut off, `size` and `getRange` read back). The lists must survive the stand-in's `clone`, which copies through JSON. `insertSticker` measures pen strokes too. `lassoElements` takes a pen stroke only when it lies wholly inside, and a straight line when the lasso touches it.
- `test-support/draw.ts`: `isGuideElement` and `toGuide` read both kinds.

**Documents**
- `docs/ARCHITECTURE.md`: "Device calls stay in one file", the list of source files, and step 6, "Draw them".
- `README.md`, "Source files": the new file.

## Definition of Done
- [x] A draw in a standard note from the guides screen and from the fan screen makes only type 0 elements. Each has its tag, width, colour, page and layer, and the three lists are equally long.
- [x] Every point sent is a whole pixel, and no point equals the one before it.
- [x] A draw in a PDF and one in a recognition note make only type 700 elements, as before.
- [x] One stroke takes one `createElement` and three `setRange` calls, and no `size` call.
- [x] A refused `createElement` or a refused list stops the draw with the message the plugin already has, and nothing reaches the page.
- [x] When the sticker is refused or dropped, the same elements go through `insertElements` on the guides' layer.
- [x] "Old guides: Replace" removes tagged pen strokes, tagged straight lines and untagged guides of 1.2.0, inside the panel only. An untagged pen stroke stays, also in the guide pen's width and colour.
- [x] Replace finds every guide of a draw again after its points were rounded, in a panel that the plugin found itself.
- [x] The points of the user's own strokes are not read to find guides. A tagged stroke with an empty points list (`size()` answers 0 or -1) does not stop the draw; it counts as having no points.
- [x] A lasso over marks with pen-stroke guides under them gives the same marks as without the guides.
- [x] Pen-stroke guides, white ones too, are never panel edges.
- [x] The device log has a `PGTIME` line for reading the points of the old guides.
- [x] The time estimates are as listed above, with a test for a note and one for a PDF.
- [x] `src/panels.ts`, `src/pixels.ts`, `src/geometry.ts`, `src/PanelPicker.tsx` and `src/DropDown.tsx` are unchanged (`__tests__/shared-files.test.ts`).
- [x] `docs/ARCHITECTURE.md` and `README.md` name the new file.
- [x] The main session, not the implementer, brings the sentence in `CLAUDE.md` about where device calls live up to date.
- [x] `npx jest --testPathIgnorePatterns /node_modules/ /tools/ .claude/worktrees` passes, `npx tsc --noEmit` is clean, and `npx eslint` is clean on the changed files.

## Notes
- Page coordinates are pixels here, also in `stroke.points`; only an element's `maxX` and `maxY` use the pen digitiser's units (`node_modules/sn-plugin-lib/lib/typescript/src/model/Element.d.ts`).
- Planner's reading: a refused `pressures` or `flagDraw` list stops the draw just as a refused `points` list does, because the three must be equally long. The design names only the points.
- `__tests__/plan.test.ts` expects 0.083 for `MAKE_SECONDS_PER_GUIDE` today.
- The composition half still draws straight lines after this task. No build goes to the tablet before TASK-0126 is done.
- The pure helper is `elementPoints` in the new file `src/elementPoints.ts`. It gives `guidePoints` when an element has them, and `geometry.points` otherwise. [[TASK-0126-Composition-Guides-Are-Drawn-As-Pen-Strokes]] uses it and `readGuidePoints(elements, isMine)` from `src/penStrokes.ts`.
- `makeStroke` does not throw on a refusal. It answers with the refused call and the Supernote's answer, so each half logs and words it its own way. Here the message is `createElement failed: …`, also for a refused list.
- `fanDrawSeconds` takes a second argument that is true for a PDF and a recognition note. It only feeds the time the tablet is held awake, and that is at least 60 s for any fan, so no screen test can see the difference.
- A PDF draw shows no time estimate at all, so "a test for a PDF" is the test of `fanDrawSeconds(…, true)` and the recognition-note test of the "make" step. No path estimates an insert of straight lines, so there is no 0.175 constant left in this half.
- The tags are now required by the types of `drawSegments`, and `makeElements` is no longer exported.
- The stand-in SDK now takes a straight line into the lasso when the lasso only touches it. When a test imports the plugin's code before `test-support/sdk`, Jest may load the older stand-in of a copy under `.claude/worktrees`, so the new test imports the stand-in first.

## Outcome
Perspective guides and the fan in a standard note are now pen strokes, made by `src/penStrokes.ts`; a PDF and a recognition note still get straight lines. "Old guides: Replace" reads the points of our own strokes and finds them again. On 2026-12-22 the whole suite passed (40 suites, 1433 tests, together with the other tasks' changes in the same working tree), `tsc` was clean and `eslint` was clean on the changed files. The speed gain has not been timed on the tablet.

## Handoff (2026-12-24)
- Done: the code and its computer tests are finished. On the tablet, pen-stroke guides were drawn, replaced and cleared on 2026-12-23 (1.2.30); what was not looked at is in [[FEAT-0020-Guides-Drawn-As-Pen-Strokes]], "Verification".
