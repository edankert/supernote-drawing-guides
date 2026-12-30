---
type: "[[task]]"
id: TASK-0183
title: "The InkHub listing gets a picture and a text for ovals and landscape notes"
status: done
phase:
owner: unassigned
created: 2026-12-30
updated: 2026-12-30
source: ["Edwin, 2026-12-30: \"prepare 2.1.0\""]
parent: ""
origin: "[[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[REL-0005-v2.1.0]]", "[[TASK-0158-New-Pictures-For-The-InkHub-Listing]]"]
tests: []
---

# The InkHub listing gets a picture and a text for ovals and landscape notes

Someone who opens Drawing Guides in InkHub, the plugin directory on the Supernote, sees that 2.1.0 also draws circles in perspective. The six pictures of 2.0.0 stay as they are and one is added, so the listing keeps its look.

## Definition of Done
- [x] `docs/images/inkhub/7-ovals.png` has the size and look of the other six, and shows both ways to get an oval. (1100 x 1100)
- [x] The ovals and guides in it come from the plugin's own code, and the words on buttons are the words on the tablet. (the maker loads `src/ovals.ts`, `src/roughOval.ts` and `src/guides.ts`)
- [x] The picture and the text have no "I", no "you" and nothing private.
- [x] The new listing text is in [[REL-0005-v2.1.0]].
- [x] Edwin has seen the picture and the text. (2026-12-30: "picture and text are fine")

## Notes
- The upload to InkHub is Edwin's step.
