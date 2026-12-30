---
type: "[[feature]]"
id: FEAT-0024
title: "A circle in perspective can be drawn as a guide, in a drawn square or from a rough oval"
status: done
phase:
owner: user:edwin
created: 2026-12-29
updated: "2026-12-30"
source: ["Edwin, 2026-12-29: \"Okay, build Option 1 and 2! Leave 3 for later but probably not since there are many issues with this potentially.\""]
goal: "An artist gets a circle in the chosen perspective, such as a wheel, a cup rim or a round window, from a square they drew or from their own rough oval."
requirements: []
tasks: ["[[TASK-0163-Oval-Maths-And-The-Corners-Of-Drawn-Shapes]]", "[[TASK-0164-The-Ovals-Row-Draws-An-Oval-In-Each-Drawn-Square]]", "[[TASK-0165-Read-A-Rough-Oval-And-The-Vanishing-Points-Of-The-Guides]]", "[[TASK-0166-The-Oval-Screen-Puts-A-Rough-Oval-Right]]", "[[TASK-0167-The-Help-And-The-README-Explain-Ovals]]", "[[TASK-0168-Try-The-Ovals-On-The-Tablet]]", "[[TASK-0171-Ovals-Get-A-Lasso-Button-Of-Their-Own]]", "[[TASK-0172-The-Ovals-In-A-Box-Share-One-Middle]]", "[[TASK-0173-The-Help-Says-How-Ovals-In-A-Box-Meet]]", "[[TASK-0174-The-Oval-Screen-Says-When-A-Box-Is-Off]]", "[[TASK-0181-An-Oval-Close-To-The-Horizon-Opens]]"]
tests: ["[[TST-0024-Oval-Guides-On-Device]]", "[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ["independent-reviewer (claude-opus-5-6, fresh context, reviewer 1)", "independent-reviewer (claude-opus-5-6, fresh context, reviewer 2)", "independent-reviewer (claude-opus-5-6, fresh context, round 2)"]
review_date: 2026-12-30
review_verdict: approved
review_round: 2
related: ["[[FEAT-0002-Two-And-Three-Point]]", "[[FEAT-0007-Floor-Grid-And-Tilted-Uprights]]", "[[FEAT-0012-Guide-Lines-Carry-A-Tag]]", "[[FEAT-0018-Preview-Of-The-Guides-Before-Draw]]", "[[FEAT-0020-Guides-Drawn-As-Pen-Strokes]]", "[[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]", "[[ISS-0005-What-The-Pen-Events-Deliver-Is-Not-Known]]", "[[RISK-0003-New-SDK-Calls]]", "[[RISK-0005-Drawing-On-A-Users-Layer]]", "[[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]]"]
---

# A circle in perspective can be drawn as a guide, in a drawn square or from a rough oval

## Goal
A wheel, a cup rim or a round window is a circle on a flat side: the floor or a wall. In perspective it looks like an oval. Drawing Guides will draw that oval as a guide, in two ways. The artist draws the square around the circle, or draws a rough oval that the plugin puts right.

Both ways come out together in 2.1.0.

> [!quote] As decided (Edwin, 2026-12-29)
> Okay, build Option 1 and 2! Leave 3 for later but probably not since there are many issues with this potentially.

> [!quote] As decided later that day (Edwin, 2026-12-29, card 01f5b8bdd517)
> Accept — option 1: Own button only (Recommended): A lasso button "Oval" does everything with ovals. Lasso a square or box you drew: only the ovals are added, no new guides. Lasso a rough oval: it is put right. The row "Ovals" leaves the Perspective screen. For a box with guides and ovals you lasso twice. The lasso menu gets a third button from this plugin.

## Scope
**In:**
- **A lasso button "Oval"** that does both options below ([[TASK-0171-Ovals-Get-A-Lasso-Button-Of-Their-Own]]).
- **Option 1, an oval in a drawn square.**
- **Option 2, a rough oval put right.**

**Out:**
- **Curved views** (fish-eye, and "Lines: Curved" with two or three points). A circle there is not a true oval.
- **Option 3, an oval that snaps by itself when the pen is held still.** Later, and probably not. See "Not built" below.
- **Rectangles on a wall or the floor** made the way option 2 makes ovals. It is possible with the same maths, and nobody has asked for it yet.

## Design
Decided on 2026-12-29. Where the code asked for a different wording, this note has the wording that fits the code.

**Changed the same day: ovals have a button of their own.** The parts "Option 1" and "Option 2" below were first built behind the button "Perspective". The maths and the way an oval is put right stay as described. How the screen opens, the row "Ovals", and what "Old guides: Replace" does with ovals are now as in [[TASK-0171-Ovals-Get-A-Lasso-Button-Of-Their-Own]], which counts where the two differ.

**Decided on 2026-12-30: each oval in a box stays right for its own side as drawn.** Two ovals in a box touch their shared edge at the same point only when the edges of the box follow the guides. A trial that evened out the box was built and undone ([[TASK-0172-The-Ovals-In-A-Box-Share-One-Middle]]). The oval screen says so when the drawn sides do not fit together ([[TASK-0174-The-Oval-Screen-Says-When-A-Box-Is-Off]]).

### The oval
- The maths is in a new file, `src/ovals.ts`, with no calls to the Supernote. It works out how a flat square lands on a shape with four corners on the page (the projective map). The oval is where the circle inside that square lands.
- The oval touches each of the four sides at one point: where the middle of that side of the square lands.
- The two diagonals of the shape cross where the centre of the circle lands. That point is **not** the middle of the oval on the page.
- **Centre lines** are the two lines through that point, each from one touching point to the opposite one. They help to place spokes, handles and clock hands.
- The oval gets enough points to look smooth: its straight pieces stay within `CURVE_WITHIN_PX` (0.25 pixel) of the true oval. `curveSteps` in `src/guides.ts` counts the pieces for a circle. An oval is a squashed circle, so the count for a circle with the oval's longest radius is always enough.
- A shape that is not convex (it has a dent), or whose sides cross, gives no oval.
- **The plugin cannot know whether four lines stand for a real square.** In a longer tile the result is a stretched circle. The help says so.
- The tiles of "Floor grid" are not squares: the distance between its lines follows "Number of lines" (`src/grid.ts`). So no text may tell the user to use those tiles for an oval.

### How an oval goes on the page
- Ovals and centre lines are made like the other guides, and go on the guides layer. In a standard note they are pen strokes. In a PDF and in a real-time recognition note every guide is a straight line element, so the ovals are that too, with many points.
- Each carries the plugin's tag (the hidden text that marks a guide), `pg1`, with a new part "oval". The centre lines have that part too.
- Undo works as for the other guides. A draw goes on the page as one sticker, and one undo takes it away. When the guides layer was not the open one, opening it is one more step. A draw in a PDF cannot be undone this way (README, "Draw guides from your marks").

### Option 1: the row "Ovals" on the guides screen
Replaced the same day: there is no such row, ovals come from the button "Oval", and "Old guides: Replace" leaves them on the page. This part stays as the record of the first design.
- `readMarks` in `src/marks.ts` already finds shapes of four lines joined end to end. It will also return the corners of each one that it reads as a side of a box or as a tile. A level rectangle on its own is a panel and gets no oval. A level rectangle that shares a line with another side is the front of a box, and it does get one.
- A corner is the place where its two lines meet when they are made longer. Drawn ends can miss each other by up to 40 pixels.
- The row has Off and On. It starts Off and is remembered like the other choices. It shows only when the lasso holds such a shape and "Lines" is "Straight". The toolbar's fan screen never shows it.
- On adds the oval and its centre lines in every such shape: one for a floor tile, and up to three for a box as you see it. A box drawn with its hidden lines too has up to six.
- The ovals are cut to the panel like the other guides.
- They are part of the drawing, so "Old guides: Replace" takes them away with it.

### Option 2: a rough oval put right
**When the oval screen opens.** The lasso button "Perspective" opens it when all of this is true:
- The lasso holds pen strokes, or a stored circle or ellipse. Nothing on the Supernote itself makes a stored circle; the plugin Snap by another maker does.
- The lasso holds no straight marks. The plugin's own guides in the lasso do not count, neither as marks nor as part of the rough oval.
- The page has straight perspective guides of this plugin.

**What stays as it is:**
- Straight marks with stray strokes beside them open the guides screen ([[TASK-0047-Draw-Guides-With-Stray-Strokes-In-The-Lasso]]).
- A stored circle on a page without guides does what it does today.

**What changes for a stored circle.** On a page that has guides, a small stored circle no longer counts as a vanishing point when it is alone in the lasso. It opens the oval screen.

**Pen strokes on a page without guides** give a plain message that the guides have to be drawn first.

**Where the vanishing points come from.** The guides do not store their points. The plugin works them out from the lines of its own guides on the page (tag `pg1`). So guides drawn by 2.0.0 work, and so do guides that were moved.
- Lines with the part "oval" are left out.
- With several drawings on the page, the one whose lines lie around the rough oval counts. When several do, it is the one the Supernote painted last. The drawing number in the tag cannot tell which is newest, because the time in it starts again every 28 minutes.
- One or two points on the horizon work, with at most one point above or below. For anything else, and for curved guides, there is a plain message.
- With one point, the direction of the horizon comes from the horizon line, or else from the lines of the floor grid. When there are neither, it is at right angles to the vertical guides, and without those it is level.

**How the rough oval is put right.**
1. The plugin finds the true ellipse that lies closest to all points of the strokes. When they are not oval enough, it refuses with a message.
2. The side the circle lies on has two directions. Each goes to a vanishing point, or is parallel. A shape with four corners whose sides run in those two directions is a square in perspective, and the oval inside it is a circle in perspective.
3. Of all such ovals, the one that lies closest to the rough oval is the result, measured both ways: from the rough oval to the result, and from the result to the rough oval. So the place and the size stay about as drawn, and the outline and the tilt are corrected.
   - First tried, and replaced on 2026-12-29: the four lines in those directions that touch the rough oval. Near the horizon two of them are nearly level and meet far away. A rough oval of 112 pixels wide then gave one of more than 2,000 pixels.

The plugin guesses no camera distance.

**When a side cannot hold the oval.** No circle on a floor can reach the horizon, and no circle on a wall can reach the line where that wall disappears (for a wall to the left, the upright line through the left point). So a side is not offered when the rough oval touches or crosses its line. A vanishing point inside the oval is one case of this. When no side is left, there is a plain message.

**The row "Lies on".**

| Guides | Choices |
|---|---|
| One point on the horizon | Floor, Wall |
| Two points on the horizon | Floor, Wall to the left, Wall to the right |

"Wall to the left" is the wall that runs away to the left point. The plugin picks the side whose result lies closest to the rough oval. The user can change it. A circle on a ceiling follows the same sums as one on the floor, so "Floor" covers it.

**The oval screen.**
- A preview shows the rough oval in grey, the corrected one in black, and the guides near them.
- The rows are Lies on, Centre lines (Off and On), Line colour, Line width, and Layer where the note has layers. "Lies on" is a drop-down, because "Wall to the right" does not fit on one of three buttons in a column 260 wide.
- There is no row "Old guides": this draw never removes other guides. The rough oval stays on the page.
- A later draw of guides in the same panel with "Old guides: Replace" does take the corrected oval away, because it is a guide too.
- The screen follows `../supernote-plugins-common/docs/reference/REF-0008-Screens-Shared-By-The-Plugins.md`: a title bar with "Cancel" and "Draw", the message band, the "?", and the screen closes after every draw.
- The shared files do not change: `src/Look.tsx`, `src/PanelPicker.tsx`, `src/DropDown.tsx`, `src/panels.ts`, `src/pixels.ts` and `src/geometry.ts`.

### Not built: option 3, snapping by itself
The oval would be put right as soon as the pen is held still, without a lasso. It comes later, and probably not. The reasons:
- It has to delete the drawn stroke, and that clears the Supernote's undo list. The maker of the plugin Snap measured this.
- Snap turns the same stroke into a circle, so the two plugins would clash.
- It would react to handwriting too.

## Impact on earlier decisions
There are no `REQ-*` notes in this project. Checked: FEAT-0002, FEAT-0006, FEAT-0007, FEAT-0012, FEAT-0015, FEAT-0018, FEAT-0020, FEAT-0021, ADR-0001 to ADR-0003, and REF-0003 and REF-0008 in supernote-plugins-common.
- **FEAT-0018** plans a preview on the guides screen. The oval screen has its own preview, of lines only, with no picture of the page. The two do not conflict.
- **REF-0003** lists the parts of the `pg1` tag. It needs the new part "oval" when the code is in ([[TASK-0164-The-Ovals-Row-Draws-An-Oval-In-Each-Drawn-Square]]).
- No conflict that needs a decision was found.

**Risk scan:** no new dependency, no new setting, no new path and no new permission. One trigger applies: the oval screen reads all elements of the page before it opens, which took about 6 s on a busy page. [[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]] covers that read, and [[RISK-0003-New-SDK-Calls]] covers calls not tried yet in a PDF or a recognition note. No new risk note is needed.

## Acceptance
- [x] A lasso around a drawn floor tile and a tap on "Oval" gives one oval that touches all four sides, with two centre lines, and no guides. A box gives one in each side.
- [x] The ovals change nothing about what "Perspective" draws, and it has no row about ovals. (Other work of 2.1.0 does change it: guides stop at slanted template borders, [[TASK-0160-Slanted-Template-Borders-Are-Panel-Borders]], and are placed right on landscape notes, [[FEAT-0025-Guides-For-A-Page-Held-Sideways]].)
- [x] "Old guides: Replace" on the guides screen leaves the ovals on the page.
- [x] A lasso around a rough oval, on a page with straight guides, and a tap on "Oval" shows the corrected oval in the preview.
- [x] "Lies on" starts on the side that fits best, and offers no side that cannot hold the oval.
- [x] A draw from the oval screen adds the corrected oval and removes nothing.
- [x] Without guides on the page, with curved guides, with too many points, and with a scribble, a plain message says why there is no oval.
- [x] The help and the README explain both ways, and say that a longer tile gives a stretched circle.
- [x] Both ways work on the tablet ([[TST-0024-Oval-Guides-On-Device]]).

## Verification
Repairs after the review (TASK-0181 and TASK-0182), `npm test`, 2026-12-30: 63 of 63 test files and 2333 of 2333 tests pass, on the code of build 2.0.6. `tsc` is clean, and ESLint has no errors. Edwin tried build 2.0.6 on the Manta on 2026-12-30 and said "done". The log shows a composition guide and an oval drawn on an upright note with the tablet sideways.

Before the review: `npm test`, 2026-12-30: 63 of 63 test files and 2294 of 2294 tests pass, on the code of build 2.0.5 (commit cab46b9). `tsc` is clean, and ESLint has no errors. Edwin tried both ways on the tablet with build 2.0.1 on 2026-12-29: "All steps done, ovals work". The message about a box that is off came later, in 2.0.5.

## Review

Round 1, 2026-12-30: two independent reviewers, each in a fresh context, on packet-0024 (a diff of 6,955 lines, accepted). Combined verdict: **changes-requested**. The oval in a drawn tile and box, the centre lines, "Lies on", the draw that removes nothing, the messages, the help and the warning about a box that is off all hold.

| # | Refuted or found | Evidence | What was done |
|---|---|---|---|
| 1 | A lasso around a rough oval shows the corrected oval | Reviewer 1: the screen throws for a large oval just below the horizon between two close points, 5 of 6000 random ovals | [[TASK-0181-An-Oval-Close-To-The-Horizon-Opens]] |
| 2 | "Perspective" draws the same guides as in 2.0.0 | Both: guides stop at slanted template borders since 678807f | The criterion names what other work changed |
| 3 | TST-0012 fails when what it guards is broken | Reviewer 2: its command ran one file, and Replace taking ovals away left that file green | The command runs all of `__tests__/device-checks` |
| 4 | Ovals are spared in two places in `src/plan.ts`, and breaking both failed no test that was run | Reviewer 1 ran two test files; reviewer 2 saw 3 tests fail when one place was broken | A test for each place, in TASK-0181 |
| 5 | Two stored four-cornered shapes that share an edge never bring up the warning | Reviewer 2 | Dropped: nothing on the Supernote makes such a shape |
| 6 | The angle of a stored ellipse is still a guess | Both | Dropped: nothing on the Supernote makes a stored ellipse. The circles of the plugin Snap have no angle that matters |

Round 2, 2026-12-30: one independent reviewer, fresh context, on packet-0024-r2. Verdict: **approved**. Findings 1 to 4 are fixed. Of 9000 random ovals close to the horizon the old code threw at 2321 and the new code at none, and the ovals that worked before are the same. The reviewer also found that no test noticed when the repaired oval lost the side "Floor"; a test for that was asked for the same day (TASK-0181).

What was independent: fresh contexts, separate sessions, no sight of the author's reasoning. What was not: the model, which is probably the author's.

## Links
- Plan: [[docs/features/oval-guides/plan/PLAN|the plan]]
- The plan Edwin read and approved is a draft outside the repo. Everything from it that still counts is in this note.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:edwin)
> Should I drop the change to the ovals in a box, now that the box turns out to be what is off?
> → Accept — option 1: Drop it, add a help line (Recommended): Ovals stay as in 2.0.1: each one touches the four lines you drew. The help says that both ovals in a box meet when its edges follow the guides. I stop the helper and undo its changes.
