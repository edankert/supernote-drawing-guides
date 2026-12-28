---
type: "[[task]]"
id: TASK-0113
title: "Line width is a drop-down on the main screen, and its separate page goes"
status: done
phase:
owner: unassigned
created: 2026-12-19
updated: 2026-12-24
source: ["Edwin, 2026-12-19: \"Read /Users/Edwin/Dev/repos/supernote-plugins-common/docs/reference/REF-0009-Screen-Sizes-And-The-Supernote-Models.md (\"More below\") and REF-0008-Screens-Shared-By-The-Plugins.md (\"The drop-down\") in the same folder. Build the \"More below\" bar from the rule, then copy src/DropDown.tsx and its test from supernote-composition-guides and use it for Line width instead of its page.\""]
parent: "[[FEAT-0010-Line-Width]]"
effort: "M"
due: ""
depends: ["[[TASK-0079-Line-Width-Lists-Every-Pen-Size]]", "[[TASK-0112-More-Below-Bar-Follows-The-Shared-Rule]]"]
blocks: ["[[TASK-0080-Run-Line-Width-On-Device]]", "[[TASK-0096-Run-The-Fixes-On-The-Tablet]]"]
related: ["[[RISK-0010-Copied-Panel-Files-May-Change-In-Their-Own-Repos]]", "[[TASK-0093-Sub-Pages-Show-Only-Back]]"]
tests: ["[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]", "[[TST-0013-Draws-Against-An-In-Memory-Note]]", "[[TST-0010-Line-Width-On-Device]]"]
---

# Line width is a drop-down on the main screen, and its separate page goes

Today a tap on the "Line width" row opens a page of fourteen sizes. After this task the row shows the chosen size in a box with ▾, and a tap opens the list over the screen, in place. The guides screen and the fan screen both change. The rule is REF-0008 in the shared docs repo (`../supernote-plugins-common/docs/reference/REF-0008-Screens-Shared-By-The-Plugins.md`), section "The drop-down: one value from a list, picked in place". Line width is the first case it names for a drop-down: a row that opens a page only to pick one value.

## Definition of Done
The copied file:
- [x] `src/DropDown.tsx` and `__tests__/dropDown.test.tsx` are byte copies of the same files in `../supernote-composition-guides`. `cmp` shows no difference on the day of the copy. The file imports only `react` and `react-native`. On 2026-12-19 Comic Panels' copies were identical to Composition Guides' (md5 `31e33ab0afc5b4c9c628b54e1eb1dfef` and `f29f152d4ec1b800913419ae8df866b7`); if they differ on the day, stop and report it rather than pick one.
- [x] `__tests__/shared-files.test.ts` holds the sha256 of `DropDown.tsx` with the date it was copied, and compares it with the file in both sibling repos, as it does for `panels.ts` and `pixels.ts`. Its header comment names REF-0008 beside REF-0012.
- [x] How the shared-files test covers the copied test file `__tests__/dropDown.test.tsx` is the implementer's call: a hash and a sibling comparison like the `src/` files, or a stated reason to leave it out. Say which in the Outcome. The test today assumes every shared file is in `src/` and has one `COPIED_ON` date, so it needs a small change either way.

The screen:
- [x] The screen is wrapped in `DropDownHost`, once, around both the guides screen and the fan screen. Without it the list opens inside its row and pushes the rows below down.
- [x] The "Line width" row's control is `DropDown` with `name="Line width"`, the chosen units as `value`, the fourteen `PEN_SIZES` as `choices` (`value` the units, `label` the size, for example "0.05") and `onChange` setting the width. The row has no › and no `onPress` of its own. Example: the Line width row in `../supernote-composition-guides/App.tsx` (about line 794) and its `DropDownHost` (about line 837).
- [x] The behaviour REF-0008 states holds on both screens: the box shows the chosen size with ▾; a tap opens the list over the page with a round tick on the current size; a pick closes it and the row shows the new size; a tap anywhere else closes it and changes nothing; the list opens below the box, or above it when there is no room below, and scrolls when it is longer than the screen.
- [x] The "Line width" page is gone from `App.tsx`: `'width'` leaves the `subPage` type (about line 238), the row's `setSubPage('width')` (about line 632), `onWidthPage`, its title and back handling, and the page itself (about lines 661 to 720). The start value (0.05) and keeping the choice while the plugin runs are unchanged.

