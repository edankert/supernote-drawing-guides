---
type: "[[task]]"
id: TASK-0158
title: "The InkHub listing gets a new set of pictures that shows both kinds of guides"
status: done
phase: "[[PHASE-999-Parking-Lot]]"
owner: unassigned
created: 2026-12-28
updated: "2026-12-28"
source: ["Edwin, 2026-12-28: \"2.0.0 is installed on the tablet, continue with the release and I think we need a new set of inkhub images to present the new functionality.\""]
parent: ""
origin: "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[REL-0004-v2.0.0]]", "[[TASK-0036-Publish-On-GitHub]]"]
tests: []
---

# The InkHub listing gets a new set of pictures that shows both kinds of guides

Someone who opens Drawing Guides in InkHub sees at once what 2.0.0 can do: perspective guides, composition guides, and how to get them on a page. The listing had six pictures for 1.0.0 ([[TASK-0036-Publish-On-GitHub]]), and all of them show perspective guides only.

## The set
One picture says one thing, with a short title in it, and all have the same size and look. The guides in them are worked out by the plugin's own code, so they are what the plugin draws.

1. **Title:** the name, and both kinds of guides.
2. **Perspective in three steps:** draw a cross, lasso it and tap "Perspective", tap "Draw".
3. **Kinds of perspective guides:** one, two and three vanishing points, fish-eye, four-point, floor grid.
4. **Composition in three steps:** tap "Composition", pick panels and guides, tap "Draw".
5. **The eight composition guides,** with their names.
6. **Both on one comic page.**

## Definition of Done
- [x] Six pictures of one size are in `docs/images/inkhub/`, numbered in the order of the listing. (`docs/images/inkhub/`, six PNG files of 1100 x 1100)
- [x] Every guide in them comes from the plugin's own code, and every word on a button is the word on the tablet. (the maker loads `src/guides.ts` and `src/composition/guides.ts`; the button names are those of `src/buttons.ts` and the screens)
- [x] The texts say no "I", no "you", and no "shape tool"; straight lines are just "straight lines". (read through on 2026-12-28)
- [x] The pictures show nothing private. (everything in them is drawn for the listing; no screenshot is used)
- [x] They are on the tablet in a folder of their own, so that Edwin can pick them in InkHub's form. (`Document/DrawingGuides-InkHub`, checked by md5)
- [x] Edwin has seen them. (2026-12-28, cockpit card 874a21855c92: "Yes, commit and push them (Recommended)")

## Notes
- The upload to InkHub is Edwin's step ([[REL-0004-v2.0.0]]). The release on GitHub does not wait for the pictures.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-28 (user:edwin)
> Are the six new InkHub pictures good? They are on the tablet in Document/DrawingGuides-InkHub, and on the Mac in docs/images/inkhub.
> → Accept — option 1: Yes, commit and push them (Recommended): I commit the six pictures on main and push them, so they are in the public repo. You upload them to InkHub yourself, with 2.0.0.
