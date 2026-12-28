---
type: "[[task]]"
id: TASK-0137
title: "On a page without panels, Composition Guides selects the whole page"
status: done
phase:
owner: user:edwin
created: 2026-12-23
updated: 2026-12-28
source: ["Edwin, 2026-12-23: \"Composition guides it is fine if there are no panels on the page, just draw the guides on the full page instead.\"", "Edwin, 2026-12-23, cockpit card 7d7377e2c004: \"Yes, before 2.0.0\""]
parent: "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0136-The-Help-Pages-Run-On-The-Tablet]]", "[[FEAT-0023-Composition-Guides-As-A-Sticker]]"]
tests: ["[[TST-0019-Composition-Guides-On-Device]]"]
---

# On a page without panels, Composition Guides selects the whole page

When the plugin finds no panel on the page, "Composition Guides" opens with the whole page selected and says so. The user taps only "Guides" and "Draw". Until now a tap on such a page gave "That area reaches all four edges of the page, so it is not a panel.", and the way out was to untick every line under "Panel layers".

## What Edwin decided (2026-12-23, card 7d7377e2c004)
> Yes, before 2.0.0 (Recommended): When no panel is found, the whole page is selected at once and the band says so. You only tap "Guides" and "Draw". On a page with panels, a tap between the panels still selects nothing.

This replaces the rule of the old Composition Guides plugin that the picker never falls back to the whole page (its FEAT-0002). That rule was there because a missed tap could put guides over the whole page. It still holds on a page that has panels.

## Change
- **When a page has no panels.** The lines that count as panel borders divide the page into areas. The page has no panels when no area is a panel by today's rule (an area that reaches all four edges is not one) and at least 100 pixels wide and high, about 8 mm. The minimum keeps a tick box or a small loop on the page from counting as a panel. Nothing ticked under "Panel layers" stays a page without panels, as now.
- **The whole page is then the one panel,** in the same way as with nothing ticked today: every tap, "Guides", "Clear", "Replace", the picture and "Draw" take the whole page.
- **Selected by itself, once.** When the page turns out to have no panels, at opening or after a change of "Panel layers", the whole page is selected. A tap takes the selection away and gives it back, and nothing selects it again behind the user's back. A lasso box or an early tap that waited for the page does not take the selection away.
- **When a change of "Panel layers" brings panels,** the selection of the whole page goes. No panel in the middle of the page is selected by accident.
- **What was set for the whole page stays with the whole page.** When panels come, the guides and the "Clear" marks made for the whole page are dropped, and every panel gets back what it had before the page was selected whole. Without this, the panel in the middle of the page would get those guides, or lose its own, without being selected.
- **And the other way round.** When the whole page takes over from panels, it starts with no guides set and no "Clear" marks. Without this, a "Clear" on one panel would count for the whole page, and "Draw" would remove the composition guides of every panel.
- **Not when the reading failed.** When the lines or the template cannot be read, the plugin does not know whether there are panels, so it selects nothing by itself. A tap still selects the whole page when no panel is found.
- **Words.** The band: "No panels found, so the whole page is selected.", or with nothing ticked "Nothing is ticked, so the whole page is selected." The row under the picture: "Whole page selected" or "Nothing selected". The guide page: "Guides For The Whole Page". The band after that: "Draws guides on the whole page."
- **Time.** The search for panels runs at every opening, so it must be quick. It stops at the first panel it finds, and its time goes into the log.
- **Texts.** "Composition Help" and `README.md` say what happens on a page without panels.

## Added after Edwin tried build 1.2.37 (2026-12-23): a page with a box in the drawing
> The composite guides on an non empty page is not working

The page has a ruled template and a drawing with one closed rectangle, about an eighth of the page. The log said "panel search: a panel", and seven taps outside the rectangle each gave "That area reaches all four edges of the page, so it is not a panel." One box in a drawing does not make a comic page, so the rule was too strict.

- **An open page.** A page is open when the empty area around its panels, the one that reaches all four edges, covers more than half of it. This is measured on the area around the panels, because ink inside a panel would make the panel count as smaller. A page without panels is open too. A comic page is not: its panels cover most of it.
- **On an open page the area around the boxes stands for the whole page.** The whole page is selected at opening. With a box on the page the band says "The whole page is selected. Tap a panel to select only that."
- **One or the other.** A tap on a box selects it and takes the whole page out of the selection. A tap outside the boxes selects the whole page and takes the boxes out. Guides that were set stay set for both, and "Draw" draws both.
- **On a page that is not open** a tap between the panels still selects nothing, as Edwin decided.
- **Waiting taps only select.** Taps made while the page is still being read (here 7.7 seconds, because of the many tone strokes) never take a selection away.

## Known limit
When the panel borders are on a layer that is not ticked, the plugin finds no panels and selects the whole page. The grey picture and the band show it before "Draw". Edwin was told this before the choice.

