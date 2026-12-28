---
type: "[[plan]]"
title: "Undo takes a whole drawing away at once: plan"
status: done
owner: user:edwin
created: 2026-12-18
updated: 2026-12-28
source: ["Edwin, 2026-12-18: \"Can we include the open issues (I think ISS 0003 and 0001 are fixed?) and FEAT-0008 and FEAT-0015 into this release? I think we should have enough information now for ISS-0005 and ISS-0006 has also been implemented now?\"", "Edwin, 2026-12-18, cockpit card 54e942c19747: \"Build, check early ... I thought this did pass, can you check the common supernote plugin project?\" and \"One sitting only: Everything is tried at the end in TASK-0096\""]
implements: ["[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]"]
related: ["[[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]", "[[FEAT-0012-Guide-Lines-Carry-A-Tag]]", "[[FEAT-0010-Line-Width]]", "[[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]]"]
---

# Undo takes a whole drawing away at once: plan

## Delivery sequence
1. [[TASK-0107-Guides-Go-On-The-Page-As-One-Sticker]]: the sticker route in `drawSegments` (`src/supernote.ts`) for both draw buttons, the new progress steps in `src/plan.ts`, the tests and the README.
2. [[TASK-0108-Replace-Takes-Old-Guides-Away-With-The-Lasso]]: Replace and the fan screen's Replace take tagged old guides away with the lasso.
3. [[TASK-0144-Undo-Of-A-Drawing-Is-Told-And-Tested-In-Full]] (2026-12-28): what the independent review found, in the help page, the tests and a log line.
4. [[TASK-0154-Undo-Works-After-Replacing-Guides-At-The-Page-Edge]] (2026-12-28): the lasso around old guides stays inside the page on all four sides.

[[TASK-0110-Run-Undo-Of-A-Drawing-On-Device]], a walk through every step of [[TST-0017-Undo-A-Drawing-On-Device]], is cancelled: Edwin asked for the minimum of testing on 2026-12-24. Its note says which device questions have an answer.

[[TASK-0139-The-Help-Says-How-Many-Undo-Taps-A-Drawing-Takes]] (2026-12-24) puts the undo taps in the README and the help page.

[[TASK-0114-A-Draw-Waits-For-The-Page-After-It-Opens-The-Guides-Layer]] (2026-12-20) repairs the sticker route of TASK-0107: a draw from another layer than the guides' layer put nothing on the page in 1.2.22.

[[TASK-0117-A-Dropped-Sticker-Draws-Through-The-Notes-File]] (2026-12-20) follows TASK-0114: a sticker the Supernote drops twice is drawn through the note's file, and the two rare draw errors are reworded as device failures. Edwin chose this (option B) on cockpit card 566c0ca88434.

[[TASK-0109-Try-Undo-Of-A-Drawing-On-The-Tablet-Early]] is cancelled. Edwin chose one tablet sitting only on 2026-12-18 ("Everything is tried at the end in TASK-0096"), and its checks moved into TASK-0110.

## Dependencies
- **Hard:** each step after the one before it.
- **Hard, across features in 2.0.0:** step 1 after [[TASK-0073-Guide-Lines-Carry-A-Tag]] (FEAT-0012, the tag the lasso check reads), [[TASK-0079-Line-Width-Lists-Every-Pen-Size]] (FEAT-0010, the width, same function), [[TASK-0095-New-Layer-Only-When-The-Page-Has-Room]] (FEAT-0013, the fan on a user's layer) and [[TASK-0104-A-Recognition-Note-Draws-Guides-As-A-PDF-Does]] (FEAT-0008, the PDF branch of the same function). The whole 2.0.0 order is in the plan of [[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]].
- **Evidence outside this repo:** the sticker route passed on the tablet in supernote-event-probe TST-0007 and TST-0008, in `../supernote-plugins-common/docs/reference/REF-0004-Notes-Lasso-And-SDK-Behaviour.md`, "Undo". supernote-composition-guides' undo check (its TST-0004) is still a draft and is not a gate.
- **Gate, answered on 2026-12-27:** undo took all the guides of a composition draw away at once on the tablet, and redo brought them back. With another layer open it was the second tap. Whether the user's own stroke from before the draw can be undone was seen only in supernote-event-probe TST-0007.

## Open questions
- [[FEAT-0015-Undo-A-Drawing-With-One-Tap]] open question 1 is answered: build it. Question 4 has a recommendation that is built unless Edwin says otherwise. Questions 2 and 3 stay open and do not block the work.
