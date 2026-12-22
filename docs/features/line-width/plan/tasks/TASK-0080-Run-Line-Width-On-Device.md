---
type: "[[task]]"
id: TASK-0080
title: "Run the Line width row on the Supernote"
status: backlog
phase:
owner: user:edwin
created: 2026-12-16
updated: 2026-12-19
source: ["Edwin, 2026-12-16: \"Create the following features: We need to be able to select the layers (including the template layer) used for the panels. This also means that we need to be able to ignore the template layer as well. We need to be able to specify the thickness of the lines (this needs to be standardised across the plugins).\""]
parent: "[[FEAT-0010-Line-Width]]"
effort: "S"
due: ""
depends: ["[[TASK-0079-Line-Width-Lists-Every-Pen-Size]]", "[[TASK-0113-Line-Width-Is-A-Drop-Down]]"]
blocks: []
related: ["[[TASK-0096-Run-The-Fixes-On-The-Tablet]]"]
tests: ["[[TST-0010-Line-Width-On-Device]]"]
---

# Run the Line width row on the Supernote

## Definition of Done
- [ ] Before the session, [[TST-0010-Line-Width-On-Device]] is set from `draft` to `active`, and its steps match the screen TASK-0079 and [[TASK-0113-Line-Width-Is-A-Drop-Down]] built: the Line width row is a drop-down, with no page of its own.
- [ ] Edwin runs every step of [[TST-0010-Line-Width-On-Device]] on the 1.3.0 build of [[TASK-0096-Run-The-Fixes-On-The-Tablet]], in the same session, and its Evidence holds what he saw, with the build version.
- [ ] Anything that does not hold is fixed in this feature, or filed as an issue when its cause is not known.

- [ ] Plugin lines at 0.1, 0.5 and 2.0 sit beside lines Edwin draws with the Supernote pen at the same sizes, and look the same width. A screenshot over USB is kept as evidence.
- [ ] 0.05, 0.075 and 0.1 are three visibly different widths.
- [ ] The draw time at 2.0 is noted next to the time at 0.05.
- [ ] The Line width drop-down on the guides screen and on the fan screen (TST-0010 step 1 and step 8): where the list opens (below or above the box), that all fourteen sizes can be reached, and that a tap outside the list closes it with no change. A screenshot over USB of the open list on each screen is kept as evidence. This is the first look at the shared drop-down on a Supernote for where its list opens (REF-0008 in `../supernote-plugins-common/docs/reference/REF-0008-Screens-Shared-By-The-Plugins.md`, "The drop-down"); what Edwin sees goes there too, as a fact for the other plugins.

## Steps
- [ ] Hand Edwin the build version and the TST-0010 steps.
- [ ] Record his results in TST-0010.

## Notes
None yet.
