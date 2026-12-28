---
type: "[[task]]"
id: TASK-0126
title: "Composition guides are drawn as pen strokes"
status: done
phase:
owner: user:edwin
created: 2026-12-22
updated: 2026-12-24
source: ["Edwin, 2026-12-22: \"Implement FEAT-0020 fully'\""]
parent: "[[FEAT-0020-Guides-Drawn-As-Pen-Strokes]]"
effort: "M"
due: ""
depends: ["[[TASK-0125-Perspective-Guides-Are-Drawn-As-Pen-Strokes]]"]
blocks: ["[[TASK-0128-Run-Pen-Stroke-Guides-On-The-Tablet]]"]
related: ["[[ISS-0012-Two-Files-Hold-The-Calls-To-The-Supernote]]", "[[RISK-0002-Line-Insert-Speed]]", "[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]", "[[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]]"]
tests: ["[[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]]"]
---

# Composition guides are drawn as pen strokes

After this task the composition guides also reach the page as pen strokes, so the 28 lines of a guide should take about 1 s instead of 2.5 s. Replace, Clear and Clear all keep finding them, and still find the straight lines of builds before this one. The code is written by implementer agents. It needs `src/penStrokes.ts` and the points helper of [[TASK-0125-Perspective-Guides-Are-Drawn-As-Pen-Strokes]].

The reasons for each choice are in [[FEAT-0020-Guides-Drawn-As-Pen-Strokes]], "Design". This half draws in standard notes only, so it makes no straight lines any more.

## Functions to change
**`src/composition/supernote.ts`**
- `makeElements` makes strokes with `src/penStrokes.ts`. `lineGeometry` goes when nothing uses it.
- `listElements` and `readPageElements` read the points of this half's own strokes right after `getElements`, and log the time. `readPageElements` must not read a white guide of ours twice: today it reads every white pen stroke.
- `writeSticker` and `drawThroughFile` each call `makeElements`. That stays.

**`src/composition/plan.ts`**
- `LayerElement` gets the field `guidePoints`.
- `oldGuideGroups`, `ownGuides`, `panelsOfGuides`, `drawnGuidePoints` and `guidesToPaint` use the helper.
- `MAKE_SECONDS_PER_LINE` becomes 0.03 (was 0.085) and `INSERT_SECONDS_PER_LINE` 0.045 (was 0.175).

**Tests and stand-ins**
- `__tests__/composition/draw.test.ts` has its own stand-in for the SDK, whose `createElement` gives an empty object. It needs the stroke lists.
- `__tests__/composition/oldGuides.test.ts`, `whiteGuides.test.ts`, `preview.test.ts` and `screen.test.tsx` get cases with pen-stroke guides where they use straight ones.
- `__tests__/device-checks/two-kinds.test.tsx`: both halves draw pen strokes.

## Definition of Done
- [x] A composition draw makes only type 0 elements, each with its `cg1` tag, width, colour and three equally long lists.
- [x] A refused `createElement` or a refused list stops the draw with "The Supernote would not make a line, so nothing was drawn."
- [x] When the sticker is refused or dropped, the guides go through `insertElements` as pen strokes.
- [x] Replace, Clear and Clear all remove this half's pen strokes and its tagged straight lines, in the chosen panels only. An untagged pen stroke stays.
- [x] The page picture paints cleared guides over in white for both kinds, at their own width.
- [x] The buttons that depend on drawn guides behave the same for both kinds.
- [x] Each half leaves the pen strokes of the other half alone, in both directions.
- [x] White guides are never taken for the user's white strokes, so they clear no panel edge.
- [x] The device log has a line for reading the points of old guides. It starts with `CGTIME`, the prefix of this half (`LOG_PREFIX`).
- [x] The two estimates have the new values, with a test.
- [x] The five files shared with other repos are unchanged (`__tests__/shared-files.test.ts`).
- [x] `npx jest --testPathIgnorePatterns /node_modules/ /tools/ .claude/worktrees` passes, `npx tsc --noEmit` is clean, and `npx eslint` is clean on the changed files.

## Notes
- `src/composition/guides.ts` belongs to [[TASK-0127-Curved-Guides-Get-Enough-Points]]; do not change it here.
- The guides of the old, separate Composition Guides plugin stay out of reach, as before ([[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]]).

## Outcome
The composition guides now reach the page as pen strokes, and Replace, Clear and Clear all find them as well as the tagged straight lines of earlier builds. Nothing was run on the tablet, so the 1 s for 28 lines is still an estimate ([[TASK-0128-Run-Pen-Stroke-Guides-On-The-Tablet]]).

- The page is read several times after an insert through the file, to count the new lines by their tags. The points of the strokes are read from the last of those reads only.
- A stroke whose points cannot be read makes the old guides count as unreadable, the same as a `getElements` that fails: nothing is removed.
- The read for the panels stops with its error in that case, as it already did for the user's white strokes.
- `preview.test.ts` has no guides read from the note, so it got no pen-stroke case. The cases for the buttons and the white paint are in `panelSettings.test.ts`.

## Handoff (2026-12-24)
- Done: the code and its computer tests are finished. On the tablet, pen-stroke guides were drawn, replaced and cleared on 2026-12-23 (1.2.30); what was not looked at is in [[FEAT-0020-Guides-Drawn-As-Pen-Strokes]], "Verification".
