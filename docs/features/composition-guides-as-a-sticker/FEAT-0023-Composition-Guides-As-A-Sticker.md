---
type: "[[feature]]"
id: FEAT-0023
title: "Composition guides that can be moved and resized like a sticker (possible, after 2.0.0)"
status: backlog
phase:
owner: user:edwin
created: 2026-12-23
updated: 2026-12-23
source: ["Edwin, 2026-12-23: \"although it might be nice to provide the guides as a sticker? Review and suggest\"", "Edwin, 2026-12-23, cockpit card 7d7377e2c004: \"Capture this as a possible future option.\""]
goal: "Someone can put composition guides over any part of a drawing, also where there is no panel, and move and resize them there."
requirements: []
tasks: []
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]", "[[TASK-0137-The-Whole-Page-Is-Selected-When-There-Are-No-Panels]]"]
---

# Composition guides that can be moved and resized like a sticker (possible, after 2.0.0)

Today the guides always fill a panel or the whole page. As a sticker, they could lie over just a part of a drawing, such as one figure. Edwin kept this as a possible option on 2026-12-23. Nothing is decided about building it, and 2.0.0 does not have it.

## Findings
- **The plugin already places its guides as a sticker.** It writes them to a file of its own, puts that on the page, moves it into place and then takes the selection away (`placeSticker` in `src/composition/supernote.ts`).
- **Way 1: leave the guides selected after "Draw".** The user could then move and resize them with the Supernote's own handles. It is the smallest change. When the guides go on another layer than the user's own, the plugin opens the user's layer again afterwards, which loads the note again and may drop the selection.
- **Way 2: the user makes a sticker by hand.** Lasso the drawn guides, tap ⋯ and then "New Sticker" (Supernote's help page describes this for handwriting). It needs no code, only a topic in "Composition Help". It has not been tried with our guides.
- **Way 3: the plugin adds a sticker to the Supernote's Sticker page.** No call for it was found in the plugin documentation on 2026-12-23. The Sticker page imports `.snstk` files, and the plugin can make only `.sticker` files. The Sticker plugin's own folder cannot be reached (`../supernote-plugins-common`, REF-0004, "The sticker file").
- **Resizing changes the pen width too:** a box made 2 percent smaller made the lines 2 percent thinner (REF-0004, "Undo").

## Open questions
- Does the selection stay when the plugin opens the user's own layer again? This needs a trial on the tablet.
- Do the guides keep their tag after the user has made a sticker of them and placed it? "Replace" and "Clear" find guides by that tag.
- Can the user resize without stretching a golden spiral out of its shape?
- Is it a choice on the screen, or what always happens on a page without panels?
