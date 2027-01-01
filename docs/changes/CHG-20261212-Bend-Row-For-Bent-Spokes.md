---
type: "[[change]]"
id: CHG-20261212-Bend-Row-For-Bent-Spokes
title: "Bent fish-eye spokes curve one way in each quarter, and a Bend row chooses the way"
status: merged
owner: user:edwin
created: 2026-12-12
updated: 2026-12-12
source: ["Chat, 2026-12-12, after trying build 1.1.10", "Chat, 2026-12-12, on the two pictures of the bend", "Chat, 2026-12-12, on the text of the guides page"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0003-Curved-Guides]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0067-Bent-Spokes-Toward-The-Upright-Or-The-Horizon]]", "[[TASK-0066-Fish-Eye-Spokes-Denser-Near-The-Horizon-And-Tilted-Horizon]]", "[[TASK-0056-Run-Floor-Grid-And-Tilted-Uprights-On-Device]]", "[[TST-0008-Floor-Grid-And-Tilted-Uprights-On-Device]]", "[[CHG-20261212-Floor-Grid-And-Tilted-Uprights]]"]
---

# Bent fish-eye spokes curve one way in each quarter, and a Bend row chooses the way

## Summary
With "Spokes: Bent", every fish-eye spoke in a quarter now curves the same way, and a new "Bend" row offers the choice between curving toward the upright line and toward the horizon. Before, each spoke turned toward its nearest 45 degree diagonal, so neighbours curved toward each other. The mixed directions were reported on build 1.1.10. Build 1.1.12 (versionCode 71, md5 `4dc3c419462bc27a41db39b23f9c4240`) holds it and is copied to `MyStyle`; the owner has not tried it on the device. Built under [[TASK-0067-Bent-Spokes-Toward-The-Upright-Or-The-Horizon]]; `npm test`: 10 suites, 531 passed.

## Impact
- No screen changed as a separate surface note: this project has no SUR-* notes. On the guides screen, a new "Bend" row shows right below "Spokes" while Lines is Curved, the marks give one point and Spokes is Bent. Its choices are "To upright" (the start value) and "To horizon", and the choice is kept while the plugin runs. Its text is "Bent spokes curve toward the upright line or toward the horizon."
- The "Spokes" row's text is now "A real lens keeps these lines straight. Bent curves them, for effect only." Required since 2026-12-12: the guides page says that no real lens bends these lines. The README has the same wording and a Bend bullet.
- A bent spoke turns by `BEND_MAX_TURN × sin(2ψ) × t²`, ψ being its angle from the (tilted) horizon and t its share of the radius. The turn is zero along the horizon and the upright and largest, about 14 degrees at the circle, halfway between. "To horizon" is "To upright" with the other sign. Straight spokes are unchanged.
- The number of curves does not change (65 at 24 lines in a comic panel; 80 leaning with Floor grid on), so [[RISK-0002-Line-Insert-Speed]] needs no new figure. No new dependency, file or setting outside the screen.

## Why this needs a device run
A rendering from the built code matches the two pictures the choice was made from, but the owner has not seen it on the Supernote, and nobody has seen whether ten rows fit the screen with "Bend" showing (worked out as about 94 units a row). The check is step 19 of [[TST-0008-Floor-Grid-And-Tilted-Uprights-On-Device]], run under [[TASK-0056-Run-Floor-Grid-And-Tilted-Uprights-On-Device]].

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Follow-ups
- [ ] The owner tries the "Bend" row on the device (step 19 of TST-0008).
- [x] Cockpit card c115b0319f96 (should curved guides from two points or a box also put their curves closer together near the horizon) is answered, "Yes, same rule", and built in build 1.1.13 ([[CHG-20261212-Two-Point-And-Box-Curves-Closer-Near-The-Horizon]]). Card 9a4e3c5166eb was withdrawn because the decision to offer both directions settled its first question.
