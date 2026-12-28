---
type: "[[task]]"
id: TASK-0138
title: "Guides land on the layer that the same draw made, not on Main Layer"
status: done
phase:
owner: user:edwin
created: 2026-12-23
updated: 2026-12-28
source: ["Edwin, 2026-12-23, build 1.2.38 on the tablet: \"The guides were added to the main layer, not the guides layer!\""]
parent: "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0114-A-Draw-Waits-For-The-Page-After-It-Opens-The-Guides-Layer]]", "[[TASK-0124-A-Dropped-Composition-Sticker-Draws-Through-The-Notes-File]]", "[[TASK-0137-The-Whole-Page-Is-Selected-When-There-Are-No-Panels]]"]
tests: ["[[TST-0018-Drawing-Guides-On-Device]]", "[[TST-0019-Composition-Guides-On-Device]]"]
---

# Guides land on the layer that the same draw made, not on Main Layer

On a page without a guides layer, "Draw" makes the layer "Guides" and then puts the guides on it. On 2026-12-23 the layer was made, but the 12 guides landed on Main Layer, among the user's ink. The plugin still said it had drawn on "Guides".

## Cause (from the tablet's log and the note app's own code)
The note app loads the page again after `insertLayer` and again after `modifyLayers`. Each load reads the list of layers from the note's file and, at its end, writes that list back (`loadNoteCurrentPageInfo` calls `setPageLayerinfoandseq`). The plugin sent `modifyLayers` 6 ms after `insertLayer` had answered, so the first load wrote the old list over the new one:

| Time | What happened |
|---|---|
| 17:05:35.317 | `insertLayer` 2 answers. The note app starts its first load. |
| 17:05:35.335 | The first load reads the list: Main Layer is the open layer. |
| 17:05:35.358 | `modifyLayers` writes "Guides is the open layer" to the file and answers success. |
| about 17:05:35.38 | The first load writes its own list back: Main Layer is the open layer again. |
| 17:05:35.540 | The second load reads the file: `mCurrentLayer MAINLAYER`. |
| 17:05:36.953 | The sticker is placed: `setLassoDate: noteLayer MAINLAYER`. A sticker lands on the open layer. |

The time of the write-back is not in the log; it lies between the lines of 35.371 and 35.403. A layer that the page already has goes right, because only one load runs then. supernote-comic-panels saw the same fault on the same day (its TASK-0089); its guess was that `modifyLayers` cannot open a layer the open note does not know yet.

## Change
- **Wait after `insertLayer`.** Both halves wait `LAYER_LOAD_MS` (1 s) after they made a layer, before the next call that writes the layers. A draw on a layer that exists takes no longer than now.
- **Check that the layer is open.** `openLayerForPage` in both halves reads `getLayers` after its wait (about 40 ms). When the wanted layer is not the open one, it logs that and gives false. The callers then do what they already do when the device refuses the layer: the guides go in through the note's file, which names the layer, and the screen says that undo does not work. No sticker is sent and no lasso is made on a wrong layer.
- **The stand-ins for the Supernote behave like the note app.** In the tests a `modifyLayers` sent while the load after `insertLayer` still runs is written over, so the sticker lands on the old layer.

