---
type: "[[task]]"
id: TASK-0132
title: "The new look runs on the tablet"
status: done
phase:
owner: user:edwin
created: 2026-12-23
updated: 2026-12-24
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
- [~] Edwin runs [[TST-0022-Supernotes-Look-On-Device]], and the result is in `docs/releases/ledgers/WORKING-supernote.json`. Not looked at on the tablet; left out on 2026-12-24 (Edwin asked for the minimum of testing). Ledger entry `partial`, from screenshots of the Composition Guides screen.
- [~] Edwin has decided whether the names of the rows stay bold, and whether the band under the title bar is the right place for the messages. Not decided by Edwin. Edwin used the look from 2026-12-23, asked for five changes and got them, and said nothing against the bold names or the place of the band, so both stay as the default (2026-12-24). Edwin can still change them.
- [~] `README.md` has a new picture of the guides screen, taken on the tablet. Moved to [[TASK-0123-Run-Drawing-Guides-On-The-Tablet]] on 2026-12-24: the picture needs that screen open on the tablet, and the screen shows no private content.
- [x] What was found is passed on to `../supernote-plugins-common` (REF-0008), before the other four plugins copy `src/Look.tsx`. Written there on 2026-12-24.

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

### Handoff update (2026-12-23, committed; waits for the tablet session)
- **Done:** the look, its tests and its notes are on `main` as `0cace72`, not pushed. Build 1.2.30 is in `MyStyle`. The release-test page names it, and "The new look" is its second section.
- **Next, by Edwin:** find the page with the guides of 1.2.0 and make the second page with old guides ("Installing Drawing Guides", setup), install 1.2.30, and walk `docs/tests/acceptance/RELEASE-TEST.md` from top to bottom. Then say whether the bold names stay and whether the band is the right place for the messages.
- **Next, by the agent, after the session:** fill `docs/releases/ledgers/WORKING-supernote.json`, read the draw times from the device log, file a task or issue for each fault, take the README picture with the USB cable connected, and pass the answers on to REF-0008 in `../supernote-plugins-common`. Only then do the other four plugins copy `src/Look.tsx`.
- **Set aside:** messages at the bottom of the page, as the card of 2026-12-23 first said; the band under the title bar replaced that after Edwin's question. A band of a fixed height, because it cut long messages off. "Close" instead of "Cancel" on the composition screen, because that screen closes itself after every draw that reached the page, also after a failed one (Edwin's choice in Composition Guides 0.0.11).
- **Edwin's words:** "As Supernote does (Recommended)", "All of them before we release them.", "Can you also consider where we should show the status messages then?", and on the commit: "Yes, on main, no push (Recommended)".

### Handoff update (2026-12-23, Edwin starts the session)
- **Done:** Edwin has the page with old guides: "I have a page with the original guides both perspective and composition guides." Edwin asked which checks to run and got the steps for that page and the order of the sections.
- **Found:** the tablet's log of 10:50 shows Drawing Guides and the old Composition Guides installed side by side. The installed Drawing Guides is older than 1.2.30, because 1.2.30 was copied at 10:59. The first section of the release test still says that the old Perspective Guides is installed; its steps work all the same.
- **Not known:** which version drew the perspective guides on that page. From 1.2.10 on, it is page B of [[TST-0021-Guides-Drawn-As-Pen-Strokes-On-Device]], steps 7 and 8. From 1.2.0, it is the page of [[TST-0010-Line-Width-On-Device]], steps 1 and 2.
- **Next:** Edwin clears the composition guides with the old plugin, uninstalls it, installs 1.2.30 and walks the sections. At "The new look" the agent takes the pictures over USB.

### Handoff update (2026-12-23, a line under the messages)
- **Edwin's words, after seeing 1.2.30 on the tablet:** "I think we need a line under the status message section."
- **Done:** a black line of 1 is under the status band, over the whole width ([[TASK-0131-The-Screens-Take-Over-Supernotes-Look]]). Build 1.2.31 (versionCode 107), md5 `d71e7da24670b7005844971af203cd8a`, is in `MyStyle` with the same md5. It replaces 1.2.30, and the release-test page names it. The rule is in REF-0008 of `../supernote-plugins-common`.
- **Next:** Edwin installs 1.2.31 and goes on with the session. What was already checked on 1.2.30 stays valid, because nothing but this line changed.
- **Not committed:** this change, the handoffs above and the added line in `what-changed-supernote.md`.

### Handoff update (2026-12-23, the band becomes one line high)
- **Edwin's words, on 1.2.31 with the "Composition Guides" screen open:** "It is open ... nothing in it, also do we only have one text line, why would the demarcation line then be so much lower?"
- **Being built:** the status band is one line high (43 with its line) and grows only for a longer text. The › of the row "Layer" comes level with the one of "Panel layers". Both are open boxes of [[TASK-0131-The-Screens-Take-Over-Supernotes-Look]], with the implementer agent.
- **Asked:** cockpit card 5b2c0ca70da8, what the band of "Composition Guides" says when there is nothing to report. It is empty now, because the old hint went out after Edwin's question of 2026-12-19, "Do we need the the text at the bottom???".
- **Next:** check the code, build 1.2.32 with Edwin's answer in it if it is there, copy it to `MyStyle`, and replace 1.2.31 in the release-test page and the checks.
- **Set aside:** a band that is always two lines high so that nothing under it moves. Edwin saw only a gap.
- **Still needed for the README:** a picture of the "Perspective Guides" screen. The picture taken at 11:37 shows "Composition Guides".

