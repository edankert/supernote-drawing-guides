---
type: "[[feature]]"
id: FEAT-0021
title: "The screens look like Supernote's own plugin, with Cancel and Draw in the title bar"
status: doing
phase:
owner: user:edwin
created: 2026-12-23
updated: 2026-12-23
source: ["Edwin, 2026-12-23, cockpit card 459911c9d164: \"As Supernote does (Recommended)\" and \"All of them before we release them.\"", "Edwin, 2026-12-23, showing Supernote's Sticker plugin: \"use this to fine tune our plugin UX guidelines ... and suggest how we should update our plugins to match this more closer.\""]
goal: "Someone who knows Supernote's own Sticker plugin finds the same title bar, sizes and lines in Drawing Guides."
requirements: []
tasks: ["[[TASK-0131-The-Screens-Take-Over-Supernotes-Look]]", "[[TASK-0132-The-New-Look-Runs-On-The-Tablet]]"]
tests: ["[[TST-0022-Supernotes-Look-On-Device]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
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
- It is two lines high on all three screens, so the rows and the picture do not move when the text changes. Only a text that needs more than two lines makes it higher: a message is never cut off. Text 19, margins 30. No line under it on the composition screen; on the other two the first row's line follows as now.
- It shows one thing at a time, the first of these that applies:
  1. While the page is read or a draw runs: the step at the left and the progress squares at the right, for example "Drawing 47 guides ■■■■□□□".
  2. After a draw that left the screen open: what went wrong.
  3. Otherwise what was found or picked, such as "Found 2 vanishing points.", followed by the reason why "Draw" is grey, if it is.
- The line with what was found leaves the scrolling list, so it is not shown twice.
- A message about one row stays at that row: the full page at "+ New layer", the recognition note and the missing layers at "Layer", and what "Curved" needs at "Type".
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
- [ ] The guides, fan and composition screens have "Cancel" at the left and "Draw" or "Draw Fan" at the right of a black bar. No ✕, and nothing is at the bottom of a page.
- [ ] Every page behind a row has a white bar with ‹ and nothing else to tap.
- [ ] Every status message and the progress squares are in the band under the title bar, and the band keeps its height.
- [ ] During a draw the title says so, and neither word takes a tap. After it the screen closes by itself, as before.
- [ ] The sizes, lines and tick boxes are those of "Design".
- [ ] Everything a person could do on these screens before can still be done.
- [ ] Edwin finds the screens readable on the tablet, and has decided on the bold names.

## Verification
- On the computer, 2026-12-23: 59 suites and 2281 tests pass, `npx tsc --noEmit` is clean. `__tests__/look.test.tsx` checks the sizes, the bar, the band and the ticks. `__tests__/perspectiveLook.test.tsx` and `__tests__/composition/screen.test.tsx` check what each screen shows and what takes a tap before, during and after a draw.
- On the tablet: not yet. Build 1.2.30 is in `MyStyle`, and [[TST-0022-Supernotes-Look-On-Device]] is the second section of the release-test page.

## Links
- Plan: [[docs/features/supernotes-look/plan/PLAN|the plan]]
