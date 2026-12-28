---
type: "[[change]]"
id: CHG-20261228-The-Screens-Warn-Before-A-Draw
title: "The screens warn before a draw that undo cannot take back"
status: merged
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Edwin, 2026-12-28, in supernote-comic-panels, passed on by its session: \"make sure this new warning message is communicated to the other plugins and implemented there as well in the same way.\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0155-The-Band-Can-Show-A-Warning]]", "[[TASK-0156-The-Screens-Warn-Before-A-Draw]]", "[[ISS-0015-No-Undo-When-Both-Kinds-Of-Guides-Share-A-Panel]]"]
---

# The screens warn before a draw that undo cannot take back

## Summary
Under the title bar stands a warning, a black triangle with "!" and bold text, when undo will not bring the old guides back after this draw. The user sees it before the tap on "Draw", and can choose "Old guides: Keep" instead. The composition screen also shows as a warning that the guides of a panel are not drawn. The fan screen does not warn, because it does not read the page.

## Impact
- [[SUR-0001-Guides-Screen]]: A warning when undo will not bring the old guides back.
- [[SUR-0003-Composition-Guides-Screen]]: The same warning, and "The guides of 1 panel are not drawn: …" is now a warning too.

## Evidence
- `npm test` on 2026-12-28: 46 suites and 1746 tests pass, `npx tsc --noEmit` is clean, and eslint gives no error.
- Build 1.2.50 (versionCode 126), md5 `6b2d52e5952e088e661d967216aa184e`, the same on the tablet in `MyStyle`. Edwin, 2026-12-28, on the tablet: "The warning shows on 1.2.50, and Keep removes it". Build 1.2.52 (versionCode 128), md5 `f16037fc26e49f24f372b98c7328be61`, has the fixes after the review.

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
