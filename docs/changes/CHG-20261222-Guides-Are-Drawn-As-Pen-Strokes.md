---
type: "[[change]]"
id: CHG-20261222-Guides-Are-Drawn-As-Pen-Strokes
title: "Guides in a note are drawn as pen strokes, which the Supernote writes in less than half the time"
status: merged
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
source: ["Edwin, 2026-12-22: \"Implement FEAT-0020 fully'\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0020-Guides-Drawn-As-Pen-Strokes]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0125-Perspective-Guides-Are-Drawn-As-Pen-Strokes]]", "[[TASK-0126-Composition-Guides-Are-Drawn-As-Pen-Strokes]]", "[[TASK-0127-Curved-Guides-Get-Enough-Points]]", "[[TASK-0128-Run-Pen-Stroke-Guides-On-The-Tablet]]", "[[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]]", "[[RISK-0002-Line-Insert-Speed]]", "[[RISK-0005-Drawing-On-A-Users-Layer]]", "[[ISS-0012-Two-Files-Hold-The-Calls-To-The-Supernote]]"]
---

# Guides in a note are drawn as pen strokes, which the Supernote writes in less than half the time

## Summary
Someone who draws guides in a note waits less than half as long for the lines to be made and written. Each guide is now a pen stroke, the kind of line the pen itself makes, and no longer a straight line element. Perspective and composition guides both change. Build 1.2.28 was the first with it. On the tablet, on 2026-12-23 with 1.2.30, 57 guides were made and on the page in 1.45 s, 25 ms a guide. It is planned for release 2.0.0.

## Impact
- [[SUR-0006-Note-Page]]: The guides reach the page faster and look the same as before.
- [[SUR-0006-Note-Page]]: The lasso selects a guide only when the whole guide lies inside it.
- The first estimate came from a test in another plugin: 100 long lines took 3.8 s as pen strokes and 9.9 s as straight lines. On the tablet this plugin took 25 ms a guide, against about 104 ms before.
- In a PDF and in a real-time recognition note the guides stay straight line elements, and a draw there is as fast as before.
- "Old guides: Replace", "Clear" and "Clear all" find both kinds: the new pen strokes and the straight lines of older versions. A pen stroke without the plugin's hidden tag is never taken for a guide.
- Arcs, bent spokes and the golden spiral have as many points as keep them within 0.25 px of the true curve. Before, every arc had 33 points and the spiral 24 for each quarter circle. This also changes the curves in a PDF and in a recognition note.
- "Clear" in the Comic Panels plugin removes a guide that lies on one of its panel layers, where it kept a guide that was a straight line. It cannot read our tag and takes the guide for part of the drawing.
- A guide that the user rubbed out in part may stay on the page after Replace or Clear. Nothing of the user's own is removed.
- Device log: `PGTIME read the points of N guide strokes X ms`, and the same with `CGTIME` for the composition guides.
- For developers: `src/penStrokes.ts` is a third file with device calls, used by both halves. `src/elementPoints.ts` gives the points of a guide of either kind.

## Evidence
- `npx jest` on 2026-12-22, with all three code tasks in: 40 suites, 1468 tests, all pass. `npx tsc --noEmit` is clean, and `npx eslint` gives no errors.
- Build 1.2.28 (versionCode 104), md5 `3ad3ac33cc30a8f69416ed34130453be`, is in the tablet's `MyStyle` folder. It has the same `pluginID` and one `.bundle` file.
- On the day of the build not tried on the tablet: the time, the look of the curves, undo, and what the eraser leaves behind.

## Acceptance checks
- **New:** [[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]], the last section of the release test.
- **Run in the same session on this build, because they had no valid result already:** [[TST-0003-Guides-From-Marks-On-Device]], [[TST-0004-Curved-Guides-On-Device]], [[TST-0005-Redesigned-Guides-Screen-On-Device]], [[TST-0010-Line-Width-On-Device]], [[TST-0016-Guides-In-A-Recognition-Note-On-Device]], [[TST-0017-Undo-A-Drawing-On-Device]] and [[TST-0019-Composition-Guides-On-Device]].
- **Not reopened: [[TST-0002-Fan-Draws-On-Device]].** Its steps read a report that the plugin stopped showing long ago, so it cannot be walked as written. The fan is drawn in TST-0005 step 31 and undone in TST-0017, and the time and look are in TST-0021.
- **Not reopened: [[TST-0008-Floor-Grid-And-Tilted-Uprights-On-Device]].** It checks where the guides lie, and that did not change. TST-0021 steps 1, 2 and 6 look at a floor grid and at curves as pen strokes.

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: new
- workflows: not-applicable
- decisions: not-applicable
- risks: updated
- changes: new
- snapshot: updated

## Follow-ups
- [x] (2026-12-24) After the tablet session: put the measured time in `README.md`, which still says about 20 seconds, and in [[RISK-0002-Line-Insert-Speed]] ([[TASK-0128-Run-Pen-Stroke-Guides-On-The-Tablet]]).
- [ ] Pen strokes in a PDF and in a recognition note need a trial of their own before guides there can change too.
