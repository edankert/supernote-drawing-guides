---
type: "[[task]]"
id: TASK-0046
title: "The guides screen shows what it is doing, and for how long, while it reads and draws"
status: done
phase:
owner: user:edwin
created: 2026-12-11
updated: 2026-12-11
source: ["Chat, 2026-12-11, about showing progress while the template is read and the lines are drawn"]
parent: "[[FEAT-0006-Panels-Drawn-On-The-Page]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0044-One-Page-Read-Per-Draw]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]"]
---

# The guides screen shows what it is doing, and for how long, while it reads and draws

A draw takes about 19 s, and the first one after the plugin starts takes about 24 s more to read the template. Until now the screen showed one line, "Reading your template…" or "Drawing…", that did not change, so it can look stuck.

## Definition of Done
- [x] While a draw runs, the line above the Draw button shows the current step's name at its left edge and one bar of twenty blocks at its right edge for the whole draw. When the draw ends, the bar shows full for a moment before the screen closes. All the blocks show, empty, from the moment the draw starts, and they fill through the whole draw, never going back. Each step takes a share of the bar by how long it usually takes; within a step whose progress the plugin cannot see, the blocks fill with time and stop short of the next step's share until the step ends. The steps are: reading the template, reading the strokes on the chosen layer, finding the panel, removing the old guides, and drawing the guides.
- [x] While the template is read, the bar (■ filled, □ empty) fills its share as the picture is decoded. The decoding pauses between blocks of rows so the screen can update; before, it held the plugin for about 22 s with no screen update.
- [x] The decoded template is identical to before (unit test), and `npm test`, `tsc` and eslint pass. `__tests__/progress.test.ts`: the row generator gives the same ink map as before, and unpacking in 64 KB parts gives the same bytes as one go. 270 tests pass.
- [x] The owner sees the steps and the counting on the device. On 1.0.20 the look was accepted, but the bar did not fill to its end; fixed in 1.0.21 (the bar fills, waits 0.7 s, then the screen closes). The screen was accepted on build 1.0.23. Decided: it is released as 1.1.0. Evidence for the first box: the 20-block bar and the name-left, bar-right layout were seen on 1.0.20 to 1.0.23. Evidence for the second: the 1.0.15 log puts the template step at 25.9 s (unpack 11.8 s, unfilter 13.1 s) against 24.3 s before the progress work. `npm test` passes with 272 tests.

## Steps
- [x] `src/supernote.ts`: a progress listener (`setProgressListener`) that the device steps call with a label and, for the template, a fraction.
- [x] `src/pixels.ts`: the row unfilter as a generator (`inkMapRows`) that yields between blocks of rows; `inkMapFromRaw` runs it straight through, as before.
- [x] `App.tsx`: the footer shows the step, the percentage when there is one, and the seconds while busy.
- [x] Build, install, and look on the device (1.0.11 to 1.0.23).

## Notes
The draw timings are in [[TASK-0044-One-Page-Read-Per-Draw]]. The template decode is plugin code; every other long step is a device call, during which the screen can update. How the 24 s divides between unpacking the picture (pako) and the row unfilter is not yet measured, so the percentage weights the two parts 10 % and 90 % and logs both times (PGTIME) to correct the split.

Built as 1.0.11 and installed in MyStyle. The steps shown: "Reading the template" with the block bar; "Reading the strokes on <layer>"; "Finding the panel"; "Saving the note"; "Removing N old guides"; "Drawing N guides", each followed by dots. Handoff: the owner installs it and draws on a page whose template is not yet read. Then read `adb logcat -d -v time | rg PGTIME` for the unpack/unfilter split, and set `UNPACK_SHARE` to match.

Required 2026-12-11, on 1.0.11: the label no longer says that this happens only at the first draw. The label is now "Reading your template" (build 1.0.12). Handoff: the owner installs 1.0.12 and draws; then read the PGTIME unpack/unfilter split and tune `UNPACK_SHARE`.

Required 2026-12-11: the word "your" goes too. The label is now "Reading template", and the old one-line message is "Reading template…" (build 1.0.13). The 1.0.12 log had no draw yet. Handoff: same as above; the owner installs 1.0.13 and draws, then read the PGTIME unpack/unfilter split.

