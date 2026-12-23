---
type: "[[task]]"
id: TASK-0132
title: "The new look runs on the tablet"
status: doing
phase:
owner: user:edwin
created: 2026-12-23
updated: "2026-12-23"
source: ["Edwin, 2026-12-23, cockpit card 459911c9d164: \"As Supernote does (Recommended)\" and \"All of them before we release them.\""]
parent: "[[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]"
effort: "S"
due: ""
depends: ["[[TASK-0131-The-Screens-Take-Over-Supernotes-Look]]"]
blocks: []
related: ["[[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]", "[[TASK-0128-Run-Pen-Stroke-Guides-On-The-Tablet]]", "[[TASK-0096-Run-The-Fixes-On-The-Tablet]]"]
tests: ["[[TST-0022-Supernotes-Look-On-Device]]"]
---

# The new look runs on the tablet

Edwin sees the new screens on the Supernote, in the one tablet session of 2.0.0 that is still to be run. That session waits for the build of this task and no longer runs on 1.2.29.

## Definition of Done
Before the session, by the main session:
- [x] The build is made with `npm run build:plugin`. Its version, versionCode and md5 are in Notes. The package holds one `.bundle` file and the same `pluginID`.
- [x] It is copied to `MyStyle` with `npm run install:device`, and the md5 on the tablet matches.
- [x] The release-test page, the checks and `README.md` use the new words: "Cancel" for ✕, "Draw" at the top right, "Draw Fan", and the new page titles. They name the new build.
- [x] [[TST-0022-Supernotes-Look-On-Device]] is in the release-test page, and `python3 tools/scripts/release-test.py --check --platform supernote` exits 0.
- [x] A change note says what a user notices: [[CHG-20261223-The-Screens-Look-Like-Supernotes-Own-Plugin]].

In the session, by Edwin. These stay open until then:
- [ ] Edwin runs [[TST-0022-Supernotes-Look-On-Device]], and the result is in `docs/releases/ledgers/WORKING-supernote.json`.
- [ ] Edwin has decided whether the names of the rows stay bold, and whether the band under the title bar is the right place for the messages.
- [ ] `README.md` has a new picture of the guides screen, taken on the tablet.
- [ ] What was found is passed on to `../supernote-plugins-common` (REF-0008), before the other four plugins copy `src/Look.tsx`.

## Notes
- Build 1.2.30 (versionCode 106), `DrawingGuides.snplg`, md5 `061cd45cf49496a53889fc9bb16ac1b0`, copied to `MyStyle` on 2026-12-23 with the same md5 on the tablet. The package holds one `.bundle` file and pluginID `qy1ef10hdmy5o2cw`. It replaces 1.2.29 and holds everything in it.
- The release-test page has eight sections. "The new look" is the second, because every later section uses these screens.
- The tablet reports its model as "Supernote Nomad", but its screen is 1920 × 2560: it is the A5 X2 the other sessions ran on. It held 1.2.29 with the right md5 before the copy.

## Handoff (2026-12-23)
- **Done:** everything up to the session.
- **Next:** Edwin makes the page with old guides, installs 1.2.30 and walks `docs/tests/acceptance/RELEASE-TEST.md` from top to bottom. After it the agent fills `docs/releases/ledgers/WORKING-supernote.json`, takes the README picture and passes the findings on.
- **Waiting for:** Edwin, at the tablet.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-23 (user:edwin)
> May I commit Supernote's look in Drawing Guides (build 1.2.30)? You can start the tablet session without answering this. All five screens have "Cancel" at the top left, "Draw" at the top right and the messages right under the title bar. The 2281 computer tests pass, and nothing has been seen on the tablet yet.
> → Accept — option 1: Yes, on main, no push (Recommended): The code, tests and notes of FEAT-0021 and the version change to 1.2.30 go on main as one commit. The folder .claude/worktrees stays out. Nothing goes to GitHub. The notes I filed in supernote-plugins-common and in the four other plugins stay uncommitted, because other work is open there.
