---
type: "[[task]]"
id: TASK-0134
title: "A cleared panel shows clean on the picture"
status: done
phase:
owner: user:edwin
created: 2026-12-23
updated: 2026-12-28
source: ["Edwin, 2026-12-23, on build 1.2.33: \"When clearing an existing panel the preview does not show correctly, it is a bit messed up and when selecting the panel again it is even more messed up, check the screen.\""]
parent: "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0132-The-New-Look-Runs-On-The-Tablet]]"]
tests: ["[[TST-0019-Composition-Guides-On-Device]]"]
---

# A cleared panel shows clean on the picture

After "Clear" on the "Composition Guides" screen, the old guides disappear from the picture and the panel's black border stays whole. When the panel is selected again, it is evenly grey.

## What Edwin saw
> When clearing an existing panel the preview does not show correctly, it is a bit messed up and when selecting the panel again it is even more messed up, check the screen.

The screenshot of 12:59 on 2026-12-23 (build 1.2.33, two cleared panels, one of them selected) shows two faults:
- **Gaps in the border.** The black border of a cleared panel is broken wherever an old guide touched it.
- **White guides on grey.** In the selected panel the old rule of thirds and golden spiral stand as thick white lines on the grey.

## Cause
"Clear" changes nothing on the note until "Draw". The picture of the page is one flat image, so the plugin hides the old guides by painting white lines over them (`guidesToPaint` in `src/composition/plan.ts`, `PaintOver` in `src/composition/CompositionScreen.tsx`).
- The white lines are not cut off at the panel's edge, and they are 4 units wider than the guide (`PAINT_EXTRA`), about 7 pixels on the screen.
- They are drawn by `renderOverPicture`, which `PanelPicker` puts above the grey of a selected panel.

## Change
- **Under the grey.** `PanelPicker` gets an optional `renderUnderShades(scale)`, drawn between the picture (or the outlines) and the shades. The white paint goes there. The new guide lines stay in `renderOverPicture`, above the grey.
- **Cut off at the panel.** The paint of a cleared panel shows only inside that panel's own rectangles (`PickedPanel.rects`, the same ones the grey uses). Each rectangle is a view with `overflow: 'hidden'` that holds only the pieces of line that touch it, so a slanted panel with hundreds of rectangles stays quick.
- **Thinner.** `PAINT_EXTRA` goes from 4 to 2.
- **The guide page too.** The preview of one cleared panel (`Preview.tsx`, `paint`) is cut off in the same way, so its border stays whole.

- **No seams (added after the screenshot of 1.2.34).** The grey of a panel is one or more rectangles, one above the other. Rounding to screen pixels can leave a gap of one pixel between two of them: a white line across the panel, in which specks of the old guides show. Where another rectangle of the same panel starts at a rectangle's lower edge and shares a column with it, the upper one is drawn one screen pixel longer, for the grey and for the white paint. The grey rectangles become opaque black inside one view with opacity 0.3, so the overlap is not darker.

## Not solved by this
A stroke of the user's own that crosses an old guide inside the cleared panel still shows a thin white gap there, on the plugin's picture only. The note itself is not touched. A picture without the guides would take a second read of the page.

## Checks
- [x] Tests: the paint lies under the shades and the new guide lines above them; no paint falls outside the cleared panel's rectangles, for a level panel, a slanted panel and two cleared panels; the guide page's preview is cut off in the same way. Evidence: `__tests__/composition/screen.test.tsx` (two new tests, and new assertions in the guide page's paint test) and two new `clipPaint` tests in `__tests__/composition/panelSettings.test.ts`.
- [x] `npm test`, `npx tsc --noEmit` and eslint are clean, and the hash of `src/PanelPicker.tsx` is updated. Evidence, 2026-12-23: 41 suites and 1518 tests passed; `tsc` printed nothing; `npx eslint src __tests__ test-support App.tsx index.js` gave 0 errors and 4 `no-bitwise` warnings in `__tests__/native-decode.test.ts`.
- [x] No seam: tests check that joined rectangles overlap by one screen pixel, that a lower edge with nothing under it is not moved, and that the grey stays one even shade. Evidence, 2026-12-23: `__tests__/composition/joinRects.test.ts` (3 tests) and one new screen test in `__tests__/composition/screen.test.tsx`; 42 suites and 1522 tests passed, `tsc` printed nothing, eslint gave 0 errors and the same 4 warnings.
- [x] A screenshot from the tablet shows whole borders after "Clear" and no rest of the old guides on the grey. (Build 1.2.34, 13:25 on 2026-12-23. Narrowed on 2026-12-28: the even grey without the one-pixel seam came in 1.2.35 and is checked by the tests above, not on the tablet.)

## Outcome

The white paint now lies under the grey of a selected panel and shows only inside the cleared panel's own rectangles, on the main page and in the guide page's preview. The paint is 2 units wider than the guide instead of 4. The main page paints each panel's guides with that panel's rectangles only. A rectangle that no piece of a guide can reach gets no view: a test with 400 thin strips makes fewer than 300 views. Not yet seen on the tablet.

Build 1.2.34 (versionCode 110), md5 `1b69454ddd24ddec0ef383a8a4d2f415`, is in `MyStyle` since 2026-12-23. While editing, the implementer deleted about 450 lines of `src/composition/CompositionScreen.tsx` by mistake and restored them. The main session compared the file with the one of build 1.2.33: only the lines of this task differ.

**Seen on build 1.2.34 (screenshot of 13:25 on 2026-12-23, two cleared panels selected again).** The borders are whole, and no old guide shows on the grey. Left over: a white line of one pixel across the lower panel, where the two rectangles of its grey meet, with specks of old guides in it.

**The seam (after build 1.2.34).** `joinRects` in `src/PanelPicker.tsx` makes a rectangle one screen pixel longer where another starts at its lower edge. The grey of a selected panel and the white paint, on the main page and on the guide page, both use it. The grey is now black rectangles in one view with opacity 0.3, composited off screen (`needsOffscreenAlphaCompositing`), because Android otherwise gives each rectangle the opacity by itself and an overlap shows darker. Build 1.2.35 (versionCode 111), md5 `49dc7ecc30b9c24b70b9e01bc6d2d3c6`, has it and is in `MyStyle` since 2026-12-23. Not yet seen on the tablet.
