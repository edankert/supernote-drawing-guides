---
type: "[[feature]]"
id: FEAT-0022
title: "A question mark under \"Draw\" opens a help page"
status: doing
phase:
owner: user:edwin
created: 2026-12-23
updated: 2026-12-23
source: ["Edwin, 2026-12-23: \"Now one more thing I think we should provide with each of our plugins a help section or a howto section. Can you review/research this and suggest how to implement this?\"", "Edwin, 2026-12-23, cockpit card aff6f16b367d: \"I think this button needs to be in the same place on all the plugins and I think it should be to the right of the status bar underneath the action button\" and \"Before 2.0.0\""]
goal: "Someone who opens Drawing Guides for the first time can find out on the tablet how to get guides on the page."
requirements: []
tasks: ["[[TASK-0135-The-Question-Mark-And-The-Two-Help-Pages]]", "[[TASK-0136-The-Help-Pages-Run-On-The-Tablet]]"]
tests: ["[[TST-0023-Help-Pages-On-Device]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]", "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]", "[[ISS-0013-Guides-Stop-At-A-Square-Drawn-Inside-The-Panel]]"]
---

# A question mark under "Draw" opens a help page

## Goal
A round "?" stands at the right end of the message band, right under "Draw". A tap opens a page that says in short steps, with pictures, how to get guides on the page. Perspective guides and composition guides have a page each, because they work in different ways and are never on the screen together. It is part of 2.0.0, by Edwin's choice.

## What Edwin decided (2026-12-23, card aff6f16b367d)
> If you look in other places this seems to be handled using a question mark icon next to the actual text (see the current screen for examples) I think we need one per plugin (maybe 2 for the drawing guides, one for the composite and one for the perspective options since they are not visible together and have totally different ways of handling)? I think this button needs to be in the same place on all the plugins and I think it should be to the right of the status bar underneath the action button but please review and push back if this doesn't make sense?

**The review of that place: it is a good one.** It is the same spot in every plugin, because every plugin gets the same title bar and band. The title bar has no room for a third item. The message at the left of the "?" says what to do next, so the help stands beside it. Two things follow from the place:
- **"Draw" is right above it.** A tap that lands too high would start a draw. So the "?" takes taps over the whole height of the band and well to its left, and the band gets 4 units higher (47), so that the area to tap is 46 high, the least that REF-0008 allows.
- **The progress squares stand in the same spot.** While they show, there is no "?".

**The "?" looks like Supernote's own.** Settings, "Battery" has one right after "Battery Level". Measured on the screenshot of 2026-12-23: a circle 52 pixels wide (28 units) with a border of 5 pixels (2.5 units), and in it a bold "?" 30 pixels high (16 units). There it explains one row, so it stands at that row's name. Ours explains the whole screen, so it stands at the message for the whole screen. The menu of Settings has the same mark at "User Manual", larger: about 34 units wide. That one is as big as the other icons of the menu. Ours takes the size of 28, because it stands in a band one line high.

## Scope
**In:**
- The "?" on the three main screens: "Perspective Guides" and "One-Point Perspective" open the page "Perspective Help", and "Composition Guides" opens "Composition Help".
- Two shared parts that the other four plugins can copy unchanged: the "?" in `src/Look.tsx`, and the page in `src/HelpPage.tsx`.
- One line in `README.md`.

**Out:**
- A "?" on the pages behind a row, such as "Layer" or the page with the guides of a panel. They have no message band, and ‹ is one tap away from the "?".
- A tour that shows by itself the first time, and a "?" at every row. In a test by the Nielsen Norman Group with 70 people, tutorials shown up front did not make people do better, and each row already has its sentence.
- The help pages of the other four plugins. Each plugin's own session builds them, together with the new look.
- A link or QR code to the README. The address of the repo changes with 2.0.0 (TASK-0130).

## Design
**The page.** A white title bar with ‹, as every page that does no work. Under it a list that scrolls, with "▼ More below" while part of it is hidden. Each topic has a bold name, a picture and up to five numbered steps. A step is at most 20 words. ‹ goes back to the screen as it was, with every choice kept.