### Handoff update (2026-12-23, build 1.2.32)
- **Done:** build 1.2.32 (versionCode 108), md5 `661ad63feffd035c8a24cee0832b9b72`, is in `MyStyle` with the same md5. The band is one line high, and every row with › has the same layout. The release-test page names 1.2.32.
- **To look at on the tablet:** whether the › of "Layer" is now level with the one of "Panel layers". The computer tests compare the styles and cannot measure it.
- **Next:** Edwin's answer to card 5b2c0ca70da8, then the text it asks for. With that change, take out the leftover comment about the "Panel edges" summary above `chevron` in `src/PerspectiveScreen.tsx`.
- **Not committed:** everything since `0cace72`.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-23 (user:edwin)
> What should stand under the title bar of "Composition Guides" when there is nothing to report? It is empty now. The old hint there, "No panel has a guide yet. Tap a panel, then tap Guides.", went out on 19 December, when you asked "Do we need the the text at the bottom???". It was also wrong when the page already had guides.
> → Accept — option 1: Say what Draw will do (Recommended): At first: "Tap a panel to choose its guides." Once you have chosen: "Draws guides in 2 panels." or "Removes the guides from 1 panel." It tells why "Draw" is grey, and it says nothing about guides that are already on the page. Layer Tools does the same since you asked for factual texts there.

### Handoff update (2026-12-23, the band's sentences and a help page)
- **Decided:** card 5b2c0ca70da8, the band of "Composition Guides" says what "Draw" will do. The sentences are in [[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]], "The status band". The implementer agent is building them; the next build is 1.2.33.
- **Edwin's words:** "I think we should provide with each of our plugins a help section or a howto section. Can you review/research this and suggest how to implement this?" The proposal is in the chat, and two choices (how the help opens, and whether Drawing Guides gets it before 2.0.0) wait in the cockpit. Nothing is built, and there is no feature note yet.
- **Next:** check the code of the sentences, build, copy to `MyStyle`, and replace 1.2.32 in the release-test page and the checks. After Edwin's answer: a rule in REF-0008 of supernote-plugins-common and a feature here.

### Handoff update (2026-12-23, build 1.2.33)
- **Done:** build 1.2.33 (versionCode 109), md5 `3040d94978057342f6e8d05d79cdab68`, is in `MyStyle` with the same md5. The band of "Composition Guides" says what "Draw" will do. The release-test page names 1.2.33.
- **Test counts:** this project has 41 suites and 1514 tests. The higher numbers in earlier updates also count an old copy under `.claude/worktrees` ([[TASK-0133-Npm-Test-Leaves-Out-The-Copies-Under-Claude]]).
- **To look at on the tablet:** the sentence in the band, the height of the band, and whether the › of "Layer" is level with the one of "Panel layers".
- **Waiting:** Edwin's answer to card aff6f16b367d (the help page), the tablet session, the README picture, and a commit of everything since `0cace72`.

### Handoff update (2026-12-23, a cleared panel on the picture)
- **Edwin's words, on build 1.2.33:** "When clearing an existing panel the preview does not show correctly, it is a bit messed up and when selecting the panel again it is even more messed up, check the screen."
- **Being built:** [[TASK-0134-A-Cleared-Panel-Shows-Clean-On-The-Picture]], with the implementer agent. The next build is 1.2.34.
- **Seen on the same screenshot of 1.2.33:** the band is one line high and says "Removes the guides from 2 panels.", and the › of "Layer" is level with the one of "Panel layers".
- **Next:** check the code, build, copy to `MyStyle`, replace 1.2.33 in the release-test page and the checks, and take a screenshot after Edwin clears a panel.

### Handoff update (2026-12-23, build 1.2.34)
- **Done:** build 1.2.34 (versionCode 110), md5 `1b69454ddd24ddec0ef383a8a4d2f415`, is in `MyStyle` with the same md5. It has [[TASK-0134-A-Cleared-Panel-Shows-Clean-On-The-Picture]]. The release-test page names 1.2.34.
- **To look at on the tablet:** clear a panel that has guides, then select it again. A screenshot of that closes TASK-0134.
- **Waiting:** card aff6f16b367d (the help page), the tablet session, the README picture, and a commit of everything since `0cace72`.

### Handoff update (2026-12-23, 1.2.34 seen on the tablet)
- **Seen on the screenshot of 13:25:** cleared panels keep whole borders and are grey without the old guides. A white line of one pixel is left where two rectangles of the grey meet; the implementer agent closes it ([[TASK-0134-A-Cleared-Panel-Shows-Clean-On-The-Picture]]). The next build is 1.2.35.
- **Next:** check the code, build, copy to `MyStyle`, replace 1.2.34 in the release-test page and the checks, and take one more screenshot.

