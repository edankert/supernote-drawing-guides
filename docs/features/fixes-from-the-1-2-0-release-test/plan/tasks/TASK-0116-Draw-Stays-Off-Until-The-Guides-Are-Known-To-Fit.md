---
type: "[[task]]"
id: TASK-0116
title: "The guides screen finds the panel when it opens, and keeps Draw off when no guide line would fit or Curved cannot draw"
status: done
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-24
source: ["Edwin, 2026-12-20, on the sentence \"No guide line fits inside the box\": \"we know in advance we should ask the person to redo the selection or change the panel layers etc. and not allow the user to draw\"", "Edwin, 2026-12-20, on the sentence \"Curved guides need one point…\" (CURVED_NEEDS_MESSAGE): \"We know this in advance we should not allow the user to draw\"", "Edwin, 2026-12-20, on the full-page sentence (PAGE_FULL_MESSAGE, fixed by TASK-0095): \"okay\""]
parent: "[[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]"
effort: "L"
due: ""
depends: ["[[TASK-0113-Line-Width-Is-A-Drop-Down]]", "[[TASK-0114-A-Draw-Waits-For-The-Page-After-It-Opens-The-Guides-Layer]]"]
blocks: ["[[TASK-0096-Run-The-Fixes-On-The-Tablet]]"]
related: ["[[FEAT-0018-Preview-Of-The-Guides-Before-Draw]]", "[[TASK-0095-New-Layer-Only-When-The-Page-Has-Room]]", "[[TASK-0115-Lasso-Menu-Item-Says-Perspective-Guides]]", "[[TASK-0100-Remember-Template-Ink-Maps-And-Read-Early]]", "[[TASK-0046-Show-Progress-While-Drawing]]", "[[TASK-0029-Form-Layout-And-Controls]]", "[[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]]", "[[FEAT-0016-Panel-Found-In-About-A-Second]]"]
tests: ["[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]", "[[TST-0014-Template-Tests-On-A-Built-Template-Picture]]", "[[TST-0004-Curved-Guides-On-Device]]", "[[TST-0005-Redesigned-Guides-Screen-On-Device]]"]
---

# The guides screen finds the panel when it opens, and keeps Draw off when no guide line would fit or Curved cannot draw

Today a user can tap Draw, wait two or three seconds, and then read "No guide line fits inside the box" with nothing drawn. After this task the guides screen finds the panel and cuts the guides as soon as it opens. When no guide line would fit, Draw stays greyed out and a sentence says what to do: select the marks again, or change the ticks under "Panel edges". The same holds for "Lines: Curved": the screen already greys out Draw for marks that cannot give curved guides, and this task makes sure it catches every case the draw would refuse.

A side effect the user notices: the draw itself gets shorter. The template read and the page read move from after the tap on Draw to the moment the screen opens, and Draw reuses what they found.

> [!quote] As decided (Edwin, 2026-12-20)
> On "No guide line fits inside the box": "we know in advance we should ask the person to redo the selection or change the panel layers etc. and not allow the user to draw"
> On "Curved guides need one point…": "We know this in advance we should not allow the user to draw"
> On the full-page sentence: "okay"

The full-page sentence (`PAGE_FULL_MESSAGE`) was already fixed by [[TASK-0095-New-Layer-Only-When-The-Page-Has-Room]], so nothing is built for it here.

## What the code does today
Checked on 2026-12-20 in the working tree, which holds the uncommitted work of TASK-0112 to TASK-0115. Line numbers are as of that day.

**Curved.** `guidesScreenState` in `src/plan.ts` (lines 631 to 661) gives the screen `canDraw` and a `message`. With "Lines: Curved" and marks that give no curved guides, it turns Draw off and shows `CURVED_NEEDS_MESSAGE`, or `NOT_A_BOX_MESSAGE` for three points that cannot be the corners of a box. The same sentence is set again after Draw, in `drawCurved` in `App.tsx` (lines 433 and 443), when `curvedGuides` returns nothing. That second place is a guard: it should never be reached, but it can be today (see "Gaps in the Curved check").

