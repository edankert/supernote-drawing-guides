---
type: "[[test]]"
id: TST-0005
title: "Redesigned guides screen on a Supernote"
status: active
owner: user:edwin
created: 2026-12-10
updated: "2026-12-22"
source: ["Edwin, 2026-12-10: the 12-point list of changes to the guides screen, quoted under Goal", "Edwin, 2026-12-10, on the proposal: \"The default layer is a new layer or an existing layer called Guides (like now)\""]
scope: feature
level: acceptance
entrypoint: "Perspective lasso button"
command: "npm test -- __tests__/device-checks -t TST-0005"
hand_steps: [2, 7, 9, 19, 21, 23, 28, 30, 31, 33, 34]
last_verified: ""
covers: ["[[FEAT-0004-Guides-Screen-Redesign]]", "[[FEAT-0017-More-Below-Bar-Leaves-Rows-Readable]]"]
issues: []
tasks: ["[[TASK-0029-Form-Layout-And-Controls]]", "[[TASK-0030-Choose-Or-Name-The-Layer]]", "[[TASK-0031-Run-Redesigned-Screen-On-Device]]", "[[TASK-0032-Supernote-Style-Screen-With-Descriptions]]", "[[TASK-0064-Old-Guides-Row-Replace-Or-Keep]]", "[[TASK-0065-Compact-Guides-Screen-Old-Guides-First]]", "[[TASK-0112-More-Below-Bar-Follows-The-Shared-Rule]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[TST-0003-Guides-From-Marks-On-Device]]", "[[TST-0004-Curved-Guides-On-Device]]", "[[RUN-SHEET-2026-12-17-Device-Checks-On-1.2.0]]", "[[RUN-SHEET-2026-12-17-Tablet-Steps-On-1.2.0]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]", "[[TST-0013-Draws-Against-An-In-Memory-Note]]", "[[TST-0014-Template-Tests-On-A-Built-Template-Picture]]", "[[TASK-0089-Tablet-Checks-As-A-Cockpit-Release-Test]]"]
area: "Guides screen"
after: ["[[TST-0003-Guides-From-Marks-On-Device]]"]
---

# Redesigned guides screen on a Supernote

## Purpose
Shows that the guides screen looks like a Supernote settings page and that every row does what its name says. It also shows that guides land on the layer the user chose, that "Old guides" keeps or replaces earlier guides, that a note without layers is refused with a clear sentence, and that the toolbar's fan screen uses the same rows.

> [!note] Since 2026-12-17 most steps of this check run on the computer, in `npm test` and CI ([[FEAT-0011-Automated-Device-Checks]]). `command:` runs those tests, and `hand_steps:` lists the steps that still need the tablet: 2, 7, 9, 19, 21, 23, 28, 30, 31, 33, 34. Edwin tests those steps in the cockpit's release test, section "Guides on the tablet" (`docs/tests/acceptance/release-test/guides-on-the-tablet.md`), and each result goes to the ledger. "Where each step is checked" below names the test for each step.

> **Status is evidence, not intent.** Who writes a test's status, and what a `command:` changes, is stated once in `tools/instructions/STATUSES.md` `[[test]]`; `python3 tools/scripts/run-tests.py --filter TST-####` reproduces an executable test's run locally without writing anything.

## Setup
- Drawing Guides 1.2.46 is installed on the Supernote ([[TST-0018-Drawing-Guides-On-Device]] installs it).
- A standard note is open. Page A uses the blank template and holds a small X near its middle. Page E uses a template with boxes, for example the comic template, and that template has not been used with the plugin since the tablet was last switched on.
- Step 18 adds a layer called "Sketch" to page A in the Layers panel, with a few strokes on it. Page A then has three layers to choose from: "Guides", "Main Layer" and "Sketch". Three layers are needed to check their order.
- Steps 28 and 34 need a full page that has no "Guides" layer. Delete "Guides" first and fill the page with other layers. With a "Guides" layer on the page, the "Layer" row starts on "Guides", and the fan screen has no "Layer" row.
- A real-time recognition note is on the tablet, for step 32. It is a note without layers.
- Every mark is drawn with Smart Straight Line: hold the pen still at the end of a stroke until the line straightens.
- "Lasso the X" means: lasso the X near the middle of page A and tap "Perspective" in the lasso menu.
- Draw times are not part of this check; [[TST-0003-Guides-From-Marks-On-Device]] and [[TST-0004-Curved-Guides-On-Device]] record them.

