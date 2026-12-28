---
type: "[[task]]"
id: TASK-0143
title: "Old perspective guides are not taken for the cross that places the spiral"
status: done
phase:
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Independent review of FEAT-0019, round 1, 2026-12-28: two reviewers found the same fault"]
parent: "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# Old perspective guides are not taken for the cross that places the spiral

"Golden spiral" with "Fit: On the cross" puts the eye of the spiral on a small cross that the user drew. Two old perspective guides that cross can be taken for that cross. After this task they are not.

## Cause
Perspective Guides 1.2.0 drew guides without a tag (the mark that says which plugin drew a line). The perspective half knows such lines by their pen: `isPluginGuide` in `src/plan.ts` looks at the colour and the width. The composition half looks for crosses with `wallsAndCrosses`, which skips tagged lines and the layer "Guides" only. In 1.2.0 the user could also draw on another layer. Two such guides of 30 to 250 pixels that cross near their middles then count as a cross.

## Change
The composition half leaves out lines that `isPluginGuide` knows before it looks for crosses. The change is in `src/composition/`, because `src/panels.ts` is shared with supernote-comic-panels. Lines the user drew by hand stay candidates.

## Definition of Done
- [x] Two crossing untagged lines in the pen of an old guide, on a layer other than "Guides", give no cross. A cross drawn by hand on the same layer is still found. (`__tests__/composition/screen.test.tsx`)
- [x] A test through the "Composition Guides" screen shows it, and fails without the change. (with the lines unfiltered, that test fails)
- [x] Tests show that tagged guides of each half (`pg` and `cg`) are no cross either. (with both tag checks in `src/panels.ts` taken out, the tests for `pg1` and `cg1` fail)
- [x] `npm test`, `npx tsc --noEmit` and eslint on the plugin's own files are clean, and a build has it. (45 suites, 1632 tests; build 1.2.43)

## Outcome
`withoutOldGuides` in `src/composition/plan.ts` drops the old guides before `CompositionScreen.tsx` looks for crosses. A straight line with no tag, 1 or 2 pixels wide, in black, dark grey or light grey counts as an old guide, whoever drew it with a ruler or "Smart Straight Line". So a cross in that pen is no longer found; the perspective half has always treated such lines this way. A cross of freehand strokes is not affected.
