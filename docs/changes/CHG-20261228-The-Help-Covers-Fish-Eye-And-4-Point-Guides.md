---
type: "[[change]]"
id: CHG-20261228-The-Help-Covers-Fish-Eye-And-4-Point-Guides
title: "'Perspective Help' covers fish-eye and 4-point guides, and old guides are no longer taken for a cross"
status: merged
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Edwin, 2026-12-28: \"Help pages are good but no mention of fish eye or 3/4 point perspectives?\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0022-A-Help-Page-Behind-A-Question-Mark]]", "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]", "[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0143-Old-Guides-Are-Not-The-Cross-For-The-Spiral]]", "[[TASK-0144-Undo-Of-A-Drawing-Is-Told-And-Tested-In-Full]]", "[[TASK-0145-The-Help-Covers-Three-Points-Fish-Eye-And-The-4-Point-Grid]]", "[[TASK-0148-Two-Help-Sentences-Are-Exact-And-The-Pages-Are-Tested-On-The-Screens]]"]
---

# 'Perspective Help' covers fish-eye and 4-point guides, and old guides are no longer taken for a cross

## Summary
"Perspective Help" has a new topic on fish-eye guides and the 4-point grid, and a picture of three crosses. It says that undo takes the guides away right after the draw, that the first tap may change nothing, and what to do when undo does not remove them. "Composition Help" says how to select the whole page. In the composition half, two crossing guides that Perspective Guides 1.2.0 drew are no longer taken for the cross that places the golden spiral. All of it is in build 1.2.45.

## Impact
- [[SUR-0001-Guides-Screen]]: "Perspective Help" has the topic "Fish-eye and 4-point guides" and a picture of three crosses.
- [[SUR-0003-Composition-Guides-Screen]]: "Composition Help" says how to select the whole page.
- [[SUR-0003-Composition-Guides-Screen]]: Guides that version 1.2.0 drew are never the cross of "On the cross".

## Evidence
- `npm test` on 2026-12-28: 45 suites and 1645 tests pass, and `npx tsc --noEmit` is clean.
- Build 1.2.45 (versionCode 121), md5 `d973f950c065b161617d5ffa953ac006`, the same on the tablet in `MyStyle`. The new help topic was looked at on a rendering, not on the tablet.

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
