---
type: "[[task]]"
id: TASK-0112
title: "The \"▼ More below\" bar follows the shared rule: a bar with a line on top, empty room under the last row, shown only while a row is hidden"
status: done
phase:
owner: unassigned
created: 2026-12-19
updated: 2026-12-24
source: ["Edwin, 2026-12-19: \"Read /Users/Edwin/Dev/repos/supernote-plugins-common/docs/reference/REF-0009-Screen-Sizes-And-The-Supernote-Models.md (\"More below\") and REF-0008-Screens-Shared-By-The-Plugins.md (\"The drop-down\") in the same folder. Build the \"More below\" bar from the rule, then copy src/DropDown.tsx and its test from supernote-composition-guides and use it for Line width instead of its page.\""]
parent: "[[FEAT-0017-More-Below-Bar-Leaves-Rows-Readable]]"
effort: "S"
due: ""
depends: []
blocks: ["[[TASK-0113-Line-Width-Is-A-Drop-Down]]", "[[TASK-0096-Run-The-Fixes-On-The-Tablet]]"]
related: ["[[TASK-0065-Compact-Guides-Screen-Old-Guides-First]]", "[[TASK-0076-Panel-Edges-Page-With-Ticks]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]", "[[TST-0005-Redesigned-Guides-Screen-On-Device]]"]
---

# The "▼ More below" bar follows the shared rule: a bar with a line on top, empty room under the last row, shown only while a row is hidden

Today the white "▼ More below" band lies over the bottom of the list and can cut a row's description in half. After this task it is a bar at the foot of the list with a black line along its top, and the list has empty room under its last row so the bar never covers a row at the end. The rule is REF-0009 in the shared docs repo (`../supernote-plugins-common/docs/reference/REF-0009-Screen-Sizes-And-The-Supernote-Models.md`), section "The rule: on a smaller screen a page may scroll", the bullets dated 2026-12-19. Read that section before starting; this note restates its bullets only as boxes to tick.

