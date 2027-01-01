---
type: "[[change]]"
id: CHG-20261228-Undo-Works-After-Replacing-Guides-At-The-Page-Edge
title: "Undo brings back old guides that reach the edge of the page"
status: merged
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Device log of the check of build 1.2.48 on 2026-12-28: \"lassoElements failed: Invalid selection area. Cannot call the API! (code 905)\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0154-Undo-Works-After-Replacing-Guides-At-The-Page-Edge]]"]
---

# Undo brings back old guides that reach the edge of the page

## Summary
A draw with "Old guides: Replace" can now be undone when the old perspective guides reach the right or bottom edge of the page. A fan always does. Before, undo did nothing after such a draw. The plugin put a lasso around the old guides that went past the page, and the Supernote refused it.

## Impact
- [[SUR-0006-Note-Page]]: After a fan is drawn over a fan, undo brings the first fan back.

## Evidence
- `npm test` on 2026-12-28: 45 suites and 1691 tests pass, `npx tsc --noEmit` is clean, and eslint gives no error.
- Build 1.2.49 (versionCode 125), md5 `91a49112005922dccc3418104b5be82f`, the same on the tablet in `MyStyle`. Checked on the tablet on 2026-12-28: after one fan replaced another, undo put the first fan back. The device log says `lasso: holds 33, old guides 33: works`.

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
