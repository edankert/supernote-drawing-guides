---
type: "[[task]]"
id: TASK-0166
title: "A rough oval is put right on a screen of its own"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-29
source: ["Edwin, 2026-12-29: \"Okay, build Option 1 and 2! Leave 3 for later but probably not since there are many issues with this potentially.\""]
parent: "[[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]]"
effort: "L"
due: ""
depends: ["[[TASK-0163-Oval-Maths-And-The-Corners-Of-Drawn-Shapes]]", "[[TASK-0164-The-Ovals-Row-Draws-An-Oval-In-Each-Drawn-Square]]", "[[TASK-0165-Read-A-Rough-Oval-And-The-Vanishing-Points-Of-The-Guides]]", "[[TASK-0169-The-Composition-Page-Scrolls-On-A-Smaller-Supernote]]"]
blocks: ["[[TASK-0167-The-Help-And-The-README-Explain-Ovals]]", "[[TASK-0168-Try-The-Ovals-On-The-Tablet]]"]
related: []
tests: ["[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# A rough oval is put right on a screen of its own

With this task, someone draws a rough oval over the guides, lassoes it and taps "Perspective". A screen shows the corrected oval, and "Draw" puts it on the page. The design is in [[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]], "Option 2".

## Definition of Done
**When it opens**
- [x] Failing tests first.
- [x] The oval screen opens for a lasso with pen strokes or a stored circle, no straight marks, and guides on the page.
- [x] Straight marks with stray strokes open the guides screen, with the same vanishing points as before.
- [x] A stored circle on a page without guides does what it did before.
- [x] While the page is read, the band shows the step and the progress squares, and "Draw" is grey.

**What it shows**
- [x] The preview shows the rough oval in grey, the corrected one in black, and the guides near them. It changes at once when "Lies on" or "Centre lines" changes.
- [x] "Lies on" is a drop-down with only the sides that can hold the oval. It starts on the best one each time the screen opens.
- [x] Rows: Lies on, Centre lines, Line colour, Line width, Layer. "Layer" shows only where the guides screen shows it. There is no "Old guides".
- [x] The title bar, the band, the "?" and the page behind "Layer" follow REF-0008 in supernote-plugins-common.
- [x] Each of these has its own plain sentence, and "Draw" is grey: no guides on the page, curved guides, points that are not supported, strokes that are not oval enough, and no side that can hold the oval.

**What it draws**
- [x] "Draw" adds the corrected oval, and its two centre lines when they are On, with the tag part "oval". It removes nothing, and the rough oval stays.
- [x] The oval is not cut to a panel. It stops at the edge of the page.
- [x] Device checks with the stand-in for the Supernote: one sticker in a note, straight line elements in a PDF and a recognition note, and the screen closes after every draw, also a failed one.
- [x] The shared files are untouched: `__tests__/shared-files.test.ts` passes with no new fingerprint.
- [x] Measured with the helper of [[TASK-0169-The-Composition-Page-Scrolls-On-A-Smaller-Supernote]]: every row reached and nothing cut at 749 x 998, 994 x 1325 and 1024 x 1365, on the oval screen and the pages behind it.
- [x] A test draws the ovals on a page of 1404 x 1872 pixels too (the Nomad and the A5X). They lie where the shapes on that page ask for them, and nothing falls outside the page.
- [x] `npm test`, `npx tsc --noEmit` and eslint on the changed files are clean, with the counts and the date written here.

## Notes
- Put the screen in a file of its own, such as `src/OvalScreen.tsx`. `src/PerspectiveScreen.tsx` has over 1,000 lines. `App.tsx` sends one button to one screen, and which screen it is becomes known only after the lasso and the page are read. So `PerspectiveScreen` hands over.
- The rows and the switch (`SettingRow`, `Toggle`) are private to `PerspectiveScreen.tsx`. Move them to a file both screens use, and do not copy them.
- "Line colour" and "Line width" are remembered together with those of the guides screen.
- `GuideLinesView` in `src/composition/Preview.tsx` already draws lines as thin views, and `previewLines` in `src/composition/plan.ts` thins long curves. No picture of the page is needed.
- `drawSegments` removes nothing when `oldGuides` is "keep".
- A later "Old guides: Replace" in the same panel takes this oval away, because it has the `pg1` tag. See the plan's open questions.

## Outcome
Reviewed by the main session on 2026-12-29, with a full run of its own: 1965 of 1965 in 57 suites. Three small changes came out of the review. They are made (2026-12-29): the side under an oval above the horizon is called "Ceiling", "Centre lines" is an ON/OFF switch like the other on/off rows (a tap on the row switches it too), and the device log gets one line, "PGTIME oval: sums for N guide lines, M sides X ms". The three changes came with tests that failed first; the oval screen's tests are 34 of 34. The full run after these changes and TASK-0167: 1974 of 1974 in 57 suites.

2026-12-29. A lasso around a rough oval on a page with straight guides now opens a screen titled "Oval Guide", and "Draw" puts the corrected oval on the page. The screen is in `src/OvalScreen.tsx`. The rows and controls it shares with the guides screen moved to `src/FormRows.tsx`. `npm test`: 1965 of 1965, 57 of 57 suites. `npx tsc --noEmit` clean; eslint has only its 4 old warnings in `__tests__/native-decode.test.ts`. No shared file changed. Nothing was tried on the tablet.

**What the band says**

| Case | Sentence | "Draw" |
|---|---|---|
| An oval can be drawn | Draw adds the oval. Your rough oval stays. | black |
| No guides on the page | This page has no perspective guides yet. Draw the guides first, then the oval. | grey |
| Curved guides | The guides on this page are curved. An oval needs straight guides. | grey |
| Three points on the horizon, only a point above or below, or two of those | These guides need one or two points on the horizon, and at most one above or below. | grey |
| Guides that run to no point | No vanishing point was found in the guides on this page. | grey |
| Strokes not oval enough | The strokes are not oval enough. Draw one oval and lasso it again. | grey |
| No side can hold the oval | No floor, ceiling or wall can hold this oval. Draw it smaller, or further from the horizon. | grey |

In the grey cases the screen shows the preview of what was lassoed, and no rows. While the page is read it says "Reading the guides" with the squares, under the title "Perspective Guides", because which screen it will be is not known yet.

**Preview sizes**, for the test's oval with two points, in screen units: 456 x 359 at 749 x 998, 606 x 477 at 994 x 1325, and 624 x 491 at 1024 x 1365. It takes at most 36 % of the window's height.

**Readings chosen**
- A stored circle opens the oval screen only when the page has straight guides. With curved guides or none it goes to the guides screen as before. Pen strokes open the oval screen in both cases, with the sentence.
- A lasso with pen strokes and a stored circle takes the strokes.
- The title is "Oval Guide". The "?" opens the help page of the perspective half; [[TASK-0167-The-Help-And-The-README-Explain-Ovals]] writes the text about ovals.
- The preview shows only the guides of the drawing the vanishing points came from.
