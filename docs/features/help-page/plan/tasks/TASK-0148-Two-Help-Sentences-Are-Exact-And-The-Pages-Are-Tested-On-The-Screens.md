---
type: "[[task]]"
id: TASK-0148
title: "Two sentences of the help are exact, and a test sees the topics on the screens"
status: done
phase:
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Independent review of FEAT-0022, round 1, 2026-12-28"]
parent: "[[FEAT-0022-A-Help-Page-Behind-A-Question-Mark]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0145-The-Help-Covers-Three-Points-Fish-Eye-And-The-4-Point-Grid]]", "[[TASK-0135-The-Question-Mark-And-The-Two-Help-Pages]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]"]
---

# Two sentences of the help are exact, and a test sees the topics on the screens

Two sentences of the help can lead a reader the wrong way. The tests also miss three faults, such as an empty help page.

## Text
1. **"Perspective Help", "Change or remove guides".** "Tap undo until they are gone" has no limit in time. Someone who has drawn over the guides would undo their own strokes first. After some draws undo cannot remove the guides at all, because old guides had to go through the note's file. The steps become:
   1. To change them, select the same marks and draw again. In a standard note, "Replace" removes the old guides.
   2. To remove them in a note, tap the Supernote's undo right after the draw.
   3. Tap until the guides are gone. The first tap may change nothing.
   4. Then look in the Layers panel which layer is open: it can be "Guides".
   5. If undo does not remove them, hide the layer "Guides" in the Layers panel of a standard note.
2. **"Composition Help", "When a tap finds no panel".** The last step says to tap "Guides" for the whole page. The reader has just tapped beside the panels, and that tap can take the whole page out of the selection. "Guides" is then grey. The last step becomes two:
   - When most of the page is outside the panels, tap there until the row says "Whole page selected".
   - Then tap "Guides".

The implementer checks both against the code. Where the screen does something else, the text follows the screen and this note says so.

## Definition of Done
- [x] Both topics have the new steps, at most five and at most 20 words each. (`helpTopics.test.ts` checks the number of steps and words.)
- [x] A test does the last two steps of "When a tap finds no panel" on the Composition Guides screen, starting from a tap that selected nothing: "Guides" can then be tapped and opens the guides of the whole page. (`composition/screen.test.tsx`: one tap beside the panels gives "Nothing selected" and a grey "Guides", a second gives "Whole page selected", and "Guides" then opens "Guides For The Whole Page".)
- [x] A test of each main screen finds the first and the last topic of the right page after a tap on "?". It fails with an empty page and with the pages swapped. (Both breaks were tried on both halves, and the tests of the "?" failed.)
- [x] The test that ‹ keeps every choice also changes "Number of lines", and fails when ‹ sets it back. (With ‹ setting the count back, the tests of the guides and the fan screen failed.)
- [x] `npm test`, `npx tsc --noEmit` and eslint on the plugin's own files are clean, and a build has it. (45 suites and 1645 tests pass on 2026-12-28; build 1.2.45 (versionCode 121), md5 `d973f950c065b161617d5ffa953ac006`, the same on the tablet in `MyStyle`.)
