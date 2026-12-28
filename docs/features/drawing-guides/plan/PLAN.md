---
type: "[[plan]]"
title: "Drawing Guides: plan for the merge"
status: done
owner: user:edwin
created: 2026-12-22
updated: 2026-12-28
source: ["Edwin, 2026-12-22: \"Merge the composition guides into the perspective guides and name it drawing guides from now on. The next release is then 2.0.0 (Ink hub allows to change the title and I assume the package-file-name can be changed as well, is there anything in the plugin packaging that sets an id or something?)\""]
implements: ["[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"]
related: ["[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]", "[[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]]", "[[RISK-0011-One-Plugin-Holds-Both-Kinds-Of-Guides]]", "[[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]"]
---

# Drawing Guides: plan for the merge

Three build tasks put both kinds of guides in one plugin, and one tablet task lets Edwin check it. The order was decided in the design, not by Edwin.

## Delivery sequence
1. [[TASK-0120-Composition-Guides-Move-Into-This-Plugin]]: the composition code, pages, buttons and tests come in. The tests of both halves pass together.
2. [[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]]: neither half removes or misreads the guides of the other.
3. [[TASK-0122-The-Plugin-Is-Called-Drawing-Guides]]: the name, the package and the README. The first package made for Edwin comes after this step, as 1.2.26 or later.
4. [[TASK-0124-A-Dropped-Composition-Sticker-Draws-Through-The-Notes-File]]: a composition draw whose sticker the Supernote drops goes through the note's file. Added on 2026-12-22, after build 1.2.26; Edwin chose to have it before the tablet session.
5. [[TASK-0129-The-Plugin-Has-An-Icon-Of-Its-Own]]: a new icon for the plugin, while the buttons keep theirs. Added on 2026-12-23 at Edwin's request, before the tablet session.
6. [[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]: what Edwin saw on the tablet with the merged plugin, the last time on 2026-12-27 with build 1.2.42.
7. [[TASK-0134-A-Cleared-Panel-Shows-Clean-On-The-Picture]], [[TASK-0137-The-Whole-Page-Is-Selected-When-There-Are-No-Panels]] and [[TASK-0138-Guides-Land-On-A-Layer-Made-In-The-Same-Draw]]: three things Edwin found or asked for while using the merged plugin.
8. [[TASK-0143-Old-Guides-Are-Not-The-Cross-For-The-Spiral]] (2026-12-28): what the independent review found.
9. [[TASK-0149-Every-Draw-Ends-With-The-Screen-Closing]] and [[TASK-0150-The-Buttons-Have-The-Same-Names-In-The-Toolbar-And-The-Lasso-Menu]] (2026-12-28): the last two changes, in build 1.2.46.
10. [[TASK-0151-The-Fan-Screen-Has-A-Floor-Grid-Row]] (2026-12-28): the floor grid on the fan screen, before 2.0.0.
11. [[TASK-0152-The-Fan-Screen-Has-The-Rows-One-Cross-Gives]] (2026-12-28): the other rows of one cross on the fan screen, in the same build.
12. [[TASK-0153-Number-Of-Lines-And-Line-Colour-Are-Remembered]] (2026-12-28): the last two rows that both screens did not remember.

[[TASK-0130-The-GitHub-Repo-Is-Called-Supernote-Drawing-Guides]], the rename on GitHub, is deferred to the start of the 2.0.0 release. Edwin chose that moment ([[ADR-0003-The-GitHub-Repo-Is-Called-Supernote-Drawing-Guides]]).

## Dependencies
- **Hard:** steps 2 and 3 after step 1. Step 6 after steps 1 to 5. The rename on GitHub comes before the 2.0.0 build and its tag. `TASK-0096` after steps 1 to 3, because that session runs on the build that ships.
- **Soft:** step 3 after step 2, because both change `README.md` and texts in `src/plan.ts`.
- **No package for the tablet between steps 1 and 2.** In such a build, "Draw fan" with Replace would delete composition guides.

## Open questions
None that block the work.
