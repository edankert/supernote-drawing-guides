---
type: "[[feature]]"
id: FEAT-0025
title: "Drawing Guides in a landscape note"
status: done
phase:
owner: user:edwin
created: 2026-12-30
updated: 2026-12-30
source: ["Edwin, 2026-12-30: \"One more new feature is to add landscape mode. (do we need to ask which side of the supernote is up or is this always the left or the right side?) Landscape mode for the actual generation of the guides, not for the guide pages they can stay in portrait mode. (The automatic landscape vs portrait mode option really shows the screen in portrait mode but then over the full width, allowing to scroll the page, so this is not what I would call landscape mode, more big portrait mode) So in this case the user simply has to set portrait vs landscape or when up/down is? Research to see how others are using the supernote in landscape mode and suggest how to implement this.\""]
goal: "An artist who draws in a landscape note gets guides the right way round, without setting anything."
requirements: []
tasks: ["[[TASK-0175-Guides-Land-In-Their-Place-On-A-Landscape-Note]]", "[[TASK-0176-Every-Page-Of-The-Plugin-Works-On-A-Sideways-Tablet]]", "[[TASK-0177-The-More-Below-Bar-Is-Bold-And-In-The-Middle]]", "[[TASK-0178-An-Open-List-Shows-More-Below]]", "[[TASK-0179-Every-List-Stands-At-The-Right-Place]]", "[[TASK-0180-Guides-Are-Full-Size-However-The-Tablet-Is-Held]]", "[[TASK-0182-The-Supernote-Says-How-Large-The-Guides-Are]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ["independent-reviewer (claude-opus-5-6, fresh context, reviewer 1)", "independent-reviewer (claude-opus-5-6, fresh context, reviewer 2)"]
review_date: 2026-12-30
review_verdict: approved
review_round: 1
related: ["[[FEAT-0002-Two-And-Three-Point]]", "[[FEAT-0007-Floor-Grid-And-Tilted-Uprights]]", "[[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]]"]
---

# Drawing Guides in a landscape note

## Goal
An artist makes a landscape note, holds the Supernote sideways and draws a wide picture. All guides of the plugin come out the right way round there: perspective, composition and ovals.

## How landscape works on the Supernote
In Edwin's words (2026-12-30): "the note can be created either in portrait or in landscape. When portrait chosen, it shows the full page when the device is held in a portrait position, if the device is held in a landscape position up/down the toolbar moves the side it was when in portrait position and a scroll bar appears making the picture bigger and a scrollbar allows for scrolling. When landscape chosen, it shows the full page when the device is held in a landscape position, if the device is held in a portrait position up/down the toolbar moves the side it was when in landscape position and a scroll bar appears making the picture bigger and a scrollbar allows for scrolling."

So the note itself says which way is up. The user does not have to set anything. The way the tablet is held does not change the page, but it does change the size at which the Supernote inserts new guides. Build 2.0.4 missed that: on a landscape note with the tablet upright, the guides came out at three quarters of their size ([[TASK-0180-Guides-Are-Full-Size-However-The-Tablet-Is-Held]]).

## Proposal
**No new row and no landscape setting.** The plugin takes the page size from the note, so a landscape note is simply a page that is wider than tall. The work is to put the guides in their place there (see "Why the guides land too far to the right") and to try the rest.

An upright note on a tablet that is held sideways keeps its upright guides, because its page is still upright.

## Findings (2026-12-30)
- **The page is wide.** On a landscape note on the Manta, the Supernote gave the template picture as 2560 × 1920 pixels. It was seen in the log of Comic Panels, which was opened there. The note app calls such a page 1090, a page turned 90 degrees.
- **The maths is right on a wide page.** `planGuides` was run for pages of 2560 × 1920 and 1872 × 1404 pixels, with one and two vanishing points, straight and curved, with and without "Floor grid". The horizon runs across the page, the grid lies below the horizon, and the guides fill the page. This was a check in the test tool, thrown away afterwards.
- **Points are plain pixels.** The plugin uses no conversion between pen and screen coordinates, so none can be wrong for a wide page.

## Why the guides land too far to the right
Edwin tried build 2.0.1 on a landscape note on the Manta (2026-12-30): two crosses, lassoed, with the floor grid. The guides have the right shape, but all of them lie about 320 pixels too far to the right. The fans meet beside the crosses, the left 320 pixels of the page are empty, and as much falls off the right side.

- The guides are 2560 pixels wide. The Supernote made the sticker as if for an upright page (rotation 1000 in the log), and gave it a box of only 1930 pixels wide. The lines themselves were not cut at that width.
- The plugin then puts the middle of that box on the middle of the guides (`boxFor` in `src/plan.ts`). The box covers only the left part of the guides, so everything moves right by (2560 - 1920) / 2 = 320 pixels.
- Composition guides have the same sum (`boxFor` in `src/composition/plan.ts`), so the same shift is expected there. Not tried.

**Suggested repair:** place the box by its left and top edge when it is smaller than the guides, instead of by its middle. The left edge is right in both cases. On an upright page nothing changes. To find out in the work: what the Supernote answers when all guides lie to the right of 1920 pixels, for example in a frame on the right side of the page, because the box could then be empty. Moving the guides to the left edge before the sticker is made would avoid that.

The stand-in for the Supernote in the computer tests gives a box as wide as the lines, so no test could show this. It has to learn the narrow box first.

## Tried on the tablet, and not
Edwin tried build 2.0.5 on the Manta on 2026-12-30. Perspective guides were tried on both kinds of note with the tablet held the other way. The plugin's pages and lists were tried with the tablet held sideways, and work.

With build 2.0.6 a composition guide and an oval were tried on an upright note with the tablet sideways, and got their full size.

Not tried: the fan with the tablet held the other way from the note, composition guides and ovals on a landscape note with the tablet upright, and guides that all lie on the right side of a landscape page. The tests on the computer cover these. Nothing was tried on a Nomad or an A5X.

## Open questions
None about how it should work.

## Acceptance
- [x] On a landscape note, perspective guides, composition guides and ovals land where they were worked out, also when they all lie on the right side of the page.
- [x] With the tablet held the other way from the note, on an upright and on a landscape note, the guides have their full size, their place and their line width.
- [x] On an upright note with the tablet upright, guides are drawn as before.
- [x] Every page of the plugin can be used in full in the three upright and the three sideways windows of REF-0009 in supernote-plugins-common.
- [x] Every list that goes on below its window, also an open drop-down list, shows "▼ More below", bold and in the middle.
- [x] Going back from a page shows the page before where the user left it. A new opening starts at the top. An open drop-down list shows the chosen value.

No acceptance check for the tablet covers landscape notes yet. One is to be written when the release 2.1.0 is prepared.

## Verification
Repairs after the review (TASK-0181 and TASK-0182), `npm test`, 2026-12-30: 63 of 63 test files and 2333 of 2333 tests pass, on the code of build 2.0.6. `tsc` is clean, and ESLint has no errors. Edwin tried build 2.0.6 on the Manta on 2026-12-30 and said "done". The log shows a composition guide and an oval drawn on an upright note with the tablet sideways.

Before the review: `npm test`, 2026-12-30: 63 of 63 test files and 2294 of 2294 tests pass, on the code of build 2.0.5 (commit cab46b9). `tsc` is clean, and ESLint has no errors. Edwin tried build 2.0.5 on the tablet on 2026-12-30: "All checks done, sideways pages and lists work".

## The other plugins (code read on 2026-12-30, nothing tried there)
- **Tone Fill has the same sum** (`boxFor` in its `src/plan.ts`, used by `placeSticker`). Tone that reaches past 1920 pixels on a landscape note will land too far to the right, by half of the part beyond 1920.
- **Figure Guides has the same sum** (`boxFor` in its `src/sticker.ts`), with the same result.
- **Comic Panels is mostly safe when it draws borders.** It reads its lines back from the selection and moves them by the shift it finds. Only when that read fails does it use the same sum. The part that carries a page over to a new template writes sticker files itself, for an upright page (rotation 1000), and checks the box against the ink. On a landscape note that check may refuse. The part that rebuilds pen strokes also falls back to the same sum.
- **Layer Tools puts no sticker on the page,** so it has no such sum.

## Review

Round 1, 2026-12-30: two independent reviewers, each in a fresh context, on packet-0025 (a diff of 2,883 lines, accepted). Combined verdict: **approved**. No criterion was refuted. Reviewer 2 broke three guards (the place on a landscape page, the full size, the "More below" bar) and 18, 62 and 30 tests failed. Reviewer 1 ran out of calls before its test results came, so its verdicts rest on reading. The author read those results afterwards: with the full size, the place on a landscape page, or the way back to the left place switched off, the tests for it failed each time, and all ten files passed unbroken.

| # | Found | Evidence | What was done |
|---|---|---|---|
| 1 | A small drawing with a thick pen could stay at three quarters of its size | Both, from the sum in `src/stickerPlace.ts`; not seen on a tablet | [[TASK-0182-The-Supernote-Says-How-Large-The-Guides-Are]] |
| 2 | The test of `boxFor` in `plan.test.ts` never reaches the landscape code, and two comments are out of date | Reviewer 1 | In TASK-0182 |
| 3 | TST-0001 and TST-0012 did not name this feature, and TST-0012 ran one file | Reviewer 2 | Both corrected |
| 4 | TASK-0180 said both that nothing was tried and that it was | Both | Corrected |

Not checked: whether the field for a new layer's name can be reached with the keyboard open.

What was independent: fresh contexts, separate sessions, no sight of the author's reasoning. What was not: the model, which is probably the author's.
