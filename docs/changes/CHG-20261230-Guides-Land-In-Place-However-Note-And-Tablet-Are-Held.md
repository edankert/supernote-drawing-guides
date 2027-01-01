---
type: "[[change]]"
id: CHG-20261230-Guides-Land-In-Place-However-Note-And-Tablet-Are-Held
title: "Guides land in their place on landscape notes, and however the tablet is held"
status: merged
owner: user:edwin
created: 2026-12-30
updated: 2026-12-30
source: ["Chat, 2026-12-30, about both orientations of note and tablet"]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0025-Guides-For-A-Page-Held-Sideways]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0175-Guides-Land-In-Their-Place-On-A-Landscape-Note]]", "[[TASK-0180-Guides-Are-Full-Size-However-The-Tablet-Is-Held]]"]
---

# Guides land in their place on landscape notes, and however the tablet is held

## Summary
Guides now have the right size and place on a landscape note, and on any note while the tablet is held the other way. It came with version 2.1.0, released on 2026-12-30.

## Impact
- On a landscape note, guides over the whole page landed 320 pixels too far to the right.
- With the tablet held the other way from the note, guides came out at three quarters of their size. This happened on upright notes too.
- The plugin now asks the Supernote for the full size in the right place, and there is no new setting. In build 2.0.5 it worked out the size from the page. After that build it asks the Supernote for the size (`getStickerSize`), so a small drawing with a thick pen gets its full size too ([[TASK-0182-The-Supernote-Says-How-Large-The-Guides-Are]]).

## Evidence
The owner tried perspective guides with build 2.0.5 on a Manta on 2026-12-30. The measurements and the test counts are in the Outcome of [[TASK-0180-Guides-Are-Full-Size-However-The-Tablet-Is-Held]]. Composition guides, ovals and the fan use the same code and were tested on the computer only.

## Documentation Coverage (All Types Considered)

- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
