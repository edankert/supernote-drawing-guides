---
type: "[[plan]]"
title: "Guides in real-time recognition notes: plan"
status: done
owner: user:edwin
created: 2026-12-18
updated: 2026-12-28
source: ["Chat, 2026-12-18, on the open issues and features for this release", "Cockpit card 54e942c19747, 2026-12-18"]
implements: ["[[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]]"]
related: ["[[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]", "[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]"]
---

# Guides in real-time recognition notes: plan

## Delivery sequence
1. [[TASK-0104-A-Recognition-Note-Draws-Guides-As-A-PDF-Does]]: `layersVerdict` in `src/plan.ts`, the two screens in `App.tsx`, the PDF branch of `drawSegments` in `src/supernote.ts`, the computer tests and the README.
2. [[TASK-0106-Run-Guides-In-A-Recognition-Note-On-Device]]: [[TST-0016-Guides-In-A-Recognition-Note-On-Device]] in the one 2.0.0 tablet session.
3. [[TASK-0146-Tests-For-The-Fan-The-Frame-And-The-Template-In-A-Recognition-Note]] (2026-12-28): the tests the independent review missed.

[[TASK-0105-Try-Guides-In-A-Recognition-Note-On-The-Tablet-Early]] is cancelled. Decided 2026-12-18: there is one tablet sitting, at the end, in TASK-0096. So its checks moved into TASK-0106.

## Dependencies
- **Hard:** TASK-0106 after TASK-0104.
- **Hard, across features in 2.0.0:** TASK-0104 after [[TASK-0095-New-Layer-Only-When-The-Page-Has-Room]], because both change which rows the screens show and when Draw is enabled. [[TASK-0107-Guides-Go-On-The-Page-As-One-Sticker]] (FEAT-0015) after TASK-0104, because both change `drawSegments`. The whole 2.0.0 order is in the plan of [[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]].
- **Gate, passed on 2026-12-28:** the tablet took the guides, and the recognised text stayed readable.

## Open questions
- [[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]] open questions 2 and 3 have recommendations that are built unless it is decided otherwise. Open question 4, undo, is answered: a cleared undo is accepted for 2.0.0, and the screen says so (TASK-0104).
