---
type: "[[issue]]"
id: ISS-0015
title: "A draw that replaces old guides cannot be undone when the panel holds both kinds of guides"
status: open
phase:
owner: unassigned
created: 2026-12-28
updated: 2026-12-28
source: ["Edwin, 2026-12-28, after step 5 of the short check on build 1.2.46: \"All steps done, couldn't get the old perspective lines back. (probably because of the old composition guides).\""]
reported_by: "user:edwin"
question: ""
severity: medium
component: "src/supernote.ts (lassoOldGuides), src/plan.ts (lassoVerdict), src/composition/supernote.ts and src/composition/plan.ts (the same steps)"
parent: ""
related: ["[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]", "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]", "[[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]]", "[[TST-0017-Undo-A-Drawing-On-Device]]", "[[REL-0004-v2.0.0]]"]
tests: []
---

# A draw that replaces old guides cannot be undone when the panel holds both kinds of guides

## Problem
A panel holds perspective guides and composition guides. The user draws one kind again with "Old guides: Replace". The Supernote's undo then cannot bring the old guides back, and strokes made before the draw cannot be undone either. The guides on the page are right. Edwin saw this on the tablet on 2026-12-28 with build 1.2.46.

## Cause
Undo can bring old guides back only when the plugin takes them away with the lasso. The Supernote deletes everything the lasso holds, so the plugin uses it only when it holds nothing but the old guides. In this panel it also held the composition guides. The plugin then took the old guides out of the note's file instead, and that empties the undo list.

The device log of 13:23:38 says `lasso: holds 108, old guides 89: strokes`, and then `old guides gone through the file`. The other 19 are composition guides: 12 drawn a minute earlier, and most likely 7 of the old, separate Composition Guides plugin, whose tags this plugin cannot see.

The README says that undo does not work in this case. It was known, but a panel with both kinds is what 2.0.0 is made for.

## Possible fix, not tried
When the lasso holds only guides of this plugin, of either kind, delete them all with the lasso and put the other kind back in the same sticker as the new guides. Then one undo takes the sticker away and the next brings everything back. The plugin would delete and remake guides that the user did not ask to change, so a failure halfway could lose them. A stroke of the user's between the guides still leads to the old way.

## What helps until then
Draw with "Old guides: Keep". Undo then takes the new guides away, and the old ones were never removed.

## Next Actions
- [x] Edwin decided on 2026-12-28 in the question dialog: "After 2.0.0 (Recommended)". 2.0.0 goes out with this as a known limit.
- [ ] After 2.0.0: plan the fix, and try it on the tablet first with a panel that holds both kinds.
