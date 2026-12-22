---
type: "[[task]]"
id: TASK-0117
title: "A sticker the Supernote drops is drawn through the note's file, and the two rare draw errors say what the Supernote refused"
status: doing
phase:
owner: user:edwin
created: 2026-12-20
updated: "2026-12-22"
source: ["Edwin, 2026-12-20, on cockpit card 566c0ca88434: \"N of M lines and The guides being in the wrong place. I think are crazy errors that we should not even consider. Review and suggest options.\"", "Edwin, 2026-12-20, in the terminal while cockpit card 566c0ca88434 was open: \"I will also go with option b\""]
parent: "[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]"
effort: "S"
due: ""
depends: ["[[TASK-0114-A-Draw-Waits-For-The-Page-After-It-Opens-The-Guides-Layer]]"]
blocks: ["[[TASK-0096-Run-The-Fixes-On-The-Tablet]]"]
related: ["[[TASK-0116-Draw-Stays-Off-Until-The-Guides-Are-Known-To-Fit]]", "[[TASK-0107-Guides-Go-On-The-Page-As-One-Sticker]]", "[[TASK-0108-Replace-Takes-Old-Guides-Away-With-The-Lasso]]", "[[TASK-0104-A-Recognition-Note-Draws-Guides-As-A-PDF-Does]]", "[[RISK-0003-New-SDK-Calls]]"]
tests: ["[[TST-0013-Draws-Against-An-In-Memory-Note]]", "[[TST-0017-Undo-A-Drawing-On-Device]]"]
---

# A sticker the Supernote drops is drawn through the note's file, and the two rare draw errors say what the Supernote refused

When the Supernote drops the guides' sticker twice, the draw now puts the guides on the page through the note's file instead of stopping with "The guides may be in the wrong place". The two error sentences that remain say plainly that the Supernote refused a step. Edwin chose this, option B, on 2026-12-20.

> [!quote] As reported (Edwin, 2026-12-20, cockpit card 566c0ca88434)
> N of M lines and The guides being in the wrong place. I think are crazy errors that we should not even consider. Review and suggest options.

> [!quote] The decision (Edwin, 2026-12-20, in the terminal while card 566c0ca88434 was open)
> I will also go with option b

Option B as it was put to Edwin: "Reword both as device failures; when no selection comes after the second send, draw through the note's file so the guides arrive and the screen closes, with undo lost for that draw."

## What the two messages mean today
Both were checked in `src/plan.ts` and `src/supernote.ts` on 2026-12-20.

- **"N of M lines were not drawn."** `drawFailure` in `src/plan.ts` writes it, followed by the SDK's own error text. N is always M. Every route puts all the lines in with one call: `insertElements` in a note, `insertPageElements` in a PDF or a recognition note. So the sentence shows only when the Supernote refused that one call, and then nothing was drawn.
- **"The guides may be in the wrong place. Close this screen, tap undo to take them away, and draw again."** This is `MISPLACED_MESSAGE`. `drawSegments` throws it when `placeSticker` answers `lost`. That happens in three ways:
  1. `insertSticker` answered success twice and no selection box came either time (the second send is from TASK-0114). On 2026-12-20 the tablet's log showed that a sticker with no selection had been dropped by the note app, so nothing was on the page.
  2. The first `insertSticker` answered success with no selection, and the second send was refused. Nothing is known to be on the page here either.
  3. A selection came, `resizeLassoRect` was refused, and `deleteLassoElements` was refused too. The guides are on the page, in the middle of it, where the Supernote put the sticker.

