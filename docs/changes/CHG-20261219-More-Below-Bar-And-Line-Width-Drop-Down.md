---
type: "[[change]]"
id: CHG-20261219-More-Below-Bar-And-Line-Width-Drop-Down
title: "\"More below\" sits in its own bar, and Line width is picked from a drop-down"
status: merged
owner: user:edwin
created: 2026-12-19
updated: 2026-12-22
source: ["Edwin, 2026-12-19: \"Build the \"More below\" bar from the rule, then copy src/DropDown.tsx and its test from supernote-composition-guides and use it for Line width instead of its page.\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0017-More-Below-Bar-Leaves-Rows-Readable]]", "[[FEAT-0010-Line-Width]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0112-More-Below-Bar-Follows-The-Shared-Rule]]", "[[TASK-0113-Line-Width-Is-A-Drop-Down]]", "[[TST-0005-Redesigned-Guides-Screen-On-Device]]", "[[TST-0010-Line-Width-On-Device]]", "[[RISK-0010-Copied-Panel-Files-May-Change-In-Their-Own-Repos]]"]
---

# "More below" sits in its own bar, and Line width is picked from a drop-down

## Summary
Build 1.2.22 changes two things on every screen of the plugin. "▼ More below" now sits in a white bar at the foot of the list, under a black line across the screen, so it no longer covers a row's text. The Line width row now shows the chosen size in a box with ▾, and a tap opens the fourteen sizes over the screen; the separate Line width page is gone.

## Impact
- [[SUR-0001-Guides-Screen]]: "▼ More below" sits in its own bar and covers no row. A tap on "Line width" opens a list of fourteen sizes over the screen.
- [[SUR-0002-Fan-Screen]]: The fan screen has the same "▼ More below" bar and the same "Line width" list.
- Every list has 40 units of empty room under its last row. A screen that fitted exactly before may now scroll a little, with no bar showing.
- The bar shows only while part of a row is hidden by more than 4 units. The rule is REF-0009 in `../supernote-plugins-common`.
- Line width takes two taps on the main screen where it took a tap, a pick and no way back but the pick. The start value (0.05) and the remembered choice are unchanged. The rule is REF-0008 in `../supernote-plugins-common`.
- `src/DropDown.tsx` and `__tests__/dropDown.test.tsx` are byte copies from supernote-composition-guides. `__tests__/shared-files.test.ts` fails if a copy is edited here or drifts from a sibling repo.
- The list moved from `App.tsx` to `src/ListWindow.tsx`. `showsMoreBelow` in `src/plan.ts` gained a `room` argument before `tolerance`.

## Evidence
- `npx jest` without `.claude/worktrees`, 2026-12-19: 808 of 808 tests pass. `npx tsc --noEmit`: no errors.
- Not yet seen on the tablet. Edwin's look is [[TST-0005-Redesigned-Guides-Screen-On-Device]] step 2 and [[TST-0010-Line-Width-On-Device]] steps 1 and 8.
