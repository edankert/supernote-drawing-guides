---
type: "[[test]]"
id: TST-0021
title: "Guides drawn as pen strokes on a Supernote: faster, the same look, and still undone, replaced and cleared"
status: active
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
source: ["Edwin, 2026-12-22: \"Implement FEAT-0020 fully'\""]
scope: feature
level: acceptance
entrypoint: "The lasso button Perspective guides and the toolbar button Composition guides"
command: ""
last_verified: ""
covers: ["[[FEAT-0020-Guides-Drawn-As-Pen-Strokes]]"]
issues: []
tasks: ["[[TASK-0125-Perspective-Guides-Are-Drawn-As-Pen-Strokes]]", "[[TASK-0126-Composition-Guides-Are-Drawn-As-Pen-Strokes]]", "[[TASK-0127-Curved-Guides-Get-Enough-Points]]", "[[TASK-0128-Run-Pen-Stroke-Guides-On-The-Tablet]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[RISK-0002-Line-Insert-Speed]]", "[[RISK-0003-New-SDK-Calls]]", "[[RISK-0005-Drawing-On-A-Users-Layer]]", "[[TST-0017-Undo-A-Drawing-On-Device]]", "[[TST-0019-Composition-Guides-On-Device]]", "[[TST-0016-Guides-In-A-Recognition-Note-On-Device]]"]
area: "Note page"
after: ["[[TST-0018-Drawing-Guides-On-Device]]", "[[TST-0017-Undo-A-Drawing-On-Device]]", "[[TST-0019-Composition-Guides-On-Device]]"]
---

# Guides drawn as pen strokes on a Supernote: faster, the same look, and still undone, replaced and cleared

## Purpose
Shows on the tablet that guides drawn as pen strokes come in less than half the time, look right, and can be undone, replaced and cleared like the straight lines before them.

## Setup
The build of [[TASK-0128-Run-Pen-Stroke-Guides-On-The-Tablet]] is installed. A USB cable connects the tablet to the computer, because the agent reads the times from the device log.
- Page B has to be prepared **before** that build is installed. It uses a comic template. In a panel at the edge of the page, draw a cross, and draw guides from it with the Perspective Guides version that is on the tablet. That version must be 1.2.10 or later, because older guides carry no tag and undo cannot bring them back. The version is under Settings, Apps, Plugins.
- Page A uses the blank template and holds two crosses on one level, far apart, both well inside the page.
- Page C uses a comic template and has an empty panel at the edge of the page.
- A PDF has one X on a blank page.

"Line width" is 0.05, "Old guides" is Replace and "Lines" is Straight, unless a step says otherwise.

## Steps
1. On page A, lasso both crosses and tap "Perspective guides". Set "Number of lines" to 24, turn "Floor grid" on, and tap "Draw".
2. Look closely at the thin guides, at the edge of the page and where many of them meet at a cross.
3. Close the note and open it again.
4. Lasso both crosses with the guides under them, tap "Perspective guides", read the number of vanishing points, and tap "Draw".
5. Tap undo until the new guides are gone, then until the old ones are back.
6. Lasso one cross, tap "Perspective guides", choose "Curved" under "Lines", and tap "Draw". Look along the widest and the smallest curves.
7. On page B, lasso the cross in the panel with the old guides, tap "Perspective guides", choose "Straight" and tap "Draw".
8. Tap undo until the new guides are gone, then until the old ones are back.
9. On page C, tap "Composition guides", pick the panel at the edge, tick only Golden spiral, and tap "Draw". Look along the whole spiral.
10. Open "Composition guides" again, pick that panel, tap "Clear" and tap "Draw". Then tap undo until the spiral is back.
11. On page A, open the layer "Guides" and rub out a part of one guide with the eraser. Go back to "Main Layer".
12. Lasso both crosses, tap "Perspective guides", and tap "Draw".
13. In the PDF, lasso the X, tap "Perspective guides", choose "Curved" and tap "Draw".

## Expect
- Step 1: The screen closes by itself with all guides on the page.
- Step 2: The guides are even and thin, without gaps. No blots show where they meet.
- Step 3: The guides are still there and look the same.
- Step 4: The screen says it found 2 vanishing points. The new guides replace the old ones.
- Step 5: The new guides go all at once. Then the old ones come back.
- Step 6: No corner shows in a wide curve, and no small curve looks jagged.
- Step 7: The new guides replace the old ones in that panel.
- Step 8: The new guides go all at once. Then the old ones come back.
- Step 9: The spiral lies in the panel, up to its edges, and is round everywhere.
- Step 10: The spiral goes with the draw and comes back with the undo.
- Step 11: Only the part under the eraser goes.
- Step 12: New guides are drawn. Write down whether a part of the rubbed-out guide stays behind.
- Step 13: The curved guides are on the PDF page and look round.

## More about the expected lines
- **Step 1, the time.** It passes when making and writing the guides takes less than 52 ms a guide. The agent adds the two log lines `PGTIME draw: makeElements N` and `PGTIME draw: convertElement2Sticker N` and divides by N, the number of guides. The old figure is 10.5 s for 101 guides with `insertElements`, or 104 ms a guide ([[RISK-0002-Line-Insert-Speed]]), and 52 ms is half of that. Waits for the note to load come on top and are the same as before. The agent also writes down the whole time from "Draw" until the screen closes.
- **Step 4.** The log line `PGTIME read the points of N guide strokes` says how long reading the old guides back took (open question 3 of [[FEAT-0020-Guides-Drawn-As-Pen-Strokes]]).
- **Steps 5, 8 and 10** show whether the lasso holds guides that end on the edge of the page. A pen stroke is selected only when it lies wholly inside. When the lasso misses one, Replace still works, but undo is greyed out. The log line `PGLOG lasso: holds N, old guides N` shows it.
- **Steps 9 and 10** read `CGTIME` in the log, because the composition half writes that prefix.
- **Step 12** has no right or wrong answer yet (open question 5 of the feature).

## Not this check
- Composition guides drawn as straight lines by 1.2.26 or 1.2.27. Neither build has been installed, so no page has them. The computer tests cover Replace and Clear over them.
- Guides of 1.2.0, which carry no tag: [[TST-0010-Line-Width-On-Device]] step 2.
- Undo and redo of one draw, of wide guides and of the fan: [[TST-0017-Undo-A-Drawing-On-Device]].
- Guides in a recognition note: [[TST-0016-Guides-In-A-Recognition-Note-On-Device]].
