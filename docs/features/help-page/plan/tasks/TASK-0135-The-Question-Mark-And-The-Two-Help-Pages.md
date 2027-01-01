---
type: "[[task]]"
id: TASK-0135
title: "The question mark under \"Draw\" and the two help pages"
status: done
phase:
owner: user:edwin
created: 2026-12-23
updated: 2026-12-28
source: ["The owner, 2026-12-23, cockpit card aff6f16b367d"]
parent: "[[FEAT-0022-A-Help-Page-Behind-A-Question-Mark]]"
effort: "S"
due: ""
depends: []
blocks: ["[[TASK-0136-The-Help-Pages-Run-On-The-Tablet]]"]
related: ["[[TASK-0131-The-Screens-Take-Over-Supernotes-Look]]"]
tests: ["[[TST-0023-Help-Pages-On-Device]]"]
---

# The question mark under "Draw" and the two help pages

A tap on the "?" under "Draw" opens a page with short steps and pictures. The design and the text of both pages are in [[FEAT-0022-A-Help-Page-Behind-A-Question-Mark]].

## Change
- **`src/Look.tsx`.** `StatusBand` gets an optional `onHelp`. With it, and while there are no progress squares, a round "?" stands at the right end of the band: a circle 28 wide with a border of 2.5 and a bold "?" about 16 high in it, black on white, the sizes of the one in Supernote's Settings, its right edge at the side margin of 30, under the end of "Draw". It takes taps over the whole height of the band and at least 57 wide. Its label for screen readers is "Help". A long message wraps beside it, and the "?" stays level with the first line. `BAND_HEIGHT` becomes 47, so the area to tap is 46 high above the line. The band is as high with a "?" as without.
- **`src/HelpPage.tsx`, new.** The page, for any plugin: `title`, `topics` and `onBack`. A topic has a name, numbered steps, and optionally pictures with a line of text. It imports only `react`, `react-native` and files that every plugin has a copy of (`Look.tsx`, and the shared list window with "▼ More below"). Pictures come in as line segments, so the file knows nothing about guides.
- **`src/helpTopics.ts`, new.** The text and the pictures of "Perspective Help" and "Composition Help".
- **`src/PanelPicker.tsx`.** An optional `onHelp`, passed on to its band. Without it nothing changes for Comic Panels, which shares the file.
- **`src/PerspectiveScreen.tsx` and `src/composition/CompositionScreen.tsx`.** The help page is one more page beside "Layer". No "?" while a draw runs. A page read that goes on in the background is not disturbed by opening the help.
- **`README.md`.** One line in "The four buttons": the "?" under "Draw" opens a page with the steps.

## Checks
- [x] Tests: the "?" is on all three main screens at the same place and opens the right page; it is gone while the squares show; ‹ goes back with the choices and the selected panels kept. (`__tests__/perspectiveLook.test.tsx`, "the \"?\" on the guides and fan screens"; `__tests__/composition/screen.test.tsx`, "opens \"Composition Help\""; "the same place" is one `StatusBand`, whose sizes `__tests__/help.test.tsx` checks. Where it lands on the tablet is for TASK-0136.)
- [x] Tests: the marks in the pictures are read by `src/marks.ts` as the text says; every step has at most 20 words; every word in quotes is a word of the screens. (`__tests__/helpTopics.test.ts`; "⋯" is the Supernote's own mark, not a word of our screens.)
- [x] `npm test`, `npx tsc --noEmit` and eslint are clean, and the hashes in `__tests__/shared-files.test.ts` are updated. (44 suites, 1539 tests passed; tsc clean; eslint 0 errors, 4 `no-bitwise` warnings that were there before in `__tests__/native-decode.test.ts`; new hashes for `Look.tsx`, `look.test.tsx` and `PanelPicker.tsx`.)
- [x] Every sentence of both pages is checked against the code. (The changes are listed under Outcome.)

## Outcome

A round "?" now stands at the right end of the message band on the three main screens, and opens "Perspective Help" or "Composition Help". It is in build 1.2.36 (versionCode 112), md5 `4967c598b9087845794bf20298ef049a`, which is in `MyStyle` since 2026-12-23.

**What a sibling plugin copies:** `src/HelpPage.tsx`, `src/Look.tsx`, `src/ListWindow.tsx` and `src/geometry.ts`. The list window is `ListWindow.tsx`, not the one inside `PanelPicker.tsx`, which would bring the whole picker with it. Its import of the "▼ More below" numbers moved from `plan.ts` to `geometry.ts`, which holds the same two numbers.

**Sentences changed, here and in FEAT-0022:**

| Page and topic | Was | Is | Why |
|---|---|---|---|
| Perspective, "Keep the guides inside a panel" | "The plugin looks for the panel around your marks." | "In a note, the plugin looks for the panel around your marks." | In a PDF the guides cover the page. |
| Perspective, same topic | (not there) | "A closed shape of straight lines stops the guides too. Untick its layer to let them through." | ISS-0013. "of straight lines" because a shape drawn freehand does not stop guides (`wallKind`). |
| Perspective, same topic | (not there) | "Lines drawn with pen size 0.1 or 0.2 are never a border." | ISS-0013. 0.1 is 2 px and 0.2 is 3 px, under the limit of 4; 0.3 is 4 px (`wallKind`, `PEN_SIZES`). |
| Perspective, "Change or remove guides" | "\"Replace\" removes the old guides." | "In a note, \"Replace\" removes the old guides." | Only a note has the "Old guides" row. |
| Perspective, same topic | "To remove them after a draw, tap the Supernote's undo." | "To remove them in a note, tap the Supernote's undo right after the draw." | Undo takes a draw away only in a note. |
| Perspective, same topic | "To hide them, hide the layer \"Guides\" in the Layers panel." | "To hide them in a note, hide the layer \"Guides\" in the Layers panel." | Only a note has the guides layer. |
| Composition, "Change or remove guides" | "Tap \"Clear\" to remove them." | "Tap the panel, then \"Clear\", to remove them." | With no panel selected the button says "Clear All" and clears every panel. |
| Composition, "When a tap finds no panel" | "Lines thinner than 4 pixels do not count." | "Lines drawn with pen size 0.1 or 0.2 do not count." | Nobody on the tablet knows pixels. |

FEAT-0022's design also said "A step is one sentence of at most 20 words". It now says "A step is at most 20 words", because several steps of the text are two sentences.

**Not measured on a device:** where the "?" lands, how the thin grey lines of the pictures look on e-ink, and that the first topic fits without scrolling. From the styles the first topic is about 450 units high under a title bar of 72, on a screen of 1365.
