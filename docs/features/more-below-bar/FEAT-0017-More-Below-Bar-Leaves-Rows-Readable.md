---
type: "[[feature]]"
id: FEAT-0017
title: "The \"▼ More below\" bar sits under the list's last visible row instead of over a row's text"
status: doing
phase:
owner: user:edwin
created: 2026-12-19
updated: 2026-12-19
source: ["Edwin, 2026-12-19: \"Read /Users/Edwin/Dev/repos/supernote-plugins-common/docs/reference/REF-0009-Screen-Sizes-And-The-Supernote-Models.md (\"More below\") and REF-0008-Screens-Shared-By-The-Plugins.md (\"The drop-down\") in the same folder. Build the \"More below\" bar from the rule, then copy src/DropDown.tsx and its test from supernote-composition-guides and use it for Line width instead of its page.\""]
goal: "On every list of the plugin, \"▼ More below\" sits in a bar at the foot of the list with a black line along its top, shows only while part of a row is hidden, and never covers a row's text, as supernote-plugins-common REF-0009 sets for every plugin."
requirements: []
tasks: ["[[TASK-0112-More-Below-Bar-Follows-The-Shared-Rule]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[FEAT-0004-Guides-Screen-Redesign]]", "[[TASK-0065-Compact-Guides-Screen-Old-Guides-First]]", "[[FEAT-0010-Line-Width]]", "[[TASK-0113-Line-Width-Is-A-Drop-Down]]", "[[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]", "[[TASK-0096-Run-The-Fixes-On-The-Tablet]]"]
---

# The "▼ More below" bar sits under the list's last visible row instead of over a row's text

## Goal
Planned for 1.3.0, as step 15 of the build order in the plan of [[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]].

On the guides screen, the fan screen and their sub-pages, "▼ More below" no longer lies over a row's description. It sits in its own white bar at the foot of the list, under a black line that runs across the screen, and it shows only while part of a row is really hidden. This is the rule every one of Edwin's plugins follows from 2026-12-19. The rule is written in REF-0009 of the shared docs repo (`../supernote-plugins-common/docs/reference/REF-0009-Screen-Sizes-And-The-Supernote-Models.md`), section "The rule: on a smaller screen a page may scroll", in the bullets dated 2026-12-19. This note links that rule and does not copy it.

> [!quote] As requested (Edwin, 2026-12-19)
> Read /Users/Edwin/Dev/repos/supernote-plugins-common/docs/reference/REF-0009-Screen-Sizes-And-The-Supernote-Models.md ("More below") and REF-0008-Screens-Shared-By-The-Plugins.md ("The drop-down") in the same folder. Build the "More below" bar from the rule, then copy src/DropDown.tsx and its test from supernote-composition-guides and use it for Line width instead of its page.

REF-0009 records why: on 2026-12-19 Edwin saw a guide page where the white band cut a row's description in half, and asked for it to be fixed across all the plugins.

## What happens today
- `ListWindow` in `App.tsx` (about line 184) draws every list. It lays a white band with "▼ More below" over the bottom of the list, with no line along its top (`styles.moreBelow`, about line 902). The band covers whatever row is under it.
- `showsMoreBelow` in `src/plan.ts` (about line 753) shows the band while the list is longer than its window and not scrolled to within `MORE_BELOW_TOLERANCE` (4) of its end. It was built in [[TASK-0065-Compact-Guides-Screen-Old-Guides-First]] (done, under [[FEAT-0004-Guides-Screen-Redesign]]).
- The list has no empty room under its last row, and it reads its position only in `onScroll`.

## Scope
In scope:
1. `ListWindow` and `showsMoreBelow` follow the REF-0009 rule, copied from Composition Guides (`ListWindow` in `src/PanelPicker.tsx`, `showsMoreBelow` with `MORE_BELOW_HEIGHT` in `src/geometry.ts`, its TASK-0022). The checkable parts are in [[TASK-0112-More-Below-Bar-Follows-The-Shared-Rule]].
2. Every list that uses `ListWindow` gets the bar: the guides screen, the fan screen, the Layer page and the Panel edges page.
3. The tests that check the marker follow the new rule, and the README sentence about it.

