---
type: "[[change]]"
id: CHG-20261223-Composition-Guides-Take-The-Whole-Page-When-There-Are-No-Panels
title: "On a page without panels, or with only a small box, Composition Guides selects the whole page"
status: merged
owner: user:edwin
created: 2026-12-23
updated: 2026-12-23
source: ["Edwin, 2026-12-23, cockpit card 7d7377e2c004: \"Yes, before 2.0.0\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0137-The-Whole-Page-Is-Selected-When-There-Are-No-Panels]]", "[[TST-0019-Composition-Guides-On-Device]]"]
---

# On a page without panels, Composition Guides selects the whole page

## Summary
"Composition Guides" now opens with the whole page selected when it finds no panel, and says so. Until now a tap on such a page only said that the area is not a panel, and the user had to untick everything under "Panel layers" first. It does the same on a page that is mostly outside its panels, such as a drawing with one box in it. There a tap on the box selects only the box, and a tap outside it selects the whole page again. On a comic page nothing changes: a tap between the panels still selects nothing. Build 1.2.37 had it for pages without any panel only; Edwin tried it on a drawing with a box, where every tap outside the box selected nothing. Build 1.2.38 has the whole rule. Edwin used it on that drawing, and the log shows the page taken as open (88 % empty around the box) and 12 guides drawn. It is planned for release 2.0.0.

## Impact
- [[SUR-0003-Composition-Guides-Screen]]: On a page without panels the whole page is selected at once, and the message under the title bar says so.
- [[SUR-0003-Composition-Guides-Screen]]: On a page that is mostly outside its panels the whole page is selected too. A tap on a panel selects only that panel.
- [[SUR-0003-Composition-Guides-Screen]]: An area smaller than 100 pixels, about 8 mm, does not make a page count as having panels.
- [[SUR-0003-Composition-Guides-Screen]]: Guides set for the whole page and guides set for panels no longer mix when the ticks under "Panel layers" change.

## Evidence
- `npm test` on 2026-12-23: 45 suites and 1580 tests pass. `npx tsc --noEmit` is clean, and eslint gives no errors.
- Build 1.2.38 (versionCode 114), md5 `2cd05c7f4473ac204efd417efa0e9979`, the same on the tablet in `MyStyle`. Before it: build 1.2.37 (versionCode 113), md5 `425992e8616bcd7c4c721fdb8b152db0`.
- Not seen on the tablet yet: steps 17 to 19 of [[TST-0019-Composition-Guides-On-Device]].

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: new
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated
