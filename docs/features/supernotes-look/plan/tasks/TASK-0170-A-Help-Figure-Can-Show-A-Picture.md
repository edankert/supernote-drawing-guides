---
type: "[[task]]"
id: TASK-0170
title: "A help figure can show a picture beside its lines and grey areas"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: "2026-12-29"
source: ["Chat of Comic Panels, 2026-12-29: smooth icons on the toolbar and the help page (TASK-0171 there)"]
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
> Drawing Guides: do ovals get a lasso button of their own instead of a place in "Perspective"?
> Decided: yes, a button "Oval" does everything with ovals, and the row "Ovals" leaves the Perspective screen. With a drawn square or box in the lasso, only ovals are added and no guides. With a rough oval in it, that oval is put right. A box that needs guides and ovals is lassoed twice. This plugin then has three buttons in the lasso menu.
