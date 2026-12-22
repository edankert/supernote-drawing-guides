---
type: "[[plan]]"
title: "\"More below\" bar plan"
status: active
owner: user:edwin
created: 2026-12-19
updated: 2026-12-22
source: ["Edwin, 2026-12-19: \"Read /Users/Edwin/Dev/repos/supernote-plugins-common/docs/reference/REF-0009-Screen-Sizes-And-The-Supernote-Models.md (\"More below\") and REF-0008-Screens-Shared-By-The-Plugins.md (\"The drop-down\") in the same folder. Build the \"More below\" bar from the rule, then copy src/DropDown.tsx and its test from supernote-composition-guides and use it for Line width instead of its page.\""]
implements: ["[[FEAT-0017-More-Below-Bar-Leaves-Rows-Readable]]"]
related: ["[[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]"]
---

# "More below" bar plan

## Delivery sequence
1. `ListWindow` and `showsMoreBelow` follow REF-0009, with the copied list test ([[TASK-0112-More-Below-Bar-Follows-The-Shared-Rule]]). Build with `npm run build:plugin`.
2. Edwin looks at the bar on the tablet in the one 2.0.0 session, [[TASK-0096-Run-The-Fixes-On-The-Tablet]], at [[TST-0005-Redesigned-Guides-Screen-On-Device]] step 2.

This is step 15 of the 2.0.0 build order in the plan of [[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]].

## Dependencies
- **Hard:** none. The code it changes is built and committed.
- **Soft:** before [[TASK-0113-Line-Width-Is-A-Drop-Down]], because both change `App.tsx` and the screen tests. Edwin asked for this one first.

## Open questions
- None that blocks the work. Where `ListWindow` lives so that the copied test can render it is the implementer's call (TASK-0112, Notes).