**No guide line fits.** This is not known before the tap today. The panel is found only after Draw, by `prepareTemplateRegion` in `src/supernote.ts` (line 960). It saves the note, reads the template, reads the strokes of the ticked layers, and flood-fills from the marks' centre. Then `App.tsx` cuts the guides to the panel, and sets "No guide line fits inside the box." when nothing is left (line 455 for Curved, line 511 for Straight). The tablet log of 2026-12-20 gave these times: the template 1.1 s for a template not read before, or about 30 ms when the plugin remembers it; reading the strokes 0.7 to 1.3 s; finding the panel 0.05 to 0.15 s; cutting the guides 0.2 to 0.5 s.

**Lassoed frames.** When the lasso holds a frame drawn by the user, the guides go into that frame and the page is not read. For Straight guides in a frame, `drawGuides` has no "No guide line fits" check at all (the check is only in the branch that reads the page). For Curved guides in a frame, the check at line 455 covers it.

## Gaps in the Curved check
Found by reading the code, not by running it. The implementer confirms each with a test first, then closes it.
1. **The check and the draw use different rectangles.** The screen checks against the first lassoed frame, or against the whole page when there is no frame (`input.panels[0] ?? pageRect(...)`, `App.tsx` line 536). The draw uses every lassoed frame (`targetRects`), or the template panel it finds after the tap. Whether a point counts as level or vertical (`isVerticalPoint`) and whether a box fits (`fitView`) both depend on that rectangle. So two level points can pass on the whole page and fail inside a narrow template panel, and a lasso with two frames is checked only in the first. This gap closes once the panel is found when the screen opens, as long as the check is run on every rectangle the draw will use.
2. **Two crosses with "Type: 2-point" skip the box fit.** For two level points that do not come from a drawn box, the screen allows Draw without calling `fitView` (`ok = fishEye || (twoLevel && (!fromBox || fitView(...)))`). The draw then calls `boxGuides`, which calls `fitView` and returns nothing when it fails. Whether `fitView` can fail for two level crosses is not known; a test answers it.
3. **The reverse: a drawn box with "Type: 4-point".** For two points from a drawn box, the screen asks `fitView` even when "Type" is "4-point". The 4-point draw (`fourPointGuides`) does not use the fit. So Draw can be greyed out for a draw that would work. See Open question 1.

The simplest way to close all three: the screen asks the draw's own function. Draw is on for Curved only when `curvedGuides` gives lines for every rectangle the draw will use, with the same options. Then the check and the draw cannot disagree.

## How the screen behaves after this task
Each point below is a reading settled here, so the implementer need not ask. Any one of them can be disputed in review.

**When it runs.** The screen finds the panel once the lasso and the page's layers are read, because the "Panel edges" ticks depend on the layers. It reads the page again only when the ticks under "Panel edges" change (this includes a change of the "Layer" row, which hides the guides' own layer from "Panel edges"). When a row that changes only the guides changes, it cuts the guides again from the panel it already has, without reading the page: "Lines", "Number of lines", "Type", "Spokes", "Bend", "Floor grid" and "Vertical lines". "Line colour", "Line width", "Horizon" and "Old guides" change nothing that decides whether a line fits, so they start nothing.

**What the screen says while it works.** The line above Draw shows the same progress row a draw shows today: the step's name at the left and the block bar at the right. The step names are the ones `prepareTemplateRegion` already gives: "Reading the template" (`READING_TEMPLATE_MESSAGE`, `TEMPLATE_STEP`), "Reading the strokes on" followed by the layer names and "Finding the panel". The bar covers only these steps. Draw is greyed out until they end. The rows stay usable: a change while the screen works starts the work again, and a result that arrives for old settings is thrown away.

**The keep-awake request.** The early read runs inside `whileAwake`, as the draw's read does today (TASK-0070, ISS-0003). The reason: the read can take two or three seconds, and a tablet that sleeps during it leaves the screen with Draw greyed out. The request is released as soon as the read ends, so an open screen does not hold the tablet awake.

