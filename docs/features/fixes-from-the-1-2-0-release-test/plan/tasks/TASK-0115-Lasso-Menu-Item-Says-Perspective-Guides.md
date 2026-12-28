---
type: "[[task]]"
id: TASK-0115
title: "The lasso menu item says \"Perspective guides\" instead of \"Draw guides\", so it is clear which plugin's guides it draws"
status: done
phase:
owner: unassigned
created: 2026-12-20
updated: 2026-12-24
source: ["Edwin, 2026-12-20: \"do we need to change the name now we also have composition guides?\"", "Edwin, 2026-12-20, cockpit card 1f3556911945: \"Keep name, rename lasso item: Stay \"Perspective Guides\"; the lasso menu item \"Draw guides\" becomes \"Perspective guides\" (recommended).\""]
parent: "[[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]"
effort: "S"
due: ""
depends: []
blocks: ["[[TASK-0096-Run-The-Fixes-On-The-Tablet]]"]
related: ["[[TASK-0114-A-Draw-Waits-For-The-Page-After-It-Opens-The-Guides-Layer]]", "[[TASK-0010-Draw-Guides-Lasso-Button]]", "[[TASK-0034-User-Guide-Licence-And-Version]]", "[[TASK-0037-Redraw-The-Plugin-Icon]]"]
tests: ["[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]", "[[TST-0003-Guides-From-Marks-On-Device]]"]
---

# The lasso menu item says "Perspective guides" instead of "Draw guides", so it is clear which plugin's guides it draws

When the user lassoes marks, the lasso menu's "⋯" list shows this plugin's item as "Perspective guides" instead of "Draw guides". The plugin keeps its name, "Perspective Guides". Only the label of that one lasso menu item changes.

The reason: Edwin now also has the Composition Guides plugin installed. Its lasso item is called "Composition". Next to it, "Draw guides" no longer says which guides it draws. The new label also matches the title bar of the screen the item opens, which already says "Perspective guides" (`App.tsx`, the `title` of the guides screen).

> [!quote] As decided (Edwin, 2026-12-20, cockpit card 1f3556911945)
> Keep name, rename lasso item: Stay "Perspective Guides"; the lasso menu item "Draw guides" becomes "Perspective guides" (recommended).

## What changes and what does not
- **Changes:** the `name` the plugin registers for its lasso button, and every place that names that menu item to a reader.
- **Does not change:** the button's id. `BUTTON_GUIDES` stays 400 in `src/buttons.ts`, because the Supernote remembers buttons by id.
- **Does not change:** the "Draw" button at the foot of the guides screen.
- **Does not change:** "draw guides" as words for the action in prose, for example "draw guides from the marks" in a test step. Change a sentence only where it tells the reader to tap the menu item.
- **Does not change:** the toolbar button "Perspective", which opens the fan screen.
- **Does not change:** the plugin's name, `name` and `pluginID` in `PluginConfig.json`.

## Definition of Done
The places below were found on 2026-12-20 with `rg -n '"Draw guides"|Draw guides lasso|tap Draw guides|Draw guides item|Draw guides button'`, plus `index.js`, which uses single quotes. Line numbers are as of that day. Run the search again before the work, because the working tree holds other uncommitted tasks.

The label itself:
- [x] `index.js` line 31: `name: 'Draw guides'` becomes `name: 'Perspective guides'` in the `registerButton(2, …)` call. The `id` stays `BUTTON_GUIDES`.

The words a user reads:
- [x] `PluginConfig.json` `desc` (line 3): "…lasso them and tap Draw guides." becomes "…lasso them and tap Perspective guides.". This text shows on the plugin's page in Settings → Apps → Plugins.
- [x] `README.md` lines 3, 12, 16 and 49: each "Draw guides" that names the menu item becomes "Perspective guides".
- [x] `README.md` line 14: the picture's alt text says "the Perspective guides item". The picture file is unchanged in this task (see "Follow-up for Edwin").
- [x] `README.md` line 9, the heading "Draw guides from your marks", names the action, so it stays.

Notes for agents and maintainers:
- [x] `LLM_BRIEF.md` line 5, `docs/ARCHITECTURE.md` line 17 and `docs/GLOSSARY.md` line 36 name the menu item "Perspective guides".

