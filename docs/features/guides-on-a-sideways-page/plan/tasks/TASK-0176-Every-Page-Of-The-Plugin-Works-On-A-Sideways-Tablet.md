---
type: "[[task]]"
id: TASK-0176
title: "Every page of the plugin works on a tablet held sideways"
status: doing
phase:
owner: agent:claude
created: 2026-12-30
updated: "2026-12-30"
source: ["Edwin, 2026-12-30: \"Also the settings pages all need to support landscape as well. (which means that more will need to support the more below message)\""]
parent: "[[FEAT-0025-Guides-For-A-Page-Held-Sideways]]"
effort: "M"
due: ""
depends: ["[[TASK-0175-Guides-Land-In-Their-Place-On-A-Landscape-Note]]"]
blocks: []
related: ["[[TASK-0112-More-Below-Bar-Follows-The-Shared-Rule]]", "[[TASK-0169-The-Composition-Page-Scrolls-On-A-Smaller-Supernote]]"]
tests: ["[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# Every page of the plugin works on a tablet held sideways

With the tablet held sideways every page of the plugin can be used in full. A page that is too long for the lower screen scrolls and shows "▼ More below" at its foot. This replaces Edwin's earlier words of the same day that the pages "can stay in portrait mode".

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
- [ ] Edwin sees the pages on the tablet, held sideways.

## Outcome
Written on 2026-12-30 and in build 2.0.3, copied to the tablet the same day. Committed with build 2.0.5. Not yet confirmed by Edwin.

The pages were measured in the three sideways windows. Nothing passed the right edge, lay over another control or became unreachable, including the parts that do not scroll: the title bar, the message band, the preview on the guide page and the screen shown while a draw runs. No layout was changed.

One fault was found: a drop-down list that is open while the tablet is turned stays placed for the old window, so it can lie partly outside the new one. `src/DropDown.tsx` now closes an open list when its width changes. It is a shared file, so Comic Panels has to copy it.

Not proved by these tests: how the tablet itself lays out a turned page. `measure` is a stand-in for Android's layout, and the Comic Panels session has seen rows lie over each other on a Manta held sideways. Only the Manta can be looked at; the other two window sizes are worked out.

## Handoff (2026-12-30)
- Done: the code and tests of this task, [[TASK-0175-Guides-Land-In-Their-Place-On-A-Landscape-Note]] and [[TASK-0177-The-More-Below-Bar-Is-Bold-And-In-The-Middle]], reviewed by the main session. Nothing is committed. Build 2.0.4 on the tablet, which replaced 2.0.3, holds all of it, and TASK-0174, TASK-0178 and TASK-0179.
- Next: Edwin installs 2.0.4 and tries it: guides on a landscape note, also in a frame on the right side; the pages with the tablet held sideways; the bar; and the message for a box that is off. After that the four tasks close, and the commit waits for Edwin's yes.
- After the trial: tell the Tone Fill, Figure Guides and Comic Panels sessions that the repair works (`src/stickerPlace.ts`). After the commit: tell Comic Panels to copy `src/DropDown.tsx` and `src/PanelPicker.tsx`.
- Set aside: a row "Side up" and a landscape setting (the note itself says which way is up), and a second layout with columns for sideways pages. Columns are open again: Edwin asked the Comic Panels session on 2026-12-30 for pictures of Drawing Guides in such a layout. Edwin decided the same day not to change the layout for now; it is filed for a later release as [[FEAT-0026-A-Layout-Of-Its-Own-For-Sideways-Pages]].
- Edwin's words: "We need to support both orientations." and "Also the settings pages all need to support landscape as well."

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:edwin)
> The sideways pages and the new "More below" bar are ready. Shall I put them on the tablet as 2.0.3?
> → Accept — option 1: Yes, build and copy 2.0.3: it replaces 2.0.2 on the tablet and holds everything: the landscape repair, the oval message, the sideways pages and the bold "More below" bar. You install and test once. No commit yet. (proposed)
