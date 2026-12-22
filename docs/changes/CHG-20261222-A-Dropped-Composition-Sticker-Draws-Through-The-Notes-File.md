---
type: "[[change]]"
id: CHG-20261222-A-Dropped-Composition-Sticker-Draws-Through-The-Notes-File
title: "Composition guides reach the page also when the Supernote drops their sticker"
status: merged
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
source: ["Edwin, 2026-12-22, cockpit card 79a469906790: \"Accept — option 1: Yes, fix it first (Recommended)\""]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0124-A-Dropped-Composition-Sticker-Draws-Through-The-Notes-File]]", "[[TASK-0117-A-Dropped-Sticker-Draws-Through-The-Notes-File]]", "[[CHG-20261222-Composition-Guides-Join-The-Plugin-Now-Called-Drawing-Guides]]"]
---

# Composition guides reach the page also when the Supernote drops their sticker

## Summary
A composition draw now always leaves its guides on the page when the Supernote accepts the sticker (the file that puts all lines on the page as one undo step) and then never places it. Before, the plugin closed without a word and the page had no new guides; with Replace the old ones were gone too. Undo does not work for such a draw. Build 1.2.27 has this and replaces 1.2.26.

## Impact
- No screen changed. The plugin still closes after every composition draw.
- The device log says `undo dropped` in the draw's outcome line, and names the dropped sticker as the reason.

## Evidence
- 2026-12-22: `npx jest --testPathIgnorePatterns /node_modules/ /tools/ .claude/worktrees` passed 1396 of 1396 tests in 39 suites. `npx tsc --noEmit` and eslint on `src/composition` and its tests were clean.
- Built as 1.2.27 (versionCode 103) and copied to the tablet's `MyStyle` folder; md5 `b4e6e2de5dd92ecb5f625ecaebea045b` on both sides. Not installed or tried yet.
- Nobody can make the Supernote drop a sticker on purpose, so the computer tests are the evidence for the draw itself.

## Documentation Coverage (All Types Considered)
- features: updated
- requirements: not-applicable
- tasks: new
- issues: updated (ISS-0012 names this difference between the two files)
- tests: updated
- workflows: not-applicable
- decisions: not-applicable
- risks: not-applicable
- changes: new
- snapshot: updated

## Follow-ups
- None.
