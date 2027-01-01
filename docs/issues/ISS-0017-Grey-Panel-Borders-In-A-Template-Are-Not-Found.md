---
type: "[[issue]]"
id: ISS-0017
title: "Panels with grey borders in a template are not found"
status: open
phase:
owner: unassigned
created: 2026-12-31
updated: "2027-01-01"
source: ["The session of supernote-comic-panels, 2026-12-31, passing on a request of Edwin's: Drawing Guides recognises the pen's two greys as panel borders in a template, in its next version."]
reported_by: "agent"
question: ""
severity: medium
component: "android/app/src/main/java/com/perspectiveguides/InkCells.kt, src/pixels.ts"
parent: ""
related: ["[[FEAT-0016-Panel-Found-In-About-A-Second]]", "[[ISS-0014-A-Recognition-Note-Ignores-The-Panels-Of-Its-Template]]"]
tests: []
---

# Panels with grey borders in a template are not found

## Problem
Comic Panels 1.0.4 can paint panels into the template of a page in the pen's dark grey (157) and light grey (201). Drawing Guides 2.1.0 does not see those borders, so guides run through them and the panels cannot be picked. The same greys are found when they are pen lines on a layer (said by the Comic Panels session).

## Cause
The plugin reads the template as a picture and counts a pixel as a line only when it is darker than grey 128. Both greys are lighter than that. The rule stands in three places: `isInk` in `InkCells.kt`, and `isInkPixel` and the loop that reads the picture in `src/pixels.ts`.

## Expected
- A pixel that is fully opaque and exactly 157, or exactly 201, on all three channels counts as a line too. Comic Panels does the same (its TASK-0201, commit 2255c1c).
- The Kotlin reader and the JavaScript reader give the same answer.
- Thin grey ruling is still no border: a line must be 4 pixels thick and 48 pixels long, as now.

## Proven on the Manta
The Supernote gives the two greys back unchanged when a plugin asks for the picture of the template (`generateNoteTemplatePng`). Edwin tried grey borders in a template with Comic Panels 1.0.4 on 2026-12-31, and the panels were found again by this same rule (said by the Comic Panels session). Drawing Guides itself has not been tried with it.

## Side effect
A template of another maker with a thick line or a surface of exactly one of these greys then counts as a border too.

## What helps until then
Black borders in the template, or borders as lines on a layer.

## Next Actions
- [x] Wait for the result from Comic Panels. (2026-12-31: the greys come back unchanged.)
- [ ] Change the rule in both readers, under a task of its own. `src/pixels.ts` is shared between the plugins and changes here first, so tell the Comic Panels session when it is done.
- [ ] Test black, dark grey and light grey borders, also mixed in one panel, straight and slanted.
- [ ] Later, and not part of this: Comic Panels plans borders, gaps and paper in any of the 16 greys a Manta shows (its FEAT-0018). The plugin then has to tell which grey is the paper. The greys are in `../supernote-plugins-common/docs/reference/REF-0011*`, "Which greys a template can show".

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2027-01-01 (user:edwin)
> Make a version 2.1.1 with the repairs from the review and the grey borders?
> → Accept — option 3: Nothing for now
