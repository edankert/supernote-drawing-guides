---
type: "[[task]]"
id: TASK-0182
title: "The size of the guides comes from the Supernote, not from a sum of our own"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2026-12-30"
source: ["Edwin, 2026-12-30: \"Are there no help functions in the API to deal with this?\" And the independent review of FEAT-0025, round 1, reviewer 2, the same day: small drawings with a thick pen may stay at three quarters of their size."]
parent: "[[FEAT-0025-Guides-For-A-Page-Held-Sideways]]"
effort: "S"
due: ""
depends: ["[[TASK-0180-Guides-Are-Full-Size-However-The-Tablet-Is-Held]]"]
blocks: []
related: ["[[TASK-0175-Guides-Land-In-Their-Place-On-A-Landscape-Note]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# The size of the guides comes from the Supernote, not from a sum of our own

A small drawing with a thick pen gets its full size too when the tablet is held the other way from the note. Build 2.0.5 works out whether the Supernote made the guides smaller from the size of the lines plus 12 pixels. When the real room round the lines is larger, a small drawing can be taken for whole and stay at three quarters.

## Why this can be exact
`PluginCommAPI.getStickerSize(path)`, asked before the insert, gave the full size in all seven draws of 2026-12-30 with build 2.0.5. In the two draws with the tablet held the other way the box after the insert was 3/4 of it, and in the other five it was the same.

| Draw | getStickerSize | Box after the insert |
|---|---|---|
| Upright note, tablet sideways | 1930 × 2570 | 1448 × 1927 |
| Landscape note, tablet upright | 1930 × 1932 | 1447 × 1449 |
| Landscape note, tablet sideways | 1930 × 1932 | 1930 × 1932 |
| Whole page, perspective, 11:54 | 1930 × 1931 | 1930 × 1931 |
| Whole page, composition | 1930 × 1932 | 1930 × 1932 |
| Two ovals | 248 × 236 and 468 × 320 | the same |

## Repair
- `boxFor` in `src/stickerPlace.ts` takes the size that `getStickerSize` gave as the size to ask for. `placedShare` and `BOX_ADDS` go.
- The place stays as it is now: by the left edge when the width was cut at the short side of a landscape page, else by the middle.
- When the Supernote gives no size, the box keeps the size it has, and the log says so. No second way to work out the size (Edwin, earlier: "we do not need the fallback mechanisms").
- Both halves use it: `src/supernote.ts` and `src/composition/supernote.ts`. `askStickerSize` in `src/penStrokes.ts` never waited for the answer until now, because an earlier version that waited 2 s broke two tests. The draw now needs the answer before it resizes, so it waits for it, with the time limit the other calls to the Supernote have.

## Acceptance
- [x] In the stand-in, drawings of 60 to 200 pixels with the thickest pen, with a box that adds more room than 12 pixels, get their full size and place with the tablet held either way, on upright and landscape notes, on pages of 1920 × 2560 and 1404 × 1872. They fail with the sum of build 2.0.5.
- [x] The rectangle asked for in the seven draws above is within 1 pixel of what build 2.0.5 asked for.
- [x] When `getStickerSize` fails, the guides are drawn, keep the size of the box, and undo still works.
- [x] `npm test`, `tsc` and ESLint are clean.

## Outcome

The size the plugin asks for now comes from `getStickerSize`, in both halves. Our own sum is gone. The question is asked before the insert and awaited once the selection box is there, for at most 2 seconds. No other call to the Supernote has a time limit, so this one is new. When no size comes, the box keeps its size and the device log says so.

With the sum of build 2.0.5, the 12 cases with a small drawing and the tablet held the other way fail. The seven measured draws are a test, within 1 pixel of what 2.0.5 asked for. `npm test` passes 63 suites and 2332 tests, `tsc` is clean and ESLint has no errors. It is in build 2.0.6 (135), copied to the tablet on 2026-12-30 at 13:01. 

**Tried by Edwin, 13:07 to 13:12:** "done". With the tablet sideways on an upright note, the Supernote inserted both drawings at three quarters, and the plugin asked for the full size each time.

| Draw | getStickerSize | Box after the insert | Asked for |
|---|---|---|---|
| Composition guide, whole page | 1930 × 2570 | 1448 × 1927 | 1930 × 2570 |
| Oval in a small square | 262 × 297 | 197 × 223 | 262 × 297 |
| Perspective guides, tablet upright | 1930 × 2570 | 1930 × 2570 | 1930 × 2570 |

The log says "undo works" for every draw.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:edwin)
> Build 2.0.6 and copy it to the tablet?
> → Accept — option 1: Yes, build 2.0.6 and copy it; commit it on main after I have tried it, no push. (proposed)
