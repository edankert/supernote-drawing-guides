---
type: "[[change]]"
id: CHG-20261220-Lasso-Menu-Item-Says-Perspective-Guides
title: "The lasso menu item reads \"Perspective guides\" instead of \"Draw guides\""
status: merged
owner: user:edwin
created: 2026-12-20
updated: 2026-12-22
source: ["Edwin, 2026-12-20, cockpit card 1f3556911945: \"Keep name, rename lasso item: Stay \\\"Perspective Guides\\\"; the lasso menu item \\\"Draw guides\\\" becomes \\\"Perspective guides\\\"\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0115-Lasso-Menu-Item-Says-Perspective-Guides]]", "[[TASK-0096-Run-The-Fixes-On-The-Tablet]]"]
---

# The lasso menu item reads "Perspective guides" instead of "Draw guides"

## Summary
Build 1.2.24 renames the item this plugin adds to the lasso menu from "Draw guides" to "Perspective guides". With the Composition Guides plugin installed, whose item is "Composition", "Draw guides" no longer said which guides. The plugin is still called "Perspective Guides", and the item opens the same screen, whose title was already "Perspective guides".

## Impact
- [[SUR-0005-Toolbar-And-Lasso-Menu]]: The lasso menu says "Perspective guides" where it said "Draw guides".
- A user who looks for "Draw guides" in the lasso menu now finds "Perspective guides", with the same icon.
- The button's id (400) is unchanged, so the Supernote treats it as the same button.
- The plugin's description in Settings ends "…lasso them and tap Perspective guides."
- The README, the acceptance checks and the release test name the new label. `docs/images/lasso-draw-guides.png` still shows the old one until it is retaken on the tablet.

## Evidence
- `npx jest` without `.claude/worktrees`, 2026-12-20: 817 of 817 tests pass. A new test, `__tests__/device-checks/buttons.test.tsx`, checks the label and the id. `npx tsc --noEmit`: no errors.
- 1.2.24 is copied to the tablet. Not yet seen on the tablet; the look is part of [[TASK-0096-Run-The-Fixes-On-The-Tablet]].
