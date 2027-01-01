---
type: "[[task]]"
id: TASK-0184
title: "The plugin and its InkHub page say: draw the cross with straight lines"
status: done
phase:
owner: user:edwin
created: 2027-01-01
updated: "2027-01-01"
source: ["Chat, 2027-01-01, on crosses made from straight lines", "Chat, 2027-01-01, on the length of the message"]
parent: "[[FEAT-0027-Everyone-Knows-The-Marks-Are-Straight-Lines]]"
effort: S
depends: []
blocks: []
related: []
tests: []
---

# The plugin and its InkHub page say: draw the cross with straight lines

## Goal
Every place that asks for a cross or a box says that it is made from straight lines. No text explains how to make a straight line (decided 2027-01-01).

## Texts in the plugin
| Where | New text |
|---|---|
| `src/marks.ts`, no marks in the selection | No cross or box of straight lines found. |
| `src/marks.ts`, one line | One line alone makes no vanishing point. Draw a second straight line across it, or a box in perspective. |
| `src/marks.ts`, lines without a point | These lines make no vanishing point. Draw a small cross or a box in perspective, with straight lines. |
| `src/OvalScreen.tsx`, `NO_GUIDES_MESSAGE` | A rough oval needs guides on the page first. Or draw a square with four straight lines and lasso that. |
| `src/helpTopics.ts`, "Marks you can use", a step under the figures | Draw every mark with straight lines. |
| `PluginConfig.json`, `desc` | says "with straight lines" where it says to draw crosses or a box |

The messages must fit the two lines of the band in the three upright windows and the three sideways ones. A text that does not fit is made shorter, and "straight lines" stays in it. The help steps for a cross, a square and the spiral already say "straight lines" and stay as they are. The README says at "Marks the plugin understands" that the marks must be straight lines.

## InkHub text
The owner puts these in, or the main session types them when the form is open. They need no new version.
- The paragraph "Perspective" begins: "Perspective: draw a cross with two straight lines where the guides should meet. A freehand cross does not work. Select the cross with the lasso, tap Perspective in the lasso menu, choose the settings and tap Draw."
- "whether it is drawn by hand or part of the template" becomes "whether it is drawn with straight lines (pen 0.3 or thicker) or part of the template". The old words were wrong: a freehand border is not found.

## Pictures
`2-perspective-steps.png` shows in step 1 a cross of two straight lines that works and a freehand cross that does not. `7-ovals.png` says "Draw a shape with straight lines". Both replace the files in `docs/images/inkhub/` when the owner has seen them.

## Acceptance
- [x] The texts above are in the plugin, and the tests check them.
- [x] The messages fit their two lines in all six windows.
- [x] The README says that the marks must be straight lines.
- [x] The owner has seen the two pictures, and they are in `docs/images/inkhub/`.

## Outcome (2027-01-01)
The texts in the plugin, its description and the README say that marks must be straight lines. The new tests check the messages on the screen in all six window sizes. The whole test run passes (2347 tests, 63 suites). Both pictures are in `docs/images/inkhub/`.

Nothing is built: decided 2027-01-01, there is no version 2.1.1 for now. So the new texts in the plugin reach people with the next version, and the owner's try of a freehand cross on the tablet waits for it ([[FEAT-0027-Everyone-Knows-The-Marks-Are-Straight-Lines]]). InkHub still shows the old text and pictures until the owner changes them.

**Set aside:** explaining how to make a straight line. Decided 2027-01-01: the message leaves out how to hold the pen at the end of a line; the texts only tell people that straight lines are needed.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2027-01-01 (user:edwin)
> Are the two new InkHub pictures used, and are the texts about straight lines committed and pushed?
> Decided: yes. The two pictures are approved, and everything is committed on `main` and pushed to GitHub.