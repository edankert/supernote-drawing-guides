---
type: "[[task]]"
id: TASK-0175
title: "Guides land in their place on a landscape note"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2026-12-30"
source: ["Edwin, 2026-12-30: \"It doesn't work correctly, please check the current screen.\"", "Edwin, 2026-12-30: \"We need to support both orientations. Can you review the other plugins (tone and comic panels) to make sure they don't have this issue and otherwise we would need to update them?\""]
parent: "[[FEAT-0025-Guides-For-A-Page-Held-Sideways]]"
effort: "S"
due: ""
depends: []
blocks: []
related: []
tests: ["[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# Guides land in their place on a landscape note

Perspective guides, composition guides and ovals land where they belong on a landscape note. In build 2.0.1 guides over the whole page land about 320 pixels too far to the right. Nothing changes on an upright note.

## Cause
A page of 2560 × 1920 gets a sticker whose selection box is only 1930 pixels wide, because the Supernote measures the sticker as if the page were upright. The lines themselves are whole. `boxFor` puts the middle of that box on the middle of the lines. The full account is in [[FEAT-0025-Guides-For-A-Page-Held-Sideways]].

What the tablet showed (Manta, build 2.0.1, 106 lines from edge to edge): `stickerRect Rect(0, 0 - 1930, 1932)`, the selection box moved to left 315, top -6, right 2245, bottom 1926, and the lines about 319 pixels right of their place.

## Design
- **When the lines reach past the width the Supernote measures, place the box by its left edge.** The left edge of the box is the left edge of the lines less a small margin. The margin is the one the box shows in its height, which is not cut (6 pixels above).
- The width it measures is the short side of the page: 1920 for 2560 × 1920. For 1872 × 1404 it is taken to be 1404, which nobody has tried.
- **Lines that begin far to the right are made at the left edge first.** On a page wider than tall, the points are moved left by the left bound of the lines before the sticker is written, and the box then goes to the real place. Reason: with every line to the right of 1920 pixels the box could be empty, and then no selection comes. What the Supernote does there was not seen.
- On an upright page every number stays as it is now.
- The two halves have the sum twice (`src/plan.ts` and `src/composition/plan.ts`). One shared function is enough.
- Only the sticker way changes. The ways without a sticker (a PDF, a recognition note) write real page points and need nothing.

## Acceptance
- [x] The stand-in for the Supernote (`test-support/sdk.ts`) cuts the width of the box at the short side of the page, as the tablet does, and moves the lines by where the box goes. With the code of 2.0.1 a test on a page of 2560 × 1920 then fails with the lines 320 pixels to the right. (Seen before the repair: 320 pixels for the perspective guides and the fan, 234 on 1872 × 1404; 22 of the 27 tests failed.)
- [x] On 2560 × 1920 and 1872 × 1404 the lines land within 1 pixel of their place: perspective by lasso, the fan, composition guides and ovals. (`__tests__/device-checks/sideways.test.tsx`. The composition screen needs a picture of the page to select anything, so its thirds, golden section, armature and spiral for the whole page go to `drawGuideLines` directly.)
- [x] The same for a frame that lies wholly in the right part of the page, and for one that crosses the 1920 (or 1404) line. (The same file, both halves; also with the sticker refused, through the file and on a recognition note.)
- [x] On 1920 × 2560 and 1404 × 1872 the calls to the Supernote are the same as before. (Checked once with a thrown-away test: every call and its arguments were written out for the lasso, the fan, ovals and three composition guides, with the old and the new source. The two files were identical, drawing ids aside.)
- [x] "Old guides: Replace" on a landscape note removes the old guides, and the guides that are drawn keep their tags.
- [x] All tests pass and `tsc` has no errors. (60 suites, 2062 of 2062 tests; `tsc` and ESLint on the changed files are clean.)
- [x] Edwin sees the guides in their place on a landscape note, on the tablet. (Perspective guides, builds 2.0.4 and 2.0.5.)

## Outcome
**Tried by Edwin with build 2.0.4 on 2026-12-30:** with the tablet sideways the lines meet within about 2 pixels of the crosses and fill the whole page. With the tablet upright they are too small. That is a second cause, repaired in [[TASK-0180-Guides-Are-Full-Size-However-The-Tablet-Is-Held]].

Written on 2026-12-30 and in builds 2.0.2 and 2.0.3, both copied to the tablet the same day. Committed with build 2.0.5.

- `src/stickerPlace.ts` is new and holds the sum for both halves. `boxFor` places the box by its left edge when the page is wider than tall and the lines are wider than its short side. In every other case it takes the middle, as before.
- On a landscape note the sticker is made from lines moved to the left edge. The ways without a sticker make their elements again at the real places.
- The stand-in now moves the placed lines with the box. It measures a landscape sticker only up to the short side of the page, and gives no selection when every line lies right of it. The tablet was never seen with such lines, so this is the worst case.

Assumed about the Supernote, and seen on no device:
- A box can be moved so that it reaches the right part of a landscape page. The tablet did move one to a right edge of 2245.
- A sticker made from lines at the left edge is measured the same way wherever the lines will go.
- On 1872 × 1404 the measured width is 1404. The repair does not rest on the number being exact: it applies when the lines are wider than 1404.
- The box's margin left of the lines is the same as above them (6 pixels seen in height, 5 in width, so a line can land 1 pixel off).