2026-12-11: "Reading the template" was proposed too, with the choice left to the implementer. Chosen: "Reading the template", because it matches the other steps ("Finding the panel"). Build 1.0.14. Handoff: the owner installs 1.0.14 and draws, then read the PGTIME unpack/unfilter split.

Reported on 1.0.14: boxes for one step and dots for the others do not fit together, and the dots are hard to see. So 1.0.15 uses the block bar for every step. The 1.0.14 log measured the template decode: unpack 11.8 s, unfilter 14.1 s. `UNPACK_SHARE` is now 0.45, and the unpacking runs in 8 KB parts, so the bar moves during it too. The screen now redraws only when another block fills, to save time and e-ink refreshes; the 1.0.14 decode took 26.8 s against 24.3 s before the progress work. The usual lengths of the device steps come from the 1.0.8 to 1.0.14 logs: reading the strokes 6.5 s, removing 0.065 s per guide, drawing 0.175 s per guide. 270 tests pass. Handoff: the owner installs 1.0.15 and draws; check the template step's time in the log against 24 s.

Handoff (2026-12-11, 1.0.15 installed): the 1.0.15 log shows the template step at 25.9 s (unpack 11.8 s, unfilter 13.1 s), close to the 24.3 s before this task. The owner has not yet said how the block bar looks; that answer ticks the boxes above. Meanwhile [[ISS-0002-Draw-Guides-Greyed-Out-On-Second-Use]] is reopened: the owner is asked for a lasso-menu screenshot while the button is grey.

Reported 2026-12-11, on 1.0.15: the progress bar is not right yet. Requested: every block shows from the first moment, the bar stands at the left or the right edge, whichever is usual, and the status text stands beside it. Chosen: the bar at the left edge with the step name to its right: the bar then never moves when the name changes length, and a bar before its label is the usual order for a status line. The bar shows, all ten empty blocks, as soon as the draw starts.

Built as 1.0.18 and installed in MyStyle: the bar sits at the left edge of the line, ten empty blocks from the start of the draw, with the step's name to its right. `progressText` became `progressBar`, which returns only the blocks. 270 tests pass; tsc and eslint are clean. Handoff: the owner installs 1.0.18, draws, and says how the bar looks; also the TASK-0047 check of a loose lasso.

Clarified 2026-12-11, on the 1.0.18 change: all blocks show at the start and fill over the whole draw, and the text is fixed to the right edge. So one bar now runs over the whole draw instead of restarting at each step, and the step name sits at the right edge. The steps' usual lengths, in seconds: template 26 (only when not yet read), strokes 6.5, panel 1, save 0.5, removing the old guides 0.065 per guide, drawing 0.175 per guide.

Built as 1.0.19 and installed in MyStyle: one bar for the whole draw (`drawShare` in `src/plan.ts`, never going back), the step name right-aligned. 272 tests pass; tsc and eslint are clean. Handoff: the owner installs 1.0.19, draws, and says how the bar looks; also the TASK-0047 check of a loose lasso.

Required 2026-12-11, on 1.0.19: more than 10 blocks, each for about an equal share of the time. The bar now has 20 blocks. Each step's share already follows its usual length, so a block is about 1 s of a draw without the template and about 2.3 s with it.

Built as 1.0.20 with 20 blocks and installed in MyStyle; 272 tests pass. Handoff: the owner installs 1.0.20, draws, and says how the bar looks; also the TASK-0047 check of a loose lasso.

Reported 2026-12-11, on 1.0.20: the look is good, but the last block stays empty. A review was requested of the other layout, with the text at the left and the bar at the right. The last block was held back on purpose until the draw ended, and the screen then closed at once, so it never showed. Now a clean draw fills the bar and waits 0.7 s before closing. Layout: the name now sits at the left and the bar at the right. The name is read first, it starts where every other line on the screen starts, and both the name and the bar stay at fixed edges however long the name is.

Built as 1.0.21 and installed in MyStyle; 272 tests pass, tsc and eslint clean. Handoff: the owner installs 1.0.21, draws, and checks that the bar fills before the screen closes and the layout reads well; also the TASK-0047 loose-lasso check.
