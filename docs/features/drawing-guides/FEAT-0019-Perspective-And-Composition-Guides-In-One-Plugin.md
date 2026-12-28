---
type: "[[feature]]"
id: FEAT-0019
title: "Perspective guides and composition guides are in one plugin, called Drawing Guides"
status: doing
phase:
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
source: ["Edwin, 2026-12-22: \"Should we merge the composition guides with the perspective guides plugin, keeping the separate sets of functionality pages and buttons but only one plugin (Guides) using the perspective guides plugin-id? This would limit the number of plugins to provide to the inkhub and would help with the issue of only being allowed to install 10 different plugins at most.\"", "Edwin, 2026-12-22: \"Merge the composition guides into the perspective guides and name it drawing guides from now on. The next release is then 2.0.0 (Ink hub allows to change the title and I assume the package-file-name can be changed as well, is there anything in the plugin packaging that sets an id or something?)\""]
goal: "The user installs one plugin, Drawing Guides, and gets both the perspective guides and the composition guides. Each keeps its own buttons and its own pages, and neither removes or misreads the guides of the other."
requirements: []
tasks: ["[[TASK-0120-Composition-Guides-Move-Into-This-Plugin]]", "[[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]]", "[[TASK-0122-The-Plugin-Is-Called-Drawing-Guides]]", "[[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]", "[[TASK-0124-A-Dropped-Composition-Sticker-Draws-Through-The-Notes-File]]", "[[TASK-0129-The-Plugin-Has-An-Icon-Of-Its-Own]]", "[[TASK-0130-The-GitHub-Repo-Is-Called-Supernote-Drawing-Guides]]", "[[TASK-0134-A-Cleared-Panel-Shows-Clean-On-The-Picture]]", "[[TASK-0137-The-Whole-Page-Is-Selected-When-There-Are-No-Panels]]", "[[TASK-0138-Guides-Land-On-A-Layer-Made-In-The-Same-Draw]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]]", "[[RISK-0011-One-Plugin-Holds-Both-Kinds-Of-Guides]]", "[[TST-0018-Drawing-Guides-On-Device]]", "[[TST-0019-Composition-Guides-On-Device]]", "[[ISS-0012-Two-Files-Hold-The-Calls-To-The-Supernote]]", "[[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]", "[[ISS-0006-Composition-Guides-Plugin-For-Later]]"]
---

# Perspective guides and composition guides are in one plugin, called Drawing Guides

## Goal
The user installs one plugin instead of two and finds both kinds of guides in it. The perspective guides keep their two buttons and their pages. The composition guides, today a separate plugin in `../supernote-composition-guides`, come in with their own two buttons and their own pages. The plugin is called "Drawing Guides", and the next release is 2.0.0. It is planned for that release, with the work listed in the plan of [[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]].

> [!quote] As asked (Edwin, 2026-12-22)
> Should we merge the composition guides with the perspective guides plugin, keeping the separate sets of functionality pages and buttons but only one plugin (Guides) using the perspective guides plugin-id? This would limit the number of plugins to provide to the inkhub and would help with the issue of only being allowed to install 10 different plugins at most.

> [!quote] As decided (Edwin, 2026-12-22)
> Merge the composition guides into the perspective guides and name it drawing guides from now on. The next release is then 2.0.0 (Ink hub allows to change the title and I assume the package-file-name can be changed as well, is there anything in the plugin packaging that sets an id or something?)

The reasons, the other options, and the answer to his question about the id are in [[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]].

## Scope
Everything in this list was decided in the design, not by Edwin.
- **Code.** The composition code goes in `src/composition/`. Files that both plugins already share exist once, in `src/`. `App.tsx` holds the one listener for button presses and shows the page that belongs to the button ([[TASK-0120-Composition-Guides-Move-Into-This-Plugin]]).
- **Buttons.** The Supernote remembers a button by its number, so the perspective buttons keep theirs.

| Number | Where | Label | Opens |
|---|---|---|---|
| 100 | toolbar, notes and documents | Perspective | the "One-point perspective" page |
| 400 | lasso menu, notes and documents | Perspective guides | the "Perspective guides" page |
| 110 | toolbar, notes only | Composition guides | the picture of the page, no panel picked |
| 410 | lasso menu, notes only | Composition | the picture of the page, with the panel under the lasso picked |

