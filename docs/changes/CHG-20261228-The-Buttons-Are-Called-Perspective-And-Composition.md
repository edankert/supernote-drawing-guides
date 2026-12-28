---
type: "[[change]]"
id: CHG-20261228-The-Buttons-Are-Called-Perspective-And-Composition
title: "The buttons are called 'Perspective' and 'Composition' in the toolbar and in the lasso menu"
status: merged
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Edwin, 2026-12-28, cockpit card c73ce6403db5: \"Accept — option 1: Perspective / Composition (Recommended)\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0150-The-Buttons-Have-The-Same-Names-In-The-Toolbar-And-The-Lasso-Menu]]"]
---

# The buttons are called 'Perspective' and 'Composition' in the toolbar and in the lasso menu

## Summary
Each half has one button name. The lasso item "Perspective guides" is now "Perspective", and the toolbar button "Composition guides" is now "Composition". The buttons keep their ids and icons, and the screens keep their titles.

## Impact
- [[SUR-0005-Toolbar-And-Lasso-Menu]]: The toolbar and the lasso menu each have "Perspective" and "Composition" in a note.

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
