---
type: "[[change]]"
id: CHG-20261224-Draw-Fan-Removes-Only-Perspective-Guides
title: "Draw Fan removes only perspective guides, and no page opens while a draw runs"
status: merged
owner: user:edwin
created: 2026-12-24
updated: 2026-12-24
source: ["Independent reviews of FEAT-0009, FEAT-0010, FEAT-0012, FEAT-0017 and FEAT-0021, 2026-12-24"]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0009-Panel-Edges-From-Several-Layers]]", "[[FEAT-0012-Guide-Lines-Carry-A-Tag]]", "[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]", "[[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0139-The-Help-Says-How-Many-Undo-Taps-A-Drawing-Takes]]", "[[TASK-0140-The-Panel-Edges-Row-Says-How-Many-Are-Ticked]]", "[[TASK-0141-Draw-Fan-Takes-Away-Only-Perspective-Guides]]", "[[TASK-0142-No-Page-Opens-While-A-Draw-Runs]]"]
---

# Draw Fan removes only perspective guides, and no page opens while a draw runs

## Summary
"Draw Fan" with "Old guides: Replace" now takes only the old perspective guides off the layer "Guides". Until now it emptied that layer when anything else was on it. A stroke of the user went too, and so did the lines of the Figure Guides plugin, which draws on a layer with the same name. Three smaller things changed with it. The row "Panel edges" shows a count when the names do not fit. No page opens while a draw runs. The help page says to tap undo until the guides are gone. Build 1.2.41 has all of it. It is planned for release 2.0.0.

## Impact
- [[SUR-0002-Fan-Screen]]: "Draw Fan" with "Old guides: Replace" leaves your own strokes and other plugins' lines on the layer "Guides".
- [[SUR-0001-Guides-Screen]]: The row "Panel edges" shows the first name and a count, such as "Background Layer + 1", when the names do not fit.
- [[SUR-0001-Guides-Screen]]: While a draw runs, the rows "Layer" and "Panel edges" open no page.
- [[SUR-0002-Fan-Screen]]: While a draw runs, the row "Layer" opens no page.
- [[SUR-0003-Composition-Guides-Screen]]: While a draw runs, the rows "Layer" and "Panel layers" open no page.
- [[SUR-0001-Guides-Screen]]: The help page says to tap undo until the guides are gone, and then to look which layer is open.

## Evidence
- Full test run, 2026-12-24, on the code of build 1.2.41: `npm test` 45 suites and 1608 tests pass; `npx tsc --noEmit` is clean; `npx eslint src __tests__ test-support App.tsx index.js` gives 0 errors and 4 old `no-bitwise` warnings; `./gradlew :app:testDebugUnitTest` passes.
- Build 1.2.41 (versionCode 117), md5 `b9bed474d81f21abde28f69d7137f21c`, the same on the tablet in `MyStyle`.
- Not tried on the tablet.

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: new
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: updated
- changes: new
- snapshot: updated
