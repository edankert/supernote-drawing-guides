---
type: "[[task]]"
id: TASK-0179
title: "Every list of the plugin stands at the right place"
status: doing
phase:
owner: agent:claude
created: 2026-12-30
updated: "2026-12-30"
source: ["Edwin to the Comic Panels session, 2026-12-30, passed on by it: \"can you make sure the scrolling works correctly ... scrolls to the right location for all the pages, not just the plugin main pages.\""]
parent: "[[FEAT-0025-Guides-For-A-Page-Held-Sideways]]"
effort: "M"
due: ""
depends: ["[[TASK-0178-An-Open-List-Shows-More-Below]]"]
blocks: []
related: ["[[TASK-0176-Every-Page-Of-The-Plugin-Works-On-A-Sideways-Tablet]]"]
tests: ["[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# Every list of the plugin stands at the right place

When the user goes back from a page such as the help, the page before shows its top again, not the row they came from. The shared list, `ListWindow`, forgets its place when its page leaves the screen. On a sideways tablet most pages scroll, so this shows more often. After this task every list stands where the user expects it.

## The seven points
From REF-0009 of supernote-plugins-common, "Where a list stands", for every page and in all six windows:
1. A page opened from a row starts at its top.
2. Going back shows the page before at the place where the user left it.
3. At the end of a list the last row is whole, with nothing of it under the bar or the keyboard.
4. A field low on the page comes to stand above the keyboard, or can be scrolled there.
5. When rows appear or go, the tapped row stays where it is, and the bar follows the new length.
6. After the tablet is turned, the list stands inside its new length and the bar is right.
7. An open drop-down list shows the chosen value without scrolling.

## Design
- Both `ListWindow` functions (`src/ListWindow.tsx` and the one in `src/PanelPicker.tsx`) get an optional `place?: React.MutableRefObject<number>`. The caller keeps the number. The list goes back to it without a glide once its content is laid out.
- The pages that open other pages keep a place each: the perspective page and the fan, Oval Guides, Composition Guides. The page of one panel starts at its top for each new panel.
- `PanelPicker` uses it for its main list. Its list of layers starts at its top, by point 1.
- `DropDown` opens a long list with the chosen value in sight.
- No change of layout: that is [[FEAT-0026-A-Layout-Of-Its-Own-For-Sideways-Pages]].

## Acceptance
- [x] Each of the seven points is checked for every page, and the Outcome has a table of what was found and what changed.
- [x] Going back keeps the place, tested for each page that opens another one.
- [x] An open list shows the chosen value, also the last width, in the three upright and the three sideways windows.
- [x] The hashes of the changed shared files are the new ones, all tests pass and `tsc` has no errors.
- [ ] Edwin sees it on the tablet.

## Handoff (2026-12-30)
- Done: the code and its tests, reviewed by the main session. It is in build 2.0.4, copied to the tablet on 2026-12-30 in place of 2.0.3.
- Next: Edwin installs 2.0.4, which also has [[TASK-0178-An-Open-List-Shows-More-Below]]. Edwin then goes back from the help and from "Layer" on a scrolled page, and opens "Line width" with a wide line chosen. What Edwin tries besides that is in the Handoff of [[TASK-0176-Every-Page-Of-The-Plugin-Works-On-A-Sideways-Tablet]].
- Tone Fill has copied `src/DropDown.tsx` (sha256 4c39c74c…) and its test already, and its own tests found no fault. If the file changes after the trial, send Tone Fill the new sha256.
- After the commit, tell three sessions, and also Figure Guides (session "Kotlin mannequin pose builder"), which replaces its own repaired `src/DropDown.tsx` by ours: Comic Panels copies `src/PanelPicker.tsx`, `src/DropDown.tsx` and `__tests__/dropDown.test.tsx`; Layer Tools (session "Frame merge, split and fade") and Tone Fill wait for `src/DropDown.tsx` and its test.

## Outcome

Going back from a page now shows the page before where it was left, on the perspective page, the fan, Oval Guides and Composition Guides. An open drop-down list that is cut now opens with the chosen value in sight. The list of panel layers now starts at its top. It is in build 2.0.4 and not yet seen on a tablet.

`ListWindow` with `place` is Tone Fill's (its commit 16d5af9, sha256 574d55b9…), the same below the opening comment in `src/ListWindow.tsx`, and the same function in `src/PanelPicker.tsx`. Its 16 tests run for both in `__tests__/list-place.test.tsx`.

| Page | Point | What was found | What changed |
|---|---|---|---|
| Perspective page, fan, Oval Guides, Composition Guides | 1, 2 | Going back from "Layer", "Panel edges", the help or a guide page showed the top. | Each keeps its place. Going back returns there. |
| The same four | a new opening | The screens stay mounted between openings. | The kept place is set to 0 and the list gets a new key, so a new opening starts at the top. |
| "Panel Layers" (composition) | 1 | It was the main page's list scrolled on: React reused one list for both. | The two lists have their own keys, so it starts at its top. |
| "Panel Edges", "Layer", help | 1 | Each is a new list and starts at its top. | Nothing. |
| Guide page | 1 | Starts at its top for each opening. | Nothing. |
| Every page | 3 | The last row is whole above the bar. Under a keyboard it is not known (see below). | Nothing. |
| Both "Layer" pages | 4 | The field for a new layer's name is the last thing in the list, with 40 units of room under it. | Nothing. Whether it can be reached with the keyboard open cannot be shown here. |
| Every page | 5 | Rows appear and go below the tapped row, and the bar follows. | Nothing. |
| Oval Guides | 5 | Picking another side under "Lies on" can change the height of the drawing above, so the rows below the drawing move. | Nothing: it is the layout. |
| Perspective page, Composition Guides | 5 | A warning that makes the status band taller moves the whole list down on the screen. | Nothing: it is the layout. |
| Every page | 6 | The list stands inside its new length and the bar is right, with the two new heights in either order. | Tone Fill's list brings the kept place inside the new length 100 ms after the last new height. |
| Drop-down lists | 7 | A cut list opened at its first choice. | It opens with the chosen choice whole and above the bar. |
| Drop-down lists | 3, 6 | The last choice is whole at the end, and an open list closes when the tablet is turned (TASK-0178, TASK-0176). | Nothing. |

A test cannot prove these, so they wait for the tablet: that Android goes to the place without a visible jump, that `contentOffset` puts a drop-down list in place before it is seen (the list also asks with `scrollTo` once its choices are laid out), and what the keyboard covers. The app's own manifest asks Android to shrink the window for the keyboard, but the plugin runs inside Supernote's PluginHost, whose setting is not known.

The list from Tone Fill goes back only to rows that are there at once. On these pages the rows are there when the user comes back, because the screen keeps what it has read. A page left while it is still being read is at its top anyway.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:edwin)
> The scrolling repair is ready. Shall I put it on the tablet as 2.0.4, in place of 2.0.3?
> → Accept — option 1: Yes, build and copy 2.0.4: it replaces 2.0.3 on the tablet and adds two things: lists stand at the right place, and an open drop-down list shows the chosen value and "More below". You install and test once. No commit yet. (proposed)
