---
type: "[[task]]"
id: TASK-0167
title: "The help page and the README explain ovals"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-29
source: ["Edwin, 2026-12-29: \"Okay, build Option 1 and 2! Leave 3 for later but probably not since there are many issues with this potentially.\""]
parent: "[[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]]"
effort: "S"
due: ""
depends: ["[[TASK-0164-The-Ovals-Row-Draws-An-Oval-In-Each-Drawn-Square]]", "[[TASK-0166-The-Oval-Screen-Puts-A-Rough-Oval-Right]]"]
blocks: ["[[TASK-0168-Try-The-Ovals-On-The-Tablet]]"]
related: []
tests: ["[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# The help page and the README explain ovals

Someone who never used ovals can find both ways on the page "Perspective Help" and in the README.

## Definition of Done
- [x] "Perspective Help" has a topic for an oval in a drawn square, and one for a rough oval. Each has at most 5 steps of at most 20 words.
- [x] The help says that the four lines must stand for a square, and that a longer tile gives a stretched circle.
- [x] The help says that the guides have to be on the page before a rough oval can be put right.
- [x] The help says that a later draw with "Old guides: Replace" takes the oval away too, if the plan's default stands.
- [x] Nothing tells the user to use the tiles of "Floor grid" for an oval.
- [x] The words "shape tool" are nowhere. A circle on the Supernote is called a freehand pen stroke.
- [x] The pictures come from the plugin's own maths. The test that gives the marks in a picture to `readMarks` covers the new ones.
- [x] The README has both ways under "Perspective guides", the row "Ovals" under "The guides screen", and the oval screen. "Marks the plugin understands" no longer says that every mark is made of straight lines.
- [x] The README's list of source files names `src/ovals.ts` and the new screen.
- [x] A change note says what is new.
- [x] `npm test`, `npx tsc --noEmit` and eslint on the changed files are clean, with the counts and the date written here.

## Notes
- The topics are in `src/helpTopics.ts`. `curves` there already turns a curve into short pieces for a picture, so `src/HelpPage.tsx`, which other plugins copy, does not change.
- The lasso takes a pen stroke only when all of it lies inside. Say so in the step where the user lassoes the oval.

## Outcome
The main session read the texts and the tests on 2026-12-29 and changed nothing.

2026-12-29. "Perspective Help" has two new topics, "An oval in a drawn square" and "An oval from a rough one", with five steps and one picture each. The "?" of the oval screen opens the same page with these two at the top: it passes a reordered list, `OVAL_HELP` in `src/helpTopics.ts`, so `src/HelpPage.tsx` is unchanged. The README has a section "Ovals: a circle in perspective" with both ways and the oval screen, a row "Ovals" under "The guides screen", and the new source files. The change note is [[CHG-20261229-A-Circle-In-Perspective-Is-Drawn-As-An-Oval-Guide]]. `npm test`: 1974 of 1974, 57 of 57 suites. `npx tsc --noEmit` and eslint on the changed files are clean. Nothing was tried on the tablet.

**Readings chosen**
- Each topic has one picture and no dashed lasso. A test holds the help page under 400 drawn lines, and the two topics take it to just under that. The ovals in the pictures have 16 straight pieces.
- The README says that ovals come with 2.1.0, which is not released yet. That sentence has to go when 2.1.0 is released.
- The check that a quoted word is a word of the screens now also finds a word written as an attribute, such as `name="Lies on"`.