## The change
1. **A dropped sticker goes the old way.** In ways 1 and 2 above, `placeSticker` no longer answers `lost`. `drawSegments` treats the answer like a refused sticker step: the draw goes through the note's file with `insertElements` and `reloadFile`, exactly as it does today when `insertSticker` is refused outright. In a recognition note the old way is `insertPageElements`, as today after a refused sticker there. A separate answer from `placeSticker` (for example `dropped`) lets the device log say why: a `PGLOG` line such as "draw: by way of the file, because no selection came for the sticker after two sends".
2. **Replace keeps its save.** When "Old guides: Replace" took the old guides away with the lasso before the sticker was sent, the note is saved before the insert in the file, so the file holds the deletion (TASK-0108's outcome). Today that save happens because `lassoed` is true in the `finally` block of `drawSegments`. The new answer must reach that same branch, so the save still happens. A test covers it.
3. **The screen after a recovered draw stays as it is today.** The draw ends like today's refused-sticker draw: the screen stays open with "The Supernote's undo will not take this drawing away. Close this screen to see the lines." (`UNDO_LOST_MESSAGE`). Whether the screen should close by itself instead is the second question of cockpit card 566c0ca88434 (close whenever the guides reached the page). This task does not decide it, and does not change `closesAfterDraw`, `afterDrawMessage`'s rules or `finishDraw`.
4. **The guides in the middle of the page stay an error.** Way 3 keeps throwing, so the screen stays open, with a new sentence that names the device failure (below).
5. **The refused insert says what happened.** `drawFailure` returns a plain sentence and no longer shows a count or the SDK's text. The SDK's text goes to the device log as a `PGERR` line, as the other refused calls do (for example `insertLayer` in `drawSegments`). When Replace had already taken old guides away in the same draw (the report's `removed` is above 0), the sentence says so.

## The new sentences
These follow the other refused-call errors, such as `Could not make the layer "Guides". Nothing was drawn.`. Edwin can change the wording at review.

- A refused insert: "The Supernote refused the guides, so nothing was drawn."
- A refused insert after Replace took old guides away: "The Supernote refused the guides, so nothing was drawn. The old guides were already taken away."
- Way 3, in place of `MISPLACED_MESSAGE`: "The Supernote did not let the guides be moved into place, so they are in the middle of the page. Close this screen and tap undo to take them away."

## Definition of Done
- [x] `__tests__/device-checks/draw.test.tsx`: with the stand-in SDK dropping both stickers (`setLayerLoadMs` long enough, as in the TASK-0114 test "a load of 60 s drops both"), a draw in a standard note ends with the guides in the note's file through `insertElements`, one `reloadFile`, the `UNDO_LOST_MESSAGE` sentence on the screen and no `MISPLACED_MESSAGE`. The calls hold exactly two `insertSticker` sends.
- [x] The same with the second `insertSticker` refused after a first one that was dropped.
- [x] The same with "Old guides: Replace" and tagged old guides: the lasso takes them away, `saveCurrentNote` runs before `insertElements`, and the note holds the new guides and none of the old.
- [x] The same in a recognition note: the guides go in with `insertPageElements`, and the screen shows `RECOGNITION_UNDO_WARNING`.
- [x] Way 3 (a selection, `resizeLassoRect` refused, `deleteLassoElements` refused) shows the new middle-of-the-page sentence with the screen open.
- [x] `__tests__/plan.test.ts`: `drawFailure` gives the two new refused-insert sentences, with and without old guides removed; the old "N of M" tests are rewritten. The fan test "TST-0005.30 (step 64): a failed fan draw stays open and says what failed" looks for the new sentence.
- [x] The device log names the route: one `PGLOG` line says the sticker was dropped twice and the draw went through the file, and a refused insert writes a `PGERR` line with the SDK's text.
- [x] README: the paragraph on undo (line 21, "If the Supernote refuses a step of the sticker, the plugin draws the old way …") also covers a sticker the Supernote drops.
- [x] `npm test`, `npx tsc --noEmit` and eslint on the changed files pass.

No tablet box: Edwin cannot make the Supernote drop a sticker on purpose, so the computer tests with the stand-in SDK are the evidence. A recovered draw seen by chance in the 2.0.0 tablet session is recorded in [[TASK-0110-Run-Undo-Of-A-Drawing-On-Device]].

## Acceptance checks reopened
- None of the acceptance check notes quotes either old sentence. Searched `docs/tests/` and every `plan/tests/` for "were not drawn" and "wrong place".
- [[TST-0005-Redesigned-Guides-Screen-On-Device]] row 30 and [[TST-0013-Draws-Against-An-In-Memory-Note]]: the fan test that expects "N of M lines were not drawn." changes its expected sentence; its name stays.
- [[TST-0017-Undo-A-Drawing-On-Device]]: no step changes. Its "Expect" for step 10 already says the draw works the old way when undo cannot work.

## Where the old sentences are quoted
- Code and tests: `src/plan.ts` (`drawFailure`, `MISPLACED_MESSAGE`), `src/supernote.ts` (two `throw new Error(MISPLACED_MESSAGE)`), `__tests__/plan.test.ts` (the `drawFailure` tests and one `afterDrawMessage` test), `__tests__/device-checks/draw.test.tsx` (the "wrong place" checks, including the TASK-0114 test "a sticker dropped twice ends with the "may be in the wrong place" message", and the fan test above).
- README: no line quotes either sentence. Line 21 describes the refused-sticker fallback and is extended (see the Definition of Done).
- Finished notes quote them as history and stay as they are: TASK-0033, TASK-0094, TASK-0104, TASK-0107, TASK-0114 and TASK-0115's decision record.

## Risks that are not known
- **The guides twice.** A sticker might land late, after the plugin gave up waiting for its selection. The page could then hold the sticker's guides and the guides from the file. The log of 2026-12-20 showed a dropped sticker placing nothing, but it did not show how long the note app can take.
- **Does `reloadFile` throw a late sticker away?** If the sticker landed but the note was not saved, the reload after the file insert may discard it. Nobody has tried this. If it does, the guides-twice risk mostly goes away for a draw without Replace. With Replace, the note is saved before the insert, so a late sticker could be saved into the file too.
- Neither can be forced on the tablet. The stand-in SDK (`test-support/sdk.ts`) can drop a sticker (`setLayerLoadMs`, `droppedStickers`) but cannot place one late. If Edwin ever sees guides twice after a draw, the device log's `PGLOG` line from step 1 of "The change" says this route ran.

## Notes
- Order: after [[TASK-0116-Draw-Stays-Off-Until-The-Guides-Are-Known-To-Fit]] in the 2.0.0 build order, because both change the tests of `App.tsx` (the draw and screen tests). It depends on [[TASK-0114-A-Draw-Waits-For-The-Page-After-It-Opens-The-Guides-Layer]], which added the second send.
- Assumption: way 2 (the second send refused) is treated like way 1. Option B says "when no selection comes after the second send", and none came.
- Assumption: in a recognition note the "old way" is `insertPageElements`, the route that note already takes after a refused sticker.
- Risk scan: no trigger applies. No new SDK call (`insertElements`, `insertPageElements` and `reloadFile` are already used and listed in [[RISK-0003-New-SDK-Calls]]), no new setting, path, dependency or longer step. The two unknowns above are recorded here, not as a new `RISK-*`, until a tablet shows one of them.
- Impact analysis: checked [[FEAT-0015-Undo-A-Drawing-With-One-Tap]] (its acceptance already allows "a failed sticker call" to lose undo, with the screen saying so), [[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]] (TASK-0094's fan close and TASK-0116's "leave the after-draw closing alone"), and [[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]] (TASK-0104 throws `MISPLACED_MESSAGE` in a recognition note). The project has no `REQ-*` notes. No contradiction, with one open point: the screen staying open after a recovered draw differs from option B's words "the screen closes", and that waits on the second question of card 566c0ca88434.

## Added 2026-12-20: the screen closes whenever the guides reached the page
Edwin answered the second question of cockpit card 566c0ca88434 (recorded in [[TASK-0115-Lasso-Menu-Item-Says-Perspective-Guides]], "Decision record"): "Yes, drop the sentences: Close in all five cases; the sentences are no longer shown anywhere, only written to the device log". This replaces every line above that says the screen stays open after a recovered draw.

After a draw that put every guide on the page, the screen closes by itself, as a clean draw does today (the full bar for 0.7 s, then `closeScreen`). This holds in these five cases, which keep the screen open today (`closesAfterDraw` and `afterDrawMessage` in `src/plan.ts`, `finishDraw` in `App.tsx`):
1. "Old guides: Keep" (`kept`).
2. The old guides went through the note's file, or the guides themselves did, so undo is lost (`undoLost`, `UNDO_LOST_MESSAGE`). A draw recovered by this task is one of these.
3. The old guides in the panel could not be removed ("Could not remove the old guides in this panel.").
4. The user's own layer could not be opened again (`LEFT_ON_LAYER_MESSAGE`).
5. The template or the page's strokes could not be read, so the guides cover the page or the panel comes from the template alone ("Could not read…").

Each sentence is written to the device log as one `PGLOG` line when the screen closes, and is shown nowhere.

The screen still stays open when nothing was drawn, when the guides are in the middle of the page, and in one more case: "Could not reload the note; close and reopen it to see the lines." There the guides are in the note's file but the page does not show them, so the user must act. Reading chosen: Edwin's five cases did not include it.

Added to the Definition of Done:
- [x] `__tests__/plan.test.ts`: `closesAfterDraw` is true for each of the five cases and false for a failed insert, the guides in the middle of the page, and a failed reload.
- [x] `__tests__/device-checks/draw.test.tsx` and `screen.test.tsx`: each of the five cases closes the screen and writes its sentence to the device log; tests that expect the screen to stay open with "Kept N old guides", the undo sentence, or a "Could not" sentence are rewritten.
- [x] README: the lines that say the screen stays open after Keep, and after a draw that undo will not take away, say that the screen closes.
- [x] The acceptance check notes whose Expect lines say the screen stays open in these cases are changed (search `docs/tests/acceptance` for "stays open", "Kept", "undo will not").

## Outcome
Built on 2026-12-20; not yet seen on the tablet. A draw whose sticker the Supernote drops now puts its guides on the page through the note's file, and the screen closes by itself whenever the guides reached the page. The two rare errors now say what the Supernote refused.

- **A dropped sticker.** `placeSticker` in `src/supernote.ts` answers `dropped` when no selection came after two sends, or when the second send was refused. `drawSegments` then goes the old way: `insertElements` and one `reloadFile` in a note, `insertPageElements` in a recognition note. The device log says "PGLOG draw: by way of the file, because no selection came for the sticker after two sends" (in a recognition note: "PGLOG draw: recognition note, by way of insertPageElements, because no selection came for the sticker after two sends"). A dropped sticker counts as a refused one in the `finally` block, so the note is saved before the file insert only when Replace took old guides away with the lasso.
- **The screen closes.** `closesAfterDraw` in `src/plan.ts` is now true whenever every guide went in, unless the note could not be reloaded (`RELOAD_FAILED_NOTE`). `finishDraw` in `App.tsx` writes one device log line when the screen closes after one of the five cases, made by the new `afterDrawLog`: "PGLOG after draw: " and the sentence the screen used to show. For the fifth case, the guides screen passes the page read's sentences (`readProblems`) to `finishDraw`. A clean draw writes no such line.
- **The sentences.** A refused insert shows "The Supernote refused the guides, so nothing was drawn." (`INSERT_REFUSED_MESSAGE`), with " The old guides were already taken away." when Replace had removed some. The SDK's text goes to the log as `PGERR insertElements failed: …` or `PGERR insertPageElements failed: …`. Guides left in the middle of the page show "The Supernote did not let the guides be moved into place, so they are in the middle of the page. Close this screen and tap undo to take them away." (`MISPLACED_MESSAGE`). After a Keep draw that stays open, the "Done. Kept …" sentence no longer ends with "Close this screen to see the lines."
- **Readings.** The Definition of Done's "the `UNDO_LOST_MESSAGE` sentence on the screen" and "the screen shows `RECOGNITION_UNDO_WARNING`" were read through the section of 2026-12-20: the screen closes, and the device log line holds the sentence. "Each sentence is written as one `PGLOG` line" was read as one line per draw that holds all its sentences.
- **A second draw from an open screen.** TASK-0116's re-listing of the page is still reached: the screen stays open after a failed reload, a refused insert or a thrown error, and a second draw can follow. Its test now keeps the screen open with a refused sticker and a refused reload, instead of with Keep.
- **The stand-in SDK.** `test-support/sdk.ts` gained `dropStickers(times)` (a sticker is dropped without a change of layer, for the recognition-note test) and an `after` count on `fail` (the first calls still work, so the second `insertSticker` can be refused).
- **Docs.** README lines 19, 21, 53, 65 and 81. [[TST-0005-Redesigned-Guides-Screen-On-Device]] step 15 and 16 and its row 15, [[TST-0016-Guides-In-A-Recognition-Note-On-Device]] steps 3 and 6, and [[TST-0017-Undo-A-Drawing-On-Device]] step 10.
- **Tests.** `npx jest --testPathIgnorePatterns /node_modules/ /tools/ /.claude/`: 21 suites, 852 tests passed. `npx tsc --noEmit` and eslint on the changed code files are clean.

## Handoff (2026-12-20)
- **Done:** every box is ticked. Built as 1.2.25 with `npm run build:plugin`. `npx jest --testPathIgnorePatterns /node_modules/ /tools/ /.claude/` passes 852 of 852 in 21 suites and `npx tsc --noEmit` is clean. The code was written by implementer agents on Opus 5.5. The change note is [[CHG-20261220-A-Dropped-Sticker-Draws-Through-The-Notes-File]]. Nothing is committed; the working tree also holds TASK-0112 to TASK-0116.
- **Next:** 1.2.25 is not on the tablet, because adb found no device at 12:59 and the tablet holds 1.2.24. Edwin copies it with `npm run install:device` once the tablet is connected, then draws. The status stays `doing`: [[TST-0017-Undo-A-Drawing-On-Device]] is a draft acceptance check with no tablet verdict, and the validator refuses `done` for a task whose linked test has none. A chance sighting of a recovered draw goes in [[TASK-0110-Run-Undo-Of-A-Drawing-On-Device]].
- **Set aside:** a tablet box for the dropped sticker, because Edwin cannot make the Supernote drop one on purpose. A screen that stays open after a recovered draw (the first reading of option B), replaced by Edwin's answer below. Showing the old sentences on screen: they go only to the device log.
- **Edwin's words:** "I will also go with option b", and "Yes, drop the sentences: Close in all five cases; the sentences are no longer shown anywhere, only written to the device log".

### Handoff update (2026-12-20, 14:45)
- **Done:** 1.2.25 was copied to the tablet's `MyStyle` folder with `npm run install:device`; the md5 on the tablet matches the build (`cedc36a174cc480e59c3347405d98e82`). Edwin asked for it: "The tablet is connected again, copy 1.2.25 to it".
- **Next:** Edwin installs 1.2.25 on the Supernote and draws. The task stays `doing` until TST-0017 has a tablet verdict.
- **Set aside:** nothing new.

### Handoff update (2026-12-22)
- **Done:** nothing changed for this task. In this session the five subagents were moved to the 5.6 models: `planner`, `implementer` and `independent-reviewer` to `claude-opus-5-6`, `closer` and `scout` to `claude-sonnet-5-6`. The change is in the template as project-os `e330551` (project-os-dev TASK-0238, green CI), and this repo is synced from it: `.project-os-sync` names `e330551`, three template files changed (`tools/scripts/generate-adapters.py`, `tools/scripts/test-handover.sh`, `tools/adapters/claude-code/ADAPTER.md`), and `.claude/agents/` and `.claude/project-os-routing.json` are regenerated. `test-handover.sh` passes here with 98 assertions. The sync is not committed in this repo.
- **Next:** unchanged for this task. Edwin installs 1.2.25 on the Supernote and draws, and the task stays `doing` until TST-0017 has a tablet verdict. The worktree `.claude/worktrees/feat-0009-shared-rule-confirmed` still holds the 5.5 pins until its branch takes this sync.
- **Set aside:** changing `~/.claude/settings.json`, because Claude Code's `opus` alias already resolves to `claude-opus-5-6`.
- **Edwin's words:** "Make sure to update the settings to use opus 5.6 from now on for opus tasks.", then, answering cockpit card e4ab7a14cd65, "Yes, change the template and also update sonnet", then "Do 1, 2 and 3 now." (commit and push the template, write the change note, sync the repos).

### Handoff update (2026-12-22, the plugin is now Drawing Guides)
- **Done:** build 1.2.26, `DrawingGuides.snplg`, is in the tablet's `MyStyle` folder. It holds this task's work.
- **Next:** Edwin installs 1.2.27, which replaced 1.2.26 the same day, in the one tablet session ([[TASK-0096-Run-The-Fixes-On-The-Tablet]], [[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]). 1.2.25 does not need to be installed or tried first. The task stays `doing` until TST-0017 has a tablet verdict.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-22 (user:edwin)
> The project-os template still pins Opus 5.5, so your other repos keep running Opus tasks on 5.5. Should the pin change in project-os-dev too?
> → Accept — option 1: Yes, change the template: I make the same change in project-os-dev under its own task, without committing until you say so. Other repos get it at their next template sync.
