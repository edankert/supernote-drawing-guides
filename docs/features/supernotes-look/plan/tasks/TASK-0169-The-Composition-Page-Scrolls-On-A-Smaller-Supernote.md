---
type: "[[task]]"
id: TASK-0169
title: "The composition page scrolls on a smaller Supernote, and its picture stays large enough to tap"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-29
source: ["Edwin, 2026-12-29, in the session of supernote-comic-panels: \"Can you make sure none of the other plugins would have issues when running them on the nomad (or A5X)?\""]
parent: "[[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]"
effort: "M"
due: ""
depends: []
blocks: ["[[TASK-0164-The-Ovals-Row-Draws-An-Oval-In-Each-Drawn-Square]]", "[[TASK-0166-The-Oval-Screen-Puts-A-Rough-Oval-Right]]"]
related: ["[[TASK-0161-The-Band-Can-Keep-Room-For-Two-Lines]]", "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"]
tests: ["[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# The composition page scrolls on a smaller Supernote, and its picture stays large enough to tap

On a Nomad the picture of the page on the "Composition Guides" screen is about 64 wide and 85 high, too small to pick a panel on. After this task the picture is large there, and the rows under it are reached by scrolling.

## What is wrong
Found on 2026-12-29 by reading the code and adding up the sizes, with the list in `../supernote-plugins-common/docs/reference/REF-0009-Screen-Sizes-And-The-Supernote-Models.md`, "Check a plugin for a Nomad and an A5X". Nobody tried it on such a tablet. All sizes are React Native units, with the tablet upright.

The main page in `src/PanelPicker.tsx` does not scroll. The rows take their height first, and the picture gets what is left (`styles.pictureArea`, `flex: 1`).

| Window | Supernote | Picture area now |
|---|---|---|
| 749 x 998 | Nomad, and probably the A6 X | about 85 high: too small |
| 994 x 1325 | A5 X | 542 high: fine |
| 1024 x 1365 | A5 X2 | about 660 high: fine |

Everything else was fine: every page of the perspective half, the help, and the "Layer" and "Panel Layers" pages scroll. Nothing is dragged, and no place on the screen is remembered. The text boxes for a layer name end at about 530 of 998. `getDeviceType` is used only for the sticker calls. The page size of 1920 x 2560 that `src/PerspectiveScreen.tsx` falls back on never reaches something that is drawn. No size in page pixels goes wrong on a page of 1404 x 1872.

## What changes
- When the window is too low, everything under the message band goes into the existing `ListWindow`, the scrolling list with "▼ More below". The title bar and the band stay in place.
- The picture then has a fixed size of about 45% of the window's height. At 749 x 998 that is about 337 x 449. Comic Panels has 341 x 455 there.
- The height of the window decides, not the model. One named constant between 998 and 1325 is the limit. At 994 x 1325 and 1024 x 1365 the layout stays exactly as it is today.
- This also ends a limit named in [[TASK-0161-The-Band-Can-Keep-Room-For-Two-Lines]]: in a low window, a warning with a long message could push the last row off the page.
- `src/PanelPicker.tsx` is the same, byte for byte, in Comic Panels, and stays so. It changes here first. What it exports (`ListWindow`, `SettingRow`, `TitleBar`, `Tick` and `TICK_SIZE`) stays as it is. Comic Panels gets the sha256 when the repair is final, and copies the file.

## Definition of Done
- [x] The measuring helper from `../supernote-comic-panels/__tests__/screen.test.tsx` (`measure`, about line 460) is in `test-support`, for any test to use.
- [x] Failing tests first. They measure every page of both halves at 749 x 998, 994 x 1325 and 1024 x 1365.
- [x] At each size nothing passes the right edge, no control lies over another, and every row is whole or can be reached by scrolling. The same holds with a warning and a long message.
- [x] At 749 x 998 the picture is at least 40% of the window's height, also with a warning and a long message.
- [x] At 994 x 1325 and 1024 x 1365 the main composition page has no scrolling list, and every place on it is what it was before.
- [x] A tap on the picture picks the right panel after the page was scrolled.
- [x] A drop-down opens at its control after the page was scrolled. What a test on the computer cannot show of this is written in the Outcome.
- [x] The new sha256 of `src/PanelPicker.tsx` is in `__tests__/shared-files.test.ts`, its exports are unchanged, and the session of Comic Panels has the sha256.
- [x] A change note says what is new, and that nobody has seen it on such a tablet.
- [x] README, FEAT-0009 and FEAT-0021 are read for a sentence that is no longer true, and only such a sentence is changed.
- [x] `npm test`, `npx tsc --noEmit` and eslint on the changed files are clean, with the counts and the date written here.

## Notes
- The 40% is not asked for at 994 x 1325. There the picture area is 542 high, 41% of the window. One more line in the band takes 26 of that, which leaves 39%. The layout there must stay as it is, so the two would conflict. 516 high is large enough to tap on.
- The tap uses its place within the picture (`locationX`, `locationY`), so scrolling should not shift it. A drag that starts on the picture may scroll the page. That is fine here, because nothing on the picture is dragged.
- `PanelPicker.tsx` has a `ListWindow` of its own, next to the one in `src/ListWindow.tsx`. Use its own one. The picture has no `testID` for the helper to find it by.
- The helper names a few views of Comic Panels, such as "side-row" and "main-picture". Those names have to become a setting of the helper or go out.
- It goes into the next build, with TASK-0160, TASK-0161, TASK-0162 and [[TASK-0168-Try-The-Ovals-On-The-Tablet]]. Nothing is built or installed before Edwin wants to test.

## Only a real tablet can show
- The size of the plugin's window and its density.
- How high the keyboard is.
- Where text really wraps.
- How thick the pen widths look on an A5 X, and whether 96 pen units are one page pixel there.

## Outcome
2026-12-29. In a window lower than 1150 units (`LOW_WINDOW_HEIGHT`), everything under the band in `src/PanelPicker.tsx` is in its `ListWindow`, and the picture area is 45% of the window's height. `npm test`: 1826 of 1826 in 51 suites, also when the main session ran it for the review. `npx tsc --noEmit` clean. eslint on the changed files clean.

| Window | Picture before | Picture after |
|---|---|---|
| 749 x 998 | about 59 x 79 in the plugin's own screen; 26 x 34 with the longest warning and message | 337 x 449 |
| 994 x 1325 | 402 x 536 | 402 x 536 |
| 1024 x 1365 | 432 x 576 | 432 x 576 |

- The new sha256 of `src/PanelPicker.tsx` is `712cbecc0dd19b5658b95f919230d92938237553f5db97ea5247379d6b1f95ff` (with the one-line band on "Panel Layers" of TASK-0161). Its exports are unchanged. The session of Comic Panels got it on 2026-12-29, after the review.
- The measuring helper is `test-support/measure.ts`. Its names of views are a setting. It differs from the copy in Comic Panels in two places: a control inside another control, such as the ON switch in its row, is not counted as lying over it; and a text with `ellipsizeMode`, such as the "Panel edges" value, may be cut.
- The picture and its area got a `testID` in `src/PanelPicker.tsx`, so the helper can find them.
- A test can't show these: that the tablet's list really leaves `locationX` and `locationY` alone after a scroll, that the drop-down's control reports its new place after a scroll (the test hands it that place), and that a drag starting on the picture scrolls or taps as expected.
- Measuring found nothing wrong on any other page of either half.
- README, FEAT-0009 and FEAT-0021 hold no sentence that became untrue.
