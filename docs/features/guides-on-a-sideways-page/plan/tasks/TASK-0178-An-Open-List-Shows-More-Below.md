---
type: "[[task]]"
id: TASK-0178
title: "An open drop-down list shows \"▼ More below\" while a choice is hidden"
status: doing
phase:
owner: agent:claude
created: 2026-12-30
updated: "2026-12-30"
source: ["Edwin, 2026-12-30: \"Also the settings pages all need to support landscape as well. (which means that more will need to support the more below message)\"", "The Comic Panels session, 2026-12-30: the open list of widths is longer than its window in every sideways window and on an upright Nomad, and nothing shows that it goes on."]
parent: "[[FEAT-0025-Guides-For-A-Page-Held-Sideways]]"
effort: "S"
due: ""
depends: ["[[TASK-0177-The-More-Below-Bar-Is-Bold-And-In-The-Middle]]"]
blocks: []
related: ["[[TASK-0176-Every-Page-Of-The-Plugin-Works-On-A-Sideways-Tablet]]", "[[TASK-0113-Line-Width-Is-A-Drop-Down]]"]
tests: ["[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# An open drop-down list shows "▼ More below" while a choice is hidden

The open list of "Line width" can be longer than the space it has, most of all on a tablet held sideways. It then scrolls, but nothing tells the user that there are more choices. The list gets the same bar at its foot as every other list: "▼ More below", bold and in the middle, while a choice is hidden. The rule is in REF-0009 of supernote-plugins-common.

## Design
- In `src/DropDown.tsx`, with `showsMoreBelow` and `MORE_BELOW_HEIGHT` from `src/geometry.ts`, which stays as it is.
- The bar and the empty room under the last choice are there only when the list is longer than its space. A list that fits keeps its size and look exactly.
- The bar lies inside the border of the list and takes no taps. At the end of the list it goes, and the last choice is whole.
- The file is shared: Comic Panels copies it once it is committed here.

## Acceptance
- [x] A list longer than its space shows the bar when it opens; the bar goes at the end, and the last choice is then whole above the foot of the list.
- [x] A list that fits shows no bar and has no empty room.
- [x] Tested with the choices of "Line width" in the three upright and the three sideways windows.
- [x] The hash of `DropDown.tsx` is the new one, all tests pass and `tsc` has no errors.
- [ ] Edwin sees it on the tablet.

## Outcome

An open drop-down list that is longer than its space now shows "▼ More below" at its foot, looking like the bar under the other lists. The bar goes at the end of the list. A list that fits, and a list without a host, are as before. The change is in `src/DropDown.tsx`, and the tests are in `__tests__/sidewaysLists.test.tsx`. Nothing has been built or seen on a tablet.

- "Longer than its space" means longer by more than 4 units, the margin `showsMoreBelow` already uses. A list cut by less gets neither the bar nor the room.
- The shared test `__tests__/dropDown.test.tsx` said the file imports only `react` and `react-native`. It now also allows `./geometry`, so both that test and `DropDown.tsx` have a new hash. A plugin that copies them needs a `geometry.ts` with both names; Tone Fill, Figure Guides and Comic Panels all have them.

## Handoff (2026-12-30)
- Done: the code and its tests, reviewed by the main session. It is in build 2.0.4, copied to the tablet on 2026-12-30.
- Next: Edwin tries it in 2.0.4. What else Edwin tries, and what follows after that, is in the Handoff of [[TASK-0176-Every-Page-Of-The-Plugin-Works-On-A-Sideways-Tablet]].
- Comic Panels has to copy `src/DropDown.tsx` and `__tests__/dropDown.test.tsx` after the commit. The file now needs `src/geometry.ts` next to it.
