---
type: "[[plan]]"
title: "Supernote's look: plan"
status: done
owner: user:edwin
created: 2026-12-23
updated: 2026-12-23
source: ["Edwin, 2026-12-23, cockpit card 459911c9d164: \"As Supernote does (Recommended)\" and \"All of them before we release them.\""]
implements: ["[[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]"]
related: ["[[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]", "[[TASK-0128-Run-Pen-Stroke-Guides-On-The-Tablet]]", "[[TASK-0130-The-GitHub-Repo-Is-Called-Supernote-Drawing-Guides]]"]
---

# Supernote's look: plan

One code task and one tablet task. The design is in [[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]].

1. [[TASK-0131-The-Screens-Take-Over-Supernotes-Look]]: the shared file `src/Look.tsx` and all screens of both halves, with their tests. It is one task, because both halves use the same shared files.
2. [[TASK-0132-The-New-Look-Runs-On-The-Tablet]]: the build, the release-test page with the new words, the copy to the tablet, and what Edwin finds.
3. [[TASK-0155-The-Band-Can-Show-A-Warning]] and [[TASK-0156-The-Screens-Warn-Before-A-Draw]] (2026-12-28): the message band can show a warning, and the screens warn before a draw that undo cannot take back.

In the build order of 2.0.0 ([[docs/features/fixes-from-the-1-2-0-release-test/plan/PLAN|the plan of FEAT-0013]]) this comes after the pen strokes (FEAT-0020) and before step 21, the one tablet session. The session waits for the new build, so Edwin tests the screens that ship.
