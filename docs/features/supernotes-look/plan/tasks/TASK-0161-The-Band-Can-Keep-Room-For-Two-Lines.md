---
type: "[[task]]"
id: TASK-0161
title: "The band has room for two lines"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: "2026-12-29"
source: ["Chat, 2026-12-29, about Comic Panels 0.0.52, passed on by the session of supernote-comic-panels: the page moves when the band grows", "Chat, 2026-12-29 18:20, for all plugins, passed on by the same session: the band has two lines everywhere"]
parent: "[[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0155-The-Band-Can-Show-A-Warning]]", "[[TASK-0131-The-Screens-Take-Over-Supernotes-Look]]"]
tests: []
---

# The band has room for two lines

The message band under the title bar is now at least two lines high in every plugin, so the page below it does not move when a second line appears. The change is made here because every plugin copies `src/Look.tsx` from this repo.

It replaces the band of one line that Drawing Guides got on 2026-12-23, when the line under the band stood too low for a single line of text. Reported 2026-12-29 in Comic Panels: the page jumps when the text grows. Decided the same day for all plugins: the band has room for two lines. This session has that decision from the session of Comic Panels, not from the owner directly.

## What changes
- `StatusBand` in `src/Look.tsx` takes `lines`, a number: the least number of text lines the band has room for. Left out, it is 2.
- `bandHeight(lines)` is exported and gives that least height, the line under the band included: 47 for one line, 73 for two. `BAND_HEIGHT` stays, and is now `bandHeight(2)`.
- The screens of Drawing Guides pass nothing, so their band becomes 26 higher.
- The first line, the warning sign, the progress squares and the round "?" stay at the top of the band, where they were. The "?" takes taps over the whole height.
- A longer message still makes the band higher, and is never cut off.
- Pages behind a row keep a band of one line: they pass `lines={1}`. In Drawing Guides these are "Panel Layers" (`src/PanelPicker.tsx`) and the pages behind a row on the perspective screens (`src/PerspectiveScreen.tsx`). Both show the band only while something runs. Decided 2026-12-29 19:23, about Comic Panels 0.0.53, passed on by its session: only the main page gets a band of two lines, and the pages behind it do not.

## Definition of Done
- [x] Failing tests first, in `__tests__/look.test.tsx`: the least height is 73 without `lines` for a message, a warning and the progress squares, and 47 with `lines` 1.
- [x] The new fingerprints of `src/Look.tsx` and `__tests__/look.test.tsx` are in `__tests__/shared-files.test.ts`.
- [x] `npm test` (1773 of 1773), `npx tsc --noEmit` and eslint on the changed files are clean, 2026-12-29.
- [x] Checked in the code: what in Drawing Guides reckons with the height of the band or has little room in height (the screens, the drop-downs, the panel picker, the help page).
- [x] The pages behind a row have a band of one line, and the main pages keep two; both are shown by a test first.
- [x] On the tablet, at the next install: the page does not move when a second line appears, and nothing at the foot of a screen is lost. Evidence: the owner did the step with build 2.0.1 on 2026-12-29, and every step was done.
- [x] The Comic Panels session knows the names and that the file is ready to copy.

No version, build or commit belongs to this task. They wait for the owner.

## Outcome
The code was written by an implementer agent and reviewed in the main session on 2026-12-29. Seven tests expected 73 and got 47 before the default changed; they pass now.

No code in `src` measures the band or reckons with its height. What the 26 extra units do was worked out from the styles, not seen on a tablet:
- **Perspective guides and the fan:** everything under the band scrolls, so nothing can be lost.
- **Composition main page:** the picture of the page gives up the 26. On the A5 X2, held upright, it is 660 high instead of 686.
- **A Nomad held on its side:** the rows of the composition main page do not scroll. If a warning and a long message fill three lines, the last row could be partly off the page. The fix would be in the shared `src/PanelPicker.tsx`, for example by letting the rows scroll. Nothing was changed for this.

The one-line band on pages behind a row, 2026-12-29: "Panel Layers" and the perspective screens pass `lines={1}`; `src/Look.tsx` did not change. A test showed 73 before and shows 47 now on "Panel Layers". The perspective change has no such test, because no path was found that shows a band there: only a draw shows it on those pages, no page opens while a draw runs, and they have no "Draw". `npm test`: 1826 of 1826, `npx tsc --noEmit` and eslint on the changed files clean.

## Handoff
Nothing is open. The owner did the step on the tablet with build 2.0.1 on 2026-12-29, with every step done. Decided: the work is committed on main.

Set aside: one line as the usual height, with `lines` 2 only for Comic Panels. The decision for all plugins replaced it: two lines everywhere.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:edwin)
> Is a new test build of Drawing Guides made with the changes since 2.0.0?
> Decided: yes, with all three changes. The band has two lines. Guides stop at slanted borders of a template; the Comic Panels session wrote that, and it is reviewed here first. The plugin also takes the right line as the one on top after a lasso move. One test covers all of it. Nothing is committed or released.
