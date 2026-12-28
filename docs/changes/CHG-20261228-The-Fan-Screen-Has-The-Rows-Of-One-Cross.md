---
type: "[[change]]"
id: CHG-20261228-The-Fan-Screen-Has-The-Rows-Of-One-Cross
title: "'Draw Fan' can draw curved guides, vertical lines and a floor grid"
status: merged
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Edwin, 2026-12-28: \"Btw. just noticed that we don't have a way to specify the floor lines with the fan?\"", "Edwin, 2026-12-28: \"Do we need the other options as well for the Fan? straight/curved, vertical lines? (any others missing?)\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0151-The-Fan-Screen-Has-A-Floor-Grid-Row]]", "[[TASK-0152-The-Fan-Screen-Has-The-Rows-One-Cross-Gives]]", "[[TASK-0153-Number-Of-Lines-And-Line-Colour-Are-Remembered]]"]
---

# 'Draw Fan' can draw curved guides, vertical lines and a floor grid

## Summary
The screen behind "Perspective" in the toolbar has five more rows: "Lines", "Spokes", "Bend", "Vertical lines" and "Floor grid". The fan is now what one level cross at that point gives on the lasso screen. A default fan has 24 vertical lines more than before, because "Vertical lines" starts On there as well.

## Impact
- [[SUR-0002-Fan-Screen]]: New rows "Lines", "Spokes", "Bend", "Vertical lines" and "Floor grid". Both screens share the last choice, also of "Number of lines" and "Line colour".
- [[SUR-0001-Guides-Screen]]: "Number of lines" and "Line colour" keep the last choice.
- [[SUR-0006-Note-Page]]: A default fan also has vertical lines: 57 lines where it had 33.
- [[SUR-0001-Guides-Screen]]: "Perspective Help" says which rows the fan has.

## Evidence
- `npm test` on 2026-12-28: 45 suites and 1686 tests pass, `npx tsc --noEmit` is clean, and eslint gives no error.
- Build 1.2.48 (versionCode 124), md5 `b880f21bdc7d741f1110cdedff21351a`, the same on the tablet in `MyStyle`. Edwin, 2026-12-28, on the tablet: "All three checks done".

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
