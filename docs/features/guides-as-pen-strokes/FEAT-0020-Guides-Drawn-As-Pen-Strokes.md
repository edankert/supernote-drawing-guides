---
type: "[[feature]]"
id: FEAT-0020
title: "Guides are drawn as pen strokes, so a draw takes less than half the time"
status: doing
phase:
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
source: ["Edwin, 2026-12-22, in supernote-event-probe: \"Update the common plugin info and create the separate notes in each of the projects.\"", "supernote-event-probe TST-0018, Event Probe 0.0.33 on an A5 X2, 2026-12-22", "Edwin, 2026-12-22: \"Implement FEAT-0020 fully'\""]
goal: "After Draw, the guides are on the page in less than half the time it takes today, and they look the same."
requirements: []
tasks: ["[[TASK-0125-Perspective-Guides-Are-Drawn-As-Pen-Strokes]]", "[[TASK-0126-Composition-Guides-Are-Drawn-As-Pen-Strokes]]", "[[TASK-0127-Curved-Guides-Get-Enough-Points]]", "[[TASK-0128-Run-Pen-Stroke-Guides-On-The-Tablet]]"]
tests: ["[[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[RISK-0002-Line-Insert-Speed]]", "[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]", "[[FEAT-0018-Preview-Of-The-Guides-Before-Draw]]", "[[FEAT-0012-Guide-Lines-Carry-A-Tag]]", "[[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]]", "[[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]]", "[[ISS-0012-Two-Files-Hold-The-Calls-To-The-Supernote]]", "[[RISK-0003-New-SDK-Calls]]", "[[RISK-0005-Drawing-On-A-Users-Layer]]"]
---

# Guides are drawn as pen strokes, so a draw takes less than half the time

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
- [ ] On the tablet, the guides of a full-page perspective draw at 24 lines are made and on the page in less than half the time a guide of the 10.5 s for 101 guides in [[RISK-0002-Line-Insert-Speed]]: under 52 ms a guide ([[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]]).
- [ ] The guides look as they did, also after the note is closed and opened again. No curve shows a corner.
- [ ] One undo takes a drawing away. After Replace, the next undo brings the old guides back.
- [ ] Replace, Clear and Clear all find pen-stroke guides, straight-line guides of older builds, and, for perspective, untagged guides of 1.2.0.
- [ ] Nothing the user drew is removed, and a pen stroke without our tag is never taken for a guide.
- [ ] Guides inside the lasso are never read as marks or taken for panel edges.
- [ ] A PDF and a real-time recognition note still get straight lines, and draw as before.

## Open questions
Questions 1, 2, 3 and 5 stay open until the tablet session.
1. **How do curves look?** Whether the Supernote rounds a pen stroke between its points is not known. What we do now: curves get enough points to look round either way. [[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]] looks at them closely.
2. **What happens in a PDF and in a real-time recognition note?** Pen strokes were tried in neither. What we do now: guides stay straight lines there. The session only checks that they still draw; pen strokes there need a trial of their own.
3. **How long does it take to read the points of old guides back?** Each stroke is two calls. What we do now: all strokes are read at once, only our own, and the time is logged. The session reads it from the log.
4. **When?** Answered on 2026-12-22: in 2.0.0. Edwin asked for it in full: "Implement FEAT-0020 fully'".
5. **What happens to a guide the user rubbed out in part?** Found while planning. The Supernote then keeps pieces whose points list is empty (supernote-plugins-common REF-0016), and whether they keep our tag is not known. The plugin cannot tell where such a piece lies, so Replace and Clear may leave it on the page. What we do now: it stays, and nothing of the user's is removed. The session shows what happens.
