---
type: "[[task]]"
id: TASK-0114
title: "A draw waits for the page to load after it opens the guides' layer, so the guides are not dropped"
status: done
phase:
owner: user:edwin
created: 2026-12-20
updated: 2026-12-28
source: ["Edwin, 2026-12-20: \"the perspective guides no longer draw on the supernote\""]
parent: "[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]"
effort: "S"
due: ""
depends: ["[[TASK-0107-Guides-Go-On-The-Page-As-One-Sticker]]", "[[TASK-0108-Replace-Takes-Old-Guides-Away-With-The-Lasso]]"]
blocks: []
related: ["[[RISK-0003-New-SDK-Calls]]", "[[TASK-0110-Run-Undo-Of-A-Drawing-On-Device]]"]
tests: ["[[TST-0013-Draws-Against-An-In-Memory-Note]]", "[[TST-0017-Undo-A-Drawing-On-Device]]"]
---

# A draw waits for the page to load after it opens the guides' layer, so the guides are not dropped

In 1.2.22 a draw in a note puts no guides on the page when the user's open layer is not the "Guides" layer, which is nearly always. All five draws on the tablet on 2026-12-20 (09:02 to 09:21, Sketchbook.note) failed this way.

## The cause
The tablet's log (`/sdcard/Logs/26-12-20/04-40-55/log_android.txt`) shows the same order in every draw:
1. `modifyLayers` opens layer 1 ("Guides") and answers after 44 to 81 ms. The note app then loads the note again (`NotePresenter: loadNoteData start`), which ends 0.5 to 0.7 s later (`LoadPageAsyncTask finish true isLoadNoteDateFinish true`).
2. `insertSticker` is sent about 50 ms after `modifyLayers` answered. It answers `{success: true, result: true}` in 7 to 12 ms.
3. About 100 ms later the note app logs `getStickerToLayer isLoadNoteDateFinish false` and places nothing.
4. `getLassoRect` gives an error ten times over 2.2 s (`PGTIME draw: wait for the selection 2235 ms`), so `placeSticker` answers `lost` and the draw ends with `MISPLACED_MESSAGE`.

This is the fact recorded in `../supernote-plugins-common/docs/reference/REF-0004-Notes-Lasso-And-SDK-Behaviour.md`, "A sticker sent right after the open layer is changed is dropped". supernote-composition-guides fixed it in its TASK-0026 (`src/supernote.ts`: `LAYER_LOAD_MS`, `openLayerForPage`, `STICKER_TRIES`).

## The fix
Copy and adapt the fix from `../supernote-composition-guides/src/supernote.ts`, in `src/supernote.ts` here:
1. **Wait after the layer is opened.** A new `openLayerForPage` opens the layer and then waits `LAYER_LOAD_MS` (1000 ms; the reload took 0.5 to 0.7 s here). It is used wherever a change of layer is followed by a step on the page: before `placeSticker` in `drawSegments`, and before `lassoElements` in `lassoOldGuides` (REF-0004 has not tested whether a lasso is dropped in the same window). Going back to the user's own layer at the end keeps the plain `openLayer`, with no wait.
2. **Send the sticker a second time when no selection comes.** `placeSticker` sends `insertSticker` up to `STICKER_TRIES` (2) times. A refusal of the first send is `refused`; a refusal of the second is `lost`, because the device accepted the first.
3. **Log lines.** A `PGLOG` line names the wait after the layer is opened, and a `PGLOG` line says when the sticker is sent again.
4. **Time.** The progress bar's placing step and the keep-awake estimate (`PLACE_SECONDS`, `fanDrawSeconds` in `src/plan.ts`) count the 1 s wait.

The waits are skipped under jest, as the other waits are (`wait` in `src/supernote.ts`).

## Definition of Done
- [x] `__tests__/device-checks/draw.test.tsx`: with the user on another layer, the stand-in SDK drops a sticker that arrives before the wait after `modifyLayers` has passed, and the draw still places the guides. A sticker dropped once is sent again and placed. A sticker dropped twice ends with `MISPLACED_MESSAGE` and one `insertSticker, again` in the calls.
- [x] The stand-in SDK (`test-support/sdk.ts`) can drop a sticker the way the tablet does: `insertSticker` answers success, and no selection follows.
- [x] `__tests__/plan.test.ts` covers the new step lengths.
- [x] `npm test`, `npx tsc --noEmit` and eslint on the changed files pass.
- [x] Built with `npm run build:plugin` and copied to the tablet; a draw from another layer than "Guides" puts the guides on the page (Edwin, on the tablet). Evidence: on 2026-12-27, build 1.2.42, a draw of each half from Main Layer put all its guides on "Guides" ([[TASK-0138-Guides-Land-On-A-Layer-Made-In-The-Same-Draw]], "Outcome"). The fan screen was not tried.

## Acceptance checks reopened
- [[TST-0017-Undo-A-Drawing-On-Device]]: the draw from another layer than the guides' layer, on the main screen and on the fan screen.