## Steps
1. Lasso the X and look at the screen before touching anything.
2. Scroll the rows to the end.
3. Tap "+" on the "Number of lines" row until it stops.
4. Tap "−" on the same row until it stops.
5. Tap "Cancel" and lasso the X again.
6. Choose the black square on the "Line colour" row and tap "Draw".
7. Lasso the X again, choose the light grey square and tap "Draw".
8. Lasso the X again, choose "Horizon: Thin", choose the light grey square, and tap "Draw".
9. On page E, draw one X inside a box of the template. Lasso it, tap "Perspective", watch the line under the title bar, and tap "Draw" once it is no longer greyed out.
10. On page E, draw one X in another box. Lasso it, tap "Perspective", and tap "Draw".
11. On page E, draw one X in a third box. Lasso it, tap "Perspective", and tap the "Panel edges" row.
12. Untick "Main Layer" and "Background Layer" so that nothing is ticked, tap ‹, and tap "Draw".
13. Lasso the X of step 11 again and tap "Perspective".
14. Tap the "Panel edges" row, tick "Main Layer" (the page stays open), tap ‹, and tap "Cancel".
15. Lasso the X and choose "Old guides: Keep". Tap "Draw".
16. Lasso the X again and tap "Perspective".
17. Choose "Old guides: Replace" and tap "Draw".
18. Add the layer "Sketch" to page A and draw a few strokes on it, as under Setup. Lasso the X and tap the "Layer" row.
19. Open the Layers panel from the toolbar and compare its order with the plugin's list from step 18. Close the Layers panel.
20. Lasso the X, tap the "Layer" row, choose "Sketch" and tap "Draw".
21. Open the Layers panel, hide "Sketch", then show it again.
22. Lasso the X, tap the "Layer" row and tap "+ New layer".
23. Tap the name field.
24. Clear the name field and tap ‹ to go back.
25. Tap the "Layer" row, type "Perspective 1" in the name field, tap ‹, and tap "Draw".
26. Lasso the X, tap the "Layer" row, tap "+ New layer", type "Sketch", tap ‹, and tap "Draw".
27. Lasso the X and look at the "Layer" row.
28. In the Layers panel, add layers until the panel allows no more. Lasso the X and tap the "Layer" row. Look at "+ New layer", try to tap it, then tap an existing layer, tap ‹ and tap "Draw".
29. Delete the layers added in step 28. Tap the "Perspective" button in the toolbar.
30. Tap "Draw Fan".
31. Look at the page.
32. Open the real-time recognition note. Draw a small X, lasso it and tap "Perspective".
33. Say whether the guides screen looks right.
34. On the full page of step 28, before step 29, tap the "Perspective" button in the toolbar. Look at the "Layer" row, then tap "Draw Fan".

