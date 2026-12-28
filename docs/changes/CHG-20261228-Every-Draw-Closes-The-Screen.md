---
type: "[[change]]"
id: CHG-20261228-Every-Draw-Closes-The-Screen
title: "The screen closes after every draw, also a failed one"
status: merged
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Edwin, 2026-12-28: \"Yes, always close the screen after Draw\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0149-Every-Draw-Ends-With-The-Screen-Closing]]"]
---

# The screen closes after every draw, also a failed one

## Summary
After "Draw" or "Draw Fan" the screen always closes when the draw ends. Until now the perspective screens stayed open when a draw failed, and the composition screen stayed open when no guide line fitted. The reason for a failure is now in the device log only. In the composition half "Draw" is grey when no line fits, and the screen says so before the tap.

## Impact
- [[SUR-0001-Guides-Screen]]: The screen also closes after a draw that failed. The word "Close" at the top left is gone.
- [[SUR-0002-Fan-Screen]]: The same.
- [[SUR-0003-Composition-Guides-Screen]]: "Draw" is grey when no guide line fits, with the sentence in the band.

## Evidence
- 45 suites and 1660 tests pass on 2026-12-28; build 1.2.46 (versionCode 122), md5 `455c289df6732415d03351cc533f33f0`, the same on the tablet in `MyStyle`.
- Not yet seen on the tablet.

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
