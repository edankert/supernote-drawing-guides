---
type: "[[task]]"
id: TASK-0139
title: "The help page and the README say that a drawing can take more than one tap on undo"
status: doing
phase:
owner: agent:claude
created: 2026-12-24
updated: 2026-12-24
source: ["Found on 2026-12-24 in the tablet's log of 2026-12-23 while closing the open features (Edwin, 2026-12-24: \"Work out what needs to be done to make all the open features as done?\")"]
parent: "[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[FEAT-0022-A-Help-Page-Behind-A-Question-Mark]]", "[[TASK-0110-Run-Undo-Of-A-Drawing-On-Device]]", "[[TASK-0138-Guides-Land-On-A-Layer-Made-In-The-Same-Draw]]"]
tests: ["[[TST-0017-Undo-A-Drawing-On-Device]]"]
---

# The help page and the README say that a drawing can take more than one tap on undo

The README promises that one tap on the Supernote's undo takes a whole drawing away. That is true only when the guides go on the layer that is open. Usually "Main Layer" is open and the guides go on "Guides", and then the first tap changes nothing the user can see.

## What the log shows
- A draw on another layer adds three steps to the Supernote's undo list: opening "Guides", placing the guides, and opening the user's layer again. In the draw of 2026-12-23 17:05 (build 1.2.38) the list went from 15 to 16 to 17.
- Edwin tapped undo four times at 13:17 that day, after a fill by Tone Fill, which draws with the same calls. The first tap took back only the opening of the layer. The second took the drawing away.
- After two taps the layer "Guides" is therefore still the open one, so the next pen stroke would land there. A third tap, or picking the layer in the Layers panel, puts that right.
- The plugin cannot avoid the extra steps. A sticker (the small file that puts all guides on the page at once) lands on the open layer, opening a layer always adds a step, and the SDK has no call that joins steps.

## Definition of Done
- [x] The help page of Perspective Guides says to tap undo until the guides are gone, and then to look which layer is open. No step is longer than 20 words.
- [x] `README.md` says the same in both places where it promises one tap.
- [x] The expected lines of the checks that count undo taps say how many taps it takes with another layer open.
- [x] The goal and the findings of [[FEAT-0015-Undo-A-Drawing-With-One-Tap]] say what one tap does and does not do.
- [x] `npm test`, `npx tsc --noEmit` and eslint on the plugin's own files pass, and a new build is in `MyStyle`: 1.2.40 (1591 tests, 2026-12-24), and since the same day 1.2.41.
- [x] The fact is in `../supernote-plugins-common` for the other plugins (REF-0004, "Undo").

## Notes
- The number of taps for a draw by this plugin itself has not been seen on the tablet; Edwin's next draw shows it ([[TASK-0110-Run-Undo-Of-A-Drawing-On-Device]]).
- All boxes are ticked. The task stays `doing` until [[TST-0017-Undo-A-Drawing-On-Device]] has a result, which needs one draw and some undo taps by Edwin.