## Notes
- The computer tests passed with this defect, because the stand-in SDK placed every sticker at once. The second Definition of Done item closes that gap.
- A draw with the "Guides" layer already open sends no `modifyLayers` and was not affected.
- A recognition note has no layers, so its sticker follows no `modifyLayers`.

## Outcome
A draw from a layer other than "Guides" now opens the guides' layer, waits 1 s for the note to load, and only then sends the sticker. If no selection comes for the sticker, it is sent once more. The tablet check is still open.

- `src/supernote.ts`: `openLayerForPage` opens the layer, writes `PGLOG layer: opened <id>, waiting 1000 ms for the note to load` and waits `LAYER_LOAD_MS` (1000). The sticker step in `drawSegments` and the lasso in `lassoOldGuides` use it. Going back to the user's layer still uses `openLayer`, with no wait.
- `placeSticker` sends the sticker up to `STICKER_TRIES` (2) times. Before the second send it writes `PGLOG sticker: no selection box after 10 asks, so the sticker is sent again`, and the second send is timed as `PGTIME draw: insertSticker, again`. A refusal of the first send is `refused`; a refusal of the second is `lost`.
- The "Drawing N guides" label now shows before the guides' layer is opened, so the 1 s wait falls inside the placing step of the progress bar.
- `src/plan.ts`: `LAYER_LOAD_SECONDS` is 1, and `PLACE_SECONDS` is 1.5 (the wait plus 0.5 s for the sticker). The `draw` step of `DRAW_STAGES` and `fanDrawSeconds` follow it. `__tests__/plan.test.ts` and `__tests__/progress.test.ts` check the new lengths.
- The stand-in SDK drops a sticker the way the tablet does. It keeps a clock that moves only when the plugin waits: under jest, `wait` in `src/supernote.ts` does not wait but calls a function the stand-in puts on `globalThis` (`__perspectiveGuidesWaited`), which moves the clock on. When `modifyLayers` changes the open layer, the note loads for 700 ms of that clock (`setLayerLoadMs` changes it). An `insertSticker` sent in that time answers success, places nothing and leaves no selection.
- Seven new tests in `__tests__/device-checks/draw.test.tsx` (describe "TASK-0114"): the stand-in drops a sticker and places it once the load is over; a draw from the Main Layer waits right after `modifyLayers` and sends one sticker; a load of 1.5 s drops the first sticker and the second is placed; a load of 60 s drops both and the screen shows `MISPLACED_MESSAGE` with one `insertSticker, again` in the log; no wait when the guides' layer is already open; Replace waits before `lassoElements`.
- With the wait taken out of `openLayerForPage` and one send only, 40 of the 161 draw tests fail, so the stand-in now catches this defect.
- `npm test`: 38 suites and 1596 tests, all pass. That count includes the copies of the tests under `.claude/worktrees/`; this repository's own tests alone are 20 suites and 815 tests, all passing. `npx tsc --noEmit` and eslint on the six changed files pass.

## Handoff (2026-12-20)
- **Done:** the cause is proven from the tablet's log (see "The cause"). The fix is built as 1.2.23 and copied to `MyStyle` on the tablet (the md5 on the tablet matches the build). The code was written by an implementer agent on Opus 5.5. `npx jest` without `.claude/worktrees` passes 815 of 815; `npx tsc --noEmit` and `validate-docs.sh` are clean. The change note is [[CHG-20261220-A-Draw-Waits-For-The-Page-After-It-Opens-The-Guides-Layer]]. Nothing is committed; the working tree also holds the uncommitted work of TASK-0112 and TASK-0113.
- **Next:** Edwin installs 1.2.23 and draws once with Main Layer open. The device log should show `PGLOG layer: opened 1, waiting 1000 ms for the note to load`, then `PGTIME draw: wait for the selection` well under 2 s, `resizeLassoRect` and `setLassoBoxState`. Then tick the last box and set the task to `done`, if [[TST-0017-Undo-A-Drawing-On-Device]] allows it. If the first sticker is still dropped (`insertSticker, again` in the log), raise `LAYER_LOAD_SECONDS` in `src/plan.ts`.
- **Set aside:** waiting for a signal that the note has loaded, instead of a fixed 1 s. The SDK gives the plugin no such signal; the note app only logs it.
- **Edwin's words:** "the perspective guides no longer draw on the supernote. Questions to review: do we need to change the name now we also have composition guides? Do we need a preview and if we do what does this look like?" The two questions wait on cockpit card 1f3556911945, with these recommendations: keep the name "Perspective Guides" and rename the lasso item "Draw guides" to "Perspective guides"; build a preview after 1.3.0, as the panel cut from the page picture with the guides over it, fixed at the top of the guides screen.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-20 (user:edwin)
> 2 questions
> → Accept:
> 1. Should the plugin be renamed now that Composition Guides exists? → Keep name, rename lasso item: Stay "Perspective Guides"; the lasso menu item "Draw guides" becomes "Perspective guides" (recommended).
> 2. Should the guides screen get a preview of the guides before Draw? → Yes, after 1.3.0: Panel cut from the page picture with the guides over it, fixed at the top of the guides screen; filed as a feature for the next release (recommended).