## Handoff (2026-12-23, build 1.2.39 on the tablet)
- **Done:** the cause is proven from the tablet's log and the note app's code (above). The code is changed and reviewed, and all 1590 tests pass. Build 1.2.39 (versionCode 115), md5 `0350bf20e169d5513e4c9426d6d39f75`, has it and is in `MyStyle` since 2026-12-23.
- **Next:** Edwin installs 1.2.39 and draws with each half on a page without the layer "Guides", and the log is read for `setLassoDate: noteLayer`.
- **After the tablet has shown it works:** correct supernote-plugins-common REF-0019, sections 9 and 11 ("`insertLayer` needs no reload when `modifyLayers` follows"), and REF-0002. It also answers the question of supernote-event-probe TASK-0021 and supernote-comic-panels TASK-0089.
- **Set aside:** `reloadFile` between the calls, `insertLayer` with `isCurrentLayer: true`, a second `modifyLayers`, and reading the page back after the sticker (7.7 s on Edwin's page).
- **Edwin's words:** "The guides were added to the main layer, not the guides layer!" Edwin was told how to take the stray guides away with undo, and that a draw in 1.2.38 goes right when the layer "Guides" is already there.
- **Then the focus goes back** to [[TASK-0136-The-Help-Pages-Run-On-The-Tablet]].

## Second change, asked on 2026-12-27
Edwin asked: "Make that change (the first way + the check) in all the other plugins including the drawing guides plugin. And document this in the common plugin project." This takes up `insertLayer` with `isCurrentLayer: true`, which was set aside above. It replaces the wait followed by `modifyLayers` for a layer the draw makes. Both halves do this:

1. Call `insertLayer` with `isCurrentLayer: true` and send no `modifyLayers` to open the new layer.
2. Wait `LAYER_LOAD_MS` (1 s).
3. Read `getLayers` and go on only when the new layer is the open one. When it is not, open it once the way a layer the page has is opened (`modifyLayers`, wait, `getLayers`). When it is still not open, send no sticker and draw through the note's file, as when the Supernote refuses a layer.
4. Every way out after `insertLayer` opens the user's own layer again, also after a refused sticker or an error. A draw cannot be cancelled while it runs, so there is no cancel case.
5. A draw on a layer the page has keeps its calls and its waits.

The evidence is supernote-event-probe TST-0020 and supernote-plugins-common REF-0002.

## Checks
- [x] A test of each half fails without the wait, with the guides on Main Layer, and passes with it. (`__tests__/composition/draw.test.ts`, "puts the guides on \"Guides\", not on the Main Layer"; `__tests__/device-checks/draw.test.tsx`, "the guides are on \"Guides\"". Run on the code before the fix, both failed: the guides were on Main Layer.)
- [x] A test of each half: when the layer does not open, no sticker and no lasso is sent, the guides are on the guides layer through the file, and the report says that undo does not work. (The same two files, "when the layer stays shut" and "when the layer does not open". The report has `undo: 'refused'` in the composition half, and the perspective half logs the sentence that undo will not take the drawing away.)
- [x] A draw on a layer that exists has no extra wait. ("waits once more only when it made the layer" and "a draw on a layer that exists waits once". It does read `getLayers` once more, after it opens the layer.)
- [x] `npm test`, `npx tsc --noEmit` and eslint are clean. (45 suites, 1590 tests passed; tsc clean; eslint 0 errors, 4 `no-bitwise` warnings that were there before.)
- [x] On the tablet ([[TST-0018-Drawing-Guides-On-Device]], steps 11 to 13): on a page without the layer "Guides", a draw of each half puts the guides on "Guides" and the log says `noteLayer` with that layer. Undo is tried by hand, and what each tap takes away is written down. Expected, as the README says for a change of layer: the first tap changes only the open layer and the second takes the guides.

## Outcome

**2026-12-27, the perspective half works on the tablet (1.2.42, versionCode 118, A5 X2).** A draw of 57 guides made the layer "Guides", and all of them landed on it (`setLassoDate: noteLayer LAYER1`). `getLayers` showed the layer open at the first look, and Main Layer was the open one afterwards. The first undo tap changed only the open layer, and redo changed it back; the second undo tap was not tried here. Edwin, 2026-12-27: "drawing guides is okay, tone fill works, figure guides works as well."

**2026-12-27, the composition half works on the tablet too (1.2.42).** Edwin: "Done the composition guides as well." A draw of 12 lines made the layer "Guides" and all of them landed on it (`setLassoDate: noteLayer LAYER1`), in 4.0 s, with Main Layer the open one afterwards. The first undo tap changed only the open layer, the second took the lines, and redo brought them back. The empty layer stayed. (Until 2026-12-28 the task waited for all of [[TST-0018-Drawing-Guides-On-Device]]; its result is now `partial` in the ledger.)

**2026-12-27, later the same day.** On a layer the page already has, a failed `getLayers` after `modifyLayers` used to leave the user on "Guides", in both halves and in Clear. Now every way out after a sent `modifyLayers` opens the user's layer again, the "left on the guides layer" sentence shows only when the layers do not list the user's layer as open, and `npm test` passes 1626 of 1626 with `npx tsc --noEmit` clean.

**2026-12-27, second change (written before the build 1.2.42 above).** Both halves now make the layer "Guides" as the open one, wait 1 s and check it before they place the sticker. If it is not open, they open it once the old way, and if that fails they draw through the note's file. The user's own layer is opened again after a refused sticker or an error too. The stand-ins now behave like the note app: `isCurrentLayer: true` opens the layer, and a `modifyLayers` within 135 ms of `insertLayer` is lost. With the new tests on the code from before the change, 12 of 193 tests in the two draw files failed. After it, `npm test` passes 1620 of 1620, `npx tsc --noEmit` is clean, and eslint on `src`, `__tests__` and `test-support` has 0 errors and 4 `no-bitwise` warnings that were there before. The paragraphs below describe the first change.

A draw that makes the layer "Guides" now waits 1 second before it opens that layer, so the guides land on it. Both halves then read the layers to see that it is open. Not yet seen on the tablet.

The bar counts the extra second: the composition half adds it to "Preparing the lines", and the perspective half to "Saving the note".

No other place in `src` calls `modifyLayers` straight after `insertLayer` or after another `modifyLayers`. The two `insertLayer` calls now have the wait. Every change of layer goes through `openLayer`, which is used by `openLayerForPage` (waits) and at the end of a draw or Clear to open the user's layer again, after the wait that followed the earlier change and with no change of layer after it.

One case is left as the note describes it: when the layer opens but `getLayers` then gives no list, the plugin does not know that the layer is open. It draws through the file, does not open the user's layer again, and the user can be left on "Guides" without being told.

### Handoff update (2026-12-24)
- **New build:** 1.2.41 (versionCode 117), `DrawingGuides.snplg`, md5 `b9bed474d81f21abde28f69d7137f21c`, is in `MyStyle` since 2026-12-24. Beside the fix of 1.2.39 it has the corrected sentence about undo, a "Draw Fan" that removes only perspective guides ([[TASK-0141-Draw-Fan-Takes-Away-Only-Perspective-Guides]]) and no pages opening during a draw. Edwin has not drawn with 1.2.39, so 1.2.41 takes its place.
- **Next:** as above, with 1.2.41, as part of the short tablet session for the four features that stay open (FEAT-0008, FEAT-0015, FEAT-0019, FEAT-0022).

### Answer from the probe project (2026-12-27)
**Answered by the probe project (2026-12-27, supernote-event-probe TST-0020, A5 X2, 0.0.36).** The cause is confirmed: the note app writes its old list of layers back 100 to 135 ms after `insertLayer` has answered, and a `modifyLayers` sent before that can be lost although it answers success. Two ways put the sticker on the new layer: (1) `insertLayer` with `isCurrentLayer: true` and no `modifyLayers` (2 of 2 pages, sticker 1.1 s after `insertLayer`); (2) a wait of 250 ms or more before `modifyLayers` (8 of 8 pages, also with 500 strokes on the page). Read `getLayers` before the sticker either way. Undo takes two taps after way 2: the first takes the drawing, the second opens the former layer again, and the new layer stays. The probe put in one line per page, not a whole drawing. The full facts are in supernote-plugins-common REF-0002. The wait of 1 s in this fix is way 2, so it is long enough; the plugin itself has still to be seen on the tablet.

### Handoff update (2026-12-24, evening)
- **Done:** FEAT-0010, FEAT-0012, FEAT-0020 and FEAT-0021 are `done` after two review rounds. FEAT-0009, FEAT-0013 and FEAT-0017 are finished too; in round two one sentence in each note was still too wide, it is corrected, and Edwin decides whether that closes the review.
- **Next, by Edwin, about 5 minutes with build 1.2.41 and the USB cable in.** The agent reads the log and takes the screenshots.
  1. On a page without the layer "Guides": lasso a cross, tap "Perspective guides", wait a moment (picture for the README), set "Lines" to "Curved" and "Line width" to 1.0, tap "Draw". Tap undo until the guides are gone, then redo.
  2. On another page without that layer: "Composition guides", tap "?" and read, pick a guide, tap "Draw". Hide the layer "Guides".
  3. Toolbar "Perspective", tap "?" and read, go back, tap "Draw Fan".
  4. In a real-time recognition note: lasso two crosses, "Perspective guides", "Draw". Look whether the recognised text changed. Tap undo once.
- **What it closes:** step 1 and 2 this task and FEAT-0019, step 1 and 3 FEAT-0015, step 2 and 3 FEAT-0022, step 4 FEAT-0008.
- **Not committed:** everything since `0cace72`.

### Handoff update (2026-12-28)
- **1.2.42 (versionCode 118), md5 `cf5813872eb13f7c8129c04de5894fbe`, takes the place of 1.2.41** and is in `MyStyle` since 2026-12-27. The step list above holds for it.
- **Seen on 2026-12-27 already:** both halves draw on the layer they made, and undo and redo work after a composition draw. So of the list above, steps 1 and 2 are needed only for what "Outcome" does not name.
- **Closed on 2026-12-28 with Edwin's approval:** FEAT-0009, FEAT-0013 and FEAT-0017.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:edwin)
> 2 questions
> → Accept:
> 1. May I close FEAT-0009 (panel edges from several layers), FEAT-0013 (fixes from the 1.2.0 test) and FEAT-0017 ("More below" bar)? The code passed both review rounds. In each note one sentence still promised too much; I corrected it the way the reviewer asked, but no reviewer has read the new sentence. → Yes, close them (Recommended): The three go to done, with your approval recorded. Nothing in the plugin changes.
> 2. May I commit everything since build 1.2.30 on main, without a push? → Yes, on main, no push (Recommended): Code, tests and notes up to build 1.2.41, as a few commits by feature. The folder .claude/worktrees stays out and nothing goes to GitHub. The notes in supernote-plugins-common stay uncommitted.
