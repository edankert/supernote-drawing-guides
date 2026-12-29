---
type: "[[change]]"
id: CHG-20261228-Guides-Stop-At-Slanted-Template-Borders
title: "Guides stop at slanted panel borders of the page's template"
status: merged
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Edwin, 2026-12-28, recorded in supernote-comic-panels REF-0006, point 3, and its TASK-0138"]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0009-Panel-Edges-From-Several-Layers]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0160-Slanted-Template-Borders-Are-Panel-Borders]]"]
---

# Guides stop at slanted panel borders of the page's template

## Summary
A panel with a slanted side in the page's template is now picked with that slant, and the guides stop at it. Before, the reader of the template threw slanted ink away. It now keeps straight slanted ink that is about 5 px thick and at least 144 px long. Level and upright ink is read as before.

## Impact
- Picking a panel on a page with a template that has slanted borders.

## Evidence
- `npm test` on 2026-12-28: 1766 of 1766; Kotlin tests 17 of 17; `npx tsc --noEmit` clean. Edwin tried it on the tablet with build 2.0.1 on 2026-12-29: "All steps done, ovals work".

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: new
- issues: not-applicable
- tests: updated
- workflows: not-applicable