### Handoff update (2026-12-23, a square inside a panel)
- **Edwin's words:** "I want to highlight one more issue, I think the top panel has a square inset but this should not be seen as a panel, why are the lines stopped there?" Filed as [[ISS-0013-Guides-Stop-At-A-Square-Drawn-Inside-The-Panel]] with the cause. It goes against Edwin's answer of 2026-12-17, so the new rule waits in the cockpit. Nothing is changed for it.

### Handoff update (2026-12-23, build 1.2.35)
- **Done:** build 1.2.35 (versionCode 111), md5 `49dc7ecc30b9c24b70b9e01bc6d2d3c6`, is in `MyStyle` with the same md5. It closes the white line in the grey of a cleared panel. 42 suites and 1522 tests pass. The release-test page names 1.2.35.
- **To look at on the tablet:** install 1.2.35, clear a panel that has guides and select it again. A screenshot of that closes TASK-0134.
- **Waiting in the cockpit:** card f6bcea350034 (a square inside a panel, [[ISS-0013-Guides-Stop-At-A-Square-Drawn-Inside-The-Panel]]) and card aff6f16b367d (the help page).
- **Also waiting:** the tablet session, the README picture, and a commit of everything since `0cace72`.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-23 (user:edwin)
> 2 questions
> → Accept:
> 1. How should people open the help in our plugins? No plugin has a general help page now. Figure Guides has one page, "How to draw a stick figure", opened from a row at the end of its list or from a button when nothing it can use is selected. → If you look in other places this seems to be handled using a question mark icon next to the actual text (see the current screen for examples) I think we need one per plugin (maybe 2 for the drawing guides, one for the composite and one for the perspective options since they are not visible together and have totally different ways of handling)? I think this button needs to be in the same place on all the plugins and I think it should be to the right of the status bar underneath the action button but please review and push back if this doesn't make sense?
> 2. When should Drawing Guides get its help page? → Before 2.0.0 (Recommended): Drawing Guides gets it first, and the other four plugins follow with the new look. In 2.0.0 the name is new and composition guides are new, so people need it most then. It is a page of its own, so the checks you have already done still count. It adds one more build and a few steps to your tablet session.

### Handoff update (2026-12-23, the help page)
- **Edwin's answer to card aff6f16b367d:** a question mark at the right of the message band, under the word that does the work, two pages for Drawing Guides, before 2.0.0. The agent looked at that place and found it a good one; the reasons are in [[FEAT-0022-A-Help-Page-Behind-A-Question-Mark]].
- **Being built:** [[TASK-0135-The-Question-Mark-And-The-Two-Help-Pages]], with the implementer agent. The next build is 1.2.36.
- **Seen in Supernote's Settings:** the names of the rows there are regular, also "No Load Shutdown", which has a sentence under it. In the Sticker plugin such a name is bold. Edwin can use that when deciding about the bold names.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-23 (user:edwin)
> Should guides run through a closed shape, such as the square, that lies inside a panel? On 17 December you chose that they stop at it, but "only for a closed shape which is in a layer which is marked as a layer which contains the panels". The plugin takes a tick under "Panel edges" as that mark, and it ticks "Main Layer" by itself. So a square of straight lines on "Main Layer" stops the guides.
> → Accept — I have no problem with it stopping the borders, the user can just unpick that layer. But I thought that we had agreed that lines < 4px were not going to be considered?

### Handoff update (2026-12-23, the square stays a border)
- **Edwin's answer to card f6bcea350034:** "I have no problem with it stopping the borders, the user can just unpick that layer. But I thought that we had agreed that lines < 4px were not going to be considered?"
- **Found:** the 4-pixel rule is in the code and holds. The square's lines are about 6 pixels wide, as pen size 0.5 draws them, so they count. No code changes ([[ISS-0013-Guides-Stop-At-A-Square-Drawn-Inside-The-Panel]]).
- **Added to the help pages being built:** a shape on a ticked layer stops the guides, untick its layer; and lines of pen size 0.1 or 0.2 never count.

### Handoff update (2026-12-23, build 1.2.36)
- **Done:** build 1.2.36 (versionCode 112), md5 `4967c598b9087845794bf20298ef049a`, is in `MyStyle` with the same md5. It has the "?" and both help pages. The release-test page names 1.2.36.
- **Waiting:** [[TASK-0136-The-Help-Pages-Run-On-The-Tablet]], a screenshot of a cleared panel that is selected again (TASK-0134), the tablet session, the README picture, and a commit of everything since `0cace72`.

### Handoff update (2026-12-23, build 1.2.37)
- **Done:** build 1.2.37 (versionCode 113), md5 `425992e8616bcd7c4c721fdb8b152db0`, is in `MyStyle`. New in it: [[TASK-0137-The-Whole-Page-Is-Selected-When-There-Are-No-Panels]]. The release test names this build.
- **Waiting:** the same as for 1.2.36.

## Handoff (2026-12-24)
- The run is left out at Edwin's request. The README picture and passing the findings to supernote-plugins-common stay open for the main session, so the task stays `doing`.
