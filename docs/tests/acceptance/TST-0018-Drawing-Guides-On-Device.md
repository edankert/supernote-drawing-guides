---
type: "[[test]]"
id: TST-0018
title: "Drawing Guides replaces Perspective Guides on a Supernote, and its two kinds of guides leave each other alone"
status: active
owner: user:edwin
created: 2026-12-22
updated: 2026-12-27
source: ["Edwin, 2026-12-22: \"Merge the composition guides into the perspective guides and name it drawing guides from now on. The next release is then 2.0.0 (Ink hub allows to change the title and I assume the package-file-name can be changed as well, is there anything in the plugin packaging that sets an id or something?)\""]
scope: feature
level: acceptance
entrypoint: "The four buttons Perspective, Perspective guides, Composition guides and Composition"
command: ""
last_verified: ""
covers: ["[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"]
issues: []
tasks: ["[[TASK-0120-Composition-Guides-Move-Into-This-Plugin]]", "[[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]]", "[[TASK-0122-The-Plugin-Is-Called-Drawing-Guides]]", "[[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]]", "[[RISK-0011-One-Plugin-Holds-Both-Kinds-Of-Guides]]", "[[TST-0019-Composition-Guides-On-Device]]"]
area: "Plugin list"
after: []
---

# Drawing Guides replaces Perspective Guides on a Supernote, and its two kinds of guides leave each other alone

## Purpose
Shows on the tablet that the merged plugin installs over Perspective Guides, that each of its four buttons opens its own page, and that redrawing or clearing one kind of guides leaves the other kind on the page.

## Setup
Perspective Guides 1.2.x and the separate Composition Guides plugin are still installed. `DrawingGuides.snplg` (build 1.2.45) is in `MyStyle`. A copy of a note with a comic template and one empty panel is open. A PDF is at hand for step 10. Two pages that have no layer "Guides" are needed for steps 11 to 13.

## Steps
1. On every page you keep that has composition guides: open Composition Guides, tap Clear all, then Draw. Then uninstall Composition Guides under Settings → Apps → Plugins.
2. Install `DrawingGuides.snplg` there. Read the plugin list.
3. In the note, tap "Composition guides" in the toolbar, close the page, and tap "Perspective". Close it.
4. In the panel, draw two crosses on a horizon and lasso them. Read the lasso menu. Tap "Perspective guides" and tap Draw.
5. Lasso something in the same panel and tap "Composition". Tap Guides, tick Rule of thirds, tap ‹ and tap Draw.
6. Lasso the crosses again, with some thirds inside the lasso. Tap "Perspective guides", change the number of lines, keep Old guides on Replace, and tap Draw.
7. Tap "Perspective" in the toolbar, keep Old guides on Replace, and tap "Draw Fan". Then tap undo until the fan is gone, and redo until it is back.
8. Tap "Composition guides", pick the panel, change its guide to Golden section, and tap Draw.
9. Tap "Composition guides" again, tap "Clear All" and tap "Draw".
10. Open the PDF and look at the plugin's buttons in the toolbar.
11. In the note, on a page without the layer "Guides", stay on Main Layer, draw two crosses on a horizon, lasso them, tap "Perspective guides" and tap Draw. Open the layer list, then hide the layer "Guides".
12. Show the layer again. Tap undo once and look at the page and the layer list. Tap undo again and look again.
13. On the other page without the layer "Guides", stay on Main Layer, tap "Composition guides", tick a guide, tap Draw, and then do what steps 11 and 12 say about the layer and undo.

## Expect
- Step 1: The old composition guides are gone, and "Composition Guides" is no longer in the plugin list.
- Step 2: The list shows "Drawing Guides" once, with a fan of lines in a panel as its icon, and no "Perspective Guides".
- Step 3: "Composition guides" has the grid icon and opens the picture of the page. "Perspective" has the box icon and opens "One-Point Perspective".
- Step 4: The menu has both "Perspective guides" and "Composition". The first opens the page "Perspective guides", and the guides go in the panel.
- Step 5: "Composition" opens the picture of the page with this panel picked. The thirds are added, and the perspective guides are still there.
- Step 6: The page finds the same two vanishing points as before. The new perspective guides replace the old ones, and the thirds stay.
- Step 7: The fan replaces the perspective guides; the thirds stay. Undo does not bring the old guides back. Write down what undo takes; redo restores it.
- Step 8: Golden section replaces the thirds, and the fan stays.
- Step 9: The composition guides are gone. The fan and the crosses are still there.
- Step 10: "Perspective" is there and "Composition guides" is not.
- Step 11: All the guides are on "Guides" and go when it is hidden. The crosses stay. Main Layer is the open layer.
- Step 12: Write down what each tap does. Expected: the first only opens "Guides", the second takes the guides.
- Step 13: The same as in steps 11 and 12.

## More about the expected lines
- **Steps 11 to 13** came on 2026-12-27 with the second change of [[TASK-0138-Guides-Land-On-A-Layer-Made-In-The-Same-Draw]]. After the sticker the plugin opens your own layer again, which is an undo step of its own. Step 11 held on 2026-12-27 with 1.2.42 (57 guides on the new layer). Of step 12 only the first tap was tried, and it changed only the open layer. Step 13 held on the same day (12 composition lines on the new layer): the first tap changed only the open layer, the second took the lines, and the empty layer stayed.

The release test prints one short line for each step, so the reasons are here.

- **Step 7.** Undo does not bring the old guides back, because composition guides are on the layer. The old guides are then removed through the note's file, which empties the Supernote's undo list. Redo brings back what undo took, before step 8.
- **Until 2026-12-22** this check had nine steps. Step 8 held the second Composition guides draw and Clear all in one step; they are now steps 8 and 9, and the PDF is step 10. Step 1 had no expected line. Nothing else changed in what the check asks.
- **Since 2026-12-23** steps 2 and 3 also look at the icons ([[TASK-0129-The-Plugin-Has-An-Icon-Of-Its-Own]]). The check had not been run yet.

## Not this check
- The composition guides themselves: [[TST-0019-Composition-Guides-On-Device]].
- The perspective guides themselves: [[TST-0003-Guides-From-Marks-On-Device]], [[TST-0004-Curved-Guides-On-Device]] and [[TST-0005-Redesigned-Guides-Screen-On-Device]].
