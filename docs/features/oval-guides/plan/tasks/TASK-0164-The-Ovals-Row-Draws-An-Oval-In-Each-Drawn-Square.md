---
type: "[[task]]"
id: TASK-0164
title: "A row \"Ovals\" draws an oval in each drawn square"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-29
source: ["Edwin, 2026-12-29: \"Okay, build Option 1 and 2! Leave 3 for later but probably not since there are many issues with this potentially.\""]
parent: "[[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]]"
effort: "M"
due: ""
depends: ["[[TASK-0163-Oval-Maths-And-The-Corners-Of-Drawn-Shapes]]", "[[TASK-0169-The-Composition-Page-Scrolls-On-A-Smaller-Supernote]]"]
blocks: ["[[TASK-0166-The-Oval-Screen-Puts-A-Rough-Oval-Right]]", "[[TASK-0167-The-Help-And-The-README-Explain-Ovals]]", "[[TASK-0168-Try-The-Ovals-On-The-Tablet]]"]
related: []
tests: ["[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# A row "Ovals" draws an oval in each drawn square

With this task, someone who drew a floor tile or a box can switch on "Ovals" on the guides screen and gets the oval in every side. The design is in [[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]], "Option 1" and "How an oval goes on the page".

## Definition of Done
- [x] Failing tests first.
- [x] The row "Ovals" is an Off and On switch below "Floor grid". Its sentence is at most 85 characters.
- [x] The row shows only when the lasso holds a side of a box or a tile and "Lines" is "Straight". It never shows on the fan screen.
- [x] It starts Off. The choice is remembered while the plugin runs, like "Floor grid".
- [x] On adds one oval and two centre lines for each shape: a tile gives one oval, a box as you see it three.
- [x] The ovals and centre lines have the colour and width of the other guides, and the tag part "oval".
- [x] They are cut to the panel: with a panel found on the page, with a lassoed frame, and with neither, at the page.
- [x] With "Ovals" Off, the lines sent to the Supernote are the same as before this task. A test compares them.
- [x] Device checks with the stand-in for the Supernote (`test-support/sdk.ts`): the ovals are in the same sticker as the guides; "Old guides: Replace" removes the ovals of the earlier draw; "Keep" leaves them; a PDF and a recognition note get them as straight line elements with many points.
- [x] Measured with the helper of [[TASK-0169-The-Composition-Page-Scrolls-On-A-Smaller-Supernote]]: every row reached and nothing cut at 749 x 998, 994 x 1325 and 1024 x 1365, on the guides screen with the row "Ovals" showing.
- [x] A test draws the ovals on a page of 1404 x 1872 pixels too (the Nomad and the A5X). They lie where the shapes on that page ask for them, and nothing falls outside the page.
- [x] `npm test`, `npx tsc --noEmit` and eslint on the changed files are clean, with the counts and the date written here.

## Steps
- [x] `src/tag.ts`: add the part "oval" to `GuidePart`.
- [x] `src/plan.ts`: carry the corners through `GuidesInput` to `planGuides`, and add the row to `guidesScreenState`, `RowKey`, `ROW_DESCRIPTIONS` and `guidesRows`.
- [x] `src/PerspectiveScreen.tsx`: the row, its memory, and the paint.
- [x] In supernote-plugins-common, REF-0003, "Each plugin's tag": add the part "oval" to the line of Perspective Guides. That is another repo, with its own commit.

## Notes
- `GuideLines` holds straight lines with two ends only, and `cutGuideLines` cuts only those. An oval has many points. `cutPolyline` and `clipCurve` already cut such lines for the curved guides, and `drawSegments` already takes them.
- A closed oval that is cut can fall apart in one piece too many, at the place where its points start. Join those two pieces.
- "No guide line fits" is about the guides. An oval alone inside the panel does not switch "Draw" on.

## Outcome
2026-12-29. The row "Ovals" is on the guides screen. With it on, each tile and box side gets one oval and its two centre lines, tagged "oval", in the same sticker as the guides. `npm test`: 1856 of 1856, 53 of 53 suites. `npx tsc --noEmit` and eslint on the changed files clean. The main session reviewed the code on 2026-12-29 and wrote the part "oval" in REF-0003 of the common repo (not committed there).

- A closed oval is cut going round twice, so a cut never leaves it broken at the place where its points start. No pieces are joined afterwards.
- Oval and centre line points are rounded to whole pixels, as the curved guides are.
- A piece shorter than 20 pixels is dropped, as for every guide.
- A shape with no oval (a dent, crossed sides) still shows the row, and gets nothing.
- Not seen on a tablet.
