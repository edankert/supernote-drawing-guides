---
type: "[[task]]"
id: TASK-0145
title: 'The page "Perspective Help" explains three vanishing points, fish-eye guides and the 4-point grid'
status: done
phase:
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Edwin, 2026-12-28: \"Help pages are good but no mention of fish eye or 3/4 point perspectives?\""]
parent: "[[FEAT-0022-A-Help-Page-Behind-A-Question-Mark]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0135-The-Question-Mark-And-The-Two-Help-Pages]]", "[[TASK-0136-The-Help-Pages-Run-On-The-Tablet]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]"]
---

# "Perspective Help" explains three vanishing points, fish-eye guides and the 4-point grid

The page "Perspective Help" names one and two vanishing points only. The plugin also draws guides for three points, fish-eye guides from one cross and a curved grid through four points. After this task the page says how to get each of them.

## Text
The implementer checks each sentence against the code. Where the screen does something else, the text follows the screen and this note says so.

1. **"Marks you can use"** gets one more picture: three crosses, with the text "Three crosses: three vanishing points. A box seen from above or below can give three too."
2. **A new topic, "Fish-eye and 4-point guides"**, right after "Marks you can use":
   - A picture of one cross in a panel with curved guides, with the text "One cross: fish-eye guides."
   - A picture of two crosses at the same height in a panel with the 4-point grid, with the text "Two crosses at the same height: a 4-point grid."
   1. Select one cross, or two crosses at the same height, and tap "Perspective guides".
   2. Set "Lines" to "Curved". The guides bend, as through a fish-eye lens.
   3. With two crosses, set "Type" to "4-point". Two more points are added, above and below.

3. **Three sentences say "In a standard note" instead of "In a note"**: the one on the panel around the marks, the one on "Replace" and the one on hiding the layer. In a real-time recognition note those rows are missing.

## Rules
- Those of [[FEAT-0022-A-Help-Page-Behind-A-Question-Mark]], "Design": a step has at most 20 words, words of the screen come from the code, guides in a picture come from the plugin's own maths, and the plugin's own reader finds in the marks what the text says.
- `src/HelpPage.tsx` is shared with four other plugins. It changes only when the new pictures cannot be shown without it.

## Definition of Done
- [x] The page has the picture of three crosses and the new topic, and the tests of the help page cover them. (`__tests__/helpTopics.test.ts`)
- [x] `npm test`, `npx tsc --noEmit` and eslint on the plugin's own files are clean, and a build has it. (45 suites, 1644 tests; build 1.2.44)
- [x] A picture of the page, taken from the build or from the tablet, shows that the new part reads well. (a rendering from the picture data of the plugin, looked at on 2026-12-28; not seen on the tablet)

## Handoff (2026-12-28)
- **Done:** Edwin's tablet work is finished: recognition notes ([[TASK-0106-Run-Guides-In-A-Recognition-Note-On-Device]]) and the help pages ([[TASK-0136-The-Help-Pages-Run-On-The-Tablet]]). Build 1.2.43 (versionCode 119, md5 `46f1560e67bfa3002cb4f59759e96faf`) is in `MyStyle`, with [[TASK-0143-Old-Guides-Are-Not-The-Cross-For-The-Spiral]] and [[TASK-0144-Undo-Of-A-Drawing-Is-Told-And-Tested-In-Full]].
- **In progress:** an implementer agent builds this task. Independent reviewers run on FEAT-0015 and FEAT-0019 (round two) and on FEAT-0008 (round one).
- **Next:** look at a picture of the new help part, build, review FEAT-0022, and close the four features that are approved. Then ask Edwin in the cockpit whether the new work may be committed on `main`; the approval of card 41f056e00346 covered only the work up to 1.2.42.
- **Set aside:** reading the template of a recognition note. Edwin: "Raise the template for recoginition notes as an issue, do not fix." ([[ISS-0014-A-Recognition-Note-Ignores-The-Panels-Of-Its-Template]])

## Outcome
The words are those of "Text". Three things are simpler in the help than in the code. With one cross the lines from the cross stay straight unless "Spokes" is set to "Bent". Two crosses at different heights also get the row "Type", with a tilted grid. "Curved" works with three points too.
