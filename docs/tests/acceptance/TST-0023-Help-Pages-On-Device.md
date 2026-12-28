---
type: "[[test]]"
id: TST-0023
title: "The question mark under \"Draw\" opens a help page that a person can follow on a Supernote"
status: active
owner: user:edwin
created: 2026-12-23
updated: 2026-12-23
source: ["Edwin, 2026-12-23, cockpit card aff6f16b367d"]
scope: feature
level: acceptance
entrypoint: "The ? at the right of the message band, on the screens behind Perspective guides, Perspective and Composition guides"
command: ""
last_verified: ""
covers: ["[[FEAT-0022-A-Help-Page-Behind-A-Question-Mark]]"]
issues: []
tasks: ["[[TASK-0135-The-Question-Mark-And-The-Two-Help-Pages]]", "[[TASK-0136-The-Help-Pages-Run-On-The-Tablet]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[TST-0022-Supernotes-Look-On-Device]]"]
area: "Guides screen"
after: ["[[TST-0018-Drawing-Guides-On-Device]]"]
---

# The question mark under "Draw" opens a help page that a person can follow on a Supernote

## Purpose
Shows on the tablet that the "?" is easy to hit without starting a draw, and that the help can be read and followed. A computer test cannot judge either.

## Setup
The build of [[TASK-0136-The-Help-Pages-Run-On-The-Tablet]] is installed. Page 1 of the copied note of [[TST-0018-Drawing-Guides-On-Device]] is open. A USB cable connects the tablet to the computer, so the agent can take pictures of the screens.

## Steps
1. Tap "Perspective" in the toolbar, set "Number of lines" to 48, and tap the "?" under "Draw Fan".
2. Read the whole page, down to its end.
3. Tap ‹, look at "Number of lines", and tap "Cancel".
4. Tap "Composition guides", tap a panel, and tap the "?" under "Draw".
5. Read the whole page, tap ‹, and tap "Cancel".

## Expect
- Step 1: The page "Perspective Help" opens. Nothing is drawn.
- Step 2: The pictures are sharp and fit the text beside them. Every step is clear.
- Step 3: "Number of lines" is still 48. "Cancel" closes the screen, and nothing is drawn.
- Step 4: The page "Composition Help" opens.
- Step 5: Every step is clear. After ‹ the panel is still grey.

## Judging the steps
- **Steps 2 and 5, unclear text.** A sentence that is wrong fails the step. A sentence that could be better is a note, not a failure; write down which one.

## Covered by computer tests
- The place of the "?", that it is gone while the progress squares show, and that ‹ keeps every choice.
- The marks in the pictures: the plugin's own reader finds in them what the text says.