## Expect
- A black bar across the top holds "Cancel" at the left, the title "Perspective Guides" and "Draw" at the right. Under it the screen says "Found 1 vanishing point." Each row has its name in bold at the left with one line of smaller text under it, and its control at the right. A thin line separates the rows. Nothing is at the bottom. "Old guides" is the first row. "Number of lines" shows 24, and the dark grey square is marked. "Lines" offers two text buttons, "Straight" and "Curved".
- "▼ More below" shows in a white bar with a black line above it, over no row's text. At the list's end it is gone.
- The number goes up in steps of 4 and stops at 96. The "+" button is greyed out at 96.
- The number goes down in steps of 4 and stops at 4. The "−" button is greyed out at 4.
- "Number of lines" still shows your last number, and your last colour is still marked.
- The screen closes by itself. The guides and the horizon are black. The "Line colour" text was the same with black chosen as with dark grey.
- The screen closes by itself. Light grey guides replace the earlier ones, and the horizon is dark grey and thicker than them.
- The horizon is dark grey and as thin as the guides.
- Draw turns on when "Reading the template" ends. The draw reads nothing again, is as short as on page A, and stays in the box.
- "Reading the template" does not show this time, neither when the screen opens nor during the draw. The guides stay inside the second box.
- A "Panel Edges" page opens with a white bar that has only ‹. It lists the layers top first, without "Guides", then "Background Layer" (the template). There is no "None" line. "Main Layer" and "Background Layer" have a ticked square box, the others an empty one. A tap on a line ticks or unticks it and the page stays open; ‹ goes back to the guides screen, where the row shows the ticked names on one line.
- Back on the main screen no reading step shows, because nothing is ticked, and Draw is on at once. The guides fill the whole page and cross the template's box lines.
- The "Panel edges" row shows "None", because nothing was ticked in step 12.
- Back on the main screen, "Reading the strokes on Main Layer" shows briefly under the title bar, because the ticks changed. The "Panel edges" row showed "Main Layer" before the screen closed, the one layer ticked in step 14.
- The bar fills and the screen closes by itself, as after a draw with Replace (TASK-0117). With the USB cable, the device log has a `PGLOG after draw:` line that says, for example, "Done. Kept 40 old guides in this panel."
- The page shows the old light grey guides and the new ones together. The screen opens with "Old guides: Keep" still chosen.
- The screen closes by itself. Only one set of guides is on the page.
- A "Layer" page opens with a white bar that has only ‹. It lists "Sketch", "Guides" and "Main Layer", with no "Background Layer". "Guides" has the ✓, and "+ New layer" is the last row.
- The plugin's list is in the same order as the Layers panel.
- Choosing "Sketch" went back to the main screen, and the "Layer" row showed "Sketch". After the draw, the strokes on "Sketch" are still there, and the guides on "Guides" are still there.
- Hiding "Sketch" hides its strokes and the guides drawn on it. The guides on "Guides" stay.
- A name field appears under "+ New layer", filled with "Guides 2", and "+ New layer" has the ✓.
- The on-screen keyboard appears.
- The "Layer" row shows "New layer", and "Draw" is greyed out.
- The Layers panel shows a new layer "Perspective 1" with the guides on it.
- No second "Sketch" layer appears. The guides go on the existing "Sketch" layer.
- The "Layer" row shows "Guides" again.
- The row starts on your current layer. "+ New layer" is greyed out, a sentence says why, and the guides land on the layer you chose.
- The fan screen has the same black bar, titled "One-Point Perspective". It shows the page number and size, then the rows "Old guides", "Number of lines", "Line colour", "Line width", "Horizon", "Lines", "Vertical lines" and "Floor grid" in the same style, with the same stepper and colour squares. "Draw Fan" is at the right of the bar.
- The bar fills, then the screen closes by itself.
- One fan runs from a point a little above the middle of the page, with a horizon and vertical lines. The earlier guides on "Guides" are gone.
- The recognition note no longer refuses (TASK-0104). The screen shows the PDF rows and an enabled Draw button, and the check for what the tablet does there is [[TST-0016-Guides-In-A-Recognition-Note-On-Device]].
- Your own words on whether the guides screen looks right, written as the result's comment.
- The last row is "Layer", on your current layer. The fan goes there, your own lines stay, and only the plugin's earlier guides go.

## More about the expected lines
The release test prints one line for each step. What the longer lines said until 2026-12-22 is kept here; the new lines ask the same.

- **Step 2.** While part of a row is hidden below the list, "▼ More below" shows in a white bar at the foot of the list, at the bottom of the screen, with a black line along the bar's top across the whole screen. No row's text shows under the bar. At the end of the list the bar is gone, and a strip of empty room lies under the last row. If every row fits, it never shows.
- **Step 9.** As soon as the screen opens, "Reading the template" shows under the title bar with a bar of squares, and "Draw" is greyed out until it ends, about two seconds. Then Draw turns on. The draw after the tap shows no "Reading the template" and is about as short as the draws on page A. The guides stay inside the box.
- **Steps 28 and 34.** Step 34 was called step 28a, and its line was part of step 28's. The "Layer" row starts on the layer you were drawing on, not on "Guides". On the "Layer" page "+ New layer" is greyed out and a sentence under it says the page already has five layers and to delete one in the Layers panel. Tapping it does nothing. The guides are drawn on the layer you chose, and no error shows. Then, on the same page (step 34), the fan screen has a "Layer" row as its last row, showing the layer you were drawing on. "Draw Fan" draws the fan on that layer, and your own lines on it are still there. With "Old guides: Replace", only the earlier fan and guides of the plugin are gone.

**The new look.** On 2026-12-23 [[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]] moved "Draw" to the title bar, put the messages right under it, and replaced ✕ by "Cancel". Steps 1, 5, 9, 11, 14, 18, 24, 29, 30 and 34 ask the same as before in the new words. The look itself is [[TST-0022-Supernotes-Look-On-Device]].