## Checks
- [x] Tests: a blank, a ruled and a dotted page open with the whole page selected and the sentence in the band; "Guides" and "Draw" put guides on the whole page; a page with a small closed box only does the same. (`__tests__/composition/screen.test.tsx`; the ruled and dotted templates go through `templateWalls`, as the device reader's do.)
- [x] Tests: on a page with panels nothing is selected at opening, and a tap between the panels selects nothing and says why. (`screen.test.tsx`, "a page with panels opens with nothing selected".)
- [x] Tests: a tap takes the selection away and it stays away; a waiting tap or lasso box does not take it away; ticking a layer that brings panels clears it. (`screen.test.tsx`, five tests after the one above.)
- [x] The time of the search is measured on a full-size page on the Mac and is in the log on the tablet. (Mac: 0.35 to 2.8 ms. Tablet, build 1.2.38, 2026-12-23: 70 ms.)
- [x] `npm test`, `npx tsc --noEmit` and eslint are clean. (45 suites, 1580 tests passed; tsc clean; eslint 0 errors, 4 `no-bitwise` warnings that were there before in `__tests__/native-decode.test.ts`.)
- [x] Tests: a page with one box of an eighth of the page opens with the whole page selected; a tap on the box selects only the box, a tap outside only the whole page; guides set for both are both drawn; a comic page whose panels cover more than half of it behaves as before; waiting taps never unselect. (`screen.test.tsx`, "a page that is more than half open around its panels", eleven tests, among them a ruled page with one box, and a comic page with three large panels full of ink that is not open. The older tests are a comic page too: their test page has a third large box, so that less than half of it is empty space around the panels.)
- [x] The whole page is selected by itself on the tablet. (Build 1.2.38, 2026-12-23: Edwin drew 12 guides on the whole page of a drawing with one box, and the search took 70 ms. Narrowed on 2026-12-28: it asked for steps 17 to 19 of [[TST-0019-Composition-Guides-On-Device]]. Tapping between the box and the page around it was not tried since.)

## Outcome

On a page without panels, and on a page where more than half is empty space around the panels, "Composition Guides" now opens with the whole page selected.

The search is `scanPanels` in `src/composition/wholePage.ts`. It goes over all the cells once, counts the panels and measures the empty area that reaches all four edges of the page. The search no longer stops early, because that area is only known at the end. On the Mac it takes 0.35 ms on a blank 1920 x 2560 page and 2.8 ms on a page full of dots (`__tests__/composition/wholePage.test.ts`, which also compares its answers with a flood fill on 600 random small pages). On the tablet, the log line is "panel search: 1 panels, open area 88 % of the page, N ms"; the check for the time stays open until the tablet run.

Choices made where this note said nothing:
- Ink inside a panel makes no difference. Ink outside the panels does: a page with one box and a large, dense drawing around it can have less than half of it left empty, and then a tap outside the box selects nothing. A page with no area that reaches all four edges is not open.
- A tap on the picture toggles as before: a second tap outside the boxes takes the whole page out. With nothing selected on an open page the band says "Tap the page or a panel to choose its guides."
- When both the whole page and boxes have guides, the band says for example "Draws guides on the whole page and in 1 panel."
- The whole page is shaded all over when selected, boxes included.
- "Clear" or "Clear All" that takes the whole page takes every composition guide on the layer, so the band then names only the whole page. Guides set in this opening for a box are kept by "Clear" on the whole page.
- Between an open page and a page that is not open (a change of "Panel layers"), the boxes keep their guides and marks. What was set for the whole page is in no panel while the page is not open, so it is not drawn then, and it comes back when the page is open again.
- When the panels of an open page give way to a page without panels, or back, the two stay apart as before.
- A tap or lasso box that waited for the page only selects. A waiting tap in a box wins over the automatic selection of the whole page.
- "Clear" and "Clear All" now clear the band's message, so it says what "Draw" will do.
- After a "Clear" with no new guides, the band says "Removes the guides from the whole page."
- When the lines or a ticked template cannot be read, nothing is selected by itself and the band shows only what could not be read. With nothing ticked the whole page is selected all the same.

Older tests that changed: the default test page of `screen.test.tsx` got a third large box, because its two boxes now count as an open page. Three tests that need panels over more than half of the page got larger boxes or templates, one tap moved outside the new box, and the word tests take the new shape of `drawSentence`.

Build 1.2.37 (versionCode 113), md5 `425992e8616bcd7c4c721fdb8b152db0`, had the rule for pages without any panel only. Edwin tried it on 2026-12-23 and found the fault with the box.

Build 1.2.38 (versionCode 114), md5 `2cd05c7f4473ac204efd417efa0e9979`, has the rule for a page with a box in the drawing. Edwin drew with it on that page on 2026-12-23. The log says "panel search: 1 panels, open area 88 % of the page, 70 ms", and 12 guides were drawn. They landed on Main Layer, a separate fault ([[TASK-0138-Guides-Land-On-A-Layer-Made-In-The-Same-Draw]]).

