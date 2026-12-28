---
type: "[[feature]]"
id: FEAT-0013
title: "Fixes from the 1.2.0 release test: guides past a lone line, one back button, no new layer on a full page, a fan screen that closes"
status: done
phase:
owner: user:edwin
created: 2026-12-17
updated: 2026-12-28
source: ["Edwin, 2026-12-17: \"Plan the fixes for the 1.3.0 release\"", "Edwin, 2026-12-17, cockpit card 64e0638992a0 on ISS-0008: fix it after the 1.2.0 release test, \"in the next release with ISS-0007\"", "Edwin, 2026-12-17, cockpit card 99d4db789a1d: answers to open questions 1 and 2, and what else goes into 1.3.0", "Edwin, 2026-12-18, cockpit card f1395b9366f6: open question 3, the fan's Layer row only on a full page", "Edwin, 2026-12-18: \"Can we include the open issues (I think ISS 0003 and 0001 are fixed?) and FEAT-0008 and FEAT-0015 into this release? I think we should have enough information now for ISS-0005 and ISS-0006 has also been implemented now?\"", "Edwin, 2026-12-20, cockpit card 1f3556911945: \"Keep name, rename lasso item: Stay \"Perspective Guides\"; the lasso menu item \"Draw guides\" becomes \"Perspective guides\" (recommended).\"", "Edwin, 2026-12-20, on the sentence \"No guide line fits inside the box\": \"we know in advance we should ask the person to redo the selection or change the panel layers etc. and not allow the user to draw\"", "Edwin, 2026-12-20, on the sentence \"Curved guides need one point…\": \"We know this in advance we should not allow the user to draw\""]
goal: "The four faults Edwin found in the 1.2.0 release test are fixed for 2.0.0: guides run past a lone line inside the panel, the Layer and Panel edges pages show only ‹, the plugin never offers a new layer on a page with no room for one, and the fan screen closes by itself after a good draw. Two open issues are fixed with them: the ‹ is as big as the ✕, and a long leaning horizon line sets the tilt. The lasso menu item that opens the guides screen is called \"Perspective guides\" instead of \"Draw guides\". The guides screen finds the panel when it opens, and keeps Draw greyed out when no guide line would fit or curved guides cannot be drawn."
requirements: []
tasks: ["[[TASK-0092-A-Line-That-Closes-Nothing-Off-Does-Not-Stop-Guides]]", "[[TASK-0093-Sub-Pages-Show-Only-Back]]", "[[TASK-0094-Fan-Screen-Closes-After-A-Good-Draw]]", "[[TASK-0095-New-Layer-Only-When-The-Page-Has-Room]]", "[[TASK-0096-Run-The-Fixes-On-The-Tablet]]", "[[TASK-0111-A-Long-Leaning-Horizon-Line-Sets-The-Tilt]]", "[[TASK-0115-Lasso-Menu-Item-Says-Perspective-Guides]]", "[[TASK-0116-Draw-Stays-Off-Until-The-Guides-Are-Known-To-Fit]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]", "[[TST-0013-Draws-Against-An-In-Memory-Note]]", "[[TST-0014-Template-Tests-On-A-Built-Template-Picture]]"]
fixes: ["[[ISS-0004-A-Long-Leaning-Horizon-Line-Gives-No-Tilt]]", "[[ISS-0007-Guides-Stop-At-A-Lone-Straight-Line-Inside-The-Panel]]", "[[ISS-0008-Sub-Pages-Show-Close-As-Well-As-Back]]", "[[ISS-0009-New-Layer-Offered-When-The-Page-Has-No-Room]]", "[[ISS-0010-Fan-Screen-Stays-Open-After-A-Draw]]", "[[ISS-0011-Back-Button-Smaller-Than-Close-And-System-Back]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ["independent-reviewer (claude-opus-5-6, fresh context, reviewer 1)", "independent-reviewer (claude-opus-5-6, fresh context, reviewer 2)", "independent-reviewer (claude-opus-5-6, fresh context, round 2)"]
review_date: 2026-12-24
review_verdict: approved
review_round: 2
related: ["[[FEAT-0006-Panels-Drawn-On-The-Page]]", "[[FEAT-0004-Guides-Screen-Redesign]]", "[[FEAT-0002-Two-And-Three-Point]]", "[[REL-0003-v1.2.0]]", "[[TST-0003-Guides-From-Marks-On-Device]]", "[[TST-0005-Redesigned-Guides-Screen-On-Device]]", "[[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]]", "[[RISK-0005-Drawing-On-A-Users-Layer]]", "[[FEAT-0012-Guide-Lines-Carry-A-Tag]]", "[[FEAT-0010-Line-Width]]", "[[FEAT-0009-Panel-Edges-From-Several-Layers]]", "[[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]]", "[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]", "[[FEAT-0016-Panel-Found-In-About-A-Second]]", "[[FEAT-0018-Preview-Of-The-Guides-Before-Draw]]"]
---

# Fixes from the 1.2.0 release test: guides past a lone line, one back button, no new layer on a full page, a fan screen that closes

## Goal
Edwin found four faults while he ran the 1.2.0 release test on the tablet on 2026-12-17, and decided each one is fixed in the next release. That release was called 1.3.0 until 2026-12-22 and is now 2.0.0 ([[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]]); quotes and dated answers below keep the old number. On 2026-12-18 he asked to include the open issues too, so two older issues are fixed here as well: the small ‹ ([[ISS-0011-Back-Button-Smaller-Than-Close-And-System-Back]]) and the long leaning horizon ([[ISS-0004-A-Long-Leaning-Horizon-Line-Gives-No-Tilt]]). This feature holds one task per fault, plus the one tablet session for all of 2.0.0. The faults live in features that are finished and released ([[FEAT-0006-Panels-Drawn-On-The-Page]] and [[FEAT-0004-Guides-Screen-Redesign]]), so the fixes get a feature of their own, as [[FEAT-0012-Guide-Lines-Carry-A-Tag]] did for TASK-0073.

## What 2.0.0 holds
2.0.0 holds nine features. The build order across all of them, the size, and what could move to 2.0.1 are in the plan (`plan/PLAN.md`).
- This feature: the four fixes, plus ISS-0011 and ISS-0004, the lasso menu item's new label "Perspective guides" (TASK-0115), and Draw kept off when no guide line would fit (TASK-0116).
- [[FEAT-0016-Panel-Found-In-About-A-Second]]: the template picture is decoded natively. Done.
- [[FEAT-0012-Guide-Lines-Carry-A-Tag]]: every new guide line carries a hidden tag (`pg1|…` in the line's `userData`) naming its draw and its kind.
- [[FEAT-0010-Line-Width]]: a "Line width" row with every Supernote pen size and two thinner ones. It needs the tag of FEAT-0012.
- [[FEAT-0009-Panel-Edges-From-Several-Layers]]: the "Panel edges" page ticks any number of layers and the template. Built last of the build work, so it can move to the next release without undoing anything.
- [[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]]: a recognition note draws guides as a PDF does. Added by Edwin on 2026-12-18.
- [[FEAT-0015-Undo-A-Drawing-With-One-Tap]]: one undo takes a whole drawing away. Added by Edwin on 2026-12-18. It needs the tag of FEAT-0012.
- [[FEAT-0017-More-Below-Bar-Leaves-Rows-Readable]]: "▼ More below" sits in a bar under the list instead of over a row. Planned for 2.0.0; added by Edwin on 2026-12-19.
- [[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]: the composition guides move into this plugin, which is then called Drawing Guides. Decided by Edwin on 2026-12-22.

How a release target is recorded here: each feature says "Planned for 2.0.0" in its note or its plan, and the `release:` field stays empty. The release note, REL-0004, is written at release preparation (`tools/skills/release-prep/SKILL.md`, step 3), and the `release:` fields point to it from then on, as FEAT-0006 does for 1.1.0. The project has no active phase, so `phase:` stays empty too.

## Scope
In scope, one task each:
1. **Guides stop at a lone line inside the panel** ([[ISS-0007-Guides-Stop-At-A-Lone-Straight-Line-Inside-The-Panel]]). A straight line, or an X, that closes nothing off no longer stops the guides, on any layer. A closed shape stops them only when it is on a panel-edge source: the template, or a layer chosen under "Panel edges" (Edwin, 2026-12-17, open question 1). A closed shape on any other layer does not stop them. Task: [[TASK-0092-A-Line-That-Closes-Nothing-Off-Does-Not-Stop-Guides]].
2. **The Layer and Panel edges pages show ✕ next to ‹, and the ‹ is small** ([[ISS-0008-Sub-Pages-Show-Close-As-Well-As-Back]], [[ISS-0011-Back-Button-Smaller-Than-Close-And-System-Back]]). On those two pages the bar shows only ‹, and the ‹ is drawn as big as the ✕. Task: [[TASK-0093-Sub-Pages-Show-Only-Back]].
3. **The fan screen stays open after a good draw** ([[ISS-0010-Fan-Screen-Stays-Open-After-A-Draw]]). The "One-point perspective" screen closes by itself, as the guides screen does. Task: [[TASK-0094-Fan-Screen-Closes-After-A-Good-Draw]].
4. **"+ New layer" on a page that has no room** ([[ISS-0009-New-Layer-Offered-When-The-Page-Has-No-Room]]). A new layer takes the lowest free layer id of 1, 2 and 3. When none is free, the plugin offers no new layer and says why in a plain sentence. On such a page with no "Guides" layer, the fan screen shows a "Layer" row that starts on the layer the user is drawing on, and a tap opens the Layer page (Edwin, 2026-12-17, open question 2). Task: [[TASK-0095-New-Layer-Only-When-The-Page-Has-Room]].
5. **A long leaning horizon line with one line across it gives no tilt** ([[ISS-0004-A-Long-Leaning-Horizon-Line-Gives-No-Tilt]]). Its lean tilts the horizon, as a small cross's does, when the bars cross within 20 degrees of a right angle. This reverses Edwin's "Do not change the cross rule, mark for future" of 2026-12-15; on 2026-12-18 he chose to build it in this release (open question 4). Task: [[TASK-0111-A-Long-Leaning-Horizon-Line-Sets-The-Tilt]].
6. **The tablet session** for the whole 2.0.0 build: the steps these fixes change, and the tag's look on the tablet, in the same session as the checks of FEAT-0010, FEAT-0009, FEAT-0008 and FEAT-0015. Task: [[TASK-0096-Run-The-Fixes-On-The-Tablet]].
7. **The lasso menu item says "Perspective guides".** With Composition Guides installed, whose lasso item is "Composition", "Draw guides" no longer says which guides it draws. Edwin decided on 2026-12-20 (cockpit card 1f3556911945) that the plugin keeps its name "Perspective Guides" and only the lasso item's label changes. (The plugin was named Drawing Guides later, on 2026-12-22.) The button id, 400, stays. Task: [[TASK-0115-Lasso-Menu-Item-Says-Perspective-Guides]]. (Since 2026-12-28 it says "Perspective", [[TASK-0150-The-Buttons-Have-The-Same-Names-In-The-Toolbar-And-The-Lasso-Menu]].)
8. **Draw stays off when no guide line would fit, before the tap.** Today the user can tap Draw, wait two or three seconds, and then read "No guide line fits inside the box" with nothing drawn. Edwin decided on 2026-12-20 that this is known in advance, so the user should not be allowed to draw. The guides screen finds the panel and cuts the guides when it opens, and again when a row that changes the result changes. While that runs, Draw is greyed out and the line above it shows the reading steps. When no line fits, a sentence says to select the marks again or change the ticks under "Panel edges". Draw then reuses what was found, so the draw itself is shorter. The same task checks that "Lines: Curved" greys out Draw for every case the draw would refuse. This task builds the early panel finding that [[FEAT-0018-Preview-Of-The-Guides-Before-Draw]] will reuse; FEAT-0018 stays after 2.0.0. Task: [[TASK-0116-Draw-Stays-Off-Until-The-Guides-Are-Known-To-Fit]].

Not in scope:
- Tone Fill has the same layer fault as item 4. It is filed in that repo as `supernote-tone-fill` ISS-0003 and is fixed there, not here.
- Open work that stays out of 2.0.0, as of 2026-12-18:
  - [[FEAT-0014-Multiple-Fish-Eyes-In-One-Drawing]] (several fish-eyes in one draw, size L). It needs a new rule to tell a row of crosses from a box, and a way to cut one ball's curves at another. Edwin did not name it on 2026-12-18.
  - TASK-0042, saving the page as a template, is parked by Edwin since 1.1.0 ("this works satisfactory").
- Closed on 2026-12-18, with the evidence in each note, so they need no task: [[ISS-0001-Curved-Guides-For-Four-Point-And-Fish-Eye]] (built by [[FEAT-0003-Curved-Guides]]), [[ISS-0003-A-Draw-Stops-While-The-Tablet-Sleeps]] (the keep-awake request of TASK-0070), [[ISS-0005-What-The-Pen-Events-Deliver-Is-Not-Known]] (answered by supernote-event-probe) and [[ISS-0006-Composition-Guides-Plugin-For-Later]] (built in its own repo).

## Acceptance
- [x] On a Sketchbook page with an X drawn on "Main Layer" in the middle, guides drawn from three marks lower down run past the X up to the Sketchbook frame ([[TST-0003-Guides-From-Marks-On-Device]] step 10). (`draw.test.tsx`, "TST-0003.10". On the tablet on 2026-12-23, 1.2.30, guides ran through a cross on a comic page panel, not a Sketchbook page.)
- [x] A closed square of straight lines at least 4 px wide inside the panel keeps the guides out when its layer is a panel-edge source, and has guides running through it when its layer is not. (`draw.test.tsx`, the "Edwin 2026-12-17" cases. The tablet showed the first half on 2026-12-23: a closed square kept the guides out.)
- [x] A straight line at least 4 px wide that touches the panel's edge still splits the panel, and a closed shape of such lines around the marks still becomes the panel. The width was added on 2026-12-24: thinner dark lines are ignored since [[TASK-0119-Straight-Lines-Under-4-px-Are-Not-Panel-Borders]] (the decision of 2026-12-11 in [[FEAT-0006-Panels-Drawn-On-The-Page]], open question 1). (`__tests__/pixels.test.ts`; not looked at on the tablet.)
- [x] The "Layer" and "Panel edges" pages show ‹ at the left of the bar and no ✕. Narrowed on 2026-12-24: the second sentence, that the main screens still show ✕, was replaced by "Cancel" in [[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]. (`__tests__/device-checks/screen.test.tsx` and `__tests__/perspectiveLook.test.tsx`; not looked at on the tablet.)
- [x] After a good "Draw fan", the progress bar fills and the "One-point perspective" screen closes by itself. A failed draw keeps the screen open with its sentence. Narrowed on 2026-12-24: a draw with "Old guides: Keep" closes too since TASK-0117. (`draw.test.tsx`, "TST-0005.30"; not looked at on the tablet.)
- [x] On a page whose layer ids 1, 2 and 3 are all in use, the Layer page shows "+ New layer" greyed out with a sentence saying the page has no room for another layer. No draw on such a page shows the SDK's text "insertLayer failed: … (code 107)". (`screen.test.tsx`, "TST-0005.18 (step 28)", and `draw.test.tsx`, "TST-0005.28"; not looked at on the tablet.)
- [x] On such a page with no "Guides" layer, the fan screen shows a "Layer" row on the current layer. "Draw fan" draws the fan there, and "Old guides: Replace" removes only the plugin's guides on that layer, never the user's lines. (`screen.test.tsx`, "TST-0005.29", and the fan tests of TASK-0095 in `draw.test.tsx`; not looked at on the tablet.)
- [x] On a page that has layer ids 1 and 3 but not 2, a new layer gets id 2. (`draw.test.tsx`, "TST-0005.28 (step 28, computer part)"; not looked at on the tablet.)
- [~] The ‹ on the Layer page is about as wide and as tall as the ✕ on the main guides screen, with strokes about as thick. Not looked at on the tablet; left out on 2026-12-24 (Edwin asked for the minimum of testing). The ✕ is gone. Computer test: the ‹ shape test in `__tests__/look.test.tsx`.
- [x] A one-point cross whose flatter bar is longer than 250 px and leans tilts the horizon by that lean, when its two bars cross within 20 degrees of a right angle and the flatter bar leans at most 30 degrees (narrowed on 2026-12-24: outside these limits the cross gives no tilt). (`__tests__/marks.test.ts`; not looked at on the tablet.)
- [x] `npm test` passes. Narrowed on 2026-12-24 from "and CI is green": CI runs after a push, and Edwin has not asked for one. CI was last green on 2026-12-19, for the code up to TASK-0111.

## Review

Round 1, 2026-12-24: two independent reviewers, each in a fresh context, on packet review-packet-FEAT-0013-r1. Combined verdict: **changes-requested**. The fixes hold: guides past an X, the back button, the full page, layer id 2 and the closing fan screen.

| # | Refuted claim | Evidence | What was done |
|---|---|---|---|
| 1 | A closed square or a line keeps the guides out | Not when the line is thinner than 4 px (TASK-0119) | Criteria 2 and 3 name the width |
| 2 | A long leaning bar tilts the horizon | Only when the bars cross within 20 degrees of a right angle | The criterion and scope item 5 say so |

Also changed: scope item 7 says that the plugin was renamed later.

Round 2, 2026-12-24: one independent reviewer, fresh context, on packet review-packet-FEAT-0013-r2. Verdict: **changes-requested**. Finding 1 is fixed. Finding 2 was fixed in part: the criterion now named the 20 degrees, but not that a bar leaning more than 30 degrees gives no tilt. The author then added that limit, as the reviewer asked. No reviewer has checked that sentence. Whether this closes the review is Edwin's decision.

Outcome, 2026-12-28: Edwin approved closing it on cockpit card 41f056e00346 ("Yes, close them"), without a further reviewer run. The sentence corrected after round two has been read by no reviewer. The `review_verdict` is Edwin's approval; the reviewer of round two returned `changes-requested`.

What was independent: fresh contexts, separate sessions, no sight of the author's reasoning. What was not: the model, which is probably the author's.

## Verification
Closed on 2026-12-24 on computer tests, at Edwin's request. The tablet showed one of the fixes: guides run past a cross (ISS-0007). The rule that stays: ink that closes nothing off never stops the guides; a closed shape stops them only on a ticked layer or the template (Edwin, 2026-12-17 and 2026-12-23). The fan screen, a full page, the "Layer" page and the long leaning horizon were not looked at on the tablet.

Full test run, 2026-12-24, on the code of build 1.2.41: `npm test` 45 suites and 1608 tests pass; `npx tsc --noEmit` is clean; `npx eslint src __tests__ test-support App.tsx index.js` gives 0 errors and 4 old `no-bitwise` warnings; `./gradlew :app:testDebugUnitTest` passes.

## Links
- Plan, with the build order for all of 2.0.0: [[PLAN|plan/PLAN.md]]
- Issues fixed: [[ISS-0007-Guides-Stop-At-A-Lone-Straight-Line-Inside-The-Panel]], [[ISS-0008-Sub-Pages-Show-Close-As-Well-As-Back]], [[ISS-0009-New-Layer-Offered-When-The-Page-Has-No-Room]], [[ISS-0010-Fan-Screen-Stays-Open-After-A-Draw]]
- Tasks: [[TASK-0092-A-Line-That-Closes-Nothing-Off-Does-Not-Stop-Guides]], [[TASK-0093-Sub-Pages-Show-Only-Back]], [[TASK-0094-Fan-Screen-Closes-After-A-Good-Draw]], [[TASK-0095-New-Layer-Only-When-The-Page-Has-Room]], [[TASK-0096-Run-The-Fixes-On-The-Tablet]], [[TASK-0111-A-Long-Leaning-Horizon-Line-Sets-The-Tilt]], [[TASK-0115-Lasso-Menu-Item-Says-Perspective-Guides]], [[TASK-0116-Draw-Stays-Off-Until-The-Guides-Are-Known-To-Fit]]
- Shared layer facts: `../supernote-plugins-common/docs/reference/REF-0002-Layers.md`
- Code: `src/pixels.ts`, `src/supernote.ts` (`prepareTemplateRegion`, `readPageStrokes`, `drawSegments`), `src/plan.ts` (`resolveLayerChoice`, `chooseGuidesLayer`, `defaultLayerChoice`, `fanRows`, `closesAfterDraw`, `afterDrawMessage`), `App.tsx` (`TitleBar`, the fan screen's `draw`, `finishDraw`, the Layer page)

## Impact analysis (2026-12-17)
Checked: [[FEAT-0006-Panels-Drawn-On-The-Page]] (scope and open questions 1 and 2), [[FEAT-0004-Guides-Screen-Redesign]] (scope items 8 and 12, acceptance), [[FEAT-0002-Two-And-Three-Point]] and its waiver on [[TST-0003-Guides-From-Marks-On-Device]], [[FEAT-0012-Guide-Lines-Carry-A-Tag]], [[FEAT-0009-Panel-Edges-From-Several-Layers]], [[FEAT-0010-Line-Width]], [[ADR-0001-Line-Widths-Shared-By-The-Drawing-Plugins]], and the risks [[RISK-0003-New-SDK-Calls]], [[RISK-0005-Drawing-On-A-Users-Layer]] and [[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]]. The project has no `REQ-*` notes and no phases apart from the parking lot. Rechecked after Edwin's answers of 2026-12-17.
- **No contradiction with a decision.** FEAT-0006 open question 1 keeps a closed shape around the marks as the panel; item 1 keeps that. FEAT-0004 scope item 12 already says the screen closes after a good draw; item 3 extends it to the fan screen, which FEAT-0004's acceptance names as [[ISS-0010-Fan-Screen-Stays-Open-After-A-Draw]].
- **Edwin's rule for closed shapes needs no new setting.** The walls the guides stop at come only from the template and the layer chosen under "Panel edges" (`readPageStrokes`). A closed shape on another layer is never read, so it already lets guides through. FEAT-0009 makes the choice a set of ticks; the same rule holds on the ticked layers. TASK-0092 therefore does not wait for FEAT-0009 ("Order with FEAT-0009" in that task).
- **The fan screen can now draw on a user's layer (RISK-0005).** Today the fan only draws on its own "Guides" layer, and "Replace" empties that whole layer. On a full page item 4 lets the fan draw on a layer the user picks. There, "Replace" must remove only the plugin's guides, as the guides screen does, or it would delete the user's drawing. TASK-0095 states this and tests it.
- **The four features in 1.3.0 change the same code.** `prepareTemplateRegion`: TASK-0092 and TASK-0075. The "Panel edges" page: TASK-0093 and TASK-0076. `pageStrokeKind`: TASK-0078 and TASK-0074. The fan screen's rows and sub-pages: TASK-0095 and TASK-0079. Each pair is ordered by a `depends:` on the later task, so no task is built against code that is about to change under it.
- **The guides screen gets one more row.** FEAT-0010 adds "Line width", and on a full page the fan screen gets "Layer" from item 4. FEAT-0010's note covers the compact screen ("One more row on the compact screen").
- **Released notes stay as they are.** FEAT-0004 and FEAT-0006 are `done` and released, so no task is added to them (ADR-0048).
- **Risk scan.** Two triggers apply. Item 1 adds a pass over the page grid to every draw that finds a panel, a runtime increase; [[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]] covers the panel's draw time, and [[TASK-0092-A-Line-That-Closes-Nothing-Off-Does-Not-Stop-Guides]] logs the new step's time. Item 4 lets the fan draw on a user's layer; [[RISK-0005-Drawing-On-A-Users-Layer]] covers it, and TASK-0095 never empties such a layer. No other trigger applies: no new dependency, environment variable, path, or credential.

## Impact analysis (2026-12-18, the two issues added)
Checked: [[FEAT-0004-Guides-Screen-Redesign]] (the title bar), [[FEAT-0007-Floor-Grid-And-Tilted-Uprights]] and [[TASK-0055-Tilted-Horizon-From-The-Flatter-Bar-Of-A-Cross]] (the cross rule), `../supernote-plugins-common/docs/reference/REF-0008-Screens-Shared-By-The-Plugins.md` (the shared title bar).
- **ISS-0004 reverses a decision of Edwin's.** On 2026-12-15 he said "Do not change the cross rule, mark for future". His request of 2026-12-18 to include the open issues covers it, and his answer to open question 4 the same day settles it: the rule is built in 1.3.0.
- **ISS-0011 is one of six.** The same small ‹ is in five other plugins. The size rule belongs in the shared REF-0008; TASK-0093 links to it and does not copy it.
- **Risk scan.** No trigger applies: no new dependency, setting, path, slower step or exposure.

## Impact analysis (2026-12-20, the lasso item's label)
Checked: [[TASK-0010-Draw-Guides-Lasso-Button]] (the button and its id), [[TASK-0034-User-Guide-Licence-And-Version]] (the README and `desc`), [[TASK-0037-Redraw-The-Plugin-Icon]] (the lasso menu picture), [[FEAT-0004-Guides-Screen-Redesign]] (the screen's title "Perspective guides"), and every acceptance check that taps the item.
- **No contradiction.** No note requires the words "Draw guides". The guides screen's title already says "Perspective guides", so the menu item and the screen it opens now use the same words.
- **The button id must not change.** The Supernote remembers buttons by id (`src/buttons.ts`), so TASK-0115 changes only the `name`.
- **Eleven acceptance check notes change their wording.** Only the steps that tap the menu item change; no expected result moves. The run sheets of 2026-12-17 are records and stay.
- **The README picture goes stale.** `docs/images/lasso-draw-guides.png` shows "Draw guides" and can be retaken only on the tablet. It is a follow-up for Edwin in the tablet session, not a blocker.
- **Risk scan.** No trigger applies: no new dependency, setting, path, slower step or exposure.

## Impact analysis (2026-12-20, Draw off before the tap)
Checked: [[FEAT-0004-Guides-Screen-Redesign]] (the progress line and the screen that stays open after a message), [[TASK-0029-Form-Layout-And-Controls]], [[FEAT-0003-Curved-Guides]] (`CURVED_NEEDS_MESSAGE` and Draw disabled), [[FEAT-0009-Panel-Edges-From-Several-Layers]] (the ticks that decide the panel), [[FEAT-0016-Panel-Found-In-About-A-Second]] and its cancelled [[TASK-0100-Remember-Template-Ink-Maps-And-Read-Early]], [[FEAT-0018-Preview-Of-The-Guides-Before-Draw]], [[FEAT-0015-Undo-A-Drawing-With-One-Tap]] ([[TASK-0114-A-Draw-Waits-For-The-Page-After-It-Opens-The-Guides-Layer]]), and [[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]].
- **No contradiction with a decision.** TASK-0029 says the screen stays open after a message such as "No guide line fits inside the box"; it still does, and the sentence now shows before the tap. FEAT-0004's "Reading the template" step keeps its words and moves to the screen's opening.
- **The early read was planned once before.** Cancelled TASK-0100 also started the template read when the screen opens. Edwin dropped it for its ink-map files, not for the early read. TASK-0116 builds the early read alone, by Edwin's decision of 2026-12-20.
- **FEAT-0018 needs the same early finding.** TASK-0116 builds it; FEAT-0018 reuses it after 1.3.0. Both notes say so. FEAT-0018 is not moved into 1.3.0.
- **The Curved check can disagree with the draw today.** The screen checks against the first lassoed frame or the whole page; the draw uses every frame or the template panel. TASK-0116 lists three gaps found by reading the code and closes them.
- **Five acceptance check notes change.** TST-0005, TST-0004, TST-0015 and TST-0009 move "Reading the template" from the draw to the screen's opening; TST-0014's computer tests follow. TASK-0116 names the steps.
- **Risk scan.** One trigger applies: the page is read when the screen opens and again on each change of the "Panel edges" ticks, so a screen closed without drawing now costs a read, and a draw gets shorter by the same time. [[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]] covers it. No other trigger applies.

## Open questions
1. **Should guides run through a closed shape drawn inside the panel?** Answered by Edwin on 2026-12-17: no, a closed shape still stops them, but "only for a closed shape which is in a layer which is marked as a layer which contains the panels to stop drawing at". Built as Scope item 1 and [[TASK-0092-A-Line-That-Closes-Nothing-Off-Does-Not-Stop-Guides]], "Which ink can stop the guides".
2. **What does the fan screen do on a full page that has no "Guides" layer?** Answered by Edwin on 2026-12-17: "It needs to open the page and allow to select a layer, default to current layer." Built as Scope item 4 and [[TASK-0095-New-Layer-Only-When-The-Page-Has-Room]], item 6. The guides screen starts on the current layer on such a page as well, so both screens behave alike.
3. **Should the fan screen show its "Layer" row on every page, or only on a full page with no "Guides" layer?** Answered by Edwin on 2026-12-18 (cockpit card f1395b9366f6): only on a full page with no room for a "Guides" layer, option (a). Built as [[TASK-0095-New-Layer-Only-When-The-Page-Has-Room]], item 6. The options were: (a) only on such a full page. Everywhere else the fan goes on its own "Guides" layer, as in 1.2.0, and the screen keeps its short list of rows. (b) On every page in a note, as on the guides screen. The row would then start on "Guides" where the page has room for it and on the current layer where it does not; starting on the current layer everywhere would change where every fan goes. Recommendation: (a), because it changes only the case Edwin asked about. TASK-0095 builds (a) unless Edwin says otherwise.
4. **Should ISS-0004 go into 1.3.0, now that Edwin asked to include the open issues?** Answered by Edwin on 2026-12-18 (cockpit card 54e942c19747): "Build it in 1.3.0", option (a). Built as [[TASK-0111-A-Long-Leaning-Horizon-Line-Sets-The-Tilt]]. The question was: on 2026-12-15 he said "Do not change the cross rule, mark for future". The rule planned in [[TASK-0111-A-Long-Leaning-Horizon-Line-Sets-The-Tilt]] is the one suggested in ISS-0004 and never agreed: two lines crossing at roughly right angles count as a "+" at any length when they are the only two lines left, and the flatter one sets the tilt. Options: (a) build that rule in 1.3.0; (b) keep the 2026-12-15 decision and leave ISS-0004 for later. Recommendation: (a), because it only changes the case of exactly two long crossing lines, which gives no tilt today.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-17 (user:edwin)
> 3 questions
> → Accept:
> 1. ISS-0007 fix (TASK-0092): should guides run through a closed shape drawn inside the panel, such as a window or an inset panel? The plan lets guides pass only ink that closes nothing off (a lone line, an X); a closed shape still stops them. → Stop at it: Recommended, as planned. A lone line or an X no longer stops the guides; a closed shape inside the panel still does, so a drawn window keeps its inside free. — Only for a closed shape which is in a layer which is marked as a layer which contains the panels to stop drawing at.
> 2. ISS-0009 fix (TASK-0095): on a page with all five layers and no "Guides" layer, what should the fan screen ("Draw fan") do? → It needs to open the page and allow to select a layer, default to current layer.
> 3. What goes into 1.3.0 besides the four fixes (FEAT-0013)? → Fixes + more: Also plan FEAT-0010 (line width) and/or FEAT-0009 (panel edges from several layers) into 1.3.0; say which in a note. — And FEAT 0012 and possibly more.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-18 (user:edwin)
> Fan screen (TASK-0095): should its new "Layer" row show on every page, or only on a full page that has no room for a "Guides" layer?
> → Accept — option 1: Full page only: Recommended, as planned. Only the case you asked about changes; on every other page the fan still draws on its own "Guides" layer.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-18 (user:edwin)
> 4 questions
> → Accept:
> 1. ISS-0004 (a long leaning horizon line with one line across it gives no tilt): on 2026-12-15 you said "Do not change the cross rule, mark for future". Should it now be built in 1.3.0 (TASK-0111)? → Build it in 1.3.0: Recommended. It only changes the case of exactly two long crossing lines, which gives no tilt today.
> 2. FEAT-0015 (undo a drawing with one tap) was to wait until Composition Guides' undo check passed on the tablet, which hasn't happened. Build it in 1.3.0 anyway? → Build, check early: Recommended. Build it, run the undo check first in the early tablet sitting; if that fails, FEAT-0015 moves to 1.3.1. — I thought this did pass, can you check the common supernote plugin project?
> 3. FEAT-0008 and FEAT-0015 both rest on tablet behaviour nobody has seen yet. Add an early tablet sitting midway through 1.3.0, so 1.3.0 has two sittings instead of one? → One sitting only: Everything is tried at the end in TASK-0096; a surprise there costs more rework.
> 4. FEAT-0008: drawing guides in a real-time recognition note may empty its undo history, as it does in a standard note. If so, is that acceptable in 1.3.0? → Accept, say so: Recommended. Ship it, tell the user on screen that undo is cleared, and move to the sticker route later.
