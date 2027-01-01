---
type: "[[task]]"
id: TASK-0132
title: "The new look runs on the tablet"
status: done
phase:
owner: user:edwin
created: 2026-12-23
updated: 2026-12-24
source: ["Cockpit card 459911c9d164, 2026-12-23"]
parent: "[[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]"
effort: "S"
due: ""
depends: ["[[TASK-0131-The-Screens-Take-Over-Supernotes-Look]]"]
blocks: []
related: ["[[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]", "[[TASK-0128-Run-Pen-Stroke-Guides-On-The-Tablet]]", "[[TASK-0096-Run-The-Fixes-On-The-Tablet]]"]
tests: ["[[TST-0022-Supernotes-Look-On-Device]]"]
---

# The new look runs on the tablet

The owner sees the new screens on the Supernote, in the one tablet session of 2.0.0 that is still to be run. That session waits for the build of this task and no longer runs on 1.2.29.

## Definition of Done
Before the session, by the main session:
- [x] The build is made with `npm run build:plugin`. Its version, versionCode and md5 are in Notes. The package holds one `.bundle` file and the same `pluginID`.
- [x] It is copied to `MyStyle` with `npm run install:device`, and the md5 on the tablet matches.
- [x] The release-test page, the checks and `README.md` use the new words: "Cancel" for ✕, "Draw" at the top right, "Draw Fan", and the new page titles. They name the new build.
- [x] [[TST-0022-Supernotes-Look-On-Device]] is in the release-test page, and `python3 tools/scripts/release-test.py --check --platform supernote` exits 0.
- [x] A change note says what a user notices: [[CHG-20261223-The-Screens-Look-Like-Supernotes-Own-Plugin]].

In the session, by the owner. These stay open until then:
- [~] The owner runs [[TST-0022-Supernotes-Look-On-Device]], and the result is in `docs/releases/ledgers/WORKING-supernote.json`. Not looked at on the tablet; left out on 2026-12-24 (decided: as little testing as possible). Ledger entry `partial`, from screenshots of the Composition Guides screen.
- [~] It is decided whether the names of the rows stay bold, and whether the band under the title bar is the right place for the messages. Not decided. The look was in use from 2026-12-23, five changes were requested and made, and nothing was reported against the bold names or the place of the band, so both stay as the default (2026-12-24). The owner can still change them.
- [~] `README.md` has a new picture of the guides screen, taken on the tablet. Moved to [[TASK-0123-Run-Drawing-Guides-On-The-Tablet]] on 2026-12-24: the picture needs that screen open on the tablet, and the screen shows no private content.
- [x] What was found is passed on to `../supernote-plugins-common` (REF-0008), before the other four plugins copy `src/Look.tsx`. Written there on 2026-12-24.

## Notes
- Build 1.2.30 (versionCode 106), `DrawingGuides.snplg`, md5 `061cd45cf49496a53889fc9bb16ac1b0`, copied to `MyStyle` on 2026-12-23 with the same md5 on the tablet. The package holds one `.bundle` file and pluginID `qy1ef10hdmy5o2cw`. It replaces 1.2.29 and holds everything in it.
- The release-test page has eight sections. "The new look" is the second, because every later section uses these screens.
- The tablet reports its model as "Supernote Nomad", but its screen is 1920 × 2560: it is the A5 X2 the other sessions ran on. It held 1.2.29 with the right md5 before the copy.

## Handoff (2026-12-23)
- **Done:** everything up to the session.
- **Next:** The owner makes the page with old guides, installs 1.2.30 and walks `docs/tests/acceptance/RELEASE-TEST.md` from top to bottom. After it the agent fills `docs/releases/ledgers/WORKING-supernote.json`, takes the README picture and passes the findings on.
- **Waiting for:** The owner, at the tablet.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-23 (user:edwin)
> Whether the look like Supernote's own (Drawing Guides 1.2.30) is committed already; the tablet session does not wait for it. On each of the five screens "Cancel" stands at the left of the title bar, "Draw" at the right, and the messages under it. 2281 computer tests pass. The tablet has not shown any of it yet.
> Decided: commit on main, without a push. One commit holds FEAT-0021 (code, tests, notes) and the new version number 1.2.30, without the folder .claude/worktrees. The notes in supernote-plugins-common and the four other plugins wait, because other work is open there.

