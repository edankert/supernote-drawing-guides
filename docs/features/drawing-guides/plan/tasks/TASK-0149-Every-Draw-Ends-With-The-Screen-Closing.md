---
type: "[[task]]"
id: TASK-0149
title: "Every draw ends with the screen closing, in both halves"
status: done
phase:
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Edwin, 2026-12-28, in the terminal: \"Yes, always close the screen after Draw\""]
parent: "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0117-A-Dropped-Sticker-Draws-Through-The-Notes-File]]", "[[TASK-0094-Fan-Screen-Closes-After-A-Good-Draw]]", "[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0013-Draws-Against-An-In-Memory-Note]]"]
---

# Every draw ends with the screen closing, in both halves

After a tap on "Draw" or "Draw Fan" the plugin's screen always closes when the draw ends, also when the draw failed. Until now the perspective screens stayed open after a failure, and the composition screen stayed open when no guide line fitted.

> [!quote] As asked (Edwin, 2026-12-28)
> I want the functionality to be the same between the composition guides and the perspective guides, this means as few as possible reasons to keep this window open, make sure to only leave the page open when it really makes sense. Looking at the items above, I don't think many of them can actually happen anymore and if they happen, there is no way to fix it from this screen and they would be clearly visible in the note (and can be corrected there). Review and suggest.

> [!quote] The decision (Edwin, 2026-12-28)
> Yes, always close the screen after Draw

This is the rule the composition half already had for failures (supernote-composition-guides TASK-0030, Edwin, 2026-12-19). It replaces, for a failed draw and a note that could not be reloaded, what TASK-0094 and TASK-0117 say about staying open.

## The change
1. **Perspective Guides and the fan.** `finishDraw` closes the screen whatever the report says, and the `catch` of both draws closes it too. What the screen used to say goes to the device log: `PGLOG after draw:` for a report, and a `PGLOG` line with the error's text for a draw that threw.
2. **What goes away with it.** `closesAfterDraw`, `drawEnded` and the word "Close" at the top left. A sentence that ends in "Close this screen" loses those words where it now goes only to the log.
3. **Composition Guides.** "Draw" is grey when the panels with guides have no line that fits, and the band shows "No guide line fits inside the panel." before the tap. With only cleared panels "Draw" stays on, and so it does when at least one panel has a line. The branch in `drawAll` that kept the screen open goes.
4. **What stays.** A draw of an earlier opening does not close a newer screen (`openings`, `RETIRED_RUN`). What the screens say before a draw does not change. No time limit is added for a call that is never answered.

The guides that are saved while the note could not be reloaded are the one failure that does not show in the note. The screen closes there too: it could not help, and closing and opening the note shows the guides.

## Definition of Done
- [x] Tests on the guides screen and the fan screen: the plugin closes once, and the log says why, after a refused insert, guides left in the middle of the page, a note that could not be reloaded, a layer that could not be made, a refused permission and a note that could not be saved. (`__tests__/device-checks/draw.test.tsx`: each failure closes the plugin once and is in the log. Guides left in the middle of the page are tested on the guides screen only, because a fan reaches all four page edges and is never moved after it lands; a test shows that.)
- [x] A test: a perspective draw that fails after its screen was opened again does not close the newer screen. (The test opens the screen again during the draw, on both screens; it failed when an old draw was allowed to close the newer one.)
- [x] Tests on the composition screen: "Draw" is grey with the sentence when no line fits; it works when one of two panels has a line, and with only cleared panels. (`__tests__/composition/screen.test.tsx`: three tests, each failed when its part of the rule was broken.)
- [x] "Close" is no longer in the title bar of any main screen, and nothing unused is left in `src/`. (`closesAfterDraw` and `drawEnded` are gone, and so is the branch in `drawAll`.)
- [x] `README.md` says that the screen closes after every draw. (Step 6 of "Draw guides from your marks".)
- [x] `npm test`, `npx tsc --noEmit` and eslint are clean, and a build has it. (45 suites and 1660 tests pass on 2026-12-28; build 1.2.46 (versionCode 122), md5 `455c289df6732415d03351cc533f33f0`, the same on the tablet in `MyStyle`.)
