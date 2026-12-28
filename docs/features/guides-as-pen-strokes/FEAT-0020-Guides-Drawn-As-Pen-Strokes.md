---
type: "[[feature]]"
id: FEAT-0020
title: "Guides are drawn as pen strokes, which the Supernote writes in less than half the time"
status: done
phase:
owner: user:edwin
created: 2026-12-22
updated: 2026-12-24
source: ["Edwin, 2026-12-22, in supernote-event-probe: \"Update the common plugin info and create the separate notes in each of the projects.\"", "supernote-event-probe TST-0018, Event Probe 0.0.33 on an A5 X2, 2026-12-22", "Edwin, 2026-12-22: \"Implement FEAT-0020 fully'\""]
goal: "After Draw, the Supernote writes the guides in less than half the time it took before, and they look the same."
requirements: []
tasks: ["[[TASK-0125-Perspective-Guides-Are-Drawn-As-Pen-Strokes]]", "[[TASK-0126-Composition-Guides-Are-Drawn-As-Pen-Strokes]]", "[[TASK-0127-Curved-Guides-Get-Enough-Points]]", "[[TASK-0128-Run-Pen-Stroke-Guides-On-The-Tablet]]"]
tests: ["[[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]]", "[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0013-Draws-Against-An-In-Memory-Note]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ["independent-reviewer (claude-opus-5-6, fresh context, reviewer 1)", "independent-reviewer (claude-opus-5-6, fresh context, reviewer 2)", "independent-reviewer (claude-opus-5-6, fresh context, round 2)"]
review_date: 2026-12-24
review_verdict: approved
review_round: 2
related: ["[[RISK-0002-Line-Insert-Speed]]", "[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]", "[[FEAT-0018-Preview-Of-The-Guides-Before-Draw]]", "[[FEAT-0012-Guide-Lines-Carry-A-Tag]]", "[[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]]", "[[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]]", "[[ISS-0012-Two-Files-Hold-The-Calls-To-The-Supernote]]", "[[RISK-0003-New-SDK-Calls]]", "[[RISK-0005-Drawing-On-A-Users-Layer]]"]
---

# Guides are drawn as pen strokes, which the Supernote writes in less than half the time

Until this feature every guide is a straight line element, and the Supernote takes 92 to 129 ms to write each one. With this feature the guides are pen strokes, which it writes in about 20 ms. It covers both halves of Drawing Guides, perspective and composition. It is part of 2.0.0 and is tried in the one tablet session that is still to be run ([[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]). The order of the work is in [[docs/features/guides-as-pen-strokes/plan/PLAN|the plan]]. The code is finished and in build 1.2.28; what a user notices is in [[CHG-20261222-Guides-Are-Drawn-As-Pen-Strokes]].

## Findings
- **The measurement.** 100 lines of 1,720 px took 9.9 s to make and put in a sticker as straight lines (`createElement(700)`), and 3.8 s as pen strokes with 2 points (`createElement(0)`). With `insertElements` the writing took 8.1 s against 2.0 s. It is one run on one page, with lines longer than most of ours (supernote-plugins-common REF-0015).
- **Making costs more, writing much less.** A pen stroke takes 10 to 19 ms to make against 2 ms, and about 20 ms to write against 81 to 97 ms.
- **They look the same**, also after the note is closed and opened again (Edwin, 2026-12-22).
- **The lasso picks them differently.** A straight line is selected when the lasso touches it, a pen stroke only when it lies wholly inside. Edwin: "different and maybe better".
- **Nothing is lost for changing a line by hand.** The ends of a straight line a plugin drew cannot be moved one by one either (Edwin, 2026-12-22).
- **Tags stay.** All 200 pen strokes of the test were found again by their tag.
- **What it would save here.** A full page at 24 lines has 57 to 106 lines, and 101 lines took 10.5 s ([[RISK-0002-Line-Insert-Speed]]). As pen strokes that is about 4 s. The 28 lines of a composition guide would take about 1 s instead of 2.5 s. These are estimates until they are timed.
- **What must change in the code** (read on 2026-12-22, lines may move):
  - Making the lines: `lineGeometry` and `makeElements` in `src/supernote.ts:314` and `:365`, and `makeElements` in `src/composition/supernote.ts:361`.
  - Finding our own lines, which reads `geometry.points`: `elementsInsideRects`, `guideElementsToRemove`, `lassoMarks` and `oldGuidesLasso` in `src/plan.ts:417` to `:551`; `oldGuideGroups`, `ownGuides`, `panelsOfGuides`, `drawnGuidePoints` and `guidesToPaint` in `src/composition/plan.ts:392` and `:1297` to `:1394`. A pen stroke has no geometry, so these must read the stroke's points.
- **Guides already on the page stay straight lines.** The plugin must keep finding both kinds, and the untagged lines of old versions.
- **Two things get better.** A guide drawn as a pen stroke is never taken for a panel wall, and never for a vanishing-point mark, because both rules look at straight lines and shapes only.
- **Comic Panels' "Clear" treats them differently.** It keeps a straight line on an edge layer but removes a pen stroke there, because it cannot read our tag.
- **The sticker stays the way onto the page.** The fallback `insertElements` removes the hidden whole strokes behind the user's partly erased strokes (supernote-plugins-common REF-0016).
- Composition Guides moved into this plugin on 2026-12-22, so its half is planned here and not in its old repo.

## Design
Chosen on 2026-12-22 from our code, the SDK's source and the Supernote's own plugin host. The measured facts and their sources are in `../supernote-plugins-common/docs/reference/REF-0015-A-Line-As-A-Pen-Stroke-Or-A-Straight-Line.md`.

**Which guides**
- In a standard note every guide is `createElement(0)`, a pen stroke. In a PDF and in a real-time recognition note guides stay straight lines (`createElement(700)`). Pen strokes were never tried there, and a recognition note may read them as handwriting.
- One new shared file, `src/penStrokes.ts`, makes the strokes and reads their points back, and both halves use it. It is the first piece of [[ISS-0012-Two-Files-Hold-The-Calls-To-The-Supernote]], one shared copy of the drawing code. It holds device calls, so the rule in `CLAUDE.md` about where device calls live gets this third file.

**Making a stroke**
- `createElement(0)`, then `pageNum`, `layerNum`, `thickness` (in pen units), `stroke.penType` 10, `stroke.penColor` and `userData` (our tag). `recognizeResult` gets `predict_name` 'others' and the box around the points.
- Then `setRange(0, n - 1, values)` on three lists of equal length: `stroke.points`, `stroke.pressures` (1500 each) and `stroke.flagDraw` (true each).
- No `size()` call comes first. A new stroke's lists are empty, and the SDK's Java code (`CommAPIModule.resolveSpliceParams`) then replaces nothing and inserts everything. That makes 3 list calls a stroke instead of the event probe's 6.
- The three calls can be sent without waiting for each other, because the module does the work inside each call and runs calls in order.
- The plugin rounds points to whole pixels itself, because the SDK cuts the fraction off (`readIntXyFromReadable` uses `getInt`). A point equal to the one before it is left out.

**When the Supernote refuses**
- A refused `createElement` or a refused points list stops the draw, with the message the plugin already has for a line it cannot make. No new fallback is added. Edwin, 2026-12-22: "we do not need the fallback mechanisms".
- The elements of a refused or dropped sticker can still be sent with `insertElements`. The host reads its cached copy only when it writes a sticker (`HostCommImpl.saveTrailsAsTemp`), so the points are still there.

**Finding our own guides**
- Right after `getElements`, the points of every type 0 element with this half's own tag are read (`size`, then `getRange`), all at once. They are kept on the element in a field of our own, `guidePoints`. The time is logged as a `PGTIME` line, which answers open question 3; the composition half writes its own prefix, `CGTIME`.
- One pure helper gives an element's guide points: `geometry.points` for a straight line, `guidePoints` for a pen stroke. The functions that find, group, lasso, paint and count guides use it. The user's own strokes are never read for this.
- Untagged straight lines in the guide pen (guides of 1.2.0 and earlier) are still found as before. An untagged pen stroke is never ours, so every pen-stroke guide must carry a tag.

**Curves**
- Arcs, bent spokes and spirals get as many points as keep the straight pieces between them within 0.25 px of the true curve. Before, an arc had 33 points and a spiral 24 per quarter circle. A wide arc would then be up to about 1.8 px off and turn 5.6 degrees at each point, which may show.
- The spiral's largest quarter gets the most points and each next one fewer, so its total stays about the same.
- Small arcs get few points, because whole-pixel rounding makes points that lie close together look jagged.
- So the look does not depend on whether the Supernote rounds a stroke (open question 1).

**Time estimates**
- For the progress bar, until the tablet gives real times: making a pen-stroke guide and its sticker 0.03 s (was 0.083 and 0.085), and inserting one through the file 0.045 s (was 0.175). A PDF and a recognition note keep the old values.

**Not changed**
- The files shared with other repos stay as they are: `src/panels.ts`, `src/pixels.ts`, `src/geometry.ts`, `src/PanelPicker.tsx` and `src/DropDown.tsx`. `__tests__/shared-files.test.ts` checks this.

## Acceptance
- [x] On the tablet, the guides of a perspective draw are made and on the page in less than half the time a guide of the 10.5 s for 101 guides in [[RISK-0002-Line-Insert-Speed]]: under 52 ms a guide. Narrowed on 2026-12-24 from "a full-page draw at 24 lines": the draw in the log filled one panel. (Log of 2026-12-23 11:12, 1.2.30, 57 guides: made in 243 ms, turned into a sticker in 721 ms, placed on the page in 486 ms. Together 1.45 s, 25 ms a guide. The whole draw took about 6 s, most of it reading and removing 64 old guides and saving the note.)
- [~] The guides look as they did, also after the note is closed and opened again. No curve shows a corner. Only the spirals were seen, round (2026-12-23). Perspective curves and reopening the note were not looked at on the tablet; left out on 2026-12-24 (Edwin asked for the minimum of testing). The computer tests in `__tests__/guides.test.ts` hold each curve within 0.25 px.
- [~] A drawing is one undo step; opening its layer and going back are steps of their own (TASK-0139). After Replace, the next undo brings the old guides back. Narrowed on 2026-12-24 from "One undo takes a drawing away". Not looked at on the tablet; left out on 2026-12-24 (Edwin asked for the minimum of testing).
- [x] Replace, Clear and Clear all find pen-stroke guides, straight-line guides of older builds, and, for perspective, untagged guides of 1.2.0. (`__tests__/device-checks/pen-strokes.test.tsx` and `__tests__/composition/oldGuides.test.ts`; Replace and Clear seen on the tablet on 2026-12-23.)
- [x] Nothing the user drew is removed, and a pen stroke without our tag is never taken for a guide. (`__tests__/device-checks/pen-strokes.test.tsx`.)
- [x] Guides inside the lasso are never read as marks or taken for panel edges. (`__tests__/device-checks/pen-strokes.test.tsx`; not looked at on the tablet.)
- [x] A PDF and a real-time recognition note still get straight lines, and draw as before. (`__tests__/device-checks/draw.test.tsx` and `pen-strokes.test.tsx`; not looked at on the tablet.)

## Open questions
Edwin did not walk the steps of the tablet check. The answers below come from the tablet's log and screenshots of Edwin's own drawing on 2026-12-23.
1. **How do curves look?** Whether the Supernote rounds a pen stroke between its points is not known. What we do now: curves get enough points to look round either way. [[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]] looks at them closely. Answer (2026-12-24): composition spirals looked round on the tablet on 2026-12-23; perspective curves were not tried. Whether the Supernote rounds a stroke is not known.
2. **What happens in a PDF and in a real-time recognition note?** Pen strokes were tried in neither. What we do now: guides stay straight lines there. The session only checks that they still draw; pen strokes there need a trial of their own. Answer (2026-12-24): not tried.
3. **How long does it take to read the points of old guides back?** Each stroke is two calls. What we do now: all strokes are read at once, only our own, and the time is logged. The session reads it from the log. Answer (2026-12-24): 23 pen strokes were read back in 54 ms (2026-12-23 11:35, 1.2.30).
4. **When?** Answered on 2026-12-22: in 2.0.0. Edwin asked for it in full: "Implement FEAT-0020 fully'".
5. **What happens to a guide the user rubbed out in part?** Found while planning. The Supernote then keeps pieces whose points list is empty (supernote-plugins-common REF-0016), and whether they keep our tag is not known. The plugin cannot tell where such a piece lies, so Replace and Clear may leave it on the page. What we do now: it stays, and nothing of the user's is removed. The session shows what happens. Answer (2026-12-24): not tried.


## Review

Round 1, 2026-12-24: two independent reviewers, each in a fresh context, on packet review-packet-FEAT-0020-r1 (a diff of 3,043 lines, accepted). Combined verdict: **changes-requested**. No fault in the code: three guards were broken by each reviewer and every break was caught.

| # | Refuted claim | Evidence | What was done |
|---|---|---|---|
| 1 | A full-page draw at 24 lines takes under 52 ms a guide, on the page | The draw in the log filled one panel, and placing the sticker was not counted | Criterion 1 reworded, with the placing time from the same log: 25 ms a guide |
| 2 | Title and goal: a draw takes less than half the time | Only the writing of the guides was measured, not a whole draw against an old one | Title and goal reworded |
| 3 | TST-0021 is evidence | Edwin did not walk it; the ledger entry is from the log | Its result is `partial`, and "Verification" lists what was not looked at |

Also corrected: the change note and RISK-0002 still said "not yet timed".

Round 2, 2026-12-24: one independent reviewer, fresh context, on packet review-packet-FEAT-0020-r2. Verdict: **approved**. The three findings are fixed. The reviewer asked for two more corrections in the change note (its title and its time estimate); both are made.

What was independent: fresh contexts, separate sessions, no sight of the author's reasoning. What was not: the model, which is probably the author's.

## Verification
Closed on 2026-12-24, at Edwin's request. On the tablet, 1.2.30, 2026-12-23: a perspective draw from 2 marks made 57 pen-stroke guides in 243 ms and turned them into a sticker in 721 ms, 17 ms a guide, and 25 ms a guide with placing the sticker on the page; the whole draw took about 6 s; it removed 64 old guides with the lasso. "Clear" on two panels took exactly the 15 composition guides and left the perspective guides. A composition draw of 23 lines in 2 panels took 5.9 s, and the 23 strokes were read back in 54 ms. The golden spirals looked round up to the panel edges (1.2.30), and 12 guides on a whole page looked round (1.2.38). Not looked at: a perspective curve, a fan, reopening the note, the PDF, a recognition note, a guide partly rubbed out, any undo tap. [[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]] has a `partial` ledger entry.

Full test run, 2026-12-24, on the code of build 1.2.41: `npm test` 45 suites and 1608 tests pass; `npx tsc --noEmit` is clean; `npx eslint src __tests__ test-support App.tsx index.js` gives 0 errors and 4 old `no-bitwise` warnings; `./gradlew :app:testDebugUnitTest` passes.
