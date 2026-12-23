---
type: "[[task]]"
id: TASK-0131
title: "All screens take over Supernote's look"
status: doing
phase:
owner: user:edwin
created: 2026-12-23
updated: 2026-12-23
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
- [x] No `fontSize`, margin, border or opacity in the screens contradicts "Design". What is left as a number of its own has a reason beside it. Evidence: the main session read the whole diff on 2026-12-23; the exceptions are listed under Notes.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint` on the plugin's own folders pass, with the counts under Notes. `npx eslint .` also reads `tools/cockpit`, a copy of another project's files, and fails there as it did before this task.

## Notes

**Counts, 2026-12-23.** `npm test`: 59 suites and 2281 tests passed, 0 failed, in two runs in a row (before the task: 58 and 2250). Jest also runs the copy of the repo under `.claude/worktrees`. In one earlier run a Jest worker crashed (SIGSEGV) on `native-decode.test.ts` in that copy. `npx tsc --noEmit`: no errors. `npx eslint src __tests__ test-support App.tsx index.js`: 0 errors, 4 warnings, all in `__tests__/native-decode.test.ts`. `npx eslint .` still fails with 34 errors, all in `tools/cockpit/src/project_os_cockpit/static`, which this task did not touch.

**Three boxes are not ticked.** The fan screen has no progress squares while it reads the page, and no reason for a grey "Draw Fan" other than the read itself, so no test can show the whole sequence there. The guides and composition screens do have tests for the whole sequence. No command proves that no size contradicts "Design". `npx eslint .` does not pass, for the reason above.

**Decided during the work, where "Design" says nothing:**
- `SettingRow` lost its `bold` option: a name is bold when a sentence stands under it, and a row without one is a line to pick from. Comic Panels passes `bold` and has to drop it when it takes the file over.
- The rows with a guide on the page of a panel have sentences, so their names are bold and the lines between them solid.
- The band is at least 68 high, with 26 per line of text. `PanelPicker` got a `squares` option for it. The page behind "Layer" or "Panel Edges" shows the band only during a draw, and the page "Panel Layers" only while the panel is searched.
- Before the first step of a draw reports, the band repeats "Drawing…".
- The fan screen with no layers keeps its message in the list.
- The list keeps its bottom room of 40 under "▼ More below"; the rows of the composition page got 28.

**Numbers that stay their own:** ‹ has 34 at its left, the margin of 30 plus the 4 that the turned square reaches past its box. "▼ More below" and the ON/OFF text stay 20, the progress squares 22, the chevron 40, the white ✓ 22 on the disc and 18 in the box, the switch border 3, and the border of an open drop-down 2, which shows which box the list belongs to. The marker line beside the options of a guide is now 1. The greys of that line, of the text box placeholder and of the preview did not change.

**No message is cut off.** The band is at least two lines high and grows for a longer message, so the rows or the picture under it move down then. Each single sentence fits in two lines (about 200 characters at text 19). Only these combinations can need more: on the guides screen, what was found plus the lines that were left out plus another sentence, or a failed template read with a long error from the Supernote; on the composition screen, several reading problems at once, or one plus the guides that are not drawn and a layer sentence.

## Outcome
Every screen has Supernote's look: "Cancel" and "Draw" in the title bar, the status band under it, and nothing at the bottom. `src/Look.tsx` holds the shared parts and `__tests__/look.test.tsx` checks them. Nothing was built or run on a tablet.

## Handoff (2026-12-23)
- **Done:** all screens have the new look and the status band. An implementer agent (Claude Sonnet 5.6) wrote the code; the main session read the diff, sent back one fault (long messages were cut off) and ran all checks again: 59 suites, 2281 tests pass.
- **Next:** the task stays `doing` until Edwin has run [[TST-0022-Supernotes-Look-On-Device]] on build 1.2.30 ([[TASK-0132-The-New-Look-Runs-On-The-Tablet]]).
- **Edwin's decisions, in Edwin's words:** "As Supernote does (Recommended)", "All of them before we release them." and "Can you also consider where we should show the status messages then?"
