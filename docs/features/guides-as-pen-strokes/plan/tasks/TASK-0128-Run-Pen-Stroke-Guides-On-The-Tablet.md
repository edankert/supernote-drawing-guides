---
type: "[[task]]"
id: TASK-0128
title: "Pen-stroke guides run on the tablet"
status: done
phase:
owner: user:edwin
created: 2026-12-22
updated: 2026-12-24
source: ["Edwin, 2026-12-22: \"Implement FEAT-0020 fully'\""]
parent: "[[FEAT-0020-Guides-Drawn-As-Pen-Strokes]]"
effort: "M"
due: ""
depends: ["[[TASK-0125-Perspective-Guides-Are-Drawn-As-Pen-Strokes]]", "[[TASK-0126-Composition-Guides-Are-Drawn-As-Pen-Strokes]]", "[[TASK-0127-Curved-Guides-Get-Enough-Points]]"]
blocks: []
related: ["[[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]", "[[TASK-0096-Run-The-Fixes-On-The-Tablet]]", "[[RISK-0002-Line-Insert-Speed]]", "[[RISK-0003-New-SDK-Calls]]", "[[RISK-0005-Drawing-On-A-Users-Layer]]"]
tests: ["[[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]]"]
---

# Pen-stroke guides run on the tablet

Edwin tries the pen-stroke guides on the Supernote, in the one tablet session of 2.0.0 that is still to be run ([[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]). That session then runs on a build with this feature (1.2.29 since 2026-12-23), and not on 1.2.27. Its results answer the four open questions of [[FEAT-0020-Guides-Drawn-As-Pen-Strokes]].

## Definition of Done
Before the session, by the main session:
- [x] The full computer tests pass on the code of [[TASK-0125-Perspective-Guides-Are-Drawn-As-Pen-Strokes]], [[TASK-0126-Composition-Guides-Are-Drawn-As-Pen-Strokes]] and [[TASK-0127-Curved-Guides-Get-Enough-Points]] together.
- [x] The build is made with `npm run build:plugin`. Its version, versionCode and md5 are in Notes, and the package holds one `.bundle` file and the same `pluginID`.
- [x] It is copied to `MyStyle` with `npm run install:device`, and the md5 on the tablet matches.
- [x] The notes and the release-test page that name 1.2.27 as the build to test name the new one.
- [x] [[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]] is in the release-test page (`tools/skills/release-test-prep/SKILL.md`), and `python3 tools/scripts/release-test.py --check --platform supernote` exits 0. Its preparation that needs the old version comes before the section that installs Drawing Guides.
- [x] A change note says what a user notices, and names the checks it reopens: [[CHG-20261222-Guides-Are-Drawn-As-Pen-Strokes]].

In the session, by Edwin. These stay open until then:
- [~] Edwin runs every step of [[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]]. Not looked at on the tablet; left out on 2026-12-24 (Edwin asked for the minimum of testing). Ledger entry `partial` from the device log and screenshots.
- [~] The results are in `docs/releases/ledgers/WORKING-supernote.json`, and each fault has a task or an issue. The ledger has a `partial` entry for TST-0021 written by the agent from the log. There was no run by Edwin, and the log showed no fault.
- [~] The open questions 1, 2, 3 and 5 of [[FEAT-0020-Guides-Drawn-As-Pen-Strokes]] have an answer with the date. Question 3 is answered and question 1 in part; questions 2 and 5 were not tried (2026-12-24).
- [x] [[RISK-0002-Line-Insert-Speed]] has the measured times, and the estimates of the progress bar are changed if they are far off. Times added to RISK-0002 on 2026-12-24. The estimate of 0.03 s a guide is left: the measured 0.017 s makes the bar run a little slow, not far off (agent judgement).
- [x] `README.md` says how long a draw takes now: about 6 seconds in a note (2026-12-24, from the logged draws of 2026-12-23).
- [x] What was learned is passed on for `../supernote-plugins-common` (REF-0015): written there on 2026-12-24.

## Acceptance checks reopened
Decided on 2026-12-22, with the reasons in [[CHG-20261222-Guides-Are-Drawn-As-Pen-Strokes]]:
- [[TST-0002-Fan-Draws-On-Device]] and [[TST-0008-Floor-Grid-And-Tilted-Uprights-On-Device]] keep their pass. They passed with guides that were straight lines, but where the guides lie did not change. [[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]] looks at the same guides as pen strokes.
- [[TST-0003-Guides-From-Marks-On-Device]], [[TST-0004-Curved-Guides-On-Device]], [[TST-0010-Line-Width-On-Device]], [[TST-0017-Undo-A-Drawing-On-Device]] and [[TST-0019-Composition-Guides-On-Device]] are run in the same session anyway, on the new build.

## Notes
- The session runs on 1.2.29, which adds only the new plugin icon to 1.2.28 ([[TASK-0129-The-Plugin-Has-An-Icon-Of-Its-Own]]). Its version, versionCode and md5 are in [[TASK-0123-Run-Drawing-Guides-On-The-Tablet]].
- First build for the session: 1.2.28 (versionCode 104), `DrawingGuides.snplg`, md5 `3ad3ac33cc30a8f69416ed34130453be`, copied to `MyStyle` on 2026-12-22 with `npm run install:device`; the md5 on the tablet is the same. It holds one `.bundle` file and the `pluginID` is unchanged. It replaces 1.2.27, which does not need to be installed first.
- Computer tests on 2026-12-22, on the code of all three tasks: 40 suites and 1468 tests pass, `npx tsc --noEmit` is clean, and `npx eslint` gives no errors.
- The code was written by Sonnet 5.6 (implementer agents) and reviewed by the main session.
- If a pen-stroke draw fails on the tablet, the code of build 1.2.27 (commit 4fff35a) still draws straight lines.

## Handoff (2026-12-22)
- **Done:** guides in a note are pen strokes in both halves of the plugin, and curves have enough points to look round. The code is finished, all computer tests pass, and build 1.2.28 was copied to the tablet's `MyStyle` folder (1.2.29 since 2026-12-23). The release-test page has the section "Guides as pen strokes" for [[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]]. Nothing has been tried on the tablet. The code is committed on `main` since 2026-12-23 and not pushed.
- **Next:** Edwin makes the page with old guides, installs 1.2.29 and walks `docs/tests/acceptance/RELEASE-TEST.md` from top to bottom. After it the agent reads the draw times and any fallback used from the device log, fills the ledger, and does the open boxes above.
- **Set aside:** pen strokes in a PDF and in a real-time recognition note, because they were never tried there. New fallbacks for a refused pen stroke: the draw stops with the message the plugin already has. Reopening [[TST-0002-Fan-Draws-On-Device]] and [[TST-0008-Floor-Grid-And-Tilted-Uprights-On-Device]], for the reasons in [[CHG-20261222-Guides-Are-Drawn-As-Pen-Strokes]].
- **Edwin's words:** "Implement FEAT-0020 fully'", and on fallbacks, the same day: "we do not need the fallback mechanisms".
- **Also waiting, not part of this task (2026-12-23):** cockpit card 459911c9d164 asks Edwin two things about matching Supernote's own Sticker plugin: where the main button and the way out go, and which plugin changes first. The rules and the suggestions per plugin are in `supernote-plugins-common`, REF-0008 and REF-0018, not committed there. No plugin code was changed for it. If the answer is "Drawing Guides, before 2.0.0", the release-test page has to be changed before the tablet session, so Edwin should answer the card first.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-23 (user:edwin)
> FEAT-0020 (guides as pen strokes, build 1.2.28) is finished on the computer but not committed. Should I commit it before your tablet session?
> → Accept — option 1: Yes, on main, no push (Recommended): The code, tests and notes of FEAT-0020 and the version change to 1.2.28 go on main. The release-test page then also lists what changed on the note page. The folder .claude/worktrees stays out. Nothing goes to GitHub.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-23 (user:edwin)
> 2 questions
> → Accept:
> 1. Supernote's New Sticker page has "Cancel" at the left and "Create" at the right of the black title bar, with no ✕ and no button at the bottom. Should our plugins do the same? → As Supernote does (Recommended): "Cancel" replaces ✕, so there is still one way out. "Draw", "Fill" or "Merge" moves from the bottom of the page to the right of the title bar. The message line and the progress squares stay at the bottom. This replaces your rule of 2026-12-12, "x is enough".
> 2. Which plugin should get Supernote's look first? I would file the task in that plugin's repo; you judge it on the tablet before the others follow. → All of them before we release them.

### Handoff update (2026-12-23, the session waits for a new build)
- **Done:** Edwin wants Supernote's look in every plugin before its release (card 459911c9d164), so all screens are being rebuilt in [[TASK-0131-The-Screens-Take-Over-Supernotes-Look]].
- **Next:** the tablet session runs on the build of [[TASK-0132-The-New-Look-Runs-On-The-Tablet]], not on 1.2.29. That build is 1.2.30, in `MyStyle` since 2026-12-23, and the release-test page names it.
- **Open for Edwin:** nothing before that build. The page with guides of the old version still has to be made before any 2.0.0 build is installed.

## Handoff (2026-12-24)
- Run steps left out at Edwin's request. The README draw time and passing the findings to supernote-plugins-common stay open for the main session, so the task stays `doing`.