Out of scope:
- The other plugins. Each builds the rule in its own session (REF-0009).
- Making `src/PanelPicker.tsx` or `src/geometry.ts` shared files here. Only the shape of the code is copied, not the files: this plugin's lists live in `App.tsx`.
- The drop-down's own list. It is drawn by `DropDownHost` ([[TASK-0113-Line-Width-Is-A-Drop-Down]]) and follows REF-0008, not this rule.

## Acceptance
- On a list longer than its window, "▼ More below" sits in a white bar at the foot of the list, with a black line along the bar's top across the whole screen. No row's text shows through or under the bar's words.
- At the end of the list the bar is gone, and the empty room under the last row is bare.
- When every row fits, the bar never shows, even though the list has its empty room under the last row.
- After a drag or a glide that stops at the end of the list, the bar is gone without another touch.

## Verification
Not built yet. The acceptance check is [[TST-0005-Redesigned-Guides-Screen-On-Device]] step 2, whose Expect line states the bar. The computer test for step 2 is in [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]. The look on the tablet is in [[TASK-0096-Run-The-Fixes-On-The-Tablet]].

## Spec-ambiguity check (2026-12-19)
- Terms: "the bar" is the white strip with "▼ More below" at the foot of a list. "The empty room" is the 40 units of blank space under the last row. Both are named in REF-0009. REF-0009 writes the sizes in px; Composition Guides' code uses the same numbers as React Native style units, and this plugin does the same.
- Observable: each acceptance line names what the screen shows at a scroll position.
- Bounded: other plugins and the drop-down's list are out.
- Verifiable: TST-0005 step 2 and the copied list test.
- Conflicts: none with a requirement or ADR. See Impact.
- Sibling search: no issue about "More below" or a covered row (searched `docs/issues/` for "more below", "band", "obscure", "cover").

## Impact
Checked: [[FEAT-0004-Guides-Screen-Redesign]] (done) and its [[TASK-0065-Compact-Guides-Screen-Old-Guides-First]], which made the marker; [[TST-0005-Redesigned-Guides-Screen-On-Device]] step 2; [[TST-0012-Screen-Tests-With-The-SDK-Mocked]], which names the step 2 test; [[FEAT-0010-Line-Width]], whose Line width page uses `ListWindow` today and goes in [[TASK-0113-Line-Width-Is-A-Drop-Down]]; [[TASK-0076-Panel-Edges-Page-With-Ticks]] (doing), whose page uses `ListWindow`. Tensions:
- **FEAT-0004's text changes.** Its line "A line "▼ More below" shows over the bottom of any list" describes build 1.1.10 and stays as history. The rule that is true now is in TST-0005 step 2 and here.
- **The list gets 40 units longer.** A screen that fits exactly today may now scroll by 40 units. The bar does not show then, because the empty room does not count.
- **TASK-0076 is waiting for Edwin's look on 1.2.20.** This task changes the list under the Panel edges page, not the page. Edwin's look on 1.2.20 stays valid for the ticks and the summary line.
- **Phases.** No active phase.

## Risks
Risk scan: no trigger applies. No new package, environment variable, artifact path, long-running step, or security or licence exposure. The code is copied in shape from Composition Guides, not as a shared file, so [[RISK-0010-Copied-Panel-Files-May-Change-In-Their-Own-Repos]] does not cover it.

## Links
- Rule: REF-0009 in `../supernote-plugins-common/docs/reference/REF-0009-Screen-Sizes-And-The-Supernote-Models.md`, "The rule: on a smaller screen a page may scroll"
- Plan: `docs/features/more-below-bar/plan/PLAN.md`
- Task: [[TASK-0112-More-Below-Bar-Follows-The-Shared-Rule]]
- Tests: [[TST-0005-Redesigned-Guides-Screen-On-Device]] step 2, [[TST-0012-Screen-Tests-With-The-SDK-Mocked]]
- Code: `App.tsx` (`ListWindow`, `styles.moreBelow`), `src/plan.ts` (`showsMoreBelow`, `MORE_BELOW_TOLERANCE`), `__tests__/plan.test.ts`, `__tests__/device-checks/screen.test.tsx`, `README.md`
