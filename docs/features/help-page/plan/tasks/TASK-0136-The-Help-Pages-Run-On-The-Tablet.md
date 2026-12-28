---
type: "[[task]]"
id: TASK-0136
title: "The help pages run on the tablet"
status: done
phase:
owner: user:edwin
created: 2026-12-23
updated: 2026-12-28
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
- [x] Edwin has read both help pages of [[TST-0023-Help-Pages-On-Device]], and the result is in `docs/releases/ledgers/WORKING-supernote.json`. (2026-12-28, build 1.2.42: "Help pages are good but no mention of fish eye or 3/4 point perspectives?" What was missing is [[TASK-0145-The-Help-Covers-Three-Points-Fish-Eye-And-The-4-Point-Grid]].)
- [x] (Taken on 2026-12-28 at 10:49, in a recognition note, so without the three rows for layers; the text under it says so.) `README.md` has a new picture of the guides screen, taken on the tablet while that screen is open (from [[TASK-0123-Run-Drawing-Guides-On-The-Tablet]], 2026-12-28).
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

### Handoff update (2026-12-28)
- **Build to use:** 1.2.42 (versionCode 118), md5 `cf5813872eb13f7c8129c04de5894fbe`, in `MyStyle` since 2026-12-27.
- **Done:** FEAT-0009, FEAT-0013 and FEAT-0017 are closed with Edwin's approval (cockpit card 41f056e00346). The work up to 1.2.42 is committed on `main` and not pushed. FEAT-0015 and FEAT-0019 are in independent review, on what Edwin's draws of 2026-12-27 showed; the notes changed for that are not committed yet.
- **In progress:** round one of the reviews of FEAT-0015 and FEAT-0019 asked for changes. An implementer agent builds [[TASK-0143-Old-Guides-Are-Not-The-Cross-For-The-Spiral]] and [[TASK-0144-Undo-Of-A-Drawing-Is-Told-And-Tested-In-Full]]. Then come a check of the code, a new build in `MyStyle`, and round two of both reviews.
- **Wait for that build:** TASK-0144 changes the help page, so Edwin reads it in the new build and not in 1.2.42.
- **Next, by Edwin, about 3 minutes with the USB cable in.** These two steps replace the four of 2026-12-24.
  1. In a real-time recognition note, lasso two crosses and tap "Perspective guides". Leave the screen open a moment, for the picture in the README. Tap "?" and read the page, go back, and tap "Draw". Look whether the recognised text changed, then tap undo once.
  2. In a normal note, tap "Composition guides", tap "?" and read the page.
- **What it closes:** step 1 FEAT-0008, both steps FEAT-0022.
- **Set aside:** a walk through every step of the release test, because Edwin asked for the minimum of testing.
- **Edwin's words (2026-12-24):** "I want to do the minimum amount required to actually test this, I think I have tested lots of the features already but if there is anything that we haven't tested yet, I would be happy to help but only if really required."
