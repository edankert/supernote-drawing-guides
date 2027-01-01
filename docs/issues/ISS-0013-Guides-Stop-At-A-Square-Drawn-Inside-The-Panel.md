---
type: "[[issue]]"
id: ISS-0013
title: "Guides stop at a square drawn inside the panel"
status: declined
phase:
owner: unassigned
created: 2026-12-23
updated: 2026-12-23
source: ["Chat, 2026-12-23, during the tablet session"]
reported_by: "user:edwin"
question: ""
severity: medium
component: "src/pixels.ts (fillInkIslands, cutSegment), src/panels.ts (findPanel, startingSources)"
parent: ""
related: ["[[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]", "[[ISS-0007-Guides-Stop-At-A-Lone-Straight-Line-Inside-The-Panel]]", "[[TASK-0092-A-Line-That-Closes-Nothing-Off-Does-Not-Stop-Guides]]"]
tests: []
---

# Guides stop at a square drawn inside the panel

## Problem
The owner's top panel has a hatched square in it. The perspective guides stop at the square, and behind it and below it lines are missing too.

> Reported 2026-12-23: the square set into the top panel is not a panel, yet the guides end at it. They should not.

## Cause
- "Panel edges" starts with every layer ticked that may hold panel borders: "Background Layer", "Panels" and "Main Layer" (`startingSources`). The log of the perspective screen at 11:11 on 2026-12-23 shows these three, with 8 lines on "Panels" and 6 on "Main Layer".
- Every straight line of 4 pixels or wider on a ticked layer counts as a wall. Four of them that close a shape make an area that is not part of the panel. `fillInkIslands` opens only ink that encloses nothing, such as a lone line or an X.
- Each guide is drawn outward from the cross and ends at the first wall (`cutSegment`). It does not start again behind the square, so an empty strip stays there.
- The hatching inside the square plays no part.

Not checked: which layer the square is on. The 6 lines on "Main Layer" fit a square and a cross.

**The lines are not under the limit.** The question was whether lines under 4 px were not left out, as agreed before. That rule holds and is in this code ([[TASK-0119-Straight-Lines-Under-4-px-Are-Not-Panel-Borders]]). The square's lines are about 6 pixels wide on the page: about 3.3 pixels on the picture in the plugin, which shows the page at 52% (screenshot of 13:45 on 2026-12-23). That is what pen size 0.5 draws. The sizes 0.1 (2 pixels) and 0.2 (3 pixels) fall under the limit; 0.3 is 4 pixels.

## The rule in force
Decided 2026-12-17 (FEAT-0013, card 99d4db789a1d), on the question whether guides should run through a closed shape inside the panel: they stop at it, but only when its layer is one that is marked as holding panel edges. The tick under "Panel edges" was taken as that mark, and "Main Layer" gets it by itself.

## What to do on the tablet
Untick "Main Layer" under "Panel edges" before the draw. The panel borders come from "Background Layer" and "Panels" on this page.

## Next Actions
- [x] Decided 2026-12-23 (cockpit card f6bcea350034): guides may stop at such borders, because a user can untick the layer. The rule of 2026-12-17 stays, and no code changes.
- [~] No fix is owed. The help text about this is part of [[TASK-0135-The-Question-Mark-And-The-Two-Help-Pages]].