- **Guides stay apart.** Replace, Clear, the reading of the lasso and the search for panel borders leave the guides of the other half alone. Both halves keep using the layer "Guides" ([[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]]).
- **Name.** The device and the README say "Drawing Guides", and the package is `DrawingGuides.snplg` ([[TASK-0122-The-Plugin-Is-Called-Drawing-Guides]]).

Out of scope:
- The internal names stay: the pluginID `qy1ef10hdmy5o2cw`, the pluginKey and the name in `app.json` (`PerspectiveGuides`), and the Kotlin package `com.perspectiveguides`. Users never see them.
- The repo folder and the GitHub repo keep their names for now.
- The two files that call the Supernote are not merged into one. That is [[ISS-0012-Two-Files-Hold-The-Calls-To-The-Supernote]].
- No guide, setting or page changes. The preview of [[FEAT-0018-Preview-Of-The-Guides-Before-Draw]] stays after 2.0.0.

## Acceptance
- With one plugin installed, the toolbar shows "Perspective" and "Composition guides", and the lasso menu shows "Perspective guides" and "Composition". Each opens its own page, also when it is the first one tapped after the tablet starts.
- A perspective draw with Replace leaves composition guides on the same layer where they are. This holds for the "One-point perspective" page too.
- A composition draw with Replace, and Clear, leave perspective guides where they are.
- Composition guides caught in the lasso are not read as marks. Guides of either half are not taken for panel borders, nor for the cross that places the spiral.
- The plugin list on the Supernote says "Drawing Guides", and installing it over 1.2.x replaces Perspective Guides.
- `DrawingGuides.snplg` holds one `.bundle` file.
- `npm test` passes, with the composition tests in it, and CI is green.

## Verification
Not run yet. The computer tests are named in each task. The tablet checks are [[TST-0018-Drawing-Guides-On-Device]] and [[TST-0019-Composition-Guides-On-Device]], run in [[TASK-0123-Run-Drawing-Guides-On-The-Tablet]].

## Impact analysis (2026-12-22)
Checked: [[ISS-0006-Composition-Guides-Plugin-For-Later]], [[TASK-0115-Lasso-Menu-Item-Says-Perspective-Guides]], [[FEAT-0012-Guide-Lines-Carry-A-Tag]], [[FEAT-0009-Panel-Edges-From-Several-Layers]], [[FEAT-0015-Undo-A-Drawing-With-One-Tap]], [[FEAT-0018-Preview-Of-The-Guides-Before-Draw]], [[RISK-0005-Drawing-On-A-Users-Layer]], [[RISK-0010-Copied-Panel-Files-May-Change-In-Their-Own-Repos]]. The project has no `REQ-*` notes and no active phase.
- **Two earlier decisions of Edwin are reversed by his decision of 2026-12-22.** They are "Own plugin, later" (ISS-0006) and "Keep name" (TASK-0115). [[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]] records it, and both notes point to it. The lasso label "Perspective guides" stays.
- **The fan's Replace can delete composition guides today.** It empties the whole "Guides" layer (`clearLayerElements`). TASK-0121 fixes it, so TASK-0121 must be in every build that Edwin draws with.
- **The one tablet session waits for this feature.** The session runs on the build that ships ([[TASK-0096-Run-The-Fixes-On-The-Tablet]]), so the three build tasks come before it.
- **Shared files.** `supernote-composition-guides` gets no new work, so the shared-files test stops comparing with it. `supernote-comic-panels` stays the one other copy.

## Risk scan (2026-12-22)
[[RISK-0011-One-Plugin-Holds-Both-Kinds-Of-Guides]] covers the merge. The package path changes to `build/outputs/DrawingGuides.snplg` (TASK-0122). There is no new dependency, environment variable, credential or slower step.

## Links
- Plan: `plan/PLAN.md`
- Tasks: [[TASK-0120-Composition-Guides-Move-Into-This-Plugin]], [[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]], [[TASK-0122-The-Plugin-Is-Called-Drawing-Guides]], [[TASK-0123-Run-Drawing-Guides-On-The-Tablet]], [[TASK-0124-A-Dropped-Composition-Sticker-Draws-Through-The-Notes-File]]
- Checks: [[TST-0018-Drawing-Guides-On-Device]], [[TST-0019-Composition-Guides-On-Device]]
