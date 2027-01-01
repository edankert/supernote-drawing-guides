---
type: "[[issue]]"
id: ISS-0012
title: "Two files hold the calls to the Supernote, so a fix in one can be forgotten in the other"
status: open
phase:
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
source: ["The design of the merge, 2026-12-22 (main session, not the owner)"]
reported_by: "agent"
question: ""
severity: low
component: "src/supernote.ts, src/composition/supernote.ts"
parent: ""
related: ["[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]", "[[TASK-0120-Composition-Guides-Move-Into-This-Plugin]]"]
tests: []
---

# Two files hold the calls to the Supernote, so a fix in one can be forgotten in the other

A user notices nothing today. After [[TASK-0120-Composition-Guides-Move-Into-This-Plugin]] the plugin has two files that talk to the Supernote: `src/supernote.ts` for the perspective guides and `src/composition/supernote.ts` for the composition guides. When the tablet shows a new fault in drawing, layers or undo, the fix has to be made twice.

## Problem
Both files ask for the same permissions, read the page and its layers, read the template, put the lines on the page as one sticker, wait for the note to load, and take old guides away with the lasso. The two were written side by side from the same findings, but the code is not the same.

## Repro
Compare the draw functions of both files.

## Expected
One file holds each call to the Supernote, and both halves use it.

## Actual
Two files do, from the day TASK-0120 is done.

## Evidence
`src/supernote.ts` here, and `src/supernote.ts` in `supernote-composition-guides` (1061 lines).

Found on 2026-12-22: the two have already drifted apart. When the Supernote accepts a sticker but never places it, `placeSticker` in `src/supernote.ts` answers `dropped` and the draw goes through the note's file ([[TASK-0117-A-Dropped-Sticker-Draws-Through-The-Notes-File]]). The one in `src/composition/supernote.ts` answers `lost`, and the draw stops with an error. [[TASK-0124-A-Dropped-Composition-Sticker-Draws-Through-The-Notes-File]] made the same fix a second time, which is the cost this issue describes.

## Next Actions
- [ ] After 2.0.0 has run on the tablet, compare the two and move the parts that do the same into one file, one part at a time. This is left out of [[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]] on purpose: it is a clean-up with its own risk, and would change drawing code just before a release.
