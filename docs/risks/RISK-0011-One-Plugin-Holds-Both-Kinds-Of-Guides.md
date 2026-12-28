---
type: "[[risk]]"
id: RISK-0011
title: "With both kinds of guides in one plugin, a fault in one can stop the other, and old composition guides cannot be cleared"
status: open
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
source: ["Edwin, 2026-12-22: \"Merge the composition guides into the perspective guides and name it drawing guides from now on. The next release is then 2.0.0 (Ink hub allows to change the title and I assume the package-file-name can be changed as well, is there anything in the plugin packaging that sets an id or something?)\""]
likelihood: medium
impact: medium
mitigation: ["[[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]]", "[[TASK-0122-The-Plugin-Is-Called-Drawing-Guides]]", "[[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]"]
related: ["[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]", "[[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]]", "[[RISK-0003-New-SDK-Calls]]", "[[RISK-0004-Png-Decoding-Dependency]]", "[[RISK-0005-Drawing-On-A-Users-Layer]]"]
---

# With both kinds of guides in one plugin, a fault in one can stop the other, and old composition guides cannot be cleared

## Description
Someone who only uses perspective guides now also gets the composition code, which has had far less use on a tablet.
- **One fault stops both.** Both halves are one program. A fault while the plugin starts takes away all four buttons, not two.
- **One half could remove the other's guides.** Both draw on the layer "Guides". [[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]] and TASK-0141 stop that. It is checked by tests, not on the tablet.
- **Old composition guides stay behind.** Lines drawn by the separate Composition Guides plugin belong to that plugin's id. Drawing Guides cannot see their tags. Its composition pages can neither clear nor recognise them. Its perspective Replace may even remove some: a line drawn at 0.05 in black or grey looks like an old perspective guide. Until 1.2.40 "Draw fan" with Replace also emptied the "Guides" layer when it saw no composition guide there. Found while coding TASK-0121 on 2026-12-22.
- **Undo is lost more often for the fan.** With composition guides on the layer, the old fan nearly always goes through the note's file, and that empties the Supernote's undo list.
- **The package could hold the old code.** The build folder keeps the old `.bundle` file, and the Supernote runs the first one it finds ([[TASK-0122-The-Plugin-Is-Called-Drawing-Guides]]).
- **Two more buttons.** Users of 1.2.0 find "Composition guides" in the toolbar and "Composition" in the lasso menu without having asked for them.
- **Composition parts not yet tried on the tablet.** These come from the risk notes of `supernote-composition-guides`: undo after a draw and Replace with the lasso (its RISK-0001 and RISK-0002), and the time of the preview with six panels (its RISK-0003).

## Mitigation
- Tests in both directions for Replace, Clear, the lasso and the panel borders (TASK-0121).
- The build stops when the package does not hold exactly one `.bundle` file (TASK-0122).
- The README tells users of the separate Composition Guides plugin to clear its guides first and then uninstall it (TASK-0122).
- Edwin drew both kinds of guides on the tablet on 2026-12-27 with 1.2.42, and both worked. The rest of [[TST-0018-Drawing-Guides-On-Device]] and [[TST-0019-Composition-Guides-On-Device]] was not walked.
- If the merged plugin fails on the tablet, 1.2.0 stays the public version. Going back on a tablet means uninstalling first, because the Supernote refuses a lower versionCode.

## Triggers
- No button of the plugin shows after an update.
- Guides of one kind disappear after a draw with the other kind.
- The tablet shows the old behaviour or the old name after installing `DrawingGuides.snplg`.
- A user asks how to hide the buttons they do not use.