**The pictures are drawn from lines**, as Figure Guides does on "How to draw a stick figure". They stay sharp and need no image files. Marks in a picture are real marks: a test gives them to the plugin's own reader (`src/marks.ts`) and checks that it finds what the text says. Guides in a picture come from the plugin's own maths.

**The words on a button are taken from the code** where the code has them as a constant, so help and screen cannot drift apart. A test checks the rest against the screens.

### The text of "Perspective Help"
1. **Draw guides from a cross** (picture: a panel with a small cross and a dashed lasso around it, beside the same panel with guides)
   1. Draw a small cross with two straight lines, where the guides should meet.
   2. Select the cross with the lasso.
   3. Tap "Perspective guides" in the lasso menu. It can be behind "⋯".
   4. Change the settings if you like, then tap "Draw".
2. **Marks you can use** (four small pictures, each with its line)
   - One cross: one vanishing point, the point where the guides meet.
   - Two crosses: two vanishing points.
   - A box in perspective: the plugin finds its vanishing points.
   - A frame around the marks: the guides stay inside it.
3. **A quick fan without marks**
   1. Tap "Perspective" in the toolbar.
   2. Tap "Draw Fan". The guides meet near the middle of the page.
4. **Keep the guides inside a panel**
   1. In a note, the plugin looks for the panel around your marks.
   2. Tap "Panel edges" and tick the layers that hold the panel's border.
   3. A closed shape of straight lines stops the guides too. Untick its layer to let them through.
   4. Lines drawn with pen size 0.1 or 0.2 are never a border.
   5. With nothing ticked, the guides cover the whole page.
5. **Change or remove guides**
   1. To change them, select the same marks and draw again. In a note, "Replace" removes the old guides.
   2. To remove them in a note, tap the Supernote's undo right after the draw.
   3. To hide them in a note, hide the layer "Guides" in the Layers panel.

### The text of "Composition Help"
1. **Put guides in a panel** (picture: a page with three panels, one grey, beside the same page with a golden spiral in that panel)
   1. Tap a panel on the picture of the page. It turns grey.
   2. Tap "Guides" and tick the guides you want.
   3. Tap ‹ to go back.
   4. Tap "Draw".
2. **Several panels at once**
   1. Tap each panel. A second tap takes a panel out again.
   2. Tap "Guides". All selected panels get the guides you tick.
3. **A spiral that ends at your cross** (picture: a panel with a cross and a spiral that winds in to it)
   1. Draw a small cross in the panel with two straight lines.
   2. Tick "Golden spiral" for that panel.
   3. Set "Fit" to "On the cross".
4. **Change or remove guides**
   1. Tap the panel, then "Guides", to change them.
   2. Tap the panel, then "Clear", to remove them.
   3. The page changes only when you tap "Draw".
5. **When a tap finds no panel**
   1. A panel is an area closed in by straight lines.
   2. Tap "Panel layers" and tick the layers that hold those lines.
   3. Lines drawn with pen size 0.1 or 0.2 do not count.
   4. When most of the page is outside the panels, tap "Guides" for the whole page.

The implementer checks every sentence against the code. Where the screen does something else, the text follows the screen, and the note says so.

## Acceptance Criteria
- [ ] The "?" stands at the same place on all three main screens, and a tap opens the right page.
- [ ] ‹ goes back with every choice kept.
- [ ] Edwin has read both pages on the tablet ([[TST-0023-Help-Pages-On-Device]]).
- [x] The rule for the "?" and the help page is in REF-0008 of `../supernote-plugins-common`, so the other plugins can follow it. (2026-12-23, in the list of rules at the top of "Contents", with the files to copy.)

## Impact analysis
- **REF-0008, the message band** ("one line high"): the band becomes 47 instead of 43 high. It stays one line high.
- **[[ISS-0013-Guides-Stop-At-A-Square-Drawn-Inside-The-Panel]]** Edwin decided on 2026-12-23 that a closed shape on a ticked layer keeps stopping the guides. "Perspective Help" says so, because the screen does not.
- **[[TST-0022-Supernotes-Look-On-Device]]**: its steps look at the title bar and the messages. The "?" adds something to that screen and changes none of it.
- No conflict with a requirement was found.

## Risk scan
No new dependency, permission, variable or path. The package gets no new image files.
