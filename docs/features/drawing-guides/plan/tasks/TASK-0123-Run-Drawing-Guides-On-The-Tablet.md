---
type: "[[task]]"
id: TASK-0123
title: "Run Drawing Guides on the tablet: one install, four buttons, and guides that leave each other alone"
status: done
phase:
owner: user:edwin
created: 2026-12-22
updated: 2026-12-28
source: ["Chat, 2026-12-22, on joining the composition guides with the perspective guides"]
parent: "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"
effort: "M"
due: ""
depends: ["[[TASK-0120-Composition-Guides-Move-Into-This-Plugin]]", "[[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]]", "[[TASK-0122-The-Plugin-Is-Called-Drawing-Guides]]", "[[TASK-0124-A-Dropped-Composition-Sticker-Draws-Through-The-Notes-File]]"]
blocks: []
related: ["[[TASK-0096-Run-The-Fixes-On-The-Tablet]]", "[[RISK-0011-One-Plugin-Holds-Both-Kinds-Of-Guides]]"]
tests: ["[[TST-0018-Drawing-Guides-On-Device]]", "[[TST-0019-Composition-Guides-On-Device]]"]
---

# Run Drawing Guides on the tablet: one install, four buttons, and guides that leave each other alone

The owner installs the merged plugin on the Supernote and checks that both kinds of guides work in it. This closes [[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]. It runs in the same sitting and on the same build as [[TASK-0096-Run-The-Fixes-On-The-Tablet]].

## Definition of Done
- [x] Before the sitting: the build is 1.2.26 or later with TASK-0120, TASK-0121 and TASK-0122 in it, and it is in `MyStyle`. Its version and md5 are in Notes.
- [x] Before the sitting: the release-test page has these checks (`docs/tests/acceptance/RELEASE-TEST.md`, by way of `tools/skills/release-test-prep/SKILL.md`). Evidence, 2026-12-22: the page has seven sections for build 1.2.29, starting with [[TST-0018-Drawing-Guides-On-Device]], and [[TST-0019-Composition-Guides-On-Device]] is the fifth. `python3 tools/scripts/release-test.py --check --platform supernote` exits 0, and no owed check is outside the sections.
- [x] The owner has drawn with both kinds of guides on the tablet. (Narrowed on 2026-12-28 from every step of [[TST-0018-Drawing-Guides-On-Device]] and [[TST-0019-Composition-Guides-On-Device]]. Decided 2026-12-24: the tablet test is kept as small as it can be. What was seen is in the ledger.)
- [x] The results are in `docs/releases/ledgers/WORKING-supernote.json`, and each fault has a task or an issue.
- [x] The new picture of the guides screen for `README.md` has a task that is still open. (Moved to [[TASK-0136-The-Help-Pages-Run-On-The-Tablet]] on 2026-12-28, because the tablet is used there next.)
- [x] What the run shows about undo and layers is in `../supernote-plugins-common`. (REF-0002, 2026-12-27: which plugins make a layer this way, and that undo takes two taps.)

## Notes
- Build for the sitting, since 2026-12-27: 1.2.42 (versionCode 118), `DrawingGuides.snplg`, md5 `cf5813872eb13f7c8129c04de5894fbe`, is in `MyStyle`. It adds the second change of [[TASK-0138-Guides-Land-On-A-Layer-Made-In-The-Same-Draw]] to 1.2.41. Beside the fix of 1.2.39 it has the corrected sentence about undo, a "Draw Fan" that removes only perspective guides ([[TASK-0141-Draw-Fan-Takes-Away-Only-Perspective-Guides]]) and no pages opening during a draw. Before it, since later on 2026-12-23: 1.2.39, with the new look and the messages in one line under the title bar ([[TASK-0132-The-New-Look-Runs-On-The-Tablet]]). Before it: 1.2.29 (versionCode 105), `DrawingGuides.snplg`, md5 `bddae16e4e37cf1107165a05eb891cd1`, copied to `MyStyle` on 2026-12-23 with `npm run install:device`. It has guides drawn as pen strokes ([[FEAT-0020-Guides-Drawn-As-Pen-Strokes]]) and a new icon for the plugin ([[TASK-0129-The-Plugin-Has-An-Icon-Of-Its-Own]]). It replaces 1.2.28 and holds everything in 1.2.25 to 1.2.27, so none of them needs to be installed or tried first.
- The old `PerspectiveGuides.snplg` and `CompositionGuides.snplg` can still be in `MyStyle`. The owner picks `DrawingGuides.snplg`, and removes the old files if they are not needed.
- With a USB cable, the agent reads the device log after the run. In it, "native decode N ms" comes from `PerspectiveTemplateDecoder` for both kinds of guides.

## Handoff (2026-12-22)
- **Done:** the merge is coded, tested on the computer and built as 1.2.26. `DrawingGuides.snplg` is in the tablet's `MyStyle` folder. Nothing has been installed or tried on the tablet, and nothing is committed or pushed.
- **Found after the build:** the composition guides lack the fix of [[TASK-0117-A-Dropped-Sticker-Draws-Through-The-Notes-File]]. When the Supernote accepts the sticker (the file that puts all lines on the page at once) but never places it, a perspective draw goes through the note's file. A composition draw stops with "The guides may be in the wrong place", with probably nothing drawn. The cause is `placeSticker` in `src/composition/supernote.ts`: it answers `lost` where `src/supernote.ts` answers `dropped`. The review of the merge missed it.
- **Next:** decide whether the composition half gets that fix before the tablet session. It was recommended on 2026-12-22 and needs its own task and a new build, 1.2.27. After that, the release-test page is rewritten for the build that will be tested, because it still describes 1.2.0. Then the owner runs TST-0018 and TST-0019; the other open boxes follow from that session.
- **Set aside:** moving both halves onto one copy of the drawing code before 2.0.0 ([[ISS-0012-Two-Files-Hold-The-Calls-To-The-Supernote]]), because it changes the drawing code just before a release. Rewriting the release-test page for 1.2.26 now, because the build may change first.
- **Decided:** the composition guides join the perspective guides in one plugin called Drawing Guides, and its next release is 2.0.0. After the build it was also asked whether both halves now put their lines in by the same sticker, so that undo works. Decided 2026-12-20 for a dropped sticker in the perspective guides: option B.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-22 (user:edwin)
> Do the composition guides get the dropped-sticker fix of the perspective guides before the tablet session?
> Decided: yes, first the fix. A composition draw whose sticker is dropped then goes through the note's file, and undo is lost for that draw. Build 1.2.27 is tested in place of 1.2.26.

### Handoff update (2026-12-22, after build 1.2.27)
- **Done:** the composition guides have the dropped-sticker fix ([[TASK-0124-A-Dropped-Composition-Sticker-Draws-Through-The-Notes-File]]), and 1.2.27 with it is in `MyStyle`. The release-test page is ready: six sections, starting with [[TST-0018-Drawing-Guides-On-Device]]. Three steps that could not pass or be done as written were corrected before anyone ran them: step 6 of TST-0017, step 14 of TST-0019 and step 7 of TST-0016.
- **Decided the same day (cockpit card 047a848d0226):** the 2.0.0 work is committed on `main` before the session and not pushed, and ADR-0002 is accepted.
- **Next:** The owner walks `docs/tests/acceptance/RELEASE-TEST.md` from top to bottom. The page with the guides that 1.2.0 drew on 17 December must still exist, and the Figure Guides plugin must be installed.
- **Set aside:** a release note for 2.0.0 (REL-0004) now. The page does not need it, and the release itself is not being prepared yet.
- **Decided:** the fix comes first; see the Decision record above.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-22 (user:edwin)
> 2 questions
> 1. Is the 2.0.0 work committed before the tablet session? Decided: yes, on `main` and not pushed. About 140 changed files go into a few commits by subject, and the work of 19 to 22 December that was not committed yet goes with them. The folder .claude/worktrees stays out.
> 2. Is ADR-0002 accepted (one plugin, Drawing Guides, under the pluginID of Perspective Guides, next release 2.0.0)? Decided: yes, it goes from proposed to accepted. It also records that the GitHub repo and the names inside the code are not renamed, and that each half removes only its own lines.

### Handoff update (2026-12-22, after build 1.2.28)
- **Done:** the guides in a note are pen strokes ([[FEAT-0020-Guides-Drawn-As-Pen-Strokes]]), and 1.2.28 with it is in `MyStyle` in place of 1.2.27. The release-test page has a seventh section for it, "Guides as pen strokes" ([[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]]).
- **Next:** The owner walks `docs/tests/acceptance/RELEASE-TEST.md` from top to bottom. One page has to be prepared first, with guides drawn by the version that is on the tablet now; the first section says how.
- **Set aside:** pen strokes in a PDF and in a recognition note. They were never tried there, so guides stay straight lines in both.
- **Decided:** FEAT-0020 is built in full.

### Handoff update (2026-12-23, after build 1.2.29)
- **Done:** the plugin has an icon of its own, and the four buttons keep theirs ([[TASK-0129-The-Plugin-Has-An-Icon-Of-Its-Own]]). 1.2.29 with it is in `MyStyle` in place of 1.2.28. Steps 2 and 3 of [[TST-0018-Drawing-Guides-On-Device]] now also look at the icons.
- **Next:** as in the update above, on 1.2.29.
- **Decided:** the plugin gets a new icon, and the icons of its buttons stay as they are.

### Handoff update (2026-12-23, the session waits for a new build)
- **Done:** decided on card 459911c9d164: every plugin takes Supernote's look before its release. So all screens are being rebuilt in [[TASK-0131-The-Screens-Take-Over-Supernotes-Look]].
- **Next:** the tablet session runs on the build of [[TASK-0132-The-New-Look-Runs-On-The-Tablet]], not on 1.2.29. That build is 1.2.30, in `MyStyle` since 2026-12-23, and the release-test page names it.
- **Open for the owner:** nothing before that build. The page with guides of the old version still has to be made before any 2.0.0 build is installed.