## Where each step is checked
Each step is settled by the computer test named here, by a line of [[RUN-SHEET-2026-12-17-Tablet-Steps-On-1.2.0]], or by both. A step with a test only is not done on the tablet. A step with both has a test for what the plugin asks the tablet to do, and a line for what the tablet then shows. The tests run in `npm test` and in CI; the test names below are the Jest names.

The "Tablet sheet" column names the lines of the old run sheet, which the cockpit release test replaced on 2026-12-17 ([[TASK-0089-Tablet-Checks-As-A-Cockpit-Release-Test]]). The steps with a line there are the steps in `hand_steps:`, except steps 2, 30 and 34. Those three joined `hand_steps:` on 2026-12-22, because [[TASK-0096-Run-The-Fixes-On-The-Tablet]] wants them seen on the tablet too. The test names below still call step 34 by its old name, "step 28a".

Of 34 steps, 23 are computer only, 7 are both, and 4 are tablet only.

| Step | Computer test | Tablet sheet |
| - | - | - |
| 1 | [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0003.1, TST-0005.1 (step 1): one X gives the title, the sentence, the rows in order and a Draw button" | None |
| 2 | [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005.2 (step 2): "▼ More below" shows until the list is scrolled to its end" | None |
| 3 | [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005.3 (step 3): "+" raises the count by 4 and stops at 96 with "+" greyed out" | None |
| 4 | [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005.4 (step 4): "−" lowers the count by 4 and stops at 4 with "−" greyed out" | None |
| 5 | [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005.5 (step 5): the first opening has 24 lines and dark grey, and after closing the lasso button opens the screen with the last choice (TASK-0153)" | None |
| 6 | [[TST-0013-Draws-Against-An-In-Memory-Note]]: "TST-0005.6 (step 41): Black closes the screen and every inserted element has colour 0" | None |
| 7 | [[TST-0013-Draws-Against-An-In-Memory-Note]]: "TST-0005.7 (step 42, computer part): Light grey makes guides of colour 201 and a thicker horizon of colour 157, and deletes the black guides" | Line 7 |
| 8 | [[TST-0013-Draws-Against-An-In-Memory-Note]]: "TST-0005.8 (step 43): Horizon Thin with light grey gives a horizon as thin as the guides, in colour 157" | None |
| 9 | [[TST-0014-Template-Tests-On-A-Built-Template-Picture]]: "TST-0004.13, TST-0005.9 (step 36, computer part): "Reading the template" shows with its bar when the screen opens, Draw is greyed out until it ends, and every inserted point lies in the box holding the X"; [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005.9: on a page with a template box, "Reading the template" shows with its bar right after the screen opens, Draw is greyed out during the read, and Draw turns on when the read ends"; [[TST-0013-Draws-Against-An-In-Memory-Note]]: "TASK-0116: the screen reads the template and the strokes when it opens, held awake for that read alone; Draw then asks for no template and lists no elements again, and the guides land in the box" | Line 23 |
| 10 | [[TST-0014-Template-Tests-On-A-Built-Template-Picture]]: "TST-0005.10 (step 44): opening the screen again on a page with the same template md5 asks for no picture and shows no "Reading the template", nor does the draw, and the guides stay in the box"; [[TST-0014-Template-Tests-On-A-Built-Template-Picture]]: "TST-0005.10 (step 44, other side): after the plugin restarts, the same template is asked for again" | None |
| 11 | [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005.11 (step 45): the "Panel edges" page lists the layers without "Guides", then "Background Layer", with ticks on "Main Layer" and "Background Layer"" (and "TST-0005.11 (step 45, the row)": a 40-character summary is one piece of text kept to one line) | None |
| 12 | [[TST-0014-Template-Tests-On-A-Built-Template-Picture]]: "TST-0005.12 (step 46): with nothing ticked in "Panel edges", no template is read again and the guides cross the box lines and span the page"; [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005 (no guide line fits): a panel where the cut leaves no line shows the panel sentence before any tap, with Draw greyed out; the ticks read the page again, "Number of lines" cuts again without a read" (its last part: with nothing ticked, Draw turns on with no read) | None |
| 13 | [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005.13 (step 47): after unticking every row, opening the screen again shows "None" on the "Panel edges" row" | None |
| 14 | [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005.14 (step 48): choosing "Main Layer" shows "Main Layer" on the row"; [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005 (no guide line fits): a panel where the cut leaves no line shows the panel sentence before any tap, with Draw greyed out; the ticks read the page again, "Number of lines" cuts again without a read" (a change of the ticks reads the page once, on the return to the main screen) | None |
| 15 | [[TST-0013-Draws-Against-An-In-Memory-Note]]: "TST-0005.15 (step 49): Old guides Keep makes no delete, closes the screen and writes "Done. Kept … old guides …" to the device log (TASK-0117)" | None |
| 16 | [[TST-0013-Draws-Against-An-In-Memory-Note]]: "TST-0005.16 (step 50): "Keep" is still chosen when the screen opens again, and the layer holds the old guides and the new ones" | None |
| 17 | [[TST-0013-Draws-Against-An-In-Memory-Note]]: "TST-0005.17 (step 51): Replace after Keep closes the screen and removes every guide on the page in one call" | None |
| 18 | [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005.18 (step 52): the "Layer" page lists Sketch, Guides and Main Layer, no background, the tick on Guides and "+ New layer" last" | None |
| 19 | None | Line 10 and 11 |
| 20 | [[TST-0013-Draws-Against-An-In-Memory-Note]]: "TST-0005.20 (step 54): choosing Sketch puts the elements on Sketch's layer number and leaves its strokes and the guides on "Guides" as they were" | None |
| 21 | None | Line 13 |
| 22 | [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005.22 (step 56): "+ New layer" shows a name field with "Guides 2" and the tick on "+ New layer"" | None |
| 23 | None | Line 14 |
| 24 | [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005.24 (step 58): with the name cleared, the "Layer" row says "New layer" and Draw is greyed out" | None |
| 25 | [[TST-0013-Draws-Against-An-In-Memory-Note]]: "TST-0005.25 (step 59): a typed layer name goes to insertLayer, and the elements carry the new layer's number" | None |
| 26 | [[TST-0013-Draws-Against-An-In-Memory-Note]]: "TST-0005.26 (step 60): a typed name that is Sketch makes no second layer, and the elements go to Sketch's layer number" | None |
| 27 | [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005.27 (step 61): opened again, the "Layer" row shows "Guides" again" | None |
| 28 | [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005.18 (step 28): on a full page the Layer page greys out "+ New layer", says why, and tapping it changes nothing"; [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005.18 (step 28): on a page with room "+ New layer" can be pressed and there is no sentence"; [[TST-0013-Draws-Against-An-In-Memory-Note]]: "TST-0005.28 (step 62, computer part): when insertLayer fails, nothing is drawn and the screen shows the error sentence" (changed: a plain sentence, no SDK text); [[TST-0013-Draws-Against-An-In-Memory-Note]]: "TST-0005.28 (step 28, computer part): on a page with ids 1 and 3, a new layer takes id 2 and the guides carry layer number 2" | Line 16 |
| 29 | [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005.29 (step 63): the toolbar button opens "One-point perspective" with the page size, eight rows and "Draw fan"" | None |
| 30 | [[TST-0013-Draws-Against-An-In-Memory-Note]]: "TST-0005.30 (step 64): Draw fan closes the screen by itself after a good draw, and the note holds the fan" | None |
| 31 | [[TST-0013-Draws-Against-An-In-Memory-Note]]: "TST-0005.31 (step 65, computer part): the fan screen takes the old guides off the "Guides" layer with the lasso, and the note keeps only the fan, which meets near (960, 1024)" | Line 18 |
| 32 | [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005.32 (step 66, TASK-0104): a note whose getLayers fails with code 804 shows the recognition-note sentence, the PDF rows, and an enabled Draw" | None |
| 33 | None | Line 24 |
| 34 | [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005.29 (step 28a): on a full page with no "Guides" layer the fan screen shows a Layer row on the current layer, and the Layer page has only the back button"; [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]: "TST-0005.29 (step 28a): the fan screen has no Layer row on a page with room, or on a full page that has a Guides layer"; [[TST-0013-Draws-Against-An-In-Memory-Note]]: the three tests of "the fan screen on a full page with no "Guides" layer (TASK-0095)" | Tablet only, in [[TASK-0096-Run-The-Fixes-On-The-Tablet]] |

## Dropped steps
- The old step 10, "make a draw fail on purpose with four Xs and Curved", is dropped: the Draw button is greyed out for those marks, so the draw cannot start. Step 15 checked instead that the screen stays open when it has something to say. Since TASK-0149 the screen closes after every draw, and step 15 checks that for a draw with Keep.
- The old step 1 expectation of a fixed-width label column and a normal-width Draw button is replaced: [[TASK-0032-Supernote-Style-Screen-With-Descriptions]] changed the screen to full-width rows and a full-width Draw button, and Edwin approved it on 2026-12-10 ("I think that is perfect").
- The old step 3 drew once with each "Lines" button: straight and curved drawing are [[TST-0003-Guides-From-Marks-On-Device]] and [[TST-0004-Curved-Guides-On-Device]].
- The old step 4 checked the "Type" row: [[TST-0004-Curved-Guides-On-Device]] steps 6 to 9 now check it, with the same marks.
- The "Stop at" row is gone. Its place is the "Panel edges" row, with ticks on the layers and the template (steps 11 to 14). "Don't stop" is now "None".
- The message "Reading your template…" now reads "Reading the template" (step 9).
- Note C, "a note without layers, if the device can make one", is now the real-time recognition note: the 2026-12-10 run found that this is the note without layers.

## Not this check
- Which guides are drawn for a set of marks: [[TST-0003-Guides-From-Marks-On-Device]] (straight) and [[TST-0004-Curved-Guides-On-Device]] (curved).
- Lines drawn on a layer as panel edges: [[TST-0007-Drawn-Panels-On-Device]].
- The "Floor grid" and "Bend" rows: [[TST-0008-Floor-Grid-And-Tilted-Uprights-On-Device]].
- Draw times: [[TST-0003-Guides-From-Marks-On-Device]] and [[TST-0004-Curved-Guides-On-Device]], from the device log.
- "No guide line fits", on the tablet: there is no tablet step for it. Straight guides always pass through the marks, so the case needs "Lines: Curved" and a panel less than about 14 px across inside, where every piece of curve is shorter than the 20 px the plugin keeps. A person cannot draw so small a closed box around an X, and a lassoed frame needs a large circle, which the Supernote cannot draw. The computer tests in [[TST-0012-Screen-Tests-With-The-SDK-Mocked]] check both sentences: "TST-0005 (no guide line fits): a panel where the cut leaves no line shows the panel sentence before any tap, with Draw greyed out; the ticks read the page again, "Number of lines" cuts again without a read" and "TST-0005 (no guide line fits, a frame): a lassoed frame where no line fits shows the frame sentence at once, with no progress row".

## Evidence (fill after running)

### 2026-12-17, version 1.2.0
Results are not written here. Edwin records each tablet step in the cockpit's release test, and the result goes to the ledger, `docs/releases/ledgers/WORKING-supernote.json`. A step checked only on the computer has CI's run of the test named under "Where each step is checked" as its result.

### Earlier runs
The step numbers in these records are those of the 2026-12-10 version of this check.

- 2026-12-10, version 0.0.31, PDF document (not one of the numbered steps; FEAT-0004 open question 3). Edwin drew two Xs with the shape tool on a blank test PDF, lassoed them and opened the guides screen. The screen said "Found 2 vanishing points.", had no Layer row, and said "Guides go on the current layer of this document." in its place. Draw (tapped over USB) closed the screen and drew both fans, the upright lines and a black horizon through both Xs onto the PDF page. Drawing on a PDF works.
- 2026-12-10, version 0.0.33, step 9 (note without layers). A real-time recognition note is the note without layers: on 0.0.31 `getLayers` failed there with code 804 and the raw error showed. On 0.0.33 the screen shows only "Found 2 vanishing points.", then "This is a real-time recognition note. These notes have no layers, so Perspective Guides can't draw in them. Use a standard note instead.", and Draw is disabled. The sentence is reworded from the one in Expect, at Edwin's report ([[TASK-0038-Recognition-Notes-And-PDF-Rows]]).
- 2026-12-10, version 0.0.33, PDF again: the "Stop at" row is gone, as Edwin asked; the rest of the screen is as on 0.0.31.

## Decision record

> [!note] Answered in the bar, asked by user:edwin — 2026-12-17 (user:edwin)
> Check Redesigned guides screen on a Supernote
> → Decline