**Saving the note.** `prepareTemplateRegion` saves the note before it reads the template (`saveNote`). After this task that happens when the screen opens, even if the user then closes the screen without drawing. Reading: this is harmless, because the save writes only what the user drew. Nothing new is written to the page.

**When no line fits.** Draw stays greyed out. The line above Draw shows one sentence for a panel found on the page and another for a lassoed frame. Wording, to be kept as constants in `src/plan.ts` beside `CURVED_NEEDS_MESSAGE`:
- Panel found on the page: "No guide line fits inside the panel around your marks. Select the marks again, or change the ticks under Panel edges." The panel sentence follows it ("Panel: the box around your marks, from …"), as today, so the user sees which panel was found.
- Lassoed frame: "No guide line fits inside the frame you selected. Select the frame and the marks again." The "Panel edges" row is hidden when the lasso holds a frame, so the sentence does not name it.

**When the early read fails.** Today a failed template read gives a note that starts "Could not read the template, so the guides cover the page." and the guides go over the whole page. That stays. The sentence shows on the line above Draw after the read, and Draw stays on. A failed strokes read ("Could not read the strokes on the page, so the panel comes from …") behaves the same way.

**What Draw does with the result.** Draw uses the panel, the cut guides and the page's element list (`listed`, which "Old guides: Replace" needs) that the screen found. It does not read the template or the strokes again. The page cannot change while the plugin's screen is open, so the result is not stale. The draw's progress bar then starts at its first drawing step. The after-Draw guards in `App.tsx` (lines 433, 443, 455, 511) stay as a second guard; a computer test shows they are not reached.

**Lassoed frames, PDFs and recognition notes.** None of them needs a page read, so the guides are cut and checked at once, in the same render, with no progress row.

**The fan screen** ("One-point perspective") draws over the whole page, so a fan always has lines and this case cannot happen there. Nothing changes on that screen.

