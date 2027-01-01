---
type: "[[task]]"
id: TASK-0119
title: "Straight lines under 4 px on a layer are not panel borders"
status: done
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-24
source: ["Chat, 2026-12-22, on thin straight lines and panel borders", "Chat, 2026-12-22, on putting the rule in the shared code and in supernote-plugins-common"]
parent: "[[FEAT-0009-Panel-Edges-From-Several-Layers]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0118-Thin-Template-Lines-Are-Not-Panel-Borders]]", "[[RISK-0010-Copied-Panel-Files-May-Change-In-Their-Own-Repos]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]"]
---

# Straight lines under 4 px on a layer are not panel borders

After this task, a dark straight line on a ticked layer stops the guides only when it is at least 4 px wide. A thinner line is ignored, as thin template ink already is ([[TASK-0118-Thin-Template-Lines-Are-Not-Panel-Borders]]). Before, one thin ruled line drawn on a ticked layer closed off a panel at any width.

The rule was built today in supernote-comic-panels (its TASK-0054) inside the shared `src/panels.ts`. This task takes that file here byte for byte and gives `pageStrokeKind` the field it needs to see the width.

## The rule
- The limit is 4 px, `TEMPLATE_WALL_MIN_THICKNESS_PX` in the shared `src/pixels.ts`. A line's width is the element's `thickness` divided by `PEN_UNITS_PER_PX` (96), so 383 units is under the limit and 384 units is a border.
- The rule never reads `userData`.
- A white line or stroke still clears walls at any width. A dark freehand stroke is still never a wall. A line whose element gives no `thickness` counts as a border, as before.

## Definition of Done
- [x] `src/panels.ts` is byte-identical to the supernote-comic-panels copy (`cmp` silent), and `__tests__/shared-files.test.ts` records its new SHA-256.
- [x] The parameter type of `pageStrokeKind` in `src/plan.ts` has a `thickness` field.
- [x] A unit test in `__tests__/plan.test.ts` shows that `pageStrokeKind` skips a dark straight line of 383 pen units and keeps one of 384.
- [x] README, "Panel edges" row, says the 4 px rule.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint` on the changed files pass.

## Notes
- No risk-scan trigger applies: no new package, path, setting, environment variable or exposure. RISK-0010 (copied panel files) already covers the copy.
- Not committed: no commit was requested.

## Handoff (2026-12-24)
- Closed on the evidence that exists, as decided on 2026-12-24: only the testing that is really needed is done. Done.
