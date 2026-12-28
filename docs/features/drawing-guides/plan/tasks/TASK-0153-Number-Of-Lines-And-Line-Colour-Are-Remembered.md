---
type: "[[task]]"
id: TASK-0153
title: "Both perspective screens remember Number of lines and Line colour"
status: done
phase:
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Edwin, 2026-12-28: \"I also want both to remember line colour and number of lines.\""]
parent: "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0152-The-Fan-Screen-Has-The-Rows-One-Cross-Gives]]", "[[SUR-0001-Guides-Screen]]", "[[SUR-0002-Fan-Screen]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]"]
---

# Both perspective screens remember Number of lines and Line colour

The screens behind "Perspective" in the toolbar and in the lasso menu open with the last "Number of lines" and the last "Line colour". Until now both rows went back to 24 and dark grey each time a screen opened, while the other rows kept their choice.

> [!quote] The request (Edwin, 2026-12-28)
> "I also want both to remember line colour and number of lines."

"Both" is read as the two perspective screens, because the message answers a sentence about them.

## What changes
- The two choices are kept in the same way as "Horizon" and "Line width": from the tap, for both screens together, until the Supernote restarts the plugin.
- The first time, they are still 24 and dark grey.
- The README says so in the two rows' texts and in the sentence that lists what both screens remember.

## What does not change
- The composition half, the steps and limits of the rows, and what a draw does with them.

## Definition of Done
- [x] A number and a colour chosen on one perspective screen are there when either screen opens again, and the next draw uses them. (`draw.test.tsx`, "TASK-0153": fan to lasso and back, and lasso to fan, comparing the lines drawn)
- [x] The first opening after the plugin starts has 24 and dark grey. (`draw.test.tsx`, "TASK-0153", first opening)
- [x] The README says that both are remembered. (the two rows' texts, the introduction of the guides screen and the "Perspective" button section)
- [x] `npm test`, `npx tsc --noEmit` and eslint are clean, and a build has it. (2026-12-28: 45 suites and 1686 tests pass, tsc clean, eslint 0 errors; build 1.2.48)
- [x] Edwin has seen it on the tablet. (Edwin, 2026-12-28, on 1.2.48: "All three checks done"; the third draw had 108 lines)

## Outcome (2026-12-28)
Done in build 1.2.48, seen on the tablet by Edwin.
