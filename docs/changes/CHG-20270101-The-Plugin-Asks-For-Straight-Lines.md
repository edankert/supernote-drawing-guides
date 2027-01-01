---
type: "[[change]]"
id: CHG-20270101-The-Plugin-Asks-For-Straight-Lines
title: "The plugin says that crosses and boxes must be made from straight lines"
status: merged
owner: user:edwin
created: 2027-01-01
updated: 2027-01-01
source: ["Edwin, 2027-01-01: \"The only thing we need to make really clear is that the crosses should be made from straight lines!\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0027-Everyone-Knows-The-Marks-Are-Straight-Lines]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0184-The-Plugin-Says-Draw-Straight-Lines]]"]
---

# The plugin says that crosses and boxes must be made from straight lines

## Summary
Someone who lassos a freehand cross now reads "No cross or box of straight lines found." Before, the message did not say that the lines must be straight. It is in the code, and comes with the next version after 2.1.0.

## Impact
- Three messages of the perspective screen and one of the oval screen name straight lines.
- The help topic "Marks you can use" says "Draw every mark with straight lines."
- The plugin's description and the README say the same.
- Two InkHub pictures are new: the perspective steps and the ovals.
- Nothing changes in how marks are read or guides are drawn.

## Evidence
The whole test run passes (2347 tests). Nothing was tried on a tablet, because there is no build yet.

## Documentation Coverage (All Types Considered)

- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: not-applicable
- risks: not-applicable