### Handoff update (2026-12-23, committed; waits for the tablet session)
- **Done:** the look, its tests and its notes are on `main` as `0cace72`, not pushed. Build 1.2.30 is in `MyStyle`. The release-test page names it, and "The new look" is its second section.
- **Next, by the owner:** find the page with the guides of 1.2.0 and make the second page with old guides ("Installing Drawing Guides", setup), install 1.2.30, and walk `docs/tests/acceptance/RELEASE-TEST.md` from top to bottom. Then decide whether the bold names stay and whether the band is the right place for the messages.
- **Next, by the agent, after the session:** fill `docs/releases/ledgers/WORKING-supernote.json`, read the draw times from the device log, file a task or issue for each fault, take the README picture with the USB cable connected, and pass the answers on to REF-0008 in `../supernote-plugins-common`. Only then do the other four plugins copy `src/Look.tsx`.
- **Set aside:** messages at the bottom of the page, as the card of 2026-12-23 first said; the band under the title bar replaced that after a question about it. A band of a fixed height, because it cut long messages off. "Close" instead of "Cancel" on the composition screen, because that screen closes itself after every draw that reached the page, also after a failed one (decided in Composition Guides 0.0.11).
- **Decided 2026-12-23:** the screens look as Supernote's own do, every plugin gets the look before its release, and the commit goes on main without a push. One question came with it and stayed open: where do the status messages go?

### Handoff update (2026-12-23, the owner starts the session)
- **Done:** The page with old guides is there, with both kinds on it. The owner has the steps for that page and the order of the sections.
- **Found:** the tablet's log of 10:50 shows Drawing Guides and the old Composition Guides installed side by side. The installed Drawing Guides is older than 1.2.30, because 1.2.30 was copied at 10:59. The first section of the release test still says that the old Perspective Guides is installed; its steps work all the same.
- **Not known:** which version drew the perspective guides on that page. From 1.2.10 on, it is page B of [[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]], steps 7 and 8. From 1.2.0, it is the page of [[TST-0010-Line-Width-On-Device]], steps 1 and 2.
- **Next:** The owner clears the composition guides with the old plugin, uninstalls it, installs 1.2.30 and walks the sections. At "The new look" the agent takes the pictures over USB.

### Handoff update (2026-12-23, a line under the messages)
- **Required 2026-12-23, after 1.2.30 was seen on the tablet:** a line under the band with the messages.
- **Done:** a black line of 1 is under the status band, over the whole width ([[TASK-0131-The-Screens-Take-Over-Supernotes-Look]]). Build 1.2.31 (versionCode 107), md5 `d71e7da24670b7005844971af203cd8a`, is in `MyStyle` with the same md5. It replaces 1.2.30, and the release-test page names it. The rule is in REF-0008 of `../supernote-plugins-common`.
- **Next:** The owner installs 1.2.31 and goes on with the session. What was already checked on 1.2.30 stays valid, because nothing but this line changed.
- **Not committed:** this change, the handoffs above and the added line in `what-changed-supernote.md`.

### Handoff update (2026-12-23, the band becomes one line high)
- **Reported on 1.2.31 with the "Composition Guides" screen open:** the band is empty, and the line under it stands far too low for a band with a single line of text.
- **Being built:** the status band is one line high (43 with its line) and grows only for a longer text. The › of the row "Layer" comes level with the one of "Panel layers". Both are open boxes of [[TASK-0131-The-Screens-Take-Over-Supernotes-Look]], with the implementer agent.
- **Open question:** cockpit card 5b2c0ca70da8, what the band of "Composition Guides" says when there is nothing to report. It is empty now, because the old hint was taken out on 2026-12-19, when the text at the foot of the screen was called into question.
- **Next:** check the code, build 1.2.32 with the answer in it if it is there, copy it to `MyStyle`, and replace 1.2.31 in the release-test page and the checks.
- **Set aside:** a band that is always two lines high so that nothing under it moves. On the tablet it only looked like a gap.
- **Still needed for the README:** a picture of the "Perspective Guides" screen. The picture taken at 11:37 shows "Composition Guides".

