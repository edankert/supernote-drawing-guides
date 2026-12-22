---
type: "[[change]]"
id: CHG-20261222-Composition-Guides-Join-The-Plugin-Now-Called-Drawing-Guides
title: "The composition guides are in this plugin, which is now called Drawing Guides and packaged as DrawingGuides.snplg"
status: merged
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
source: ["Edwin, 2026-12-22: \"Merge the composition guides into the perspective guides and name it drawing guides from now on. The next release is then 2.0.0 (Ink hub allows to change the title and I assume the package-file-name can be changed as well, is there anything in the plugin packaging that sets an id or something?)\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0120-Composition-Guides-Move-Into-This-Plugin]]", "[[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]]", "[[TASK-0122-The-Plugin-Is-Called-Drawing-Guides]]", "[[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]]", "[[RISK-0011-One-Plugin-Holds-Both-Kinds-Of-Guides]]", "[[TST-0018-Drawing-Guides-On-Device]]", "[[TST-0019-Composition-Guides-On-Device]]"]
---

# The composition guides are in this plugin, which is now called Drawing Guides and packaged as DrawingGuides.snplg

## Summary
A user now installs one plugin, Drawing Guides, and gets both the perspective guides and the composition guides. It installs over Perspective Guides, because the pluginID is still `qy1ef10hdmy5o2cw`. The package is `DrawingGuides.snplg` instead of `PerspectiveGuides.snplg`. Build 1.2.26 has all of this and is not yet tried on a Supernote. It is planned for release 2.0.0.

## Impact
- [[SUR-0004-Plugin-List]]: One plugin, "Drawing Guides", replaces Perspective Guides and the separate Composition Guides plugin.
- [[SUR-0005-Toolbar-And-Lasso-Menu]]: In a note, the toolbar also has "Composition guides", and the lasso menu also has "Composition".
- [[SUR-0003-Composition-Guides-Screen]]: This screen is new here. It shows a picture of the page, where you pick panels and the guides for each.
- [[SUR-0002-Fan-Screen]]: "Draw fan" with "Old guides: Replace" leaves composition guides on the page.
- [[SUR-0006-Note-Page]]: Replacing perspective guides leaves the composition guides, and replacing or clearing composition guides leaves the perspective guides.
- The toolbar gains "Composition guides" (button 110, notes only), and the lasso menu gains "Composition" (button 410, notes only). "Perspective" (100) and "Perspective guides" (400) keep their numbers and labels.
- "Composition guides" opens a picture of the page, where the user picks panels and guides. The guides and pages are those of the separate Composition Guides plugin.
- Replace and Clear remove only their own kind of guides. Composition guides in the lasso are not read as vanishing-point marks. With composition guides on the layer, a "Draw fan" with Replace takes the old fan away through the note's file, so undo does not bring it back.
- The plugin list on the Supernote, the permission requests and the README say "Drawing Guides".
- Lines drawn by the separate Composition Guides plugin cannot be cleared by this one; [[RISK-0011-One-Plugin-Holds-Both-Kinds-Of-Guides]] has the exact behaviour.
- Scripts: `npm run build:plugin` writes `build/outputs/DrawingGuides.snplg`, `npm run install:device` copies that file, and `buildPlugin.sh` removes old `.bundle` files and stops unless the package holds exactly one. `buildPlugin.ps1`, the Windows script, does not do either yet.

## Evidence
- 2026-12-22: `npx jest --testPathIgnorePatterns /node_modules/ /tools/ .claude/worktrees` passed 1393 of 1393 tests in 39 suites. `npx tsc --noEmit` was clean. `npm run lint` had 34 errors, the same 34 in `tools/cockpit` as before.
- Built as 1.2.26 (versionCode 102). The package holds one bundle, `DrawingGuides.bundle`, and the native-code check passed.
- Copied to the tablet's `MyStyle` folder; md5 `fa6d5bd6ed268b1648c16db0dda23259` on both sides. Not installed or tried yet.
- Code written by implementer agents on Opus 5.6 and reviewed by the main session.

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable (ADR-0002 is written and waits for Edwin)
- risks: updated
- changes: new
- snapshot: updated

## Follow-ups
- [ ] Edwin runs [[TST-0018-Drawing-Guides-On-Device]] and [[TST-0019-Composition-Guides-On-Device]].
