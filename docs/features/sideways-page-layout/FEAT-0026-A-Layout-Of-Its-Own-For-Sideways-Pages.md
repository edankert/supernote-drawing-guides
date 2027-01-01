---
type: "[[feature]]"
id: FEAT-0026
title: "Pages with a picture use the full width of a sideways tablet (for a later release)"
status: backlog
phase:
owner: user:edwin
created: 2026-12-30
updated: 2026-12-30
source: ["Chat in the Comic Panels session, 2026-12-30, passed on by it"]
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

On a tablet held sideways, the pages of the plugin use the same layout as upright: one column that scrolls. The picture is then small, and most rows are out of sight. This feature looks at a second layout for a later release. Nothing is built until it is started.

> [!note] Decided — 2026-12-30, in the Comic Panels session
> The other plugins keep their screen layout for now, unless there is no way round a change. Each of them gets a feature note of its own, so that a later release can look at a sideways layout. What has to be right already is the scrolling: every page, not only the main one of a plugin, scrolls to the proper place.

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
