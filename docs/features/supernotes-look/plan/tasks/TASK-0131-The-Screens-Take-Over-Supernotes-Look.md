---
type: "[[task]]"
id: TASK-0131
title: "All screens take over Supernote's look"
status: done
phase:
owner: user:edwin
created: 2026-12-23
updated: 2026-12-24
source: ["Edwin, 2026-12-23, cockpit card 459911c9d164: \"As Supernote does (Recommended)\" and \"All of them before we release them.\""]
parent: "[[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]"
effort: "L"
due: ""
depends: []
blocks: ["[[TASK-0132-The-New-Look-Runs-On-The-Tablet]]"]
related: ["[[ISS-0012-Two-Files-Hold-The-Calls-To-The-Supernote]]"]
tests: ["[[TST-0022-Supernotes-Look-On-Device]]"]
---

# All screens take over Supernote's look

After this task every screen has "Cancel" and "Draw" in the title bar, and Supernote's sizes for text, lines and margins. Read [[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]], "Design", before writing code: it is the full list of what changes, and this note says where. The code is written by an implementer agent.

## Files to change
**New: `src/Look.tsx`**
- The sizes and colours as named constants, so no screen writes one of these numbers itself.
- `TitleBar({title, onBack, leave, action})`. With `onBack` it is the white bar with ‹. Without it, it is the black bar. `leave` and `action` are `{label, on, onPress}`; `action` may be left out.
- `Tick` (the round ✓) and `TickBox({ticked})` (the square box).
- `StatusBand({text, squares})`: the band under the title bar, two lines high, and higher only for a text that needs it ("Design", "The status band"). `squares` is the progress bar as text and may be left out; with it, the text takes one line at the left and the squares stand at the right. Added on 2026-12-23, after Edwin asked where the messages should go.
- The labels for screen readers stay "Back" for ‹, and are the words themselves for the other two.

**`src/PanelPicker.tsx`** (shared with Comic Panels)
- It uses `Look.tsx` and exports `TitleBar` and `Tick` again, so a caller's imports keep working.
- `onClose`, `onNext`, `nextEnabled` and `texts.next` keep their names. `texts.next` is now the word at the right of the bar.
- New, optional: `working`, the title while the work runs. When it is set, both words are grey and take no tap.
- `compactFooter` goes, and so does the whole footer. `message`, `progress` and `searching` show in the status band under the title bar.
- "Panel Layers" gets tick boxes.

**`src/DropDown.tsx`** (shared): the sizes, the dotted lines and the corners of the list. It keeps importing only `react` and `react-native`, not `Look.tsx`, because other plugins copy it alone.

**`src/PerspectiveScreen.tsx`**, **`src/ListWindow.tsx`**: its own title bar and tick go, in favour of `Look.tsx`. The rest keeps its structure.

**`src/composition/CompositionScreen.tsx`**, **`GuidePage.tsx`**, **`Preview.tsx`**, **`plan.ts`**: the sizes, the tick boxes, and the titles and buttons with a capital on every word. The row "Panel layers" and the page "Panel Layers" now differ, so they need two texts.

**Tests:** `__tests__/look.test.tsx` replaces `__tests__/composition/titleBar.test.tsx`. `__tests__/shared-files.test.ts` gets the new hashes, the two new files, and the reasons under `DELIBERATE_DIFFERENCES`. Tests that press "Close" or look for "Draw fan" follow the new words.

**Documents:** `docs/ARCHITECTURE.md` and `LLM_BRIEF.md` name `src/Look.tsx`.