Code comments and tests:
- [x] `src/supernote.ts` line 107: the comment's "Draw guides button" becomes "the "Perspective guides" lasso button".
- [x] `__tests__/device-checks/screen.test.tsx` line 31: the comment "as a tap on "Draw guides" does" names "Perspective guides".
- [x] `src/tag.ts` line 4 says the tag is written 'on "Draw guides" or "Draw fan"'. This names the two draws, not the menu item. Reword it to "on a draw from the guides screen or "Draw fan"", so no stale label is left in the code.
- [x] No computer test checks the label today. `__tests__/device-checks/harness.test.tsx` checks only that `BUTTON_GUIDES` is 400. Add one test that the lasso button is registered with id 400 and name "Perspective guides", if `index.js` can be loaded under jest with the stand-in SDK. If it cannot, say why in the Outcome and leave it to the tablet check.
- [x] Test names in `__tests__/device-checks/draw.test.tsx` (lines 1307 and 1327, "Draw guides: every line has pg1…") name the action and stay.

Acceptance check notes under `docs/tests/acceptance/`. In each, the `entrypoint:` line and every step that says to tap the item in the lasso menu say "Perspective guides". Steps that say "draw guides from" the marks, as the action, stay:
- [x] `TST-0003-Guides-From-Marks-On-Device.md`: lines 12, 45, 50, 62, 63, 65, 89.
- [x] `TST-0004-Curved-Guides-On-Device.md`: lines 12, 45, 50, 52, 54, 55, 58, 59, 63, 64.
- [x] `TST-0005-Redesigned-Guides-Screen-On-Device.md`: lines 12, 46, 58, 59, 60, 62, 65, 82.
- [x] `TST-0007-Drawn-Panels-On-Device.md`: lines 12, 45.
- [x] `TST-0008-Floor-Grid-And-Tilted-Uprights-On-Device.md`: lines 12, 42, 45, 49, 57, 60, 61, 62 ("open "Draw guides"" means open the screen from the menu item).
- [x] `TST-0009-Panel-Edges-From-Several-Layers-On-Device.md`: lines 12, 40.
- [x] `TST-0010-Line-Width-On-Device.md`: lines 12, 40.
- [x] `TST-0015-Panel-Found-In-About-A-Second-On-Device.md`: lines 12, 39.
- [x] `TST-0016-Guides-In-A-Recognition-Note-On-Device.md`: lines 12, 39. Line 40 says to tap "Draw guides" on the screen, but the screen's button is "Draw"; correct it to "Draw".
- [x] `TST-0017-Undo-A-Drawing-On-Device.md`: lines 12, 39, 42.
- [x] `release-test/guides-on-the-tablet.md`: lines 39, 100, 102, 110.

Checks:
- [x] `rg -n "Draw guides" index.js PluginConfig.json README.md LLM_BRIEF.md docs/ARCHITECTURE.md docs/GLOSSARY.md src __tests__ test-support` finds only the uses kept on purpose above (the README heading and the two test names).
- [x] `npm test`, `npx tsc --noEmit` and eslint on the changed files pass.
- [~] Built with `npm run build:plugin` and checked on the tablet in [[TASK-0096-Run-The-Fixes-On-The-Tablet]]. With marks lassoed, the "⋯" list shows "Perspective guides" with the box icon, the whole label fits, and a tap opens the guides screen. The plugin's page in Settings shows the new `desc` in full. Not looked at on the tablet; left out on 2026-12-24 (Edwin asked for the minimum of testing). The plugin page on the tablet showed "Drawing Guides" with its description on 2026-12-23 13:23; the lasso menu label was not looked at. Computer test: `__tests__/device-checks/buttons.test.tsx`.

## Outcome
- 2026-12-20: the lasso button registered in `index.js` is now named "Perspective guides". Its id is still `BUTTON_GUIDES` (400). Every place listed above that tells the reader to tap the menu item now says "Perspective guides": `PluginConfig.json` `desc`, `README.md` (lines 3, 12, 14 alt text, 16, 49), `LLM_BRIEF.md`, `docs/ARCHITECTURE.md`, `docs/GLOSSARY.md`, the comments in `src/supernote.ts` and `__tests__/device-checks/screen.test.tsx`, and the entrypoint lines and tap steps of the eleven acceptance notes. `src/tag.ts` now says a drawing is made "on a draw from the guides screen or "Draw fan"". In TST-0016 step 2 the screen's button is now called "Draw".
- New test file `__tests__/device-checks/buttons.test.tsx`: it loads `index.js` under jest with the stand-in SDK and checks that the lasso button is registered with id 400, the name "Perspective guides" and the data types 0 and 5, and that the toolbar button keeps id 100 and the name "Perspective". With the old name put back for a moment, the lasso test failed, as it should.
- The search `rg -n "Draw guides"` over the listed files finds only the uses kept on purpose: the README heading, the two test names in `draw.test.tsx`, and the "Draw guides from" action steps in the acceptance notes.
- Checks: `npx jest --testPathIgnorePatterns /node_modules/ /tools/ /.claude/` passed 817 of 817 tests in 21 suites. `npx tsc --noEmit` and eslint on the changed code files passed. `bash tools/scripts/validate-docs.sh` reports OK.
- Not done here: the build and the tablet check, which belong to [[TASK-0096-Run-The-Fixes-On-The-Tablet]], and the new picture `docs/images/lasso-draw-guides.png`, which Edwin retakes there.

