---
type: "[[feature]]"
id: FEAT-0009
title: "Panel edges from several layers, with the template as one choice that can be left out"
status: done
phase:
owner: user:edwin
created: 2026-12-16
updated: 2026-12-28
source: ["Edwin, 2026-12-16: \"Create the following features: We need to be able to select the layers (including the template layer) used for the panels. This also means that we need to be able to ignore the template layer as well. We need to be able to specify the thickness of the lines (this needs to be standardised across the plugins).\""]
goal: "The Panel edges page lets the user tick any number of the page's layers and the template, so the panel can come from lines on several layers, or from drawn lines alone with the template left out."
requirements: []
tasks: ["[[TASK-0074-Panel-Edge-Choices-Become-A-Set]]", "[[TASK-0075-Panel-Read-From-The-Ticked-Layers-In-Layer-Order]]", "[[TASK-0076-Panel-Edges-Page-With-Ticks]]", "[[TASK-0077-Run-Panel-Edges-From-Several-Layers-On-Device]]", "[[TASK-0118-Thin-Template-Lines-Are-Not-Panel-Borders]]", "[[TASK-0119-Straight-Lines-Under-4-px-Are-Not-Panel-Borders]]", "[[TASK-0140-The-Panel-Edges-Row-Says-How-Many-Are-Ticked]]", "[[TASK-0160-Slanted-Template-Borders-Are-Panel-Borders]]", "[[TASK-0162-The-Order-Of-The-List-Says-Which-Line-Is-On-Top]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]", "[[TST-0013-Draws-Against-An-In-Memory-Note]]", "[[TST-0014-Template-Tests-On-A-Built-Template-Picture]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ["independent-reviewer (claude-opus-5-6, fresh context, reviewer 1)", "independent-reviewer (claude-opus-5-6, fresh context, reviewer 2)", "independent-reviewer (claude-opus-5-6, fresh context, round 2)"]
review_date: 2026-12-24
review_verdict: approved
review_round: 2
related: ["[[FEAT-0006-Panels-Drawn-On-The-Page]]", "[[FEAT-0004-Guides-Screen-Redesign]]", "[[TASK-0043-Stop-At-Chooses-A-Layer]]", "[[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]]", "[[FEAT-0010-Line-Width]]", "[[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]", "[[TASK-0092-A-Line-That-Closes-Nothing-Off-Does-Not-Stop-Guides]]", "[[RISK-0010-Copied-Panel-Files-May-Change-In-Their-Own-Repos]]"]
---

# Panel edges from several layers, with the template as one choice that can be left out

## Goal
Planned for 2.0.0 (Edwin, 2026-12-17, cockpit card 99d4db789a1d). The build order across all of 2.0.0 is in the plan of [[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]: this feature is built last, after the fixes and [[FEAT-0010-Line-Width]], on the shared panel files (see "Shared picking code").

The "Panel edges" page will let the user tick several sources at once: any of the page's layers, and the template. The guides then stop at panel lines drawn on more than one layer, and a page whose template boxes are not the panels can leave the template out. Today the page offers exactly one choice: one layer (with the template always added), "Template only", or "None".

> [!quote] As requested (Edwin, 2026-12-16)
> Create the following features: We need to be able to select the layers (including the template layer) used for the panels. This also means that we need to be able to ignore the template layer as well. We need to be able to specify the thickness of the lines (this needs to be standardised across the plugins).

## What happens today
- **One choice.** The "Panel edges" row ([[TASK-0043-Stop-At-Chooses-A-Layer]]) opens a page that lists the page's layers top first, then "Template only", then "None". A tap picks one and closes the page. The value is a `StopAt` in `src/plan.ts`: `{kind: 'layer'}`, `{kind: 'template'}` or `{kind: 'none'}`.
- **The template is always under a layer choice.** Choosing "Main Layer" means the template's boxes plus Main Layer's straight lines, minus Main Layer's white strokes. There is no way to use a layer's lines without the template.
- **The template is a picture, not a layer.** The plugin never reads the template through the layer list. `pickableLayers` drops the background layer (id -1, `BACKGROUND_LAYER_ID`), and `readTemplateInkMap` in `src/supernote.ts` asks the SDK to render the template to a PNG and decodes it into a grid of 4 × 4 pixel cells. The first read of a template takes about 26 seconds; later draws reuse it until the plugin restarts.
- **Strokes come from one layer.** `readPageStrokes` reads every element of the page with one `getElements` call and keeps those on the chosen layer (`pageStrokeKind`). The same list is reused to find old guides to remove ([[TASK-0044-One-Page-Read-Per-Draw]]).

## Scope
In scope:
1. **Several sources can be ticked.** The "Panel edges" page lists the page's layers top first, as the Layers panel does, then "Background Layer". Each line has a tick that a tap turns on or off; the page stays open until the user goes back with ‹. The layer the guides go on and any layer named "Guides" are left out, as today.
2. **The template is one of the choices.** With "Background Layer" ticked the template's ink is the first set of walls, as today. With it unticked the template is not read at all, so the draw skips the "Reading the template" step and its 26 seconds. The walls then come from the ticked layers alone, and the page edges.
3. **Nothing ticked means "None".** The guides cover the whole page and nothing is read, as "None" does today.
4. **Layers apply in the order they are stacked.** The walls start from the template (when ticked), then each ticked layer from the bottom of the Layers panel to the top, and within one layer each stroke in drawing order (`numInPage`). A dark straight line adds a wall; a white stroke clears the walls under it, whether they came from the template, an earlier stroke on its own layer, or a lower layer. So white on Main Layer can cut a line on the template, but not a line on a layer above Main Layer. This is the page as it looks, and with one layer ticked it gives the same panel as today.
5. **The row shows what is ticked on one line.** For example "Background Layer, Main Layer", "Main Layer, Sketch" or "None". When the names do not fit the value column, it shows the first and a count, such as "Background Layer + 2". The row's one-line description is reworded to fit the new meaning.
6. **The report names the sources.** The panel sentence (`panelSentence`) says "from the template and Main Layer, Sketch", or "from Main Layer" with the template left out.
7. **The choice is remembered while the plugin runs**, as today: the template tick, and the ticked layers by name. A name the page does not have is dropped.
8. README ("Panel edges" bullet) and the acceptance check [[TST-0007-Drawn-Panels-On-Device]] are updated to the new page.

Out of scope:
- A hand-drawn four-line frame in the lasso still wins over every panel-edge source, as today.
- Which lines a layer contributes does not change, with one later exception: since [[TASK-0119-Straight-Lines-Under-4-px-Are-Not-Panel-Borders]] a dark line thinner than 4 px is ignored. The rest stays: dark straight lines add walls, white strokes clear them, dark freehand strokes are ignored, and the plugin's own guides and the lassoed marks never count ([[FEAT-0006-Panels-Drawn-On-The-Page]]).
- The fan screen, which has no "Panel edges" row.

## Assumptions
These are the readings the request most directly supports. The implementer builds them unless Edwin says otherwise.
- **The starting choice is today's default.** "Background Layer" and "Main Layer" are ticked when the page has a layer called Main Layer; otherwise "Background Layer" and the layer with id 0; otherwise "Background Layer" alone. A layer called "Panels" (made by Comic Panels) is ticked too when the page has one. This keeps every draw Edwin makes today the same.
- **A remembered choice whose layers are all missing** on a new page, with the template unticked, falls back to the starting choice, so the user is not silently switched to "None".
- **The template's line is called "Background Layer"**, the name the Supernote's Layers panel uses for the bottom layer (Edwin, 2026-12-16, open question 2). The code still reads the template picture for it, as today; only the label changes. The report sentence and the README keep the word "template" for what that line contributes, for example "from the template and Main Layer".
- **Several layers cost no extra device call.** `getElements` already returns every layer of the page in one call; the filter keeps a set of layer ids in place of one.

## Open questions
All three were answered by Edwin on 2026-12-16; his words are under "Decision record".
1. **Should a white stroke on a higher layer clear a line on a lower layer?** Options: (a) yes, layers apply bottom to top, as the page looks (Scope item 4); (b) no, white clears only lines on its own layer and the template. Recommendation: (a). It matches what the user sees, and with one layer ticked it behaves as today. **Answered 2026-12-16: (a), "Yes, clears below".**
2. **What is the template's line called on the page?** Options: (a) "Template"; (b) "Background Layer", as the Layers panel names it; (c) "Template (Background Layer)". Recommendation was (a). **Answered 2026-12-16: (b), "Background Layer".** Every label, example and check in this feature now says "Background Layer".
3. **Is an explicit "None" line still wanted on the page?** Options: (a) no, untick everything and the row shows "None"; (b) keep a "None" line at the bottom that unticks everything in one tap. Recommendation: (a); with two or three ticks to clear, a separate line adds little. **Answered 2026-12-16: (a), "No, untick all".**

## Acceptance
- [x] The "Panel edges" page lists the page's layers top first and then "Background Layer", each with a tick that a tap turns on or off, and the page stays open until ‹ is tapped. (`__tests__/device-checks/screen.test.tsx`, "TST-0005.11 (step 45)"; not looked at on the tablet.)
- [x] With "Background Layer" and "Main Layer" ticked (the starting choice on a page with Main Layer), the panel and the guides are the same as in 1.2.0 with "Panel edges: Main Layer", except that a dark line thinner than 4 px no longer counts (narrowed on 2026-12-24; [[TASK-0119-Straight-Lines-Under-4-px-Are-Not-Panel-Borders]] decided it). (Starting ticks in `__tests__/plan.test.ts`; on the tablet the panel was read from "template, Panels, Main Layer" on 2026-12-23, 1.2.30. The guides were not compared with 1.2.0 there.)
- [x] With "Main Layer" and a second layer ticked, a straight line on the second layer splits a panel, and the guides stop at it. (`__tests__/device-checks/draw.test.tsx`, "TASK-0140 …: one line across the panel on a second ticked layer … stops the guides", and "TASK-0075: with Sketch ticked as well" with a closed square; not looked at on the tablet.)
- [x] With "Background Layer" unticked and a box drawn from straight lines on a ticked layer, the guides fill that box, cross the template's lines, and the draw does not show "Reading the template". (`__tests__/device-checks/template.test.tsx`, "with "Background Layer" unticked the template's lines stop nothing …" (TASK-0140); not looked at on the tablet.)
- [x] With nothing ticked, the row says "None" and the guides cover the whole page. (`template.test.tsx`, "TST-0005.12 (step 46)", and `screen.test.tsx`, "TST-0005.13 (step 47)"; not looked at on the tablet.)
- [x] White pen on a ticked layer clears a line on the template or on a lower ticked layer, and does not clear a line on a higher ticked layer. (`__tests__/pixels.test.ts`, the white-on-upper and white-on-lower layer tests, and two whole draws in `draw.test.tsx` (TASK-0140); not looked at on the tablet.)
- [x] Lines on unticked layers never stop the guides. (`__tests__/plan.test.ts`, "skips everything on a layer that is not ticked"; not looked at on the tablet.)
- [x] The row shows the ticked sources on one line, and the screen sentence after a draw that found no fit names them once at least one ticked layer gave a line. When none did, it names only the template (narrowed on 2026-12-24). (`screen.test.tsx`, "TST-0005.11 (step 45, the row)", and the panel sentence tests in `__tests__/plan.test.ts`; not looked at on the tablet.)

## Review

Round 1, 2026-12-24: two independent reviewers, each in a fresh context, on packet review-packet-FEAT-0009-r1 (a diff of 7,618 lines, accepted). Combined verdict: **changes-requested**. The main behaviour holds in both reports: the ticks, the starting choice, "None", lines on ticked and unticked layers, white on a higher and on a lower layer.

| # | Refuted claim | Evidence | What was done |
|---|---|---|---|
| 1 | The panel is the same as in 1.2.0, and which lines count does not change | A dark line under 4 px (384 units) was a border in 1.2.0 and is skipped now (TASK-0119) | Criterion 2 and "Out of scope" reworded |
| 2 | The template test proves that an unticked template is not read | Reading it always left 527 tests green; the test's box lies on the template's own panel | New test in [[TASK-0140-The-Panel-Edges-Row-Says-How-Many-Are-Ticked]] |
| 3 | The tests guard the order of the layers | One order for all strokes in `readPageStrokes` left 409 tests green | New test in TASK-0140 |
| 4 | When names do not fit, the row shows the first and a count | The limit is 40 characters, wider than the row: "Background Lay…" | Code changed in TASK-0140 |
| 5 | The sentence after a draw without a fit names the ticked sources | A ticked layer that gave no lines is left out | Criterion 8 reworded |

Also fixed: a test with one splitting line instead of a closed square, and an old comment above `stopChoices` (TASK-0140); the "Panels" layer added to "Assumptions".

Round 2, 2026-12-24: one independent reviewer, fresh context, on packet review-packet-FEAT-0009-r2. Verdict: **changes-requested**. Findings 1 to 4 are fixed; each new test failed when its rule was broken. Finding 5 was not: the reworded criterion 8 said that a ticked layer without lines is not named, but the code names every ticked layer once one of them gave a line. The author then reworded the criterion to what the code does, one of the two ways the reviewer named. No reviewer has checked that sentence. Whether this closes the review is Edwin's decision.

Outcome, 2026-12-28: Edwin approved closing it on cockpit card 41f056e00346 ("Yes, close them"), without a further reviewer run. The sentence corrected after round two has been read by no reviewer. The `review_verdict` is Edwin's approval; the reviewer of round two returned `changes-requested`.

What was independent: fresh contexts, separate sessions, no sight of the author's reasoning. What was not: the model, which is probably the author's.

## Verification
Closed on 2026-12-24 on computer tests, at Edwin's request for the minimum of testing: "I want to do the minimum amount required to actually test this". [[TST-0009-Panel-Edges-From-Several-Layers-On-Device]] was not run; its ledger entry is `excused`. The tablet showed one thing: the panel read from three sources on 2026-12-20 and 2026-12-23. Since build 1.2.41 the row shows the names up to 20 characters and otherwise the first name and a count, such as "Background Layer + 1" ([[TASK-0140-The-Panel-Edges-Row-Says-How-Many-Are-Ticked]]). Whether that text fits the row was not looked at on the tablet.

Full test run, 2026-12-24, on the code of build 1.2.41: `npm test` 45 suites and 1608 tests pass; `npx tsc --noEmit` is clean; `npx eslint src __tests__ test-support App.tsx index.js` gives 0 errors and 4 old `no-bitwise` warnings; `./gradlew :app:testDebugUnitTest` passes.

## Spec-ambiguity check (2026-12-16)
- Terms: "the template layer" has two readings in this project: the template picture the plugin decodes, and the background layer in the Layers panel. They are the same pixels; the plugin reads the picture, and the line is labelled "Background Layer" (open question 2).
- Observable: each acceptance line names what the page shows after a draw.
- Bounded: which lines of a layer count, the drawn frame and the fan screen are out of scope.
- Verifiable: [[TST-0009-Panel-Edges-From-Several-Layers-On-Device]] is written.
- Conflicts: no `REQ-*` exists in this project; the one `ADR-*` ([[ADR-0001-Line-Widths-Shared-By-The-Drawing-Plugins]]) is about line widths. Tensions are under Impact.
- No requirement note is made, as in the other features of this project: the acceptance lines above are the criteria.
- Sibling search: no earlier issue about choosing several layers or leaving the template out (searched `docs/issues/` for "layer", "template", "panel edges").

## Impact
Checked: [[FEAT-0006-Panels-Drawn-On-The-Page]] (`done`) and its [[TASK-0043-Stop-At-Chooses-A-Layer]] and [[TST-0007-Drawn-Panels-On-Device]]; [[FEAT-0004-Guides-Screen-Redesign]] (`doing`) and its compact screen ([[TASK-0065-Compact-Guides-Screen-Old-Guides-First]]) and [[TST-0005-Redesigned-Guides-Screen-On-Device]]; [[FEAT-0010-Line-Width]] (`planned`); [[RISK-0005-Drawing-On-A-Users-Layer]], [[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]]; README "Panel edges". Tensions:
- **FEAT-0006's "Panel edges" scope item 3 is replaced.** Its single choice ("a layer", "Template only", "None") becomes a set of ticks. FEAT-0006 is `done` and released in 1.1.0; its note stays as the record, and TST-0007's steps that pick "Template only" or "None" are reworded in [[TASK-0076-Panel-Edges-Page-With-Ticks]].
- **FEAT-0006's rule "white clears only on the chosen layer" widens.** With several layers, white on one ticked layer also clears lines on lower ticked layers (open question 1).
- **The compact guides screen.** The row stays one line, so the screen keeps its row count. The value column is narrow (TASK-0049, one control width), so the summary must be cut to fit (Scope item 5).
- **The same functions change in FEAT-0010.** [[TASK-0078-Marks-And-Panel-Edges-Skip-Tagged-Guides]] adds a tag check to `pageStrokeKind`, which TASK-0074 changes to take a set of layers and the shared `wallKind`. TASK-0074 keeps the skip of this plugin's own `pg1` guides and of untagged lines in the guide pen. It changes one case: a line tagged by another plugin follows the shared rule ("Shared picking code") instead of counting as the user's own line.
- **The same function and page change in FEAT-0013.** [[TASK-0092-A-Line-That-Closes-Nothing-Off-Does-Not-Stop-Guides]] adds a step to `prepareTemplateRegion` that lets guides run past ink enclosing nothing. Edwin decided on 2026-12-17 that a closed shape stops the guides only on a panel-edge source, which with this feature means a ticked layer or the "Background Layer" tick. TASK-0075 builds on TASK-0092 and keeps that rule. [[TASK-0093-Sub-Pages-Show-Only-Back]] changes the bar of the "Panel edges" page; TASK-0076 builds on it.
- **Phases.** The project uses no active phase; nothing here depends on parked work in PHASE-999.

## Risks
- [[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]]: a white stroke on a higher layer now clears more, and a panel built from drawn lines alone has no template walls to fall back on, so a gap in a drawn box lets the guides cover the page. A line is added to the risk. Leaving the template out makes a draw faster, not slower.
- [[RISK-0010-Copied-Panel-Files-May-Change-In-Their-Own-Repos]]: the two shared files come from repos with no commits, where other sessions still work, and they have not run on a Supernote.
- Risk scan: one new dependency, the shared panel files (RISK-0010). No environment variable, artifact path or licence exposure. The setting changes shape but adds no new configuration surface. No new device call. The runtime falls when the template is unticked and stays the same otherwise.

## Shared picking code
This feature is built on the panel code that Composition Guides and Comic Panels share: `src/panels.ts` and `src/pixels.ts` of supernote-composition-guides, byte-identical in supernote-comic-panels (checked 2026-12-18). The rules are in REF-0012 of the shared docs repo (`../supernote-plugins-common/docs/reference/REF-0012-Picking-A-Panel.md`). TASK-0074 copies both files unchanged, and a test fails when a copy differs from the shared file (RISK-0010). This plugin's own parts stay in its own files: the "Panel edges" row and page with ticks (not the other plugins' tap picker), the template read with the native decode of FEAT-0016, the lassoed marks, and the report sentence.

Where the shared rules differ from what this note said before, this feature takes the shared rule:
- **Starting ticks.** The shared start also ticks a layer called "Panels" when the page has one. On a page without one, the start is as under Assumptions.
- **Lines tagged by another plugin.** A guide tag (`cg`, `fg`, `tf`, `tone-fill`) is never a wall, and a Comic Panels border (`cp` and digits) is a wall. TASK-0078 had counted another plugin's tagged line as the user's own line.
- **Ink that closes nothing off.** The shared island fill also fills a patch holding up to 4 empty cells (a thin wedge beside a shallow crossing), where TASK-0092's version filled only patches of pure ink.
- **Summary cut-off.** The shared summary is cut at 40 characters; TASK-0076 checks that it fits the row.

No difference is kept on purpose. A fault found here in the shared code goes to Edwin as a follow-up for the other two plugins, not into the copy.

## Links
- Plan: `docs/features/panel-edges-from-several-layers/plan/PLAN.md`
- Tasks: [[TASK-0074-Panel-Edge-Choices-Become-A-Set]], [[TASK-0075-Panel-Read-From-The-Ticked-Layers-In-Layer-Order]], [[TASK-0076-Panel-Edges-Page-With-Ticks]], [[TASK-0077-Run-Panel-Edges-From-Several-Layers-On-Device]]
- Tests: [[TST-0009-Panel-Edges-From-Several-Layers-On-Device]], [[TST-0001-Geometry-Unit-Tests]]
- Code: `src/panels.ts` and `src/pixels.ts` (copies of the shared files; never edited here), `src/geometry.ts`, `src/plan.ts` (`StopAt`, `stopAtChoices`, `defaultStopAt`, `resolveStopAt`, `pageStrokeKind`, `panelSentence`, `ROW_DESCRIPTIONS.stopAt`), `src/supernote.ts` (`prepareTemplateRegion`, `readPageStrokes`, `readTemplateInkMap`), `src/pixels.ts` (`applyPageStrokes`), `App.tsx` (`subPage === 'edges'`), `README.md`

## Decision record

> [!note] Condition met — 2026-12-18 (agent:claude, after Edwin asked "But is panel edges from multiple layers not already implemented in the guides and the comic-panels?")
> The shared picker files are finished: `src/panels.ts` and `src/pixels.ts` are byte-identical in supernote-composition-guides and supernote-comic-panels, and the tasks that built them are done (Composition Guides TASK-0003 and TASK-0004, Comic Panels TASK-0003 and TASK-0009). They have not run on a Supernote yet. So the wait chosen on card d3f206582ddb is over, and FEAT-0009 is built next on those files (TASK-0074 to TASK-0076).

> [!note] Answered in the bar, asked by agent:claude — 2026-12-18 (user:edwin)
> Steps 1–11 of 1.3.0 are built (1.2.16). Only FEAT-0009 (panel edges from several layers) is left before the tablet session. Another session added to its note that it should use the panel picker Composition Guides and Comic Panels are building in shared files (REF-0012); that picker is still being built and has not run on a Supernote. How should FEAT-0009 go?
> → Accept — option 3: Wait in 1.3.0: Keep it in 1.3.0 and wait until the shared picker files are finished, then build on them; the tablet session waits too.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-16 (user:edwin)
> 4 questions
> → Accept:
> 1. Panel edges from several layers (FEAT-0009): should white pen on a higher layer clear panel lines on the layers below it? → Yes, clears below: Recommended. Matches how the page looks: a line hidden under white is not a panel edge.
> 2. What should the template's line on the "Panel edges" page be called? → Background Layer: The name the Supernote's Layers panel uses for it.
> 3. Should the "Panel edges" page keep a separate "None" line? → No, untick all: Recommended. With nothing ticked the row shows "None" and the guides cover the whole page.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-19 (user:edwin)
> FEAT-0009 now builds on the panel files shared with Composition Guides and Comic Panels. Their rule: a line tagged by another plugin's guides (a Composition Guides thirds line, a Figure Guides line) is never a panel edge, while a Comic Panels border is. Perspective Guides should follow that rule too?
> → Accept — option 1: Yes, shared rule: Recommended. Another plugin's guide line never splits a panel; the copied files stay identical to the shared ones.
