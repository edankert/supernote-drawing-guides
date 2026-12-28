---
type: "[[feature]]"
id: FEAT-0019
title: "Perspective guides and composition guides are in one plugin, called Drawing Guides"
status: done
phase:
owner: user:edwin
created: 2026-12-22
updated: 2026-12-28
source: ["Edwin, 2026-12-22: \"Should we merge the composition guides with the perspective guides plugin, keeping the separate sets of functionality pages and buttons but only one plugin (Guides) using the perspective guides plugin-id? This would limit the number of plugins to provide to the inkhub and would help with the issue of only being allowed to install 10 different plugins at most.\"", "Edwin, 2026-12-22: \"Merge the composition guides into the perspective guides and name it drawing guides from now on. The next release is then 2.0.0 (Ink hub allows to change the title and I assume the package-file-name can be changed as well, is there anything in the plugin packaging that sets an id or something?)\""]
goal: "The user installs one plugin, Drawing Guides, and gets both the perspective guides and the composition guides. Each keeps its own buttons and its own pages, and neither removes or misreads the guides of the other."
requirements: []
tasks: ["[[TASK-0120-Composition-Guides-Move-Into-This-Plugin]]", "[[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]]", "[[TASK-0122-The-Plugin-Is-Called-Drawing-Guides]]", "[[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]", "[[TASK-0124-A-Dropped-Composition-Sticker-Draws-Through-The-Notes-File]]", "[[TASK-0129-The-Plugin-Has-An-Icon-Of-Its-Own]]", "[[TASK-0134-A-Cleared-Panel-Shows-Clean-On-The-Picture]]", "[[TASK-0137-The-Whole-Page-Is-Selected-When-There-Are-No-Panels]]", "[[TASK-0138-Guides-Land-On-A-Layer-Made-In-The-Same-Draw]]", "[[TASK-0143-Old-Guides-Are-Not-The-Cross-For-The-Spiral]]", "[[TASK-0149-Every-Draw-Ends-With-The-Screen-Closing]]", "[[TASK-0150-The-Buttons-Have-The-Same-Names-In-The-Toolbar-And-The-Lasso-Menu]]", "[[TASK-0151-The-Fan-Screen-Has-A-Floor-Grid-Row]]", "[[TASK-0152-The-Fan-Screen-Has-The-Rows-One-Cross-Gives]]", "[[TASK-0153-Number-Of-Lines-And-Line-Colour-Are-Remembered]]"]
deferred: ["[[TASK-0130-The-GitHub-Repo-Is-Called-Supernote-Drawing-Guides]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ["independent-reviewer (claude-opus-5-6, fresh context, reviewer 1)", "independent-reviewer (claude-opus-5-6, fresh context, reviewer 2)", "independent-reviewer (claude-opus-5-6, fresh context, round 2)"]
review_date: 2026-12-28
review_verdict: approved
review_round: 2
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
| 400 | lasso menu, notes and documents | Perspective | the "Perspective Guides" page |
| 110 | toolbar, notes only | Composition | the picture of the page, no panel picked; the whole page when it finds no panels |
| 410 | lasso menu, notes only | Composition | the picture of the page, with the panel under the lasso picked |

- **Guides stay apart.** Replace, Clear, the reading of the lasso and the search for panel borders leave the guides of the other half alone. Both halves keep using the layer "Guides" ([[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]]).
- **Name.** The device and the README say "Drawing Guides", and the package is `DrawingGuides.snplg` ([[TASK-0122-The-Plugin-Is-Called-Drawing-Guides]]).

Out of scope:
- The internal names stay: the pluginID `qy1ef10hdmy5o2cw`, the pluginKey and the name in `app.json` (`PerspectiveGuides`), and the Kotlin package `com.perspectiveguides`. Users never see them.
- The repo folder keeps its name. The GitHub repo is renamed with the 2.0.0 release: Edwin, 2026-12-23, "let's do it with the 2.0.0 release". That work, [[TASK-0130-The-GitHub-Repo-Is-Called-Supernote-Drawing-Guides]], was moved out of this feature on 2026-12-28.
- The two files that call the Supernote are not merged into one. That is [[ISS-0012-Two-Files-Hold-The-Calls-To-The-Supernote]].
- No guide or setting changes, except on the fan screen: it got the rows that one cross gives on the lasso screen ([[TASK-0151-The-Fan-Screen-Has-A-Floor-Grid-Row]], [[TASK-0152-The-Fan-Screen-Has-The-Rows-One-Cross-Gives]]). Two things on the composition page did change: a cleared panel shows clean ([[TASK-0134-A-Cleared-Panel-Shows-Clean-On-The-Picture]]), and a page without panels is selected whole ([[TASK-0137-The-Whole-Page-Is-Selected-When-There-Are-No-Panels]]). The preview of [[FEAT-0018-Preview-Of-The-Guides-Before-Draw]] stays after 2.0.0.

## Acceptance
- With one plugin installed, the toolbar and the lasso menu each show "Perspective" and "Composition" (renamed in [[TASK-0150-The-Buttons-Have-The-Same-Names-In-The-Toolbar-And-The-Lasso-Menu]]). Each opens its own page (`__tests__/screens.test.tsx`). On the tablet the lasso button of the perspective half and the toolbar button of the composition half opened theirs, under their old names. (Narrowed on 2026-12-28: the first tap after the tablet starts was not tried.)
- A perspective draw with Replace leaves composition guides on the same layer where they are. This holds for the "One-point perspective" page too. It does not hold for lines that the old, separate Composition Guides plugin drew: a thin black or grey one can look like an old perspective guide ([[RISK-0011-One-Plugin-Holds-Both-Kinds-Of-Guides]]).
- A composition draw with Replace, and Clear, leave perspective guides where they are.
- Composition guides caught in the lasso are not read as marks. Guides of either half are not taken for panel borders, nor for the cross that places the spiral ([[TASK-0143-Old-Guides-Are-Not-The-Cross-For-The-Spiral]] for guides of 1.2.0, which have no tag).
- The package has the name "Drawing Guides" and the pluginID of Perspective Guides, by which the Supernote sees it as an update. (Narrowed on 2026-12-28 from what the plugin list shows: nobody has written down a look at that list.)
- `DrawingGuides.snplg` holds one `.bundle` file.
- `npm test` passes, with the composition tests in it. (CI runs when the work is pushed.)
- On a page without the layer "Guides", a draw of each half puts its guides on the layer it makes, not on the user's layer ([[TASK-0138-Guides-Land-On-A-Layer-Made-In-The-Same-Draw]]).
- On a page without panels, "Composition Guides" opens with the whole page selected ([[TASK-0137-The-Whole-Page-Is-Selected-When-There-Are-No-Panels]]).
- "Draw Fan" draws what the lasso screen draws for one level cross at the same point on a page without panels, for every choice in the rows both screens have ([[TASK-0152-The-Fan-Screen-Has-The-Rows-One-Cross-Gives]]).

## Verification
- 2026-12-28, on the code of build 1.2.42: `npm test` 45 suites and 1626 tests pass, and `npx tsc --noEmit` is clean. The package holds one `.bundle` file and the pluginID `qy1ef10hdmy5o2cw`.
- 2026-12-28, on build 1.2.46, with [[TASK-0149-Every-Draw-Ends-With-The-Screen-Closing]] and [[TASK-0150-The-Buttons-Have-The-Same-Names-In-The-Toolbar-And-The-Lasso-Menu]]: 45 suites and 1660 tests pass, and `npx tsc --noEmit` is clean. Edwin did a short check on the tablet that day: both halves drew, the screen closed each time, and the lasso menu had the new names. Undo after Replace did not bring the old guides back, because both kinds were in the panel ([[ISS-0015-No-Undo-When-Both-Kinds-Of-Guides-Share-A-Panel]]).
- 2026-12-28, on build 1.2.48, with [[TASK-0151-The-Fan-Screen-Has-A-Floor-Grid-Row]], [[TASK-0152-The-Fan-Screen-Has-The-Rows-One-Cross-Gives]] and [[TASK-0153-Number-Of-Lines-And-Line-Colour-Are-Remembered]]: `npm test` 45 suites and 1686 tests pass, and `npx tsc --noEmit` is clean. Edwin did the three checks on the tablet that day: "All three checks done".
- On an A5 X2 with 1.2.42 on 2026-12-27, Edwin drew both kinds of guides on pages without the layer "Guides". 57 perspective guides and 12 composition guides all landed on the new layer. Edwin: "drawing guides is okay" and "Done the composition guides as well."
- The results of [[TST-0018-Drawing-Guides-On-Device]] and [[TST-0019-Composition-Guides-On-Device]] are `partial`. Edwin did not walk them: "I want to do the minimum amount required to actually test this" (2026-12-24).
- Not seen on the tablet: that Clear leaves the guides of the other half alone, the plugin list with the new icon, and a tap between a box and the page around it.

## Impact analysis (2026-12-22)
Checked: [[ISS-0006-Composition-Guides-Plugin-For-Later]], [[TASK-0115-Lasso-Menu-Item-Says-Perspective-Guides]], [[FEAT-0012-Guide-Lines-Carry-A-Tag]], [[FEAT-0009-Panel-Edges-From-Several-Layers]], [[FEAT-0015-Undo-A-Drawing-With-One-Tap]], [[FEAT-0018-Preview-Of-The-Guides-Before-Draw]], [[RISK-0005-Drawing-On-A-Users-Layer]], [[RISK-0010-Copied-Panel-Files-May-Change-In-Their-Own-Repos]]. The project has no `REQ-*` notes and no active phase.
- **Two earlier decisions of Edwin are reversed by his decision of 2026-12-22.** They are "Own plugin, later" (ISS-0006) and "Keep name" (TASK-0115). [[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]] records it, and both notes point to it. The lasso label "Perspective guides" stayed until 2026-12-28, when [[TASK-0150-The-Buttons-Have-The-Same-Names-In-The-Toolbar-And-The-Lasso-Menu]] made it "Perspective".
- **The fan's Replace could delete composition guides.** It emptied the whole "Guides" layer (`clearLayerElements`). TASK-0121 fixed it, and since 1.2.41 no draw empties a layer ([[TASK-0141-Draw-Fan-Takes-Away-Only-Perspective-Guides]]).
- **The one tablet session waits for this feature.** The session runs on the build that ships ([[TASK-0096-Run-The-Fixes-On-The-Tablet]]), so the three build tasks come before it.
- **Shared files.** `supernote-composition-guides` gets no new work, so the shared-files test stops comparing with it. `supernote-comic-panels` stays the one other copy.

## Risk scan (2026-12-22)
[[RISK-0011-One-Plugin-Holds-Both-Kinds-Of-Guides]] covers the merge. The package path changes to `build/outputs/DrawingGuides.snplg` (TASK-0122). There is no new dependency, environment variable, credential or slower step.

## Links
- Plan: `plan/PLAN.md`
- Tasks: [[TASK-0120-Composition-Guides-Move-Into-This-Plugin]], [[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]], [[TASK-0122-The-Plugin-Is-Called-Drawing-Guides]], [[TASK-0123-Run-Drawing-Guides-On-The-Tablet]], [[TASK-0124-A-Dropped-Composition-Sticker-Draws-Through-The-Notes-File]]
- Checks: [[TST-0018-Drawing-Guides-On-Device]], [[TST-0019-Composition-Guides-On-Device]]

## Review
Round 1, 2026-12-28: two independent reviewers, each in a fresh context, on packet review-packet-FEAT-0019-r1 (a diff of 21,472 lines, accepted). Combined verdict: **changes-requested**.

| # | Refuted claim | Evidence | What was done |
|---|---|---|---|
| 1 | Guides of either half are not taken for the cross that places the spiral | Both reviewers: two crossing guides of 1.2.0, which have no tag, gave a cross when they are not on the layer "Guides" | Fixed in [[TASK-0143-Old-Guides-Are-Not-The-Cross-For-The-Spiral]] |
| 2 | `two-kinds.test.tsx` and `buttons.test.tsx` show that each button opens its own page | With the choice of the page broken, both files still passed; `screens.test.tsx` failed | The criterion names `screens.test.tsx` |

Every guard that keeps the two halves apart was broken by the reviewers, and each break was caught. Also corrected after the remarks: the criteria and the Scope name three exceptions.

What was independent: fresh contexts, separate sessions, no sight of the author's reasoning. What was not: the model, which is probably the author's.

Round 2, 2026-12-28: one independent reviewer, in a fresh context, on what changed since round 1. Verdict: **approved**. Both findings are fixed. With the filter for old guides taken out, the new test failed; with the choice of the page broken, `screens.test.tsx` failed 6 of its 21 tests. The reviewer made more calls than the 15 allowed for a second round (35 by the hook's count).

Second review, 2026-12-28, of [[TASK-0149-Every-Draw-Ends-With-The-Screen-Closing]] and [[TASK-0150-The-Buttons-Have-The-Same-Names-In-The-Toolbar-And-The-Lasso-Menu]] only: two independent reviewers, each in a fresh context, on packet packet-FEAT-0019-c. Combined verdict of round 1: **changes-requested**. Both found that the code holds: no failed draw leaves the screen open or loses its reason in the log. With the close or the grey "Draw" taken out, the tests failed.

| # | Refuted claim | Evidence | What was done |
|---|---|---|---|
| 1 | The acceptance checks name the buttons as they are | TST-0020 expected the old end of the description, and the `entrypoint` of 16 checks had old names | Corrected |
| 2 | `release-test.py --check` gives only the known note | It also missed a line on the fan screen in the list of changes | Line added |
| 3 | The first criterion of this note, its button table, its impact analysis and RISK-0011 name the buttons | They had the old names | Corrected |

Two remarks changed no code. If the Supernote refuses to close the plugin, no log line says so, and "Cancel" works again. If a call threw a text instead of an error, the perspective half would log "undefined"; neither reviewer found a call that does.

Round 2, 2026-12-28: one independent reviewer, in a fresh context. Verdict: **approved**. All three findings are fixed.

Third review, 2026-12-28, of [[TASK-0151-The-Fan-Screen-Has-A-Floor-Grid-Row]] and [[TASK-0152-The-Fan-Screen-Has-The-Rows-One-Cross-Gives]] only: two independent reviewers, each in a fresh context, on packet packet-FEAT-0019-d. Combined verdict of round 1: **approved**; no claim was refuted, so there was no round 2. One compared the fan with the lasso screen in 64 cases in a note, and both compared it with build 1.2.46 for every number of lines on several page sizes; no line differed. With the fan ignoring its new rows, 18 tests failed. Not checked: the fan against the lasso screen line by line in a PDF and a recognition note. One reviewer ran out of calls before the last test run ended and gave the verdict on its output, which the main session sent.

[[TASK-0153-Number-Of-Lines-And-Line-Colour-Are-Remembered]] came after this review. It adds two remembered values to `src/PerspectiveScreen.tsx`. The reviewers have not seen it; the main session read the diff and ran all tests.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:edwin)
> What should the perspective and composition buttons be called in the toolbar and in the lasso menu?
> → Accept — option 1: Perspective / Composition (Recommended): The same two short words in both places. The lasso item "Perspective guides" becomes "Perspective", and the toolbar button "Composition guides" becomes "Composition".
