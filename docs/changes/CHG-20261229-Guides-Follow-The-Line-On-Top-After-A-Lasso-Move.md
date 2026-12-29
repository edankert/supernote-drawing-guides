---
type: "[[change]]"
id: CHG-20261229-Guides-Follow-The-Line-On-Top-After-A-Lasso-Move
title: "After a lasso move, the guides stop at the lines that show"
status: merged
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["Edwin, 2026-12-29, cockpit card 7675a6ffe64e", "supernote-plugins-common REF-0020"]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0009-Panel-Edges-From-Several-Layers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0162-The-Order-Of-The-List-Says-Which-Line-Is-On-Top]]"]
---

# After a lasso move, the guides stop at the lines that show

## Summary
Where a white stroke crosses a panel line, the plugin now takes the one the Supernote paints last as the one on top. Before, it went by the number of each item, and that number can be wrong after a move with the lasso. The guides could then stop at a line that was painted over, or run through a line that shows.

## Impact
- The panel edges of the perspective guides and of the composition guides.

## Evidence
- `npm test` on 2026-12-29: 1777 of 1777; `npx tsc --noEmit` and eslint clean. Edwin tried it on the tablet with build 2.0.1 the same day: "All steps done, ovals work".

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: new
- issues: not-applicable
- tests: updated
- workflows: not-applicable
