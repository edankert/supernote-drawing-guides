---
type: "[[feature]]"
id: FEAT-0026
title: "Pages with a picture use the full width of a sideways tablet (for a later release)"
status: backlog
phase:
owner: user:edwin
created: 2026-12-30
updated: 2026-12-30
source: ["Edwin to the Comic Panels session, 2026-12-30, passed on by it: \"Let's not change the screen layout (for the other plugins) if we don't really have to for now but create a separate feature in the different plugins to look at that for later releases. (but can you make sure the scrolling works correctly ... scrolls to the right location for all the pages, not just the plugin main pages.\""]
goal: "On a tablet held sideways, a page with a picture shows the picture larger at the left and its settings at the right, so the user scrolls less."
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
related: ["[[FEAT-0025-Guides-For-A-Page-Held-Sideways]]", "[[FEAT-0018-Preview-Of-The-Guides-Before-Draw]]"]
---

# Pages with a picture use the full width of a sideways tablet (for a later release)

On a tablet held sideways, the pages of the plugin use the same layout as upright: one column that scrolls. The picture is then small, and most rows are out of sight. This feature looks at a second layout for a later release. Nothing is built until Edwin starts it.

> [!quote] As decided (Edwin, 2026-12-30, told to the Comic Panels session)
> Let's not change the screen layout (for the other plugins) if we don't really have to for now but create a separate feature in the different plugins to look at that for later releases. (but can you make sure the scrolling works correctly ... scrolls to the right location for all the pages, not just the plugin main pages.

## Proposal of the Comic Panels session
Two columns with an upright line between them: the picture and its rows at the left, the settings at the right.
- **Three pages have a picture today and gain from it:** Composition Guides, Guides For This Panel and Oval Guides. On a Manta the page picture of Composition Guides grows from 615 × 461 to 809 × 606 units.
- **The two perspective pages have no picture.** They follow only once they have one ([[FEAT-0018-Preview-Of-The-Guides-Before-Draw]]).

The pictures compare today's pages with the proposal. They were made on a Mac with example drawings; nothing was tried on a tablet.

![[drawing-guides-manta.png]]

![[drawing-guides-nomad.png]]

## Still to decide
- Whether the second layout is wanted, and for which pages.
- Whether Comic Panels, Tone Fill and Drawing Guides share one layout. `src/PanelPicker.tsx` is shared with Comic Panels.