## Left as they are
These notes record what happened before the rename, so their words stay: the run sheets `docs/tests/acceptance/RUN-SHEET-2026-12-17-*.md`, change notes under `docs/changes/`, release notes under `docs/releases/`, issue notes, and the notes of finished tasks and features. `TST-0006-Install-Published-Release-On-Device.md` (lines 48, 55, 61) checks the install of 1.0.0 and has passed; it stays as written, because its steps and evidence describe 1.0.0.

## Follow-up for Edwin (not a blocker)
`docs/images/lasso-draw-guides.png` is the README's picture of the lasso menu. It shows the old words "Draw guides". It can only be retaken on the tablet, because a lasso drawn over adb does nothing (TASK-0034). Edwin retakes it during the tablet session of [[TASK-0096-Run-The-Fixes-On-The-Tablet]]. The file name can stay, or become `lasso-perspective-guides.png` with the README link changed in the same commit. Until then the README shows the old label in the picture only.

## Acceptance checks reopened
- Every acceptance check listed above: only the words of the step that taps the menu item change. Nothing on the guides screen moves.

## Notes
- Parent: [[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]], because it is the feature that holds small changes for 2.0.0 and its tablet session, [[TASK-0096-Run-The-Fixes-On-The-Tablet]], is where the new label is seen.
- The working tree holds uncommitted changes to `README.md`, `PluginConfig.json`, `TST-0005` and `TST-0010` from [[TASK-0112-More-Below-Bar-Follows-The-Shared-Rule]] and [[TASK-0113-Line-Width-Is-A-Drop-Down]]. Make this change on top of them and keep it in its own commit.
- Unknown until the tablet shows it: whether the Supernote shows a new `name` for a button id it already knows at once, or only after the plugin is restarted. If the old label stays after the install, restart the plugin before calling it a fault.
- Risk scan: no trigger applies. There is no new dependency, setting, path, slower step or exposure, and the button id is unchanged.

## Handoff (2026-12-20)
- **Done:** every box but the tablet one is ticked. Built as 1.2.24 and copied to `MyStyle` on the tablet (the md5 matches). The code was written by an implementer agent on Opus 5.5. The change note is [[CHG-20261220-Lasso-Menu-Item-Says-Perspective-Guides]]. Nothing is committed.
- **Next:** Edwin installs 1.2.24. One draw from Main Layer checks both this label and [[TASK-0114-A-Draw-Waits-For-The-Page-After-It-Opens-The-Guides-Layer]]. If the lasso menu still shows "Draw guides", restart the plugin before calling it a fault. `docs/images/lasso-draw-guides.png` is retaken in [[TASK-0096-Run-The-Fixes-On-The-Tablet]].
- **Set aside:** renaming the plugin itself. Edwin chose to keep "Perspective Guides".
- **2026-12-22:** Edwin reversed that part: the plugin is called Drawing Guides from 2.0.0 on ([[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]]). The lasso label "Perspective guides" stays.
- **Edwin's words:** "Keep name, rename lasso item".

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-20 (user:edwin)
> 2 questions
> → Accept:
> 1. How should a draw handle "N of M lines were not drawn" and "The guides may be in the wrong place"? → B: recover via the file: Reword both as device failures; when no selection comes after the second send, draw through the note's file so the guides arrive and the screen closes, with undo lost for that draw (recommended).
> 2. Should the screen close by itself whenever the guides did reach the page (Keep, the undo sentence, old guides not removed, own layer not reopened, template not readable)? → Yes, drop the sentences: Close in all five cases; the sentences are no longer shown anywhere, only written to the device log (recommended).

## Handoff (2026-12-24)
- Closed on the evidence that exists, at Edwin's request: "I want to do the minimum amount required to actually test this". Done.
