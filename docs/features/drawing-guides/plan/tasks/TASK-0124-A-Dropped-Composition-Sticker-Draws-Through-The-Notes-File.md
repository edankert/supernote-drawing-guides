---
type: "[[task]]"
id: TASK-0124
title: "When the Supernote drops the sticker of a composition draw, the guides still reach the page"
status: doing
phase:
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
source: ["Edwin, 2026-12-22, cockpit card 79a469906790: \"Accept — option 1: Yes, fix it first (Recommended): The composition guides then go through the note's file, as you chose for the perspective guides on 20 December. Undo is lost for that one draw. You get a new build, 1.2.27, and test that one instead of 1.2.26.\""]
parent: "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"
effort: "S"
due: ""
depends: ["[[TASK-0120-Composition-Guides-Move-Into-This-Plugin]]"]
blocks: ["[[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]"]
related: ["[[TASK-0117-A-Dropped-Sticker-Draws-Through-The-Notes-File]]", "[[ISS-0012-Two-Files-Hold-The-Calls-To-The-Supernote]]", "[[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]]"]
tests: ["[[TST-0019-Composition-Guides-On-Device]]"]
---

# When the Supernote drops the sticker of a composition draw, the guides still reach the page

After this task a composition draw puts its guides on the page also when the Supernote accepts the sticker and then never places it. The sticker is the file that puts all lines on the page as one undo step. Undo is lost for that one draw.

Today such a draw fails without a word. The plugin closes as after any draw, the page has no new guides, and with Replace the old guides are gone too. Only the device log says "The guides may be in the wrong place". The perspective guides got this fix in [[TASK-0117-A-Dropped-Sticker-Draws-Through-The-Notes-File]]; the composition code came in without it.

## The change
1. **A dropped sticker goes through the note's file.** `placeSticker` in `src/composition/supernote.ts` answers `dropped` instead of `lost` in two cases: no selection box came after two sends, or the second send was refused after a first one that brought no box. `drawGuideLines` then takes the route it already has for a refused sticker, `drawThroughFile`.
2. **Replace keeps what the lasso took away.** Old guides deleted with the lasso before the sticker was sent stay deleted, because `drawThroughFile` saves the note before it inserts. The report counts them as removed.
3. **The log says why.** The outcome line says `undo dropped`, and a line before it says that no selection came for the sticker after two sends.
4. **Guides left in the middle of the page stay an error.** This is the case where a selection came and the Supernote refused both to move the guides and to delete them. `MISPLACED_MESSAGE` then says so plainly, as it does for the perspective guides.

The plugin still closes after every draw, as decided for the composition guides (Composition Guides' TASK-0030). No text on the screen changes.

## Definition of Done
- [x] `__tests__/composition/draw.test.ts`: with both stickers dropped, the guides are on the guides' layer in their place, after exactly two sends, one `insertElements` and a `reloadFile`. The user's own layer is open again.
- [x] The same when the second send is refused after a first one that was dropped.
- [x] The same with Replace: the old guides are gone, the note is saved before the insert, and only the new guides are on the layer. The user's strokes and perspective guides stay.
- [x] The case of guides left in the middle of the page still throws, with the plainer sentence.
- [x] The device log names the dropped sticker as the reason.
- [x] README: its line on when undo cannot take a composition drawing away is true for a dropped sticker too.
- [x] The full computer tests and `npx tsc --noEmit` pass, and eslint is clean on the changed files.
- [x] A new build, 1.2.27, is in the tablet's `MyStyle` folder. Copied on 2026-12-22 (versionCode 103, one `.bundle`, the same `pluginID`); md5 `b4e6e2de5dd92ecb5f625ecaebea045b` on both sides.

No tablet box: Edwin cannot make the Supernote drop a sticker on purpose.

## Outcome
Built on 2026-12-22; not yet in a build and not on the tablet. A composition draw whose sticker the Supernote drops now puts its guides on the page through the note's file.

- **A dropped sticker.** `placeSticker` in `src/composition/supernote.ts` answers `dropped` when no selection box came after two sends, or when the second send was refused. `drawGuideLines` then goes through `drawThroughFile`. That saves the note before `insertElements`, so old guides taken away with the lasso stay deleted. The device log says "CGTIME sticker: no selection came for the sticker after two sends", then "CGTIME draw: by way of the file, because: dropped", and the outcome line says `undo dropped`.
- **The type.** `DrawUndo` in `src/composition/plan.ts` is `UndoVerdict` plus `dropped`, and only `DrawReport` uses it. `lassoVerdict` and `ClearReport` keep `UndoVerdict`.
- **Guides in the middle of the page.** `MISPLACED_MESSAGE` now holds the sentence of the perspective guides. The composition screen does not show it, because it closes after every draw; the sentence goes to the device log.
- **README.** The line under "Limits of composition guides" names the dropped sticker.
- **Tests.** `npx jest --testPathIgnorePatterns /node_modules/ /tools/ .claude/worktrees`: 39 suites, 1396 tests passed. `npx tsc --noEmit` and eslint on the three changed code files are clean.

## Notes
- **A known risk, accepted for the perspective guides in TASK-0117:** a sticker might land late, after the plugin stopped waiting for it. The page would then hold the guides twice. Nobody has seen this.
- Set aside: one shared copy of `placeSticker` for both halves. That is [[ISS-0012-Two-Files-Hold-The-Calls-To-The-Supernote]], after 2.0.0.
- Risk scan: no trigger applies. No new call to the Supernote, setting, path or dependency.
- Impact: no `REQ-*` exists. No decision is contradicted.

## Handoff (2026-12-22)
- **Done:** every box is ticked. An implementer agent (Opus 5.6) wrote the code; the main session reviewed the diff and ran the checks again: 1396 of 1396 tests in 39 suites, types and eslint clean. Nothing is committed.
- **Next:** Edwin installs 1.2.29, which replaced 1.2.27 and 1.2.28, in the tablet session ([[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]). The status stays `doing`, because [[TST-0019-Composition-Guides-On-Device]] has no tablet verdict yet.
- **Set aside:** nothing beyond the Notes above.
- **Edwin's words:** "Accept — option 1: Yes, fix it first (Recommended)" (cockpit card 79a469906790).
