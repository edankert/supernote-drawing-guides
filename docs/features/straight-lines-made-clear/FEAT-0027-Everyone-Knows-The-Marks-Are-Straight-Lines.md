---
type: "[[feature]]"
id: FEAT-0027
title: "Everyone knows that crosses and boxes are made from straight lines"
status: doing
phase:
owner: user:edwin
created: 2027-01-01
updated: "2027-01-01"
source: ["Chat, 2027-01-01, on what must be clear about the marks", "Chat, 2027-01-01, on the text of the message"]
goal: "Someone who has just installed the plugin draws a cross that works at the first try, because every place that asks for a mark says that it must be made from straight lines."
requirements: []
tasks: ["[[TASK-0184]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[FEAT-0022-A-Help-Page-Behind-A-Question-Mark]]", "[[FEAT-0002-Two-And-Three-Point]]"]
---

# Everyone knows that crosses and boxes are made from straight lines

## Goal
Someone who has just installed the plugin draws a cross that works at the first try. Every place that asks for a mark says that it must be made from straight lines.

## Why
Drawing Guides got two thumbs down in InkHub, without a reason. A review of 2.1.0 found that a cross drawn freehand gives nothing. The screen then says "The selection holds no marks that make a vanishing point", and not that the lines must be straight. The step picture in InkHub only says "Draw a cross where the lines should meet". Whether this caused the votes is not known.

## Scope
In:
- The messages, the help and the description of the plugin ([[TASK-0184-The-Plugin-Says-Draw-Straight-Lines]]).
- The InkHub text and two of its pictures (the same task).

Out:
- Reading a freehand cross as a mark.
- Explaining how to make a straight line: people only need to be told to use straight lines (decided 2027-01-01).
- The other repairs the review proposed. Decided 2027-01-01: none of them for now; they are listed in [[REL-0005-v2.1.0]].

## Acceptance
- [x] A lassoed freehand cross gives a message that says "straight lines".
- [x] The help says to draw every mark with straight lines.
- [x] The new InkHub text and the step picture say the same.
- [x] The owner has seen the pictures and the new message.
- [ ] InkHub shows the new text and the two new pictures (the owner changes them there).
- [ ] The owner has tried a freehand cross on the tablet with the next version and seen the new message.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2027-01-01 (user:edwin)
> Is the feedback page good, and may it be prepared for going live? A yes puts nothing online; that is asked again first. Pictures: /private/tmp/claude-502/s/616308160173/scratchpad/feedback-form/page-phone.png and /private/tmp/claude-502/s/616308160173/scratchpad/feedback-form/page-desktop.png
> Decided: the page is good, and going live waits. The files of the form are committed on a branch, and the work stops there.
