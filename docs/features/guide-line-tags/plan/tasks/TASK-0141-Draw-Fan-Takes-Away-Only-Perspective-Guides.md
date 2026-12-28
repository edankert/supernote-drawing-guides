---
type: "[[task]]"
id: TASK-0141
title: "Draw Fan takes away only perspective guides"
status: done
phase:
owner: user:edwin
created: 2026-12-24
updated: 2026-12-24
source: ["Independent review of FEAT-0012, round one, 2026-12-24"]
parent: "[[FEAT-0012-Guide-Lines-Carry-A-Tag]]"
related: ["[[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]]", "[[RISK-0005-Drawing-On-A-Users-Layer]]"]
---

# Draw Fan takes away only perspective guides

## Why
"Draw Fan" with "Old guides: Replace" empties the whole layer "Guides" when something on it is not a perspective guide. A stroke of the user on that layer goes too. So do the lines of Figure Guides, which draws on a layer with the same name. Only composition guides were spared ([[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]]).

New guides carry a tag and older ones are known by their pen, so the plugin can tell its own lines. Emptying the layer is not needed.

## Definition of Done
- [x] "Draw Fan" with Replace removes only perspective guides from its layer: lines with our tag, and untagged lines in the old guide pen. The user's strokes, composition guides and lines with another plugin's tag stay.
- [x] The plugin no longer calls `clearLayerElements`, and the branch for it is gone.
- [x] When only guides are on the layer, Replace still goes with the lasso as today, so undo brings them back.
- [x] A test for each: a stroke of the user, a Figure Guides line (`fg1|k3x9a2|ball`) and a composition guide on the layer.
- [x] `README.md` says it.
- [x] `npm test`, `npx tsc --noEmit` and eslint on the plugin's own files pass.

## Result (2026-12-24)
- Built in 1.2.41 (versionCode 117). Full test run, 2026-12-24, on the code of build 1.2.41: `npm test` 45 suites and 1608 tests pass; `npx tsc --noEmit` is clean; `npx eslint src __tests__ test-support App.tsx index.js` gives 0 errors and 4 old `no-bitwise` warnings; `./gradlew :app:testDebugUnitTest` passes.
- Each new test was seen to fail with its rule taken out of the code.
- Not tried on the tablet.
