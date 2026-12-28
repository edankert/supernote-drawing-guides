---
type: "[[change]]"
id: CHG-20261223-Guides-Land-On-A-Layer-Made-In-The-Same-Draw
title: "Guides land on the layer that the same draw made, not on Main Layer"
status: merged
owner: user:edwin
created: 2026-12-23
updated: 2026-12-23
source: ["Edwin, 2026-12-23: \"The guides were added to the main layer, not the guides layer!\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0138-Guides-Land-On-A-Layer-Made-In-The-Same-Draw]]", "[[TST-0019-Composition-Guides-On-Device]]"]
---

# Guides land on the layer that the same draw made, not on Main Layer

## Summary
A draw on a page without the layer "Guides" makes that layer and puts the guides on it. In build 1.2.38 the layer was made, but the composition guides went onto Main Layer, among the user's ink. The plugin opened the new layer while the note app was still loading the page, and the note app then wrote its old list of layers back. Both halves now wait one second after they make a layer, and check that it is open before they draw. When it is not open, the guides go in through the note's file, on the right layer, and the screen says that undo does not work. No released version has this fault: it came with drawing by sticker, which is new in 2.0.0. Build 1.2.39 had the first fix. The way that 2.0.0 uses is in 1.2.42 and was seen to work on the tablet on 2026-12-27 (last section).

## Impact
- [[SUR-0003-Composition-Guides-Screen]]: The first draw on a page puts the guides on the new layer "Guides", and takes about one second longer.
- [[SUR-0001-Guides-Screen]]: The first draw on a page takes about one second longer, for the same reason.

## Evidence
- `npm test` on 2026-12-23: 45 suites and 1590 tests pass. `npx tsc --noEmit` is clean, and eslint gives no errors. The new test of each half failed on the code before the fix, with the guides on Main Layer.
- Build 1.2.39 (versionCode 115), md5 `0350bf20e169d5513e4c9426d6d39f75`, the same on the tablet in `MyStyle`.
- Seen on the tablet on 2026-12-27 with 1.2.42, for both halves.

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: new
- issues: not-applicable
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Update, 2026-12-27 (1.2.42)
A draw that makes the layer "Guides" now asks the Supernote to open it while making it, instead of with a second call. Both halves were seen to work on an A5 X2: 57 perspective guides and 12 composition lines landed on the new layer, and your own layer was the open one afterwards. When a check of the layers fails on a page that already has "Guides", the draw and Clear now open your own layer again ([[TASK-0138-Guides-Land-On-A-Layer-Made-In-The-Same-Draw]]).
