---
type: "[[task]]"
id: TASK-0136
title: "The help pages run on the tablet"
status: doing
phase:
owner: user:edwin
created: 2026-12-23
updated: "2026-12-23"
source: ["Edwin, 2026-12-23, cockpit card aff6f16b367d"]
parent: "[[FEAT-0022-A-Help-Page-Behind-A-Question-Mark]]"
effort: "S"
due: ""
depends: ["[[TASK-0135-The-Question-Mark-And-The-Two-Help-Pages]]"]
blocks: []
related: ["[[TASK-0132-The-New-Look-Runs-On-The-Tablet]]"]
tests: ["[[TST-0023-Help-Pages-On-Device]]"]
---

# The help pages run on the tablet

Edwin opens both help pages on the tablet and says what is unclear or wrong.

## Definition of Done
- [x] The build with the help pages is in `MyStyle`, and the release-test page names it. (1.2.36, versionCode 112, md5 `4967c598b9087845794bf20298ef049a`, the same on the tablet.)
- [ ] Edwin has walked [[TST-0023-Help-Pages-On-Device]], and the result is in `docs/releases/ledgers/WORKING-supernote.json`.
- [x] A screenshot shows that the "?" has the size of the one in Supernote's Settings, "Battery": 52 pixels wide with a border of 5.
- [x] The rule for the "?" and the help page is in REF-0008 of `../supernote-plugins-common`, together with the names of the two files to copy.

## Handoff (2026-12-23, build 1.2.39)
- **New build:** 1.2.39 (versionCode 115), md5 `0350bf20e169d5513e4c9426d6d39f75`, is in `MyStyle`. It has the same help pages, with one step more in "When a tap finds no panel", and [[TASK-0137-The-Whole-Page-Is-Selected-When-There-Are-No-Panels]].
- **Done:** the code is read and tested (44 suites, 1539 tests), built and copied. The main session looked at the pictures as drawn from their line data on the Mac.
- **Next, by Edwin:** install 1.2.39, tap "Perspective" in the toolbar, tap the "?", and leave the page open. The agent takes the pictures and measures the "?".
- **Not known yet:** how the thin grey lines of the pictures look on the tablet, and whether the first topic fits without scrolling.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-23 (user:edwin)
> 2 questions
> → Accept:
> 1. Composition Guides on a page without panels: should the whole page be selected by itself when the screen opens? → Yes, before 2.0.0 (Recommended): When no panel is found, the whole page is selected at once and the band says so. You only tap "Guides" and "Draw". On a page with panels, a tap between the panels still selects nothing.
> 2. Composition guides as a sticker: what should the plugin do? → Capture this as a possible future option.

Both are carried out: [[TASK-0137-The-Whole-Page-Is-Selected-When-There-Are-No-Panels]] and [[FEAT-0023-Composition-Guides-As-A-Sticker]].

**The "?" on the tablet** (screenshot of 16:33 on 2026-12-23, build 1.2.37, "Composition Guides"): the ring is 53 pixels wide and 52 high with a border of 5, as big as the one at "Battery Level". Its right edge ends under the end of "Draw".

### Handoff update (2026-12-24)
- **New build:** 1.2.41 (versionCode 117), `DrawingGuides.snplg`, md5 `b9bed474d81f21abde28f69d7137f21c`, is in `MyStyle` since 2026-12-24. Beside the fix of 1.2.39 it has the corrected sentence about undo, a "Draw Fan" that removes only perspective guides ([[TASK-0141-Draw-Fan-Takes-Away-Only-Perspective-Guides]]) and no pages opening during a draw. The page of Perspective Guides now says to tap undo until the guides are gone.