### Handoff update (2026-12-23, build 1.2.32)
- **Done:** build 1.2.32 (versionCode 108), md5 `661ad63feffd035c8a24cee0832b9b72`, is in `MyStyle` with the same md5. The band is one line high, and every row with › has the same layout. The release-test page names 1.2.32.
- **To look at on the tablet:** whether the › of "Layer" is now level with the one of "Panel layers". The computer tests compare the styles and cannot measure it.
- **Next:** the answer to card 5b2c0ca70da8, then the text that answer needs. With that change, take out the leftover comment about the "Panel edges" summary above `chevron` in `src/PerspectiveScreen.tsx`.
- **Not committed:** everything since `0cace72`.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-23 (user:edwin)
> The text under the title bar of "Composition Guides" when there is nothing to report. It is empty now. The old hint, "No panel has a guide yet. Tap a panel, then tap Guides.", was taken out on 2026-12-19 and was wrong when the page already had guides.
> Decided: the band says what "Draw" will do. First "Tap a panel to choose its guides.", and after a choice "Draws guides in 2 panels." or "Removes the guides from 1 panel." That explains a grey "Draw" and says nothing about guides already on the page. Layer Tools has such factual texts too.

### Handoff update (2026-12-23, the band's sentences and a help page)
- **Decided:** card 5b2c0ca70da8, the band of "Composition Guides" says what "Draw" will do. The sentences are in [[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]], "The status band". The implementer agent is building them; the next build is 1.2.33.
- **Required 2026-12-23:** each plugin gets a help or how-to section, and a proposal for it comes first. The proposal is in the chat, and two choices (how the help opens, and whether Drawing Guides gets it before 2.0.0) wait in the cockpit. Nothing is built, and there is no feature note yet.
- **Next:** check the code of the sentences, build, copy to `MyStyle`, and replace 1.2.32 in the release-test page and the checks. After the answer: a rule in REF-0008 of supernote-plugins-common and a feature here.

### Handoff update (2026-12-23, build 1.2.33)
- **Done:** build 1.2.33 (versionCode 109), md5 `3040d94978057342f6e8d05d79cdab68`, is in `MyStyle` with the same md5. The band of "Composition Guides" says what "Draw" will do. The release-test page names 1.2.33.
- **Test counts:** this project has 41 suites and 1514 tests. The higher numbers in earlier updates also count an old copy under `.claude/worktrees` ([[TASK-0133-Npm-Test-Leaves-Out-The-Copies-Under-Claude]]).
- **To look at on the tablet:** the sentence in the band, the height of the band, and whether the › of "Layer" is level with the one of "Panel layers".
- **Waiting:** the answer to card aff6f16b367d (the help page), the tablet session, the README picture, and a commit of everything since `0cace72`.

### Handoff update (2026-12-23, a cleared panel on the picture)
- **Reported on build 1.2.33:** after "Clear" on a panel that has guides the preview is wrong, and it gets worse when that panel is selected once more.
- **Being built:** [[TASK-0134-A-Cleared-Panel-Shows-Clean-On-The-Picture]], with the implementer agent. The next build is 1.2.34.
- **Seen on the same screenshot of 1.2.33:** the band is one line high and says "Removes the guides from 2 panels.", and the › of "Layer" is level with the one of "Panel layers".
- **Next:** check the code, build, copy to `MyStyle`, replace 1.2.33 in the release-test page and the checks, and take a screenshot after the owner clears a panel.

### Handoff update (2026-12-23, build 1.2.34)
- **Done:** build 1.2.34 (versionCode 110), md5 `1b69454ddd24ddec0ef383a8a4d2f415`, is in `MyStyle` with the same md5. It has [[TASK-0134-A-Cleared-Panel-Shows-Clean-On-The-Picture]]. The release-test page names 1.2.34.
- **To look at on the tablet:** clear a panel that has guides, then select it again. A screenshot of that closes TASK-0134.
- **Waiting:** card aff6f16b367d (the help page), the tablet session, the README picture, and a commit of everything since `0cace72`.

### Handoff update (2026-12-23, 1.2.34 seen on the tablet)
- **Seen on the screenshot of 13:25:** cleared panels keep whole borders and are grey without the old guides. A white line of one pixel is left where two rectangles of the grey meet; the implementer agent closes it ([[TASK-0134-A-Cleared-Panel-Shows-Clean-On-The-Picture]]). The next build is 1.2.35.
- **Next:** check the code, build, copy to `MyStyle`, replace 1.2.34 in the release-test page and the checks, and take one more screenshot.

### Handoff update (2026-12-23, a square inside a panel)
- **Reported 2026-12-23:** the guides stop at a square drawn inside the top panel, although that square is no panel. Filed as [[ISS-0013-Guides-Stop-At-A-Square-Drawn-Inside-The-Panel]] with the cause. It goes against the decision of 2026-12-17, so the new rule waits in the cockpit. Nothing is changed for it.

