---
type: "[[task]]"
id: TASK-0176
title: "Every page of the plugin works on a tablet held sideways"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2026-12-30"
source: ["Chat, 2026-12-30, on the settings pages in landscape"]
parent: "[[FEAT-0025-Guides-For-A-Page-Held-Sideways]]"
effort: "M"
due: ""
depends: ["[[TASK-0175-Guides-Land-In-Their-Place-On-A-Landscape-Note]]"]
blocks: []
related: ["[[TASK-0112-More-Below-Bar-Follows-The-Shared-Rule]]", "[[TASK-0169-The-Composition-Page-Scrolls-On-A-Smaller-Supernote]]"]
tests: ["[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# Every page of the plugin works on a tablet held sideways

With the tablet held sideways every page of the plugin can be used in full. A page that is too long for the lower screen scrolls and shows "▼ More below" at its foot. This replaces the earlier decision of the same day to leave the pages upright.

## What is known
- The Supernote turns its screen for the plugin host too: the screen was 2560 × 1920 pixels with the tablet sideways (Manta, 2026-12-30). A plugin page then gets 1365 × 1024 units. The same turn gives 1325 × 994 on an A5X and 998 × 749 on a Nomad. Those two are worked out, not seen.
- Every page has its rows in a list with the bar: `src/ListWindow.tsx`, and the one in `src/PanelPicker.tsx`. The panel page scrolls as a whole below a window height of 1150 units, so it will do so on every sideways screen.
- All tests of the pages so far use upright windows.

## Pages
Perspective (lasso), the fan, Oval, Composition with its panel picture, the page of each composition guide, "Panel edges", "Layer", the drop-down lists, and the help.

## Design
- The same layout as upright, with rows across the full width. No second layout with columns.
- The title bar and the message band stay in place, and what is under them scrolls. "Cancel" and "Draw" are in the title bar, so they never scroll away.
- A preview or panel picture may not take so much height that no row shows under it. Part of a row stays in sight, so the user sees that there is more.
- A drop-down list stays inside the window and scrolls when it is longer.
- Turning the tablet while a page is open lays it out again and keeps the choices.
- Shared files (`PanelPicker.tsx`, `HelpPage.tsx`, `Look.tsx`, `DropDown.tsx`, `geometry.ts`) are changed only where a measured fault needs it. Then the hashes in `__tests__/shared-files.test.ts` change, and Comic Panels copies the files.

## Acceptance
- [x] Every page above is measured in windows of 1365 × 1024, 1325 × 994 and 998 × 749: every row can be reached, nothing passes the right edge or lies over something else, and "▼ More below" shows while a row is hidden and goes at the end. (The window tests of `perspectiveLook`, `composition/screen`, `ovals` and `ovalScreen` now run in these windows too, and each measured page scrolls to its end with `test-support/moreBelow.ts`.)
- [x] On the pages with a preview or a panel picture, a part of the rows shows without scrolling. A wide page shows whole in the panel picture, and a tap on it picks the right panel. (Wide page: `composition/panelPickerScroll`, which checks the page point a tap gives; choosing the panel from that point is the same code as upright.)
- [x] An open drop-down list lies inside the window, for the row at the top and the one at the bottom. (`__tests__/sidewaysLists.test.tsx`, on the placing sum; the test renderer cannot measure a real control.)
- [x] When the window turns while a page is open, the choices stay. (Turned in the tests: the guides screen, the composition page and its guide page. The fan and Oval screens were not turned; they keep their choices in the same way.)
- [x] The three upright windows give the same layout as before. (No layout was changed for this task, and the upright place checks pass. TASK-0177 changes the look of the bar in every window.)
- [x] All tests pass and `tsc` has no errors. (61 suites, 2108 of 2108 tests.)
- [x] The owner sees the pages on the tablet, held sideways. The five checks passed, 2026-12-30 with build 2.0.5; the sideways pages and the lists work.

## Outcome
Written on 2026-12-30 and in build 2.0.3, copied to the tablet the same day. Committed with build 2.0.5. Tried by the owner the same day.

The pages were measured in the three sideways windows. Nothing passed the right edge, lay over another control or became unreachable, including the parts that do not scroll: the title bar, the message band, the preview on the guide page and the screen shown while a draw runs. No layout was changed.

One fault was found: a drop-down list that is open while the tablet is turned stays placed for the old window, so it can lie partly outside the new one. `src/DropDown.tsx` now closes an open list when its width changes. It is a shared file, so Comic Panels has to copy it.

Not proved by these tests: how the tablet itself lays out a turned page. `measure` is a stand-in for Android's layout, and the Comic Panels session has seen rows lie over each other on a Manta held sideways. Only the Manta can be looked at; the other two window sizes are worked out.

## Handoff (2026-12-30)
- Done: committed in cab46b9 with build 2.0.5, tried by the owner, and the other plugins know. Nothing is left in this task.
- Set aside: a row "Side up" and a landscape setting (the note itself says which way is up), and a second layout with columns for sideways pages. Columns are open again: pictures of Drawing Guides in such a layout were requested in the Comic Panels session on 2026-12-30. Decided the same day: the layout does not change for now, and it is filed for a later release as [[FEAT-0026-A-Layout-Of-Its-Own-For-Sideways-Pages]].
- Required since 2026-12-30: notes work upright and sideways, and so does every settings page.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:edwin)
> Do the sideways pages and the new "More below" bar go on the tablet as 2.0.3?
> Decided: yes, build 2.0.3 and copy it to the tablet in place of 2.0.2. The repair for landscape notes, the oval message, the pages held sideways and the bold "More below" bar are all in it, so one install and one test are enough. It is not committed yet.
