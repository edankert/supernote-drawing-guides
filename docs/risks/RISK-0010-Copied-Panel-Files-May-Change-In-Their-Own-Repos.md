---
type: "[[risk]]"
id: RISK-0010
title: "The copied panel files may change in their own repos, which have no commits yet"
status: open
owner: user:edwin
created: 2026-12-18
updated: 2026-12-22
source: ["Edwin, 2026-12-18, cockpit card d3f206582ddb: \"Wait in 1.3.0: Keep it in 1.3.0 and wait until the shared picker files are finished, then build on them\"; condition met 2026-12-18"]
likelihood: high
impact: medium
mitigation: ["[[TASK-0074-Panel-Edge-Choices-Become-A-Set]]", "[[TASK-0077-Run-Panel-Edges-From-Several-Layers-On-Device]]", "[[TASK-0113-Line-Width-Is-A-Drop-Down]]"]
related: ["[[FEAT-0009-Panel-Edges-From-Several-Layers]]", "[[FEAT-0010-Line-Width]]", "[[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]]"]
---

# The copied panel files may change in their own repos, which have no commits yet

## Description
FEAT-0009 copies `src/panels.ts` and `src/pixels.ts` from supernote-composition-guides, whose copies in supernote-comic-panels are byte-identical (checked 2026-12-18). Both repos have no commits yet, and other sessions are still working in them (Composition Guides TASK-0010 and TASK-0017, Comic Panels TASK-0006 to TASK-0008, all `doing`). So:
- **The files can change after the copy.** There is no commit to name as the version that was copied; only the file's hash and the date say which version this plugin has.
- **The files can be lost.** An uncommitted file can be overwritten or deleted, and then nothing records what this plugin copied except this plugin's own copy.
- **The two repos can drift apart.** If one session changes its copy and the other does not, "the shared file" has two versions.
- **The code has not run on a Supernote.** Both repos' device checks (their TST-0003) are drafts, so this plugin's 2.0.0 tablet session is the first device run of the row-at-a-time flood fill and of the bounded island fill. A fault there affects all three plugins.
- **The rules are in an uncommitted note.** REF-0012 in supernote-plugins-common is not committed either.
- **From 2026-12-22 one of the two other repos stops.** The composition guides move into this repo ([[TASK-0120-Composition-Guides-Move-Into-This-Plugin]]), so `supernote-composition-guides` gets no new work, and only `supernote-comic-panels` still holds its own copy. `src/PanelPicker.tsx` and `src/geometry.ts` join the list of shared files.
- **A third copied file.** From [[TASK-0113-Line-Width-Is-A-Drop-Down]] (planned 2026-12-19), `src/DropDown.tsx` is copied the same way from supernote-composition-guides, where it is also uncommitted; Comic Panels has an identical copy. Everything above applies to it, except that it draws the Line width list rather than finding a panel. Its rules are in REF-0008 of supernote-plugins-common, "The drop-down".

## Mitigation
- TASK-0074 adds a test that fails in CI when a copy here is edited (TASK-0113 adds `DropDown.tsx` to it) (its hash is written in the test) and fails on this computer when a copy differs from either sibling repo.
- A difference that this plugin needs is listed by name in that test, with its reason, and in FEAT-0009's "Shared picking code". None is planned.
- A fault found in the shared code is reported to Edwin as a follow-up for the other two plugins; this repo never edits them.
- TASK-0077 runs the shared-files test on the day of the tablet build, and records the times of the flood fill and the island fill for the other plugins.

## Triggers
- The shared-files test fails because a sibling repo's file changed.
- The two sibling repos' files stop being byte-identical.
- The panel or the guides differ on the tablet from what the computer tests show.
