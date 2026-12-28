---
type: "[[task]]"
id: TASK-0150
title: "The buttons are called Perspective and Composition, in the toolbar and in the lasso menu"
status: done
phase:
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Edwin, 2026-12-28: \"Can we also align the perspective and composition button names please suggest options.\""]
parent: "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0115-Lasso-Menu-Item-Says-Perspective-Guides]]", "[[SUR-0005-Toolbar-And-Lasso-Menu]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]"]
---

# The buttons are called Perspective and Composition, in the toolbar and in the lasso menu

Each half has the same short button name in the toolbar and in the lasso menu. Until now the short and the long names were swapped: the toolbar had "Perspective" and "Composition guides", the lasso menu "Perspective guides" and "Composition".

> [!quote] The decision (Edwin, 2026-12-28, cockpit card c73ce6403db5)
> Accept, option 1: Perspective / Composition (Recommended): The same two short words in both places. The lasso item "Perspective guides" becomes "Perspective", and the toolbar button "Composition guides" becomes "Composition".

This replaces the lasso name of TASK-0115.

## What changes
- `index.js`: the lasso button of the perspective half is called "Perspective", the toolbar button of the composition half "Composition".
- Every text that tells the reader to tap one of the two: `PluginConfig.json` (`desc`), `README.md`, `src/helpTopics.ts`, the acceptance checks and the release test. A sentence says "in the toolbar" or "in the lasso menu" where the place would otherwise not be clear.

## What does not change
- The ids of the buttons (100, 400, 110, 410), because the Supernote knows a button by its id.
- The titles of the screens, "Perspective Guides", "One-Point Perspective" and "Composition Guides", and the words "Draw" and "Draw Fan".
- The `pluginID` and the name of the plugin.

## Definition of Done
- [x] A test reads the four registered buttons: their ids, their places and the two names. (The two tests of the buttons; each failed with an old name put back.)
- [x] The help, the README and `desc` name the buttons as they are. (`src/buttons.ts` holds the two names, and `index.js` and the help take them from there. No test reads the README or `desc`; they were read by hand.)
- [x] The acceptance checks and the release test name the buttons as they are, and `release-test.py --check` passes. (29 files under `docs/`; `release-test.py --check` gives only the known note on TST-0002.)
- [x] `npm test`, `npx tsc --noEmit` and eslint are clean, and a build has it. (45 suites and 1660 tests pass on 2026-12-28; build 1.2.46 (versionCode 122), md5 `455c289df6732415d03351cc533f33f0`, the same on the tablet in `MyStyle`.)
