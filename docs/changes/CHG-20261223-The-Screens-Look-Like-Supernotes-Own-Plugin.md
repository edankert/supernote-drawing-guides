---
type: "[[change]]"
id: CHG-20261223-The-Screens-Look-Like-Supernotes-Own-Plugin
title: "Cancel and Draw are in the title bar, messages stand right under it, and the text has Supernote's sizes"
status: merged
owner: user:edwin
created: 2026-12-23
updated: 2026-12-23
source: ["Edwin, 2026-12-23, cockpit card 459911c9d164: \"As Supernote does (Recommended)\" and \"All of them before we release them.\"", "Edwin, 2026-12-23: \"Can you also consider where we should show the status messages then?\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0131-The-Screens-Take-Over-Supernotes-Look]]", "[[TASK-0132-The-New-Look-Runs-On-The-Tablet]]", "[[TST-0022-Supernotes-Look-On-Device]]"]
---

# Cancel and Draw are in the title bar, messages stand right under it, and the text has Supernote's sizes

## Summary
"Draw" has moved from the bottom of every screen to the top right, and "Cancel" at the top left replaces the ✕. All messages and the progress squares stand in one band right under the title bar, with a line under it. Text, lines and margins have the sizes of Supernote's own Sticker plugin, so the names of rows are smaller and bold and the lines are thinner. What the plugin draws has not changed. Build 1.2.30 was the first with it. Build 1.2.31 adds the line under the messages, build 1.2.32 makes the band one line high, and in build 1.2.33 the band of "Composition Guides" says what "Draw" will do. Edwin asked for all three after seeing the builds on the tablet. In build 1.2.34 a cleared panel on "Composition Guides" keeps a whole border on the picture and is evenly grey when selected again ([[TASK-0134-A-Cleared-Panel-Shows-Clean-On-The-Picture]]), and build 1.2.35 closes a white line of one pixel that was left in that grey. Build 1.2.36 adds a round "?" under "Draw" that opens a help page ([[FEAT-0022-A-Help-Page-Behind-A-Question-Mark]]); the band is 4 units higher for it. The tablet checks are not finished. It is planned for release 2.0.0.

## Impact
- [[SUR-0001-Guides-Screen]]: "Cancel" is at the top left where ✕ was, and "Draw" is at the top right. Nothing is at the bottom any more.
- [[SUR-0001-Guides-Screen]]: What was found, the progress squares and every other message stand in one band under the title bar.
- [[SUR-0001-Guides-Screen]]: During a draw the title says "Drawing…", and "Cancel" and "Draw" are grey. Until now ✕ closed the screen while the draw went on behind it.
- [[SUR-0001-Guides-Screen]]: The pages "Layer" and "Panel Edges" have a white bar with ‹. "Panel Edges" shows a square box on every line, also on those that are not ticked.
- [[SUR-0002-Fan-Screen]]: The same bar and band, with "Draw Fan" at the top right.
- [[SUR-0003-Composition-Guides-Screen]]: The same bar and band. The title says "Clearing…" when guides are only taken away. "Panel Layers" and the guides of a panel have square boxes.
- [[SUR-0001-Guides-Screen]]: A round "?" under "Draw" opens the page "Perspective Help".
- [[SUR-0002-Fan-Screen]]: A round "?" under "Draw Fan" opens the page "Perspective Help".
- [[SUR-0003-Composition-Guides-Screen]]: A round "?" under "Draw" opens the page "Composition Help".
- For developers: `src/Look.tsx` holds the sizes, the title bar, the band and the ticks. The other four plugins are to copy it. `src/PanelPicker.tsx` and `src/DropDown.tsx` differ from their copies in Comic Panels until that plugin takes them over.

## Evidence
- `npm test` on 2026-12-23: 44 suites and 1539 tests of this project pass (`npm test` on that day also counted 18 old test files from a copy of the repo under `.claude/worktrees`, [[TASK-0133-Npm-Test-Leaves-Out-The-Copies-Under-Claude]]). `npx tsc --noEmit` is clean, and `npx eslint` on the plugin's own folders gives no errors. New tests: `__tests__/look.test.tsx` and `__tests__/perspectiveLook.test.tsx`.
- Build 1.2.36 (versionCode 112), md5 `4967c598b9087845794bf20298ef049a`. Before it: build 1.2.35 (versionCode 111), md5 `49dc7ecc30b9c24b70b9e01bc6d2d3c6`, build 1.2.34 (versionCode 110), md5 `1b69454ddd24ddec0ef383a8a4d2f415`, build 1.2.33 (versionCode 109), md5 `3040d94978057342f6e8d05d79cdab68`, build 1.2.32 (versionCode 108), md5 `661ad63feffd035c8a24cee0832b9b72`, build 1.2.31 (versionCode 107), md5 `d71e7da24670b7005844971af203cd8a`, and build 1.2.30 (versionCode 106), md5 `061cd45cf49496a53889fc9bb16ac1b0`.
- Not seen on the tablet yet: [[TST-0022-Supernotes-Look-On-Device]].

## Documentation Coverage (All Types Considered)
- features: new
- requirements: not-applicable
- tasks: new
- issues: not-applicable
- tests: new
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Follow-ups
- [ ] `docs/images/guides-screen.png` shows the old look. A new picture is taken in the tablet session.
- [ ] Tone Fill, Figure Guides, Layer Tools and Comic Panels take the look over before their next release, each in its own repo.