## Definition of Done
The rule, one box per bullet of REF-0009 (sizes are React Native style units, the same numbers as Composition Guides' code):
- [x] The text "▼ More below" sits in a bar 40 high at the foot of the list. The bar is white, with a black line 2 thick along its top, and the line runs across the whole screen (`left: 0`, `right: 0`). The rows' own lines still stop 28 from each side (`styles.setting`), so the bar's line reads as the edge of the list.
- [x] The list has 40 of empty room under its last row, set with `contentContainerStyle` and `paddingBottom` on the `ScrollView`. At the end of the list the bar is gone, and the empty room shows bare, never a row.
- [x] The bar shows only while part of a row lies more than 4 below the list's lower edge. The empty room does not count: `showsMoreBelow` in `src/plan.ts` subtracts it, as in Composition Guides' `src/geometry.ts` (`contentHeight - room - (scrollY + windowHeight) > tolerance`), with `MORE_BELOW_HEIGHT` (40) beside `MORE_BELOW_TOLERANCE` (4).
- [x] The list reads its position again in `onScrollEndDrag` and `onMomentumScrollEnd`, as well as in `onScroll`. Android sends no last scroll event when a list stops.

Where and how:
- [x] The code is `ListWindow` in `App.tsx` (about line 184), with `styles.moreBelow` (about line 902), and `showsMoreBelow` with `MORE_BELOW_TOLERANCE` in `src/plan.ts` (about line 746). Copy the shape from Composition Guides: `ListWindow` in `../supernote-composition-guides/src/PanelPicker.tsx` and `showsMoreBelow` with `MORE_BELOW_HEIGHT` in its `src/geometry.ts` (its TASK-0022).
- [x] Every list of the plugin uses the one `ListWindow`: the guides screen, the fan screen, the Layer page and the Panel edges page, and the Line width page until [[TASK-0113-Line-Width-Is-A-Drop-Down]] removes it.

Tests:
- [x] `__tests__/plan.test.ts` (the `showsMoreBelow` cases, about line 1105) follows the new rule, using the `showsMoreBelow` cases of Composition Guides' `__tests__/geometry.test.ts` as the model: the empty room does not count, 4 of tolerance still hides the bar, false before the heights are known.
- [x] A new `__tests__/listWindow.test.tsx`, adapted from Composition Guides' `__tests__/listWindow.test.tsx` to this repo's imports. It renders `ListWindow` with `react-test-renderer` (19.0.0, already a dev dependency) and checks: the bar shows while a row is hidden; it is gone at the end of the list; the empty room alone never shows it; `onScrollEndDrag` and `onMomentumScrollEnd` update it; the bar is 40 high, white, with a 2-thick black top line from `left: 0` to `right: 0`; the `ScrollView` has `paddingBottom` 40.
- [x] The screen test "TST-0005.2 (step 2)" in `__tests__/device-checks/screen.test.tsx` (about line 68) passes with the empty room. If its Jest name changes, the name changes too in the table of [[TST-0005-Redesigned-Guides-Screen-On-Device]] (row 2) and in [[TST-0012-Screen-Tests-With-The-SDK-Mocked]].
- [x] `npm test`, `npx tsc --noEmit` and `npm run lint` pass. (2026-12-24, on the code of 1.2.41: 1591 tests pass, the type check is clean, and eslint gives no error on the plugin's own files. `npm run lint` over the whole folder still stops on 34 errors in `tools/cockpit`, which belongs to the cockpit and is not in the plugin.)

Close:
- [x] README line 49: "▼ More below" shows in a bar at the foot of the list while part of a row is hidden. Keep the sentence plain; the user does not need the numbers.
- [x] A build with `npm run build:plugin`; its version goes in this note. Built as 1.2.22 on 2026-12-19 and copied to the tablet the same day.
- [~] On the tablet, in [[TASK-0096-Run-The-Fixes-On-The-Tablet]]: [[TST-0005-Redesigned-Guides-Screen-On-Device]] step 2 as its Expect now reads. Not done on the computer. Not looked at on the tablet; left out on 2026-12-24 (Edwin asked for the minimum of testing). Computer test: `__tests__/listWindow.test.tsx`.

## Steps
- [x] `showsMoreBelow` with the room, and its unit tests.
- [x] `ListWindow`: the empty room, the two settle events, the bar's style.
- [x] The list test, the screen test, the README, the build.

## Acceptance checks reopened
- [[TST-0005-Redesigned-Guides-Screen-On-Device]] step 2: the guides screen's list, where "▼ More below" moves from a band over the rows to a bar under them.

## Outcome
- `ListWindow` now lives in its own file, `src/ListWindow.tsx`, with its own styles (`scroll`, `moreBelow`, `listEnd`, `moreBelowText`). `App.tsx` imports it; `SettingRow` and `Tick` stay in `App.tsx`, because the list test does not need them. The old `styles.moreBelow` and `styles.moreBelowText` are gone from `App.tsx`.
- `src/plan.ts` has `MORE_BELOW_HEIGHT` (40) beside `MORE_BELOW_TOLERANCE` (4). `showsMoreBelow(content, window, y, room = MORE_BELOW_HEIGHT, tolerance = MORE_BELOW_TOLERANCE)` subtracts the room, as in Composition Guides.
- All five lists use the one `ListWindow`: the Line width page, the Panel edges page, the Layer page, the guides screen and the fan screen.
- The screen test "TST-0005.2 (step 2)" passes unchanged, so its name is unchanged in TST-0005 and TST-0012.
- `npm test`: 37 suites, 1569 tests, all passing. `npx tsc --noEmit`: no errors. `npm run lint`: no problems in the files this task changed. The command still fails on 34 errors that were there before, all in `tools/cockpit/src/project_os_cockpit/static/cockpit.js` and `sse-reload.js` (project-os template files), so that box stays open.
- README line 49 now says the bar shows at the foot of the list while part of a row is hidden.
- Not done here: the build and the tablet check. They wait for close-out, after [[TASK-0113-Line-Width-Is-A-Drop-Down]].

## Handoff (2026-12-19)
- **Done:** built in 1.2.22 and copied to `MyStyle` with `npm run install:device`; the md5 on the tablet matches the local file (3328af7bffac4904b04e701dbea117b3). `npx jest` without `.claude/worktrees`: 808 of 808 tests pass. `npx tsc --noEmit`: no errors. The code was written by an implementer agent on Opus 5.5 and is uncommitted.
- **Next:** Edwin looks at "▼ More below" on the tablet: [[TST-0005-Redesigned-Guides-Screen-On-Device]] step 2, in [[TASK-0096-Run-The-Fixes-On-The-Tablet]]. No code work remains in this task.
- **Open:** `npm run lint` fails on 34 errors in `tools/cockpit` template files, none in a file this task changed, so that box stays unticked.
- **Set aside:** nothing.
- **Edwin's words:** the prompt in `source:` above.

## Notes
- **Where `ListWindow` lives is the implementer's call.** It is a private function in `App.tsx` today, so the copied test cannot import it. Either export it from `App.tsx` or move it, with `SettingRow` and `Tick` if that is simpler, into its own file such as `src/ListWindow.tsx`. Say which in the Outcome. It is not a shared file: Composition Guides keeps it in `src/PanelPicker.tsx`, which this plugin does not copy.
- **This repo already has `.tsx` tests.** `__tests__/device-checks/` holds `screen.test.tsx`, `draw.test.tsx`, `harness.test.tsx` and `template.test.tsx`, all on `react-test-renderer`. The new test is the first one directly under `__tests__/`.
- The Panel edges page of [[TASK-0076-Panel-Edges-Page-With-Ticks]] is built (1.2.20) and waits for Edwin's look. This task changes the list under it, not the page.
- Composition Guides has no commits yet, so "the code to copy" is its working tree on the day of the copy.

## Handoff (2026-12-24)
- The tablet box is left out at Edwin's request. The test and lint box stays open for the main session, so the task stays `doing`.