### Handoff update (2026-12-23, build 1.2.35)
- **Done:** build 1.2.35 (versionCode 111), md5 `49dc7ecc30b9c24b70b9e01bc6d2d3c6`, is in `MyStyle` with the same md5. It closes the white line in the grey of a cleared panel. 42 suites and 1522 tests pass. The release-test page names 1.2.35.
- **To look at on the tablet:** install 1.2.35, clear a panel that has guides and select it again. A screenshot of that closes TASK-0134.
- **Waiting in the cockpit:** card f6bcea350034 (a square inside a panel, [[ISS-0013-Guides-Stop-At-A-Square-Drawn-Inside-The-Panel]]) and card aff6f16b367d (the help page).
- **Also waiting:** the tablet session, the README picture, and a commit of everything since `0cace72`.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-23 (user:edwin)
> 2 questions
> → Accept:
> 1. How the help opens in the plugins. None has a general help page yet. Only Figure Guides has a page, "How to draw a stick figure"; the last row of its list opens it, and so does a button that shows when the selection holds nothing usable. Decided: a question mark icon opens it, as elsewhere on the Supernote. Each plugin gets one help page. Drawing Guides may have two, one for the composition and one for the perspective guides, because the two are never on screen together and work in very different ways. The icon has the same place in every plugin, at the right of the status band and under the action button, unless a review finds a reason against that.
> 2. When Drawing Guides gets its help page. Decided: before 2.0.0, and before the other four plugins, which follow with the new look. The name and the composition guides are new in 2.0.0, so the help is needed most there. It is a separate page, so checks already done keep their value. It costs one more build and a few more steps in the tablet session.

### Handoff update (2026-12-23, the help page)
- **Decided on card aff6f16b367d:** a question mark at the right of the message band, under the word that does the work, two pages for Drawing Guides, before 2.0.0. The agent looked at that place and found it a good one; the reasons are in [[FEAT-0022-A-Help-Page-Behind-A-Question-Mark]].
- **Being built:** [[TASK-0135-The-Question-Mark-And-The-Two-Help-Pages]], with the implementer agent. The next build is 1.2.36.
- **Seen in Supernote's Settings:** the names of the rows there are regular, also "No Load Shutdown", which has a sentence under it. In the Sticker plugin such a name is bold. The owner can use that when deciding about the bold names.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-23 (user:edwin)
> Guides and a closed shape, such as the square, inside a panel. Since 2026-12-17 they stop at it, but only when its layer is one that holds the panels. A tick under "Panel edges" marks such a layer. "Main Layer" is ticked from the start, so the guides stop at a square of straight lines there.
> Decided: the guides may stop there, since the user can take the tick off that layer. Lines thinner than 4 px do not count as borders, as agreed before.

### Handoff update (2026-12-23, the square stays a border)
- **Decided on card f6bcea350034:** the square may stop the guides, because its layer can be unticked. Lines under 4 px were agreed not to count.
- **Found:** the 4-pixel rule is in the code and holds. The square's lines are about 6 pixels wide, as pen size 0.5 draws them, so they count. No code changes ([[ISS-0013-Guides-Stop-At-A-Square-Drawn-Inside-The-Panel]]).
- **Added to the help pages being built:** a shape on a ticked layer stops the guides, untick its layer; and lines of pen size 0.1 or 0.2 never count.

### Handoff update (2026-12-23, build 1.2.36)
- **Done:** build 1.2.36 (versionCode 112), md5 `4967c598b9087845794bf20298ef049a`, is in `MyStyle` with the same md5. It has the "?" and both help pages. The release-test page names 1.2.36.
- **Waiting:** [[TASK-0136-The-Help-Pages-Run-On-The-Tablet]], a screenshot of a cleared panel that is selected again (TASK-0134), the tablet session, the README picture, and a commit of everything since `0cace72`.

### Handoff update (2026-12-23, build 1.2.37)
- **Done:** build 1.2.37 (versionCode 113), md5 `425992e8616bcd7c4c721fdb8b152db0`, is in `MyStyle`. New in it: [[TASK-0137-The-Whole-Page-Is-Selected-When-There-Are-No-Panels]]. The release test names this build.
- **Waiting:** the same as for 1.2.36.

## Handoff (2026-12-24)
- The run is left out, as decided on 2026-12-24. The README picture and passing the findings to supernote-plugins-common stay open for the main session, so the task stays `doing`.
