---
type: "[[task]]"
id: TASK-0170
title: "A help figure can show a picture beside its lines and grey areas"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: "2026-12-29"
source: ["Edwin, 2026-12-29, in the chat of Comic Panels: smooth icons on the toolbar and the help page (TASK-0171 there)"]
parent: "[[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]"
effort: "S"
due: ""
depends: []
blocks: []
related: []
tests: []
---

# A help figure can show a picture beside its lines and grey areas

`src/HelpPage.tsx` is shared with Comic Panels, whose toolbar now shows its icons as PNG pictures. Its help page has to show the same pictures, so the change starts here and is copied there unchanged.

## Definition of Done
- [x] A figure may carry pictures, each with its place, size and colour, drawn over its lines and grey areas.
- [x] A figure without a picture gives exactly what it gave before.
- [x] `__tests__/shared-files.test.ts` keeps the copy of `src/HelpPage.tsx`.
- [x] `npm test` and `tsc` pass.

## Steps
- [x] Write the test, then change `src/HelpPage.tsx`.

## Outcome
A figure may carry `images` (source, place, size, `tint`), drawn over its grey areas and lines. `npm test` 1978 of 1978 in 58 suites, `tsc` and `validate-docs.sh` pass (2026-12-29). The copy is in Comic Panels.

## Notes
No page of Drawing Guides uses a picture yet. Its test is a file of its own, `__tests__/helpPicture.test.tsx`.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-29 (user:edwin)
> Drawing Guides: should ovals get their own button in the lasso menu, instead of being part of "Perspective"?
> → Accept — option 1: Own button only (Recommended): A lasso button "Oval" does everything with ovals. Lasso a square or box you drew: only the ovals are added, no new guides. Lasso a rough oval: it is put right. The row "Ovals" leaves the Perspective screen. For a box with guides and ovals you lasso twice. The lasso menu gets a third button from this plugin.