## Definition of Done
Computer tests (`npm test`):
- [x] `__tests__/plan.test.ts`: for Curved, every combination of marks and choices that the draw refuses is also refused by the screen check, and the reverse. The combinations at least: one point; two level points from crosses and from a box, each with "Type: 2-point" and "4-point"; one level and one vertical point; three points that fit a box and three that do not; four points. Each is checked against the whole page, a narrow panel and a lasso with two frames. Each gap under "Gaps in the Curved check" has a test that failed before the fix.
- [x] `__tests__/plan.test.ts`: the new "No guide line fits" sentences are pure functions or constants, tested for both the panel case and the frame case.
- [x] `__tests__/device-checks/screen.test.tsx`: on a page with a template box, the screen shows "Reading the template" with its bar right after it opens, Draw is greyed out during the read, and Draw turns on when the read ends.
- [x] `__tests__/device-checks/screen.test.tsx`: a page where the cut leaves no guide line shows the panel sentence for "No guide line fits" before any tap, with Draw greyed out. Changing the "Panel edges" ticks reads the page again; changing "Number of lines" cuts again without a second page read (count the stand-in SDK's `getElements` and template calls).
- [x] `__tests__/device-checks/screen.test.tsx`: a lassoed frame where no line fits shows the frame sentence at once, with no progress row.
- [x] `__tests__/device-checks/screen.test.tsx`: a failed template read shows "Could not read the template, so the guides cover the page." and Draw stays on.
- [x] `__tests__/device-checks/draw.test.tsx`: a tap on Draw after the screen has found the panel makes no second template request and no second `getElements` call for the panel, and the guides land in the same panel as today. The keep-awake request is asked for during the early read and released after it.
- [x] `__tests__/device-checks/template.test.tsx` (TST-0014): the tests for steps 36 and 44 expect "Reading the template" when the screen opens, not after Draw. Each test still checks that the guides stay in the box.
- [x] The existing tests for `CURVED_NEEDS_MESSAGE` (TST-0004.10 and TST-0004.11 in `screen.test.tsx`) still pass unchanged.
- [x] `finishDraw` and `closesAfterDraw` are unchanged (see Notes).
- [x] `npm test`, `npx tsc --noEmit` and eslint on the changed files pass.

Acceptance check notes, steps and expected results rewritten to match:
- [x] `docs/tests/acceptance/TST-0005-Redesigned-Guides-Screen-On-Device.md` step 9: "Reading the template" shows with a bar when the screen opens, Draw is greyed out until it ends, and the draw after the tap is short. Step 10: no "Reading the template" when the screen opens. Steps 12 and 14: changing the ticks shows the reading steps again on return to the main screen. Its "Where each step is checked" table names the new tests.
- [x] `docs/tests/acceptance/TST-0004-Curved-Guides-On-Device.md` step 13: "Reading the template" shows when the screen opens. Its table row for step 13 names the rewritten TST-0014 test. Step 10 stays as it is.
- [x] `docs/tests/acceptance/TST-0015-Panel-Found-In-About-A-Second-On-Device.md` steps 1 and 2: "Reading the template" shows right after the screen opens, before the draw button is tapped. The PGTIME lines of step 4 come from the screen's opening and from the draw; the note says which lines come from which.
- [x] `docs/tests/acceptance/TST-0009-Panel-Edges-From-Several-Layers-On-Device.md` step 5: "no Reading the template step shows" is read when the screen returns from "Panel edges", not during the draw.
- [x] `docs/tests/acceptance/release-test/guides-on-the-tablet.md`: the tablet steps that look for "Reading the template" during a draw say "when the screen opens". Run `python3 tools/scripts/release-test.py --check` afterwards.
- [x] One new tablet step in TST-0005 for the "No guide line fits" case, using the page set-up the computer test found. If no set-up a person can draw on the tablet gives that case, say so in TST-0005 and leave the case to the computer test.

Tablet (in the session of [[TASK-0096-Run-The-Fixes-On-The-Tablet]]):
- [~] Edwin, on a page with a template box he has not used since the plugin started: draw an X in the box, lasso it and tap "Perspective guides". "Reading the template" shows with its bar and Draw is greyed out for about two seconds, then Draw turns on. Tap Draw: the guides fill the box, and the draw takes about two seconds less than on 1.2.24. If the new TST-0005 step for "No guide line fits" exists, run it too: the sentence shows before any tap and Draw stays greyed out. Not looked at on the tablet; left out on 2026-12-24 (Edwin asked for the minimum of testing). Computer tests: the TASK-0116 tests in `__tests__/device-checks/draw.test.tsx` and `__tests__/device-checks/template.test.tsx`.

## Outcome
Implemented on 2026-12-20; the tablet box waits for [[TASK-0096-Run-The-Fixes-On-The-Tablet]].

What the user now sees: when the guides screen opens on a page with a template or ticked layers, the line above Draw shows "Reading the template", "Reading the strokes on …" or "Finding the panel" with a bar, and Draw is greyed out until the read ends. When no guide line would fit, Draw stays greyed out and the line says so before any tap. A failed template read shows its sentence there and Draw stays on. The draw itself reads nothing again.

The code:
- `src/plan.ts` gained `planGuides`, which makes the guides and the reason to refuse for the screen and the draw alike. It also gained `curvedRefusal`, which asks `curvedGuides` itself for every rectangle the draw will fill, and `guidesScreenState` now uses it and takes every rectangle. The `fromBox` parameter is gone. New sentences: `NO_FIT_PANEL_MESSAGE`, `NO_FIT_FRAME_MESSAGE` and `noGuideFitsMessage`. `panelWithoutRead` answers at once for nothing ticked, a PDF or no marks. `readProblems` picks the failed-read notes the screen shows. `drawShare` takes a `part`, so the read's bar and the draw's bar each start empty.
- `src/supernote.ts`: `prepareTemplateRegion` starts with `panelWithoutRead`, and `timedNow` logs "PGTIME panel: cut guides" for the screen's cut. The sticker code and `drawSegments` are unchanged.
- `App.tsx`: the screen runs `prepareTemplateRegion` inside `whileAwake` once the lasso and the layers are known, and again only when the "Panel edges" ticks (or the "Layer" row) change, on the return to the main screen. A result for old settings is thrown away. The guides are cut again from the panel already found when a guide row changes. `drawGuides` draws `planGuides`' lines; `drawCurved` is gone. `finishDraw` is unchanged.

The three gaps in the Curved check, each shown by a test that failed on the code before this task:
1. Different rectangles: confirmed. Two level points at y 300 pass on the whole page and refuse inside the panel x 400 to 1500, y 1000 to 1400; a lasso with a thin second frame was checked only in its first frame. Closed by checking every rectangle the draw uses.
2. Two crosses with "Type: 2-point": confirmed. Crosses half a pixel apart pass the old check, and `curvedGuides` returns nothing for them. Closed.
3. A drawn box with "Type: 4-point": confirmed. The old check greyed out Draw although the 4-point draw gives lines. Open question 1 took its default: Draw is allowed. If that box's lines then do not fit the panel, the "No guide line fits" sentence refuses instead.

Readings chosen:
- The read starts only on the main screen. A change of ticks on the "Panel edges" page reads the page once, on the return.
- The read at opening uses the starting ticks, so a template is read once even if the user then unticks it.
- Only notes that report a failed read show above Draw before a tap. The panel sentence shows only inside the "No guide line fits" sentence, as today.
- Until the read names its first step, the line above Draw says "Finding the panel".
- A second draw from a screen that stayed open ("Old guides: Keep") lists the page again, because the first draw changed it.
- A page with no panel found that gives no line uses the panel sentence.

Tests: `npx jest --testPathIgnorePatterns /node_modules/ /tools/ /.claude/` passes 852 of 852 in 21 suites (838 when this task was built, 852 after TASK-0117). `npx tsc --noEmit` and eslint on the changed files are clean.

[[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]] now says the read happens when the screen opens (section "Where the read happens"). No tablet step for "No guide line fits" exists, because a person cannot draw a panel small enough; TST-0005 says so under "Not this check".

## Acceptance checks reopened
- [[TST-0005-Redesigned-Guides-Screen-On-Device]] steps 9, 10, 12 and 14, and the new "No guide line fits" step: the guides screen, where "Reading the template" moves from the draw to the screen's opening.
- [[TST-0004-Curved-Guides-On-Device]] step 13: the same move.
- [[TST-0015-Panel-Found-In-About-A-Second-On-Device]] steps 1, 2 and 4: the same move, and the PGTIME lines split between the opening and the draw.
- [[TST-0009-Panel-Edges-From-Several-Layers-On-Device]] step 5: where "Reading the template" would show.
- [[TST-0014-Template-Tests-On-A-Built-Template-Picture]] steps 36 and 44: computer tests, rewritten.

## Open questions
These do not block the work; each has a default the implementer builds.
1. **Should a drawn box with "Type: 4-point" be allowed to draw when the box does not fit?** Today the screen greys out Draw in that case although the 4-point draw does not use the fit (gap 3). Default: allow it, because the check asks the draw's own function and the draw would succeed. If Edwin wants the box to have to fit for both types, the check keeps the box fit for "4-point" too.

## Notes
- **Parent.** [[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]], because it holds the small changes of 2.0.0 that Edwin decided after a look at the tablet, and its session [[TASK-0096-Run-The-Fixes-On-The-Tablet]] is where this is seen.
- **The overlap with the preview.** [[FEAT-0018-Preview-Of-The-Guides-Before-Draw]] (the preview filed for after 2.0.0) needs the panel and the cut guides when the screen opens. This task builds that early finding, and FEAT-0018 will reuse it. FEAT-0018 stays in the release after 2.0.0; this task adds no picture of the page and no `generateNotePng` call.
- **An earlier plan for the early read.** Cancelled [[TASK-0100-Remember-Template-Ink-Maps-And-Read-Early]] also started the template read when the screen opens. Edwin dropped that task for its ink-map files ("Drop TASK-0100 (the ink-map files), which would save at most about 0.6 s"). This task builds only the early read, by Edwin's decision of 2026-12-20, and keeps no file.
- **Leave the after-draw closing alone.** A cockpit card (566c0ca88434) is still open on two related decisions: how the draw handles its two rare failure messages, and whether the screen closes by itself whenever guides reached the page. Neither is part of this task. Do not change `finishDraw` in `App.tsx` or `closesAfterDraw` and `afterDrawMessage` in `src/plan.ts`. Edwin's answer may become a follow-on task under this feature.
- **The working tree.** It holds uncommitted work of [[TASK-0112-More-Below-Bar-Follows-The-Shared-Rule]], [[TASK-0113-Line-Width-Is-A-Drop-Down]], [[TASK-0114-A-Draw-Waits-For-The-Page-After-It-Opens-The-Guides-Layer]] and [[TASK-0115-Lasso-Menu-Item-Says-Perspective-Guides]]. Build on top of it and keep this change in its own commit. The `depends:` on TASK-0113 and TASK-0114 is the order of the code: both change `App.tsx` and the screen and draw tests; they wait only for the tablet.
- **Risk scan.** One trigger applies: a runtime change. The page is read when the screen opens, and read again on every change of the "Panel edges" ticks, so a user who opens the screen and closes it without drawing now pays for a read. The time a draw takes falls by the same amount. [[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]] covers the read's time; its note says where the read now happens. No other trigger applies: no new dependency, setting, path, SDK call or exposure.

## Handoff (2026-12-20)
- **Done:** every computer box is ticked. Built as 1.2.25 with `npm run build:plugin`. `npx jest --testPathIgnorePatterns /node_modules/ /tools/ /.claude/` passes 852 of 852 in 21 suites and `npx tsc --noEmit` is clean. The code was written by implementer agents on Opus 5.5. The change note is [[CHG-20261220-Draw-Stays-Off-Until-The-Guides-Are-Known-To-Fit]]. [[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]] says where the read now happens. Nothing is committed; the working tree also holds TASK-0112 to TASK-0115 and TASK-0117.
- **Next:** 1.2.25 is not on the tablet, because adb found no device at 12:59 and the tablet holds 1.2.24. Edwin copies it with `npm run install:device` once the tablet is connected, then draws on a page with a template box he has not used since the plugin started, as the unticked box says. The status stays `doing` for that box, and [[TST-0004-Curved-Guides-On-Device]] and [[TST-0005-Redesigned-Guides-Screen-On-Device]] have no tablet verdict yet.
- **Set aside:** a tablet step for "No guide line fits", because a person cannot draw a panel small enough; [[TST-0005-Redesigned-Guides-Screen-On-Device]] says so under "Not this check". Keeping the box fit for "Type: 4-point" (Open question 1): the default was taken, Draw is allowed, and the "No guide line fits" sentence refuses a box whose lines do not fit.
- **Edwin's words:** "we know in advance we should ask the person to redo the selection or change the panel layers etc. and not allow the user to draw", and "We know this in advance we should not allow the user to draw".

### Handoff update (2026-12-22, the plugin is now Drawing Guides)
- **Done:** build 1.2.26, `DrawingGuides.snplg`, is in the tablet's `MyStyle` folder. It holds this task's work.
- **Next:** Edwin installs 1.2.29, which replaced 1.2.26 to 1.2.28, in the one tablet session ([[TASK-0096-Run-The-Fixes-On-The-Tablet]], [[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]). 1.2.25 does not need to be installed or tried first. The task stays `doing` until its unticked tablet box is checked.

## Handoff (2026-12-24)
- Closed on the evidence that exists, at Edwin's request: "I want to do the minimum amount required to actually test this". Done.