## Definition of Done
- [x] No ✕ and no footer is left in `src/`: nothing stands at the bottom of a page.
- [x] A test shows for each of the three main screens that the band under the title bar holds, in turn, what was found, the reading step with the squares, the reason why "Draw" is grey, the drawing step with the squares, and what went wrong; that each shows once on the screen; and that the band has the same height each time. Evidence: `__tests__/perspectiveLook.test.tsx` and `__tests__/composition/screen.test.tsx`. The fan screen has no squares while it reads the page and no reason for a grey "Draw Fan" other than that read, so it shows only the steps it has.
- [x] A test shows for each of the three main screens: the bar has "Cancel" and the word that draws, "Cancel" closes the plugin, and nothing is drawn.
- [x] A test shows for the fan, the guides and the composition screen that during a draw the title says "Drawing…" and that neither word takes a tap; and that "Clearing…" shows when guides are only taken away.
- [x] A test shows that "Cancel" still works while the page is read.
- [x] A test shows that the word at the left is "Close" after a draw that kept the screen open.
- [x] A test shows that every page behind a row has ‹ and neither "Cancel" nor "Draw".
- [x] A test shows an empty box on an unticked row and a black one with ✓ on a ticked row, on all three pages with ticks.
- [x] `__tests__/look.test.tsx` checks the sizes and colours of the bar and the ticks.
- [x] A black line of 1 is under the status band, over the whole width, on every page that shows the band. The band stays the same height with one line of text and with two. (Added 2026-12-23, after Edwin saw build 1.2.30: "I think we need a line under the status message section.") Evidence: `__tests__/look.test.tsx` checks the line and the least height of 69, with and without squares; `__tests__/perspectiveLook.test.tsx` and `__tests__/composition/screen.test.tsx` find 69 on the three main screens. All pages take the band from `StatusBand` in `src/Look.tsx`. It has not been seen on the tablet.
- [x] The status band is one line high (43 with its line) on every page that shows it, and higher only for a text that needs more. (Added 2026-12-23, Edwin on build 1.2.31: "do we only have one text line, why would the demarcation line then be so much lower?") Evidence: `BAND_HEIGHT` in `src/Look.tsx` is one line of 26, padding of 16 and the line of 1; `__tests__/look.test.tsx` checks a least height of 43 with and without squares and no line limit; `__tests__/perspectiveLook.test.tsx` and `__tests__/composition/screen.test.tsx` find 43 on the three main screens. It has not been seen on the tablet. (47 since [[TASK-0135-The-Question-Mark-And-The-Two-Help-Pages]]; the tests check 47.)
- [x] The › of every row that opens a page stands level with the value beside it, at the same distance. In build 1.2.31 the › of "Layer" on the composition screen is about 6 pixels lower than the one of "Panel layers", and closer to its text. Evidence: every row with › on the three screens now has the same `valueRow` style (no wrap, gap 14), and a long value gives way while › stays; tests in `__tests__/perspectiveLook.test.tsx` and `__tests__/composition/screen.test.tsx` compare the styles. A test cannot measure where › lands, so this still has to be looked at on the tablet.
- [x] The band of the composition screen says what "Draw" will do, or what to tap first, as FEAT-0021 "The status band" lists it. (Added 2026-12-23, card 5b2c0ca70da8.) Evidence: `drawSentence` in `src/composition/plan.ts`, tested case by case in `__tests__/composition/panelSettings.test.ts`; `__tests__/composition/screen.test.tsx` reads the sentence on opening, on a page that already has guides, with one and two panels selected, after choosing guides, after Clear, with both sentences, and with a problem message in its place. It has not been seen on the tablet.
- [x] No `fontSize`, margin, border or opacity in the screens contradicts "Design". What is left as a number of its own has a reason beside it. Evidence: the main session read the whole diff on 2026-12-23; the exceptions are listed under Notes.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint` on the plugin's own folders pass, with the counts under Notes. `npx eslint .` also reads `tools/cockpit`, a copy of another project's files, and fails there as it did before this task.

## Notes

**Counts, 2026-12-23.** `npm test`: 59 suites and 2295 tests passed, 0 failed (before the task: 58 and 2250). That includes 18 suites and 781 tests of an old copy of the repo under `.claude/worktrees`; this project has 41 suites and 1514 tests, and all pass. In some earlier runs a Jest worker crashed (SIGSEGV) on a test file in that copy, and the next run passed. `npx tsc --noEmit`: no errors. `npx eslint src __tests__ test-support App.tsx index.js`: 0 errors, 4 warnings, all in `__tests__/native-decode.test.ts`. `npx eslint .` still fails with 34 errors, all in `tools/cockpit/src/project_os_cockpit/static`, which this task did not touch.

**Three boxes are not ticked.** The fan screen has no progress squares while it reads the page, and no reason for a grey "Draw Fan" other than the read itself, so no test can show the whole sequence there. The guides and composition screens do have tests for the whole sequence. No command proves that no size contradicts "Design". `npx eslint .` does not pass, for the reason above.

**Decided during the work, where "Design" says nothing:**
- `SettingRow` lost its `bold` option: a name is bold when a sentence stands under it, and a row without one is a line to pick from. Comic Panels passes `bold` and has to drop it when it takes the file over.
- The rows with a guide on the page of a panel have sentences, so their names are bold and the lines between them solid.
- The band is at least 43 high: one line of 26, padding of 16 and the line of 1 under it. (47 since [[TASK-0135-The-Question-Mark-And-The-Two-Help-Pages]], with padding of 20.) `PanelPicker` got a `squares` option for it. The page behind "Layer" or "Panel Edges" shows the band only during a draw, and the page "Panel Layers" only while the panel is searched.
- Before the first step of a draw reports, the band repeats "Drawing…".
- The fan screen with no layers keeps its message in the list.
- The list keeps its bottom room of 40 under "▼ More below"; the rows of the composition page got 28.

**Numbers that stay their own:** ‹ has 34 at its left, the margin of 30 plus the 4 that the turned square reaches past its box. "▼ More below" and the ON/OFF text stay 20, the progress squares 22, the chevron 40, the white ✓ 22 on the disc and 18 in the box, the switch border 3, and the border of an open drop-down 2, which shows which box the list belongs to. The marker line beside the options of a guide is now 1. The greys of that line, of the text box placeholder and of the preview did not change.

**No message is cut off.** The band is at least one line high (about 100 characters at text 19) and grows for a longer message, so the rows or the picture under it move down then. Several single sentences need two lines. These combinations can need three or more: on the guides screen, what was found plus the lines that were left out plus another sentence, or a failed template read with a long error from the Supernote; on the composition screen, several reading problems at once, or one plus the guides that are not drawn and a layer sentence.

## Outcome
Every screen has Supernote's look: "Cancel" and "Draw" in the title bar, the status band under it, and nothing at the bottom. `src/Look.tsx` holds the shared parts and `__tests__/look.test.tsx` checks them. Nothing was built or run on a tablet.

## Handoff (2026-12-23)
- **Done:** all screens have the new look and the status band. An implementer agent (Claude Sonnet 5.6) wrote the code; the main session read the diff, sent back one fault (long messages were cut off) and ran all checks again: 59 suites, 2281 tests pass.
- **Next:** the task stays `doing` until Edwin has run [[TST-0022-Supernotes-Look-On-Device]] on build 1.2.30 ([[TASK-0132-The-New-Look-Runs-On-The-Tablet]]).
- **Edwin's decisions, in Edwin's words:** "As Supernote does (Recommended)", "All of them before we release them." and "Can you also consider where we should show the status messages then?"

## Handoff (2026-12-24)
- Done. The screens were seen on the tablet on 2026-12-23 (1.2.30 to 1.2.38); [[TST-0022-Supernotes-Look-On-Device]] has a ledger entry `partial`.
