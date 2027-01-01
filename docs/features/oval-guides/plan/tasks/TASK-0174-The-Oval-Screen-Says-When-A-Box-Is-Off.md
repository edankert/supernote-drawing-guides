---
type: "[[task]]"
id: TASK-0174
title: "The oval screen says when a drawn box is not in correct perspective"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2026-12-30"
source: ["Chat, 2026-12-30, on when the message shows"]
parent: "[[FEAT-0024-Circles-In-Perspective-As-Oval-Guides]]"
effort: "S"
due: ""
depends: ["[[TASK-0171-Ovals-Get-A-Lasso-Button-Of-Their-Own]]"]
blocks: []
related: ["[[TASK-0172-The-Ovals-In-A-Box-Share-One-Middle]]", "[[TASK-0173-The-Help-Says-How-Ovals-In-A-Box-Meet]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]", "[[TST-0024-Oval-Guides-On-Device]]"]
---

# The oval screen says when a drawn box is not in correct perspective

The message band of the oval screen warns that the ovals can look a little strange, before the user taps "Draw". It does so only when the lasso holds two or more sides that share an edge and those sides do not fit together. In every other case the band stays as it was.

> [!note] Required — 2026-12-30
> The text shows only when it applies: two sides of a box are in the selection, and the box is not drawn quite right.

## Design
- **When a box is off.** Two sides that share an edge each have an oval that touches it at one point. In correct perspective that is the same point. The box counts as off when the two points lie further apart than 5% of the length of the shared edge, and at least 10 pixels. One such edge is enough, also in a box with three visible sides.
- On the owner's page the points were 60 pixels apart on an edge of 464 pixels, which is 13%. An edge drawn 4 pixels off in a box of that size gives under 2%, so small slips of the pen do not bring up the message. A narrow side is the exception (see Outcome).
- **The message:** "Your lines are not in correct perspective, so the ovals can look a little strange." followed by "Draw adds 2 ovals." with the right number. It says "your lines" and not "box", because two tiles side by side share an edge too.
- "Draw" stays on, and the ovals do not change.
- **The remark leaves the help page.** The topic "An oval in a drawn square" gets back the steps it had in build 2.0.1. The README says when the message shows.

## Acceptance
- [x] The box measured on the owner's page brings up the message. Evidence: `__tests__/ovalsApart.test.ts` and `device-checks/ovals.test.tsx`.
- [x] An exact box, a single tile, two separate tiles and a rough oval do not. Corners up to 4 pixels off do not either, unless a side is narrow (see Outcome). Evidence: `__tests__/ovalsApart.test.ts` and `device-checks/ovals.test.tsx`.
- [x] A box with three visible sides brings it up when one shared edge is off. Evidence: `ovalsApart.test.ts`.
- [x] The message fits in the two-line band in windows of 1024 × 1365, 994 × 1325 and 749 × 998. Evidence: `device-checks/ovals.test.tsx` in the three windows. Tests only.
- [x] The help has its steps of build 2.0.1 again, and the README tells when the message shows. Evidence: `src/helpTopics.ts` and its test are as in the last commit; the README paragraph was rewritten.
- [x] All tests pass and `tsc` has no errors. Evidence: `npm test`: 59 suites, 2025 of 2025; `tsc` clean.
- [x] The owner sees the message for a box that is off, on the tablet. The five checks passed, 2026-12-30 with build 2.0.5. That covers this message, but it was not named on its own. The log shows two ovals drawn from one box, and does not show messages.

## Outcome
The band warns when two ovals are clearly apart on a shared edge; the ovals are unchanged. It is in build 2.0.5, tried by the owner on 2026-12-30.

An exact box, a single tile, two separate tiles and a rough oval bring up no message, but slips of 4 pixels can when a side is narrow (seen at a sharp angle). In 3000 random boxes with three sides, each corner moved 4 pixels in a random direction, 45 brought it up: gaps of 15 to 30 pixels, 5.1% to 7.6% of edges 278 to 410 pixels long, each with a side only 54 to 77 pixels wide. With two sides it was 1 in 3000. The limits stay as they are (main session, 2026-12-30): in those boxes the ovals really are that far apart, so the message is true.

## Handoff (2026-12-30)
- Done: committed in cab46b9 with build 2.0.5 and tried by the owner. Nothing is left in this task.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:edwin)
> Is the new message on the oval screen built as 2.0.2 and copied to the tablet?
> Decided: yes, build 2.0.2 and copy it over USB. The owner installs it and looks at the message with the box on the test page. The commit comes after that look.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:edwin)
> Guides on a landscape note land 320 pixels too far to the right. Is this repaired now for perspective, composition and ovals?
> Decided: yes, it is repaired now, and build 2.0.2 goes on the tablet for a try. That build also has the new message about a box out of perspective, so both are looked at together. No commit yet.
