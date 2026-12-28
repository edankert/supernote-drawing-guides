---
type: "[[test]]"
id: TST-0022
title: "The screens look like Supernote's own plugin on a Supernote, and Cancel and Draw in the title bar work"
status: active
owner: user:edwin
created: 2026-12-23
updated: 2026-12-23
source: ["Edwin, 2026-12-23, cockpit card 459911c9d164: \"As Supernote does (Recommended)\" and \"All of them before we release them.\""]
scope: feature
level: acceptance
entrypoint: "The lasso button Perspective guides and the toolbar buttons Perspective and Composition guides"
command: ""
last_verified: ""
covers: ["[[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]"]
issues: []
tasks: ["[[TASK-0131-The-Screens-Take-Over-Supernotes-Look]]", "[[TASK-0132-The-New-Look-Runs-On-The-Tablet]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[TST-0005-Redesigned-Guides-Screen-On-Device]]", "[[TST-0019-Composition-Guides-On-Device]]"]
area: "Guides screen"
after: ["[[TST-0018-Drawing-Guides-On-Device]]"]
---

# The screens look like Supernote's own plugin on a Supernote, and Cancel and Draw in the title bar work

## Purpose
Shows on the tablet that the new title bar works, that a draw can't be left halfway, and that the smaller text and the thinner lines can still be read. A computer test can check a size but not whether a person can read it.

## Setup
The build of [[TASK-0132-The-New-Look-Runs-On-The-Tablet]] is installed. Page 1 of the copied note of [[TST-0018-Drawing-Guides-On-Device]] is open, with two crosses in a panel. A USB cable connects the tablet to the computer, so the agent can take pictures of the screens.

## Steps
1. Lasso the crosses and tap "Perspective guides". Read the whole screen at the distance you normally hold the tablet.
2. Tap the "Panel edges" row, tick and untick a line, and tap ‹.
3. Tap the "Layer" row, look at the page, and tap ‹.
4. Tap the "Line width" box, look at the list, and pick the value that has the ✓.
5. Tap "Cancel".
6. Tap "Perspective" in the toolbar, set "Number of lines" to 96, and tap "Draw Fan". While it draws, tap "Cancel" once.
7. Tap "Composition guides", pick a panel, tap "Guides", tick two guides, tap ‹, and tap "Draw".

## Expect
- Step 1: A black bar has "Cancel", "Perspective Guides" and "Draw". A line is under the messages. Nothing is at the bottom. All text is readable.
- Step 2: The bar is white with a black ‹. Every line has a square box, black with ✓ when ticked and empty when not.
- Step 3: The bar is white with ‹. Only the chosen layer has a mark, the round ✓. The lines between the layers are dotted.
- Step 4: The list opens over the page, with slightly rounded corners and dotted lines.
- Step 5: The screen closes, and nothing is drawn.
- Step 6: The title says "Drawing…", with the progress squares right under it. "Cancel" does nothing. The screen closes by itself with the fan drawn.
- Step 7: The screen closes by itself with both guides in the panel.

## Judging the steps
- **Step 1, the bold names.** Bold is a trial. Edwin says whether it stays; a "no" is not a failure of the step.
- **Step 1, the size of the text.** The names went from 24 to 21, and the Supernote draws them 15% smaller still. A text that is hard to read fails the step; write down which one.
- **Steps 1, 6 and 7, the messages.** They stand in one band under the title bar: what was found, the step that runs with the progress squares, or what went wrong. Edwin says whether that is the right place; a "no" is not a failure of the step.
- **Step 7, the sentence in the band.** It says "Tap a panel to choose its guides.", then 'Tap "Guides" to choose its guides.', and after ‹ "Draws guides in 1 panel."
- **Step 6, the two words.** "Cancel" and "Draw Fan" are grey during the draw.
- **Step 4, the dotted lines.** A solid line in place of a dotted one is not a failure. Write it down, because the other plugins copy it.

## Covered by computer tests
- `__tests__/look.test.tsx`: the sizes and colours of the title bar, the band and the ticks, and that a long message is not cut off.
- `__tests__/perspectiveLook.test.tsx`: on the guides and the fan screen, what the bar and the band show before, during and after a draw, and that a grey word takes no tap.
- `__tests__/composition/screen.test.tsx`: the same for the composition guides screen, with "Clearing…".
- Only the tablet shows whether the text can be read, whether the dotted lines look dotted, and whether the band is in the right place.
