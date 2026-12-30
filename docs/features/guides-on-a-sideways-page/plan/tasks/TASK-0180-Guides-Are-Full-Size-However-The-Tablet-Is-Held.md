---
type: "[[task]]"
id: TASK-0180
title: "Guides are full size however the tablet is held"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2026-12-30"
source: ["Edwin, 2026-12-30, after trying build 2.0.4: \"It is not handling things correctly, when in a landscape note and having the manta set to portrait the drawing is still wrong.\"", "Edwin, 2026-12-30: \"Instead of getting the viewport width and height, can you just work with the page values?\""]
parent: "[[FEAT-0025-Guides-For-A-Page-Held-Sideways]]"
effort: "M"
due: ""
depends: ["[[TASK-0175-Guides-Land-In-Their-Place-On-A-Landscape-Note]]"]
blocks: []
related: []
tests: ["[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# Guides are full size however the tablet is held

On a landscape note, with the tablet held upright, the guides come out at three quarters of their size and miss the crosses. After this task the plugin sets the size and the place of the guides from the page, so the way the tablet is held makes no difference.

## What was measured on the Manta (build 2.0.4, 2026-12-30, page of 2560 × 1920)
| | Tablet sideways | Tablet upright |
|---|---|---|
| Box the Supernote gave the new sticker | 1930 × 1932 | 1447 × 1449 (0,0 to 1447,1449 as read) |
| Box the plugin asked for | -6,-6 to 1924,1926 | 0,236 to 1447,1685 |
| Where the lines are in the note file | the whole page | x 3 to 1924, y 240 to 1680 |
| Stored pen width of a guide line | 100 | 74 |
| Vanishing point against the cross | within about 2 pixels | about 130 left and 68 below |

- The Supernote inserts a sticker at the size of the screen, not of the page. With the tablet upright it shows this page 4/3 as large, so the sticker lands at 3/4 of its size: the short side of the page divided by the long side. The lines, the pen width and the margin of the box all shrink alike (1447 / 0.75 = 1929, 1449 / 0.75 = 1932).
- The boxes that `getLassoRect` gives and `resizeLassoRect` takes are in page pixels: the lines landed where the plugin asked.
- `boxFor` in `src/stickerPlace.ts` keeps the size of the box it reads, so the guides stay small. The plugin asks for no screen size anywhere when it draws.

### An upright note with the tablet sideways (Edwin, 2026-12-30, 11:28, build 2.0.4, page of 1920 × 2560)
Edwin: "The same issue happens when creating perspective lines on a portrait note where the supernote is in landscape."

- The box came back as 1448 × 1927, and the plugin put it at 236,317 to 1684,2244. At full size it would be 1930 × 2570, so this is three quarters as well.
- Measured on the screen: the left cross lies at about 334,614 on the page and its vanishing point at about 490,782. Three quarters of the cross plus the empty edge (240 and 320) gives 490,781.
- On an upright page the width is not cut, so only the size has to be put right.

## What to build
1. **First the stand-in** (`test-support/sdk.ts`): a setting for how the tablet is held. When the page and the tablet do not match, `insertSticker` places the lines, their pen width and the box at short side / long side of the page. `resizeLassoRect` scales the placed lines with the box, about its top left corner. New tests must fail before the repair.
2. **Then `src/stickerPlace.ts`**, for both halves, the fan and ovals: find out from the box and the known size of the lines whether the sticker was shrunk (only two answers: whole, or short side / long side of the page), and ask for the box at full size, in its place on the page. Use the larger side of the lines for this, because a single level line has almost no height. Remember that on a landscape page the measured width stops at the short side.
3. **No screen size and no question to the user.** Do not read the window or the way the tablet is held.
4. The same for an upright note on a tablet held sideways, which shrinks in the same way (measured, see above). When the box comes back whole, nothing changes.

## Done when
- [x] The stand-in shrinks a sticker, and the new tests fail with the source of build 2.0.4.
- [x] On pages of 2560 × 1920, 1872 × 1404, 1920 × 2560 and 1404 × 1872, with the tablet held either way, the lines land within 2 pixels of their place and at their full size and pen width: perspective by lasso, the fan, composition guides and ovals; also a small frame, a frame in the right part of a landscape page, and a single line.
- [x] When the tablet is held as the page is, the calls to the Supernote are the same as in 2.0.4, apart from one new question: `getStickerSize`, whose answer only goes to the device log.
- [x] All tests pass and `tsc` has no errors.
- [x] Edwin sees the guides in their place on a landscape note, with the tablet upright and sideways, and the same on an upright note. (Perspective guides, build 2.0.5; see the Outcome.)

## What the plugin library offers (read on 2026-12-30: sn-plugin-lib 0.2.5 and docs.supernote.com)
- `insertSticker` takes only the path of the file: no place, no size and no scale.
- `resizeLassoRect` is the only call that sets the size of what was inserted, in page pixels. The repair uses it.
- `getStickerSize` gives the size of a sticker file before it is inserted. Compared with the box, it could tell the shrinking without a sum of our own. Its answer for a landscape page was never seen, so this build writes it to the device log only.
- `insertElements` and `insertPageElements` take page pixels, but undo does not cover them in a note.
- No documented call tells how much larger the note is shown. The conversion helpers in `PointUtils` are for library 0.1.65 and older and turn pen units into pixels.

## To read from the tablet after the try of 2.0.5
Comic Panels waits for these too (its TASK-0188).
- The pen width of the guide lines in the note file: 100 again, or still 74.
- How far the line ends lie from their place after going down to three quarters and back.
- The box after `resizeLassoRect`. The composition half already writes it to the log.
- What `getStickerSize` answered.

## Not known until it is tried on the tablet
- Whether the Supernote makes the lines and their pen width larger again when the plugin asks for the larger box, and whether the part right of the box comes along. A good sign: an earlier test made the box 2 percent smaller, and the lines and the pen width went with it (supernote-event-probe TST-0007).

## Outcome

The plugin now asks for the guides at their full size when the Supernote placed them smaller, on both kinds of note. It was first tested on the stand-in; Edwin then tried it with build 2.0.5 (table below).

The sum is in `src/stickerPlace.ts`. The larger side of the box is set against the larger side of the lines plus 12 pixels, once whole and once at short side / long side of the page, and the nearer one is taken. On a box read as too small the plugin asks for the box divided by that share.

For the box of 1447 × 1449 on a page of 2560 × 1920 the plugin asks for -6,-6 to 1923,1926. For the box of 1448 × 1927 on a page of 1920 × 2560 it asks for -5,-4 to 1926,2565.

Before the insert both halves ask `getStickerSize`. The device log gets two lines that start with `sticker size:`, the answer and the box from `getLassoRect`. The draw does not wait for the answer.

The tests are in `__tests__/device-checks/heldOtherWay.test.tsx`. With the source of build 2.0.4, every case with the tablet held the other way failed (60 of 60) and every case held as the page is passed. With the repair, `npm test` passes 63 suites and 2294 tests, and `tsc` has no errors.

That the calls are unchanged was checked once by hand. All calls of 24 draws with page and tablet agreeing were recorded before and after the repair and were the same, `getStickerSize` left aside.

Still assumed: that the Supernote makes the lines and pen width larger along with the box, that the part of the lines right of the box comes along, and that the box of a very small drawing has about the same 12 pixels of room. If the room is much larger than that on a drawing of a few dozen pixels, the drawing stays small, as in 2.0.4.


### Tried by Edwin with build 2.0.5 on 2026-12-30: it works
Edwin drew perspective guides from two crosses three times, with the same settings, and said "done". The numbers come from the log and the note files.

| | Upright note, tablet sideways | Landscape note, tablet sideways | Landscape note, tablet upright |
|---|---|---|---|
| `getStickerSize` | 1930 × 2570 | 1930 × 1932 | 1930 × 1932 |
| Box after the insert | 1448 × 1927 | 1930 × 1932 | 1447 × 1449 |
| Stored pen width of a guide line | 99 | 99 | 99 |
| Lines against the middle of the crosses | within 2 pixels | see below | within 3.4 pixels |

- **The size and the pen width come back.** With 2.0.4 the pen width was 74.
- **The right part of the landscape page comes along.** The lines run to the right edge, in the note file and in the picture the Supernote stored of the page.
- **Held upright or sideways makes no visible difference.** The two drawings on the landscape note used the same crosses. Their 89 lines differ by 0.7 pixels on average and 1.9 at most.
- **"Old guides: Replace" works with the tablet upright.** The 89 lines drawn with the tablet sideways were removed.
- **`getStickerSize` gave the full size every time,** also when the sticker was then placed smaller. Box divided by that size gives the shrinking without a sum of our own, for tiny drawings too.
- Not in the log of this try: composition guides, ovals and the fan. They use the same code and pass on the stand-in. An upright note with the tablet upright was not in it either; the calls there are the same as before.


**Second try, 11:54 to 12:02, build 2.0.5:** one composition draw, two oval draws and one perspective draw went in at full size and in place. In each the box was as large as the sticker file, so the tablet was held like the note. Composition guides and ovals with the tablet held the other way are therefore tested on the computer only.

## Handoff (2026-12-30, 11:45)
- **Build 2.0.5 (134) is on the tablet since 11:44** and has the same checksum there as on the Mac. Edwin read the plan and said "i agree".
- **Done:** the repair and its tests, read through by the main session. `tsc` and the two landscape test files were run again and pass (168 tests). Tone Fill, Figure Guides and Comic Panels know about the problem, and REF-0004 of supernote-plugins-common has the measurements.
- **Edwin tried it at 11:46 to 11:49 and it works.** Edwin then said yes to committing 2.0.5 on main, without a push.
- **Set aside:** making the sticker larger before it is inserted, because the plugin would have to know how the tablet is held; and `insertElements` or `insertPageElements`, because undo does not cover them in a note.
- **Edwin's decisions:** "Instead of getting the viewport width and height, can you just work with the page values?" No commit, and no further build or install, without Edwin's yes.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:edwin)
> Commit 2.0.5 on main?
> → Accept — option 1: Yes, commit 2.0.5 on main, no push: the items you have not confirmed stay open in the notes. (proposed)
