---
type: "[[change]]"
id: CHG-20261220-Draw-Stays-Off-Until-The-Guides-Are-Known-To-Fit
title: "The guides screen finds the panel when it opens, and Draw stays off when no guide fits"
status: merged
owner: user:edwin
created: 2026-12-20
updated: 2026-12-22
source: ["Edwin, 2026-12-20, on \"No guide line fits inside the box\": \"we know in advance we should ask the person to redo the selection or change the panel layers etc. and not allow the user to draw\"", "Edwin, 2026-12-20, on the Curved sentence: \"We know this in advance we should not allow the user to draw\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0116-Draw-Stays-Off-Until-The-Guides-Are-Known-To-Fit]]", "[[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]]", "[[TST-0005-Redesigned-Guides-Screen-On-Device]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# The guides screen finds the panel when it opens, and Draw stays off when no guide fits

## Summary
Build 1.2.25 greys out Draw when no guide line would fit, and says why before any tap. Until 1.2.24 the user tapped Draw, waited two or three seconds, and then read "No guide line fits inside the box" with nothing drawn. Now the guides screen reads the template and the page's strokes, finds the panel and cuts the guides as soon as it opens. While it reads, the line above Draw shows the step ("Reading the template", "Reading the strokes on …", "Finding the panel") with a bar, and Draw is greyed out. When no guide fits, Draw stays greyed out with one sentence for a panel found on the page and another for a lassoed frame. Draw then reuses the panel and the guides the screen found, and reads nothing again.

## Impact
- [[SUR-0001-Guides-Screen]]: The screen reads the template as soon as it opens. "Draw" is greyed out until that ends, and stays greyed out when no guide fits.
- The read moves from the tap on Draw to the moment the screen opens, so the draw is about two seconds shorter and a screen closed without a draw now costs one read. The page is read again only when the "Panel edges" ticks (or the "Layer" row) change; a change of "Lines", "Number of lines", "Type", "Spokes", "Bend", "Floor grid" or "Vertical lines" cuts the guides again from the panel already found.
- Curved: the check that greys out Draw now asks `curvedGuides` itself, for every rectangle the draw will fill. Three gaps closed: the check used the first frame or the whole page while the draw used every frame or the template panel; two crosses with "Type: 2-point" passed the check although `curvedGuides` gave nothing; and a drawn box with "Type: 4-point" was greyed out although the 4-point draw works. A drawn box with "4-point" is now allowed, and the "No guide line fits" sentence refuses it if its lines do not fit.
- New sentences: "No guide line fits inside the panel around your marks. Select the marks again, or change the ticks under Panel edges." and "No guide line fits inside the frame you selected. Select the frame and the marks again."
- A failed template or strokes read shows its sentence above Draw and Draw stays on, as the draw did before. The read runs inside the keep-awake request and releases it when it ends.
- Device log: `PGTIME panel: cut guides` for the screen's cut. Lassoed frames, PDFs and recognition notes need no read and are checked at once. The fan screen is unchanged.
- [[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]] says where the read now happens.

## Evidence
- `npx jest --testPathIgnorePatterns /node_modules/ /tools/ /.claude/`, 2026-12-20: 21 suites, 852 of 852 tests pass. `npx tsc --noEmit` is clean. Each of the three Curved gaps has a test that failed on the code before the change.
- Built as 1.2.25 with `npm run build:plugin`. Not on the tablet: adb found no device at 12:59 on 2026-12-20, so the tablet still holds 1.2.24. Not yet seen on the tablet: the early read with its bar, and a draw that is shorter.
- Code written by implementer agents on Opus 5.5.