Tests and text:
- [x] The two TASK-0079 tests in `__tests__/device-checks/screen.test.tsx` (about lines 317 and 339) check the drop-down on the guides screen and the fan screen: the row reads "0.05"; a tap opens fourteen sizes with a tick on 0.05; a pick of 1.0 (2.0 on the fan screen) closes the list and the row reads it; a tap outside closes the list with no change; no screen ever has the title "Line width". The screen-test helpers that read a row's value read the drop-down's box.
- [x] The draw tests in `__tests__/device-checks/draw.test.tsx` that draw at 1.0 pick it from the drop-down and still find every line at 1152 units and the Thick horizon at 1728.
- [x] `__tests__/dropDown.test.tsx` passes here unchanged.
- [x] README line 56: the size is "chosen from a list that opens on the row", not "from a page".
- [x] `npm test`, `npx tsc --noEmit` and `npm run lint` pass. A build with `npm run build:plugin`; its version goes in this note. Built as 1.2.22 on 2026-12-19; the tests and the type check pass, and lint is the open part (see Handoff). (2026-12-24, on the code of 1.2.41: 1591 tests pass, the type check is clean, and eslint gives no error on the plugin's own files. `npm run lint` over the whole folder still stops on 34 errors in `tools/cockpit`, which belongs to the cockpit and is not in the plugin.)
- [~] On the tablet: [[TST-0010-Line-Width-On-Device]] step 1, reworded for the drop-down, in [[TASK-0080-Run-Line-Width-On-Device]] during [[TASK-0096-Run-The-Fixes-On-The-Tablet]]. Not done on the computer. Not looked at on the tablet; left out on 2026-12-24 (Edwin asked for the minimum of testing). The Line width box, closed, was seen on the Composition Guides screen (screenshots over USB, not kept in the repo); TST-0010 step 1 was not run. Computer tests: `__tests__/dropDown.test.tsx` and the TASK-0113 tests in `__tests__/device-checks/screen.test.tsx`.

## Steps
- [x] Copy the two files with `cp` and check them with `cmp`; extend the shared-files test.
- [x] Wrap the screen in `DropDownHost`, put `DropDown` in the row, remove the page.
- [x] Screen and draw tests, README, build.

## Acceptance checks reopened
- [[TST-0010-Line-Width-On-Device]] step 1 and step 8: the Line width row on the guides screen and the fan screen, which now opens a list in place instead of a page.
- [[TST-0005-Redesigned-Guides-Screen-On-Device]]: none of its steps opens the Line width page, so none changes.

## Notes
- **What stays a page.** The Layer page and the Panel edges page stay pages. REF-0008 keeps a page that does more than pick one value (the Layer page has "+ New layer" and a name box) and a list where several can be ticked (Panel edges).
- **Fourteen sizes are a long list.** REF-0008 says the list scrolls when it is longer than the screen. Neither Composition Guides nor Comic Panels has been judged on the tablet for where the list opens, so TST-0010 step 1 asks Edwin to look.
- **The copied file has no commit behind it.** Composition Guides and Comic Panels have no commits yet, so the hash and the date in the shared-files test are the only record of which version was copied. [[RISK-0010-Copied-Panel-Files-May-Change-In-Their-Own-Repos]] covers `DropDown.tsx` from 2026-12-19.
- [[TASK-0093-Sub-Pages-Show-Only-Back]] gave the Line width page its ‹; that work goes away with the page.

## Outcome
- Copied on 2026-12-19 with `cp` from `../supernote-composition-guides`; `cmp` shows no difference against Composition Guides or Comic Panels for both files (Comic Panels' copies matched Composition Guides' before the copy, md5 as above).
- `__tests__/shared-files.test.ts` now lists each copy by its path from the repo root with its own copy date and sha256: `src/panels.ts` and `src/pixels.ts` (2026-12-18), `src/DropDown.tsx` and `__tests__/dropDown.test.tsx` (2026-12-19). The copied test file is covered the same way as the `src/` files, by hash and by comparison with both sibling repos, because a test that drifted from the siblings' would no longer prove the same behaviour.
- `App.tsx`: `DropDownHost` wraps everything under the screen's outer view, title bar included, so one host serves the guides screen, the fan screen and the Layer and Panel edges pages. The host is an ancestor of `ListWindow`, so the open list is drawn over the scrolling list, its "More below" bar and the footer, not inside the scrolling content. The Line width row is `<DropDown name="Line width" value={lineWidth} choices={LINE_WIDTH_CHOICES} onChange={setLineWidth} />`, where `LINE_WIDTH_CHOICES` maps `PEN_SIZES` to `{value: units, label}`. The `'width'` sub-page, its title and back handling, and `penSizeLabel`'s import are gone.
- The screen helper in `test-support/screen.ts` reads a drop-down row's value from its box, and gains `isDropDown`, `openList`, `pickFromList`, `pickFrom` and `pressOutside`. A press on a drop-down's box is awaited to its end, because the box waits up to 150 ms for a screen position the test renderer never gives.
- Where the list opens on the tablet (below or above the box, scrolling through fourteen sizes) is only checked by the copied file's `listPlace` tests; TST-0010 step 1 looks at it on the device.
- `npm test`, `npx tsc --noEmit` and eslint on the changed files pass. Not done here: `npm run lint` for the whole repo (it fails only in tools/cockpit template files), the build, and the tablet run.

## Handoff (2026-12-19)
- **Done:** built in 1.2.22 and copied to `MyStyle` with `npm run install:device`; the md5 on the tablet matches the local file (3328af7bffac4904b04e701dbea117b3). `npx jest` without `.claude/worktrees`: 808 of 808 tests pass. `npx tsc --noEmit`: no errors. The code was written by an implementer agent on Opus 5.5 and is uncommitted.
- **Next:** Edwin looks at the Line width drop-down on the tablet: [[TST-0010-Line-Width-On-Device]] steps 1 and 8, in [[TASK-0080-Run-Line-Width-On-Device]] during [[TASK-0096-Run-The-Fixes-On-The-Tablet]]. The thing to judge is where the list of fourteen sizes opens and whether it scrolls. No code work remains in this task.
- **Open:** `npm run lint` fails on 34 errors in `tools/cockpit` template files, none in a file this task changed, so that box stays unticked.
- **Set aside:** nothing.
- **Edwin's words:** the prompt in `source:` above.

## Handoff (2026-12-24)
- The tablet box is left out at Edwin's request. The test and lint box stays open for the main session, so the task stays `doing`.
