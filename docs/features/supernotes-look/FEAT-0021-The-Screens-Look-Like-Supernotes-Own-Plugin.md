---
type: "[[feature]]"
id: FEAT-0021
title: "The screens look like Supernote's own plugin, with Cancel and Draw in the title bar"
status: done
phase:
owner: user:edwin
created: 2026-12-23
updated: 2026-12-28
source: ["Edwin, 2026-12-23, cockpit card 459911c9d164: \"As Supernote does (Recommended)\" and \"All of them before we release them.\"", "Edwin, 2026-12-23, showing Supernote's Sticker plugin: \"use this to fine tune our plugin UX guidelines ... and suggest how we should update our plugins to match this more closer.\""]
goal: "Someone who knows Supernote's own Sticker plugin finds the same title bar, sizes and lines in Drawing Guides."
requirements: []
tasks: ["[[TASK-0131-The-Screens-Take-Over-Supernotes-Look]]", "[[TASK-0132-The-New-Look-Runs-On-The-Tablet]]", "[[TASK-0133-Npm-Test-Leaves-Out-The-Copies-Under-Claude]]", "[[TASK-0142-No-Page-Opens-While-A-Draw-Runs]]", "[[TASK-0155-The-Band-Can-Show-A-Warning]]", "[[TASK-0156-The-Screens-Warn-Before-A-Draw]]", "[[TASK-0161-The-Band-Can-Keep-Room-For-Two-Lines]]", "[[TASK-0169-The-Composition-Page-Scrolls-On-A-Smaller-Supernote]]", "[[TASK-0170-A-Help-Figure-Can-Show-A-Picture]]"]
tests: ["[[TST-0022-Supernotes-Look-On-Device]]", "[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ["independent-reviewer (claude-opus-5-6, fresh context, reviewer 1)", "independent-reviewer (claude-opus-5-6, fresh context, reviewer 2)", "independent-reviewer (claude-opus-5-6, fresh context, round 2)"]
review_date: 2026-12-28
review_verdict: approved
review_round: 2
related: ["[[FEAT-0004-Guides-Screen-Redesign]]", "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]", "[[FEAT-0017-More-Below-Bar-Leaves-Rows-Readable]]", "[[ISS-0008-Sub-Pages-Show-Close-As-Well-As-Back]]", "[[ISS-0010-Fan-Screen-Stays-Open-After-A-Draw]]", "[[ISS-0011-Back-Button-Smaller-Than-Close-And-System-Back]]", "[[ISS-0012-Two-Files-Hold-The-Calls-To-The-Supernote]]", "[[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]"]
---

# The screens look like Supernote's own plugin, with Cancel and Draw in the title bar

## Goal
"Cancel" is at the left of the black title bar and "Draw" at its right, as in Supernote's own Sticker plugin. The ✕ and the wide black button at the bottom are gone. Text, lines and margins get Supernote's sizes. This is part of 2.0.0, because Edwin wants every plugin to have the look before its next release.

The rules for all plugins are in `../supernote-plugins-common/docs/reference/REF-0008-Screens-Shared-By-The-Plugins.md`, and what was measured on Supernote's screens is in REF-0018 there. This note says only what they mean for Drawing Guides.

## Scope
**In:** the guides screen, the fan screen ("One-Point Perspective"), the composition guides screen, and every page behind a row of these.

**Out:**
- The names and icons of the buttons in the Supernote's toolbar and lasso menu.
- What the plugin draws, and where.
- The other four plugins. Each has its own feature note and builds this in its own session.

## Design
Decided on 2026-12-23. All sizes are React Native style units.

**One shared file, `src/Look.tsx`.** It holds the sizes and colours, the title bar, the round ✓ and the square tick box. It imports only `react` and `react-native`, so the other plugins copy it unchanged. Its test is `__tests__/look.test.tsx`. Both halves of this plugin use it, and so does `src/PanelPicker.tsx`.

**The title bar**
- 72 high, as now. The title is in the middle, bold, 21, on one line, and at most 45% of the bar wide.
- A page that does the work has a black bar with white text: "Cancel" at the left and "Draw" (on the fan screen "Draw Fan") at the right, both 18.6 and regular. Each stands at the side margin of 30.
- A page behind a row has a white bar with black text, a black ‹ and a line of 1 under it. It has nothing at the right. These are "Layer", "Panel Edges", "Panel Layers" and the page with the guides of a panel.
- ‹ is a square of 18 with two sides of 2, turned 45 degrees. That comes out at about 13 by 25.
- A word that can't be used now is `#999999` and takes no tap.

**While a draw runs**
- The title says "Drawing…", or "Clearing…" when guides are only taken away.
- "Cancel" and "Draw" are both grey and take no tap. Until now ✕ stayed on, but it only closed the screen: the draw went on behind it. A "Cancel" there would promise to stop it. Timers also stop while the plugin's screen is closed (REF-0010 in supernote-plugins-common), so a draw that waits for one could stop halfway.
- While the page is only read, "Cancel" stays on.
- When a draw has ended and the screen is still open, the word at the left is "Close". The page may have changed, so there is nothing left to cancel. One case keeps "Cancel": on the composition guides screen, when no guide line fits inside the panel, because nothing reached the page.

**The status band.** All messages stand in one white band directly under the title bar, and nothing is left at the bottom of a page. Edwin asked on 2026-12-23 where the status messages should go now that "Draw" has moved up; this is the answer, and Edwin judges it on the tablet. It replaces the sentence of card 459911c9d164 that kept them at the bottom.
- Why there: the word that starts the work and the title "Drawing…" are at the top, so the progress belongs next to them. Supernote's own page also shows its progress in the title bar ("Creating...") and has no line at the bottom.
- It is one line high on all three screens. Only a text that needs more than one line makes it higher, and then what is under it moves down: a message is never cut off. Until build 1.2.31 it was always two lines high, so that nothing would move. Edwin, 2026-12-23, seeing it on the tablet: "do we only have one text line, why would the demarcation line then be so much lower?" Text 19, margins 30. A black line of 1 is under it, over the whole width of the screen, as under a white title bar. Edwin asked for it on 2026-12-23, after seeing build 1.2.30: "I think we need a line under the status message section." The line counts in the height, so the band is 47 high: one text line of 26, 10 above and under it, and the line. It was 43 until the "?" came into the band ([[FEAT-0022-A-Help-Page-Behind-A-Question-Mark]]), which stands at its right on the three main screens.
- It shows one thing at a time, the first of these that applies:
  1. While the page is read or a draw runs: the step at the left and the progress squares at the right, for example "Drawing 47 guides ■■■■□□□".
  2. After a draw that left the screen open: what went wrong.
  3. Otherwise what was found or picked, such as "Found 2 vanishing points.", followed by the reason why "Draw" is grey, if it is.
- The line with what was found leaves the scrolling list, so it is not shown twice.
- On the composition screen the band also says something when there is nothing to report (Edwin, 2026-12-23, card 5b2c0ca70da8: "Say what Draw will do"). The first of these that fits:
  - Some panels have chosen guides or are cleared: "Draws guides in 2 panels." and "Removes the guides from 1 panel." When both are true, both sentences stand there in this order.
  - A panel is selected, and nothing is chosen yet: 'Tap "Guides" to choose its guides.' For several panels: 'Tap "Guides" to choose their guides.'
  - Nothing is selected and nothing is chosen: "Tap a panel to choose its guides."
  - A message about a problem takes the place of these sentences. None of them says anything about guides that are already on the page: the hint that went out on 2026-12-19 did, and was wrong when the page had guides.
- A message about one row stays at that row: the full page at "+ New layer", the recognition note and, on the guides screen, the missing layers at "Layer" (the composition screen says that in the band), and what "Curved" needs at "Type".
- A page behind a row has no band, unless it has something to say now (the panel search on "Panel Layers").

**Text**
- 21 for titles, names, values, buttons and text boxes. 19 for the sentence under a name and for messages, 18 for the sentence of an indented row.
- A name with a sentence under it is bold. A line of a list to pick from is regular. This is on trial: Edwin judges it on the tablet.
- A page title and a button have a capital on every word: "Perspective Guides", "Panel Layers", "Draw Fan", "Clear All". The names of rows and the values to choose from do not change.

**Lines and shapes**
- Lines and borders are 1. Between two lines of a list to pick from, and between the lines of an open drop-down, the line is dotted.
- The side margin is 30.
- A chosen colour square has a black frame of 4 in both halves.
- Where several can be ticked ("Panel Edges", "Panel Layers", the guides of a panel), every row has a square box of 25: black with a white ✓ when ticked, empty when not. "Layer" and the drop-downs keep the round ✓.
- The open list of a drop-down has corners of 5.
- What can't be used now has an opacity of 0.4, also where it was 0.3.

**Not changed:** the rows with a name and sentence at the left and the control at the right, the black fill on the chosen one of two buttons, the ON/OFF switch, "▼ More below", and the progress squares.

**The copies in Comic Panels differ for a while.** `src/PanelPicker.tsx`, `src/DropDown.tsx` and its test are byte copies in supernote-comic-panels. They change here first. `__tests__/shared-files.test.ts` lists them under `DELIBERATE_DIFFERENCES` until Comic Panels has taken them over (its FEAT-0012).

## Impact on earlier decisions
There are no `REQ-*` notes in this project. These decisions change, all by Edwin's answer of 2026-12-23:
- [[FEAT-0004-Guides-Screen-Redesign]] and [[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]] put a ✕ in the title bar and a wide "Draw" button at the bottom.
- [[ISS-0008-Sub-Pages-Show-Close-As-Well-As-Back]] and [[ISS-0011-Back-Button-Smaller-Than-Close-And-System-Back]] stay as they were meant: a page behind a row has only ‹. Its size now follows Supernote's own ‹ and not the ✕.
- [[ISS-0010-Fan-Screen-Stays-Open-After-A-Draw]] does not change.

**Risk scan:** no new dependency, no new setting, no other path and no other run time. No risk note is needed.

## Acceptance
- [x] The guides, fan and composition screens have "Cancel" at the left and "Draw" or "Draw Fan" at the right of a black bar. No ✕, and nothing is at the bottom of a page. (`__tests__/perspectiveLook.test.tsx`, `__tests__/composition/screen.test.tsx`; on the tablet seen on the Composition Guides screen.)
- [x] Every page behind a row has a white bar with ‹ and nothing else to tap. (`__tests__/look.test.tsx`, `__tests__/perspectiveLook.test.tsx`; not looked at on the tablet.)
- [x] Every status message and the progress squares are in the band under the title bar. The band is one line high and grows only for a longer text (narrowed on 2026-12-24 from "keeps its height", after Edwin's request of 2026-12-23, "Design"). (`__tests__/look.test.tsx`; the band seen on the tablet.)
- [x] During a draw the title says so, and neither word takes a tap. No row opens a page then ([[TASK-0142-No-Page-Opens-While-A-Draw-Runs]]). After it the screen closes by itself, as before. (`__tests__/perspectiveLook.test.tsx`, `__tests__/composition/screen.test.tsx`; not looked at on the tablet.)
- [x] The sizes, lines and tick boxes are those of "Design". (`__tests__/look.test.tsx` for the bar, the band and the ticks; `perspectiveLook.test.tsx` and `composition/screen.test.tsx` for the dotted lines, the frame, the corners and the opacity.)
- [x] Everything a person could do on these screens before can still be done, except closing the screen while a draw runs. "Design" takes that away on purpose (named here on 2026-12-24). (`__tests__/device-checks/screen.test.tsx` and `__tests__/composition/screen.test.tsx`.)
- [~] Edwin finds the screens readable on the tablet, and has decided on the bold names. Not decided by Edwin. Edwin used the look from 2026-12-23 and said nothing against the bold names or the place of the band, so both stay as the default (2026-12-24); Edwin can still change them.

## Review

Round 1, 2026-12-24: two independent reviewers, each in a fresh context, on packet review-packet-FEAT-0021-r1 (a diff of 3,049 lines, accepted; it holds build 1.2.30, and the reviewers read the later changes in the working tree). Combined verdict: **changes-requested**. The bar with Cancel and Draw, the message band and the grey words hold.

| # | Refuted claim | Evidence | What was done |
|---|---|---|---|
| 1 | The band is 43 high | The code has 47 since the "?" came into it | "Design" and TASK-0131 say 47 |
| 2 | `look.test.tsx` checks the sizes and lines of "Design" | Solid lines, a thinner frame, other corners and paler words left 159 tests green | New tests in [[TASK-0142-No-Page-Opens-While-A-Draw-Runs]] |
| 3 | During a draw the title says so | The composition "Layer" page could be opened during a draw and showed nothing of it | Code changed in TASK-0142 |
| 4 | Everything a person could do before can still be done | Closing the screen during a draw is gone, on purpose | The criterion names it |

Round 2, 2026-12-24: one independent reviewer, fresh context, on packet review-packet-FEAT-0021-r2. Verdict: **approved**. The four findings are fixed. With solid lines instead of dotted ones 1 and 2 tests failed; with the composition "Layer" row open during a draw 2 failed. The frame, corners and opacity were checked by reading. One old number (43) in TASK-0131 is corrected.

What was independent: fresh contexts, separate sessions, no sight of the author's reasoning. What was not: the model, which is probably the author's.

Round 1 for the work after build 1.2.48 (TASK-0154, TASK-0155, TASK-0156), 2026-12-28: two independent reviewers, each in a fresh context, on packet FEAT-0021-e (a diff of 1,344 lines). Combined verdict: **changes-requested**. Neither found wrong behaviour in the claims they checked. The lasso at the edge of the page, the band and the words of the warnings hold.

| # | Refuted or found | Evidence | What was done |
|---|---|---|---|
| 1 | The tests notice when Draw no longer stops the read of the strokes, on the composition screen | Both: with the stop removed, 151 of 151 tests pass | See [[TASK-0156-The-Screens-Warn-Before-A-Draw]] |
| 2 | The tests notice when the composition screen reads above 500 strokes, when the perspective screen warns while Draw is off, and when panels without lines count | Reviewer 2: each broken, no test fails | See TASK-0156 |
| 3 | A circle shape of the user's between the old guides gives no warning | Reviewer 2 tried it: the prediction says no | Withdrawn: nothing on the Supernote makes such a shape (Edwin, 2026-12-28) |
| 4 | A read that fails halfway counts as nothing read | Reviewer 2, from the code | See TASK-0156 |

What was independent: fresh contexts, separate sessions, no sight of the author's reasoning. What was not: the model, which is probably the author's.

Round 2 for that work, 2026-12-28: one independent reviewer, fresh context, on packet FEAT-0021-f. Verdict: **approved**. The reviewer broke the code for findings 1, 2, 3, 5, 7 and 8, and each time exactly one test failed. For the guard "no warning while Draw is off" the reviewer named the test, and the author ran it: with the guard removed, 1 of 48 tests fails. The circle finding is withdrawn. The reviewer has not seen the removal of the circle code. The hook counted 38 calls against the 15 of a second round.

## Verification
On the computer, `__tests__/look.test.tsx` checks the bar, the band and the ticks, and `__tests__/perspectiveLook.test.tsx` and `__tests__/composition/screen.test.tsx` check what each screen shows before, during and after a draw. On the tablet, screenshots of the Composition Guides screen on 1.2.30 to 1.2.38 (over USB, not kept in the repo) showed the black bar, the message band with its line, bold row names, "Panel layers" with its three names on one line and the closed Line width box. Edwin used the look from 2026-12-23, asked for five changes and got them. The "Perspective Guides" screen's pages and a fan draw were not looked at. [[TST-0022-Supernotes-Look-On-Device]] has a `partial` ledger entry.

Full test run, 2026-12-28, on the code of build 1.2.52 (TASK-0154, TASK-0155 and TASK-0156): `npm test` 46 suites and 1746 tests pass; `npx tsc --noEmit` is clean; eslint gives 0 errors and the 4 old warnings.

Full test run, 2026-12-24, on the code of build 1.2.41: `npm test` 45 suites and 1608 tests pass; `npx tsc --noEmit` is clean; `npx eslint src __tests__ test-support App.tsx index.js` gives 0 errors and 4 old `no-bitwise` warnings; `./gradlew :app:testDebugUnitTest` passes.

## Links
- Plan: [[docs/features/supernotes-look/plan/PLAN|the plan]]
