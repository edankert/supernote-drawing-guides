---
type: "[[test]]"
id: TST-0025
title: "Guides are full size and in place on a landscape note, and with the tablet turned"
status: active
owner: user:edwin
created: 2026-12-30
updated: 2026-12-30
source: ["Edwin, 2026-12-30: \"We need to support both orientations.\"", "Edwin, 2026-12-30: \"prepare 2.1.0\""]
scope: feature
level: acceptance
entrypoint: "Perspective, Composition and Oval buttons"
command: ""
last_verified: 2026-12-30
covers: ["[[FEAT-0025-Guides-For-A-Page-Held-Sideways]]"]
issues: []
tasks: ["[[TASK-0180-Guides-Are-Full-Size-However-The-Tablet-Is-Held]]", "[[TASK-0182-The-Supernote-Says-How-Large-The-Guides-Are]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[TST-0024-Oval-Guides-On-Device]]", "[[TST-0019-Composition-Guides-On-Device]]"]
area: "Guides screen"
after: ["[[TST-0024-Oval-Guides-On-Device]]"]
---

# Guides are full size and in place on a landscape note, and with the tablet turned

## Purpose
Shows on the tablet that guides fill the page and land where they belong, in the two cases that went wrong before 2.1.0: a landscape note, and a tablet held the other way from the note. A computer test cannot show this, because the Supernote itself changes the size of what the plugin puts on the page.

## Setup
Make one landscape note and one portrait note, each with an empty page. The Supernote remembers how a note was made, so hold the tablet as each step says and leave the notes as they are.

## Steps
1. Open the landscape note and hold the tablet upright.
2. Draw a square with four straight lines at the right end of the page. Lasso it, tap "Oval", then "Draw".
3. Tap "Composition" in the toolbar, tick a guide, and tap "Draw".
4. Open the portrait note and hold the tablet sideways.
5. Tap "Perspective" in the toolbar, then "Draw Fan".
6. Tap undo until the fan is gone.

## Expect
- Step 2: The oval touches all four sides of the square.
- Step 3: The composition guide reaches all four edges of the page.
- Step 5: The fan fills the whole page, also the part you scroll to.
- Step 6: The whole fan goes away at once.

## Not this check
- Whether each page of the plugin can be used with the tablet sideways: computer tests cover six window sizes, and Edwin tried it on 2026-12-30 with build 2.0.5.
- Ovals in themselves: [[TST-0024-Oval-Guides-On-Device]].
