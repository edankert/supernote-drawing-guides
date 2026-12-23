---
type: "[[change]]"
id: CHG-20261223-The-Plugin-Has-An-Icon-Of-Its-Own
title: "Drawing Guides has an icon of its own in the plugin list, and its buttons keep theirs"
status: merged
owner: user:edwin
created: 2026-12-23
updated: 2026-12-23
source: ["Edwin, 2026-12-23: \"The plugins icon should also change but the individual button icons should not change.\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0129-The-Plugin-Has-An-Icon-Of-Its-Own]]", "[[TST-0018-Drawing-Guides-On-Device]]", "[[TASK-0037-Redraw-The-Plugin-Icon]]"]
---

# Drawing Guides has an icon of its own in the plugin list, and its buttons keep theirs

## Summary
The plugin list on the Supernote shows Drawing Guides with a new icon: a fan of lines in a comic panel. Until now it showed the box, which stands for the perspective guides only. The four buttons look as they did. Build 1.2.29 has it, and it is not yet tried on a Supernote. It is planned for release 2.0.0.

## Impact
- [[SUR-0004-Plugin-List]]: Drawing Guides has a new icon: a fan of lines in a panel.
- The buttons "Perspective" and "Perspective guides" keep the box, and "Composition guides" and "Composition" keep the grid.
- The README title shows the new icon.
- For developers: `assets/icon.*` is the plugin's icon only. The perspective buttons use `assets/perspective-icon.*`, which holds the old picture.

## Evidence
- `npx jest` on 2026-12-23: 40 suites, 1469 tests, all pass. A new test checks the icon of each of the four buttons. `npx tsc --noEmit` and `npx eslint` on the changed files are clean.
- Build 1.2.29 (versionCode 105), md5 `bddae16e4e37cf1107165a05eb891cd1`, is in the tablet's `MyStyle` folder.
- Not seen on the tablet yet: [[TST-0018-Drawing-Guides-On-Device]] steps 2 and 3 look at the icons.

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

## Follow-ups
- [ ] The title picture for InkHub, `docs/images/inkhub-title-picture.png`, still says "Perspective Guides" and shows perspective guides only. It needs a new version when 2.0.0 is published there.
