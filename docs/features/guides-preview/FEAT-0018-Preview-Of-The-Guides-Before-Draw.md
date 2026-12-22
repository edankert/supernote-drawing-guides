---
type: "[[feature]]"
id: FEAT-0018
title: "A preview at the top of the guides screen shows the panel with its guides before Draw (after 2.0.0)"
status: backlog
phase:
owner: user:edwin
created: 2026-12-20
updated: 2026-12-22
source: ["Edwin, 2026-12-20: \"Do we need a preview and if we do what does this look like?\"", "Edwin, 2026-12-20, cockpit card 1f3556911945: \"Yes, after 1.3.0: Panel cut from the page picture with the guides over it, fixed at the top of the guides screen; filed as a feature for the next release (recommended).\""]
goal: "Before tapping Draw, the user sees the panel the guides will fill, cut from a picture of the page, with the guides drawn over it in the chosen colour and width, at the top of the guides screen."
requirements: []
tasks: []
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[FEAT-0004-Guides-Screen-Redesign]]", "[[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]", "[[FEAT-0016-Panel-Found-In-About-A-Second]]", "[[FEAT-0017-More-Below-Bar-Leaves-Rows-Readable]]", "[[RISK-0003-New-SDK-Calls]]", "[[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]]", "[[TASK-0114-A-Draw-Waits-For-The-Page-After-It-Opens-The-Guides-Layer]]", "[[TASK-0116-Draw-Stays-Off-Until-The-Guides-Are-Known-To-Fit]]"]
---

# A preview at the top of the guides screen shows the panel with its guides before Draw (after 2.0.0)

Today the user sees the guides only after tapping Draw. With this feature, the guides screen shows a picture of the panel with the guides over it, so a wrong panel or a wrong colour shows before anything is drawn. Edwin filed it on 2026-12-20 for the release after the next one, which is now 2.0.0. Nothing is built until that release starts; 2.0.0 is unchanged.

> [!quote] As decided (Edwin, 2026-12-20, cockpit card 1f3556911945)
> Yes, after 1.3.0: Panel cut from the page picture with the guides over it, fixed at the top of the guides screen; filed as a feature for the next release (recommended).

## Findings

**What the preview looks like** (Edwin's choice of 2026-12-20):
- It shows the panel the guides will fill, cut from a picture of the page, with the guides drawn over it.
- It sits at the top of the guides screen, under the sentence that says what was found (for example "Found 2 vanishing points").
- It stays in place while the rows below it scroll.
- It is drawn again when any row changes, for example the number of lines, the colour or "Lines: Curved".
- The guides show in the chosen colour and line width. The horizon is one shade darker than the guides, as on the page.
- It is about a third of the screen high.

**Pieces to reuse from the composition guides.** Their pages already show such a preview. From [[TASK-0120-Composition-Guides-Move-Into-This-Plugin]] on their code is in this repo, so these pieces are used in place, or moved to `src/` when both halves need them. Nothing has to be copied.
- `src/composition/Preview.tsx`: `GuideLinesView` draws each line as a thin view, turned to the line's angle. No drawing package is needed.
- `src/composition/plan.ts`: `previewLines` turns the draw's lines into straight pieces in screen units. It already leaves out the points of a curve that a straight piece passes closely (`PREVIEW_TOLERANCE`, 0.5 screen units), written for curves of about 190 points. `previewThickness` gives a line's thickness on the preview from its pen width. `segmentBox` places the thin view of one piece.
- `src/composition/supernote.ts`: `makePagePicture` makes the picture of the page with `PluginFileAPI.generateNotePng`. The perspective pages do not call `generateNotePng` today; [[RISK-0003-New-SDK-Calls]] covers new SDK calls.

**What it costs.**
- **The panel is found when the screen opens: 2.0.0 builds that part.** [[TASK-0116-Draw-Stays-Off-Until-The-Guides-Are-Known-To-Fit]], in 2.0.0, makes the guides screen find the panel and cut the guides when it opens, so it can keep Draw greyed out when no guide line would fit (Edwin, 2026-12-20). It reads the page again when the "Panel edges" ticks change, cuts again when a row that changes the guides changes, and Draw reuses the result. This feature reuses that early finding and adds the picture on top of it; it does not build a second one. Open questions 1 and 2 below are answered for the screen without a preview by TASK-0116: the reading steps show on the line above Draw, and Draw reuses the panel found. They stay open here only for how the preview's box looks while it waits.
- **The panel must be found when the screen opens, not at Draw.** Today the plugin reads the page and finds the panel only after Draw is tapped. The tablet's log of 2026-12-20 gives the times of those steps: the template picture 1.1 s, reading the strokes 0.7 to 1.3 s, and finding the panel and cutting the guides to it 0.3 to 0.6 s. So the preview could appear 2 to 3 s after the screen opens, plus the time of `generateNotePng`, which is not measured in this plugin.
- **Curved guides have 33 points per line.** A curved draw of 24 lines with a floor grid would need several hundred thin views. The preview must thin each curve, as `previewLines` does, and how fast it draws again on the tablet needs a tablet test.
- **The rows lose about a third of the screen.** The list of rows scrolls more, and the "▼ More below" bar ([[FEAT-0017-More-Below-Bar-Leaves-Rows-Readable]]) shows more often.
- **Vanishing points outside the panel do not show.** The preview shows only the panel, so a point off the panel, or off the page, is not in the picture. Only the guides that cross the panel show.

## Open questions
These are for Edwin when the release after 2.0.0 starts.
1. **What does the screen show for the 2 to 3 s while the panel is found?** Options: (a) the screen opens at once with an empty grey box and the words "Finding the panel", and the preview fills in when it is ready; (b) the screen waits until the preview is ready. Recommendation: (a), because the rows can be set meanwhile.
2. **Does Draw reuse the panel the preview found?** If it does, Draw no longer reads the page a second time and is about 2 s faster. If the page changed while the screen was open, the found panel is stale. Recommendation: reuse it, because the page cannot be drawn on while the screen is open.
3. **Is a preview drawn again on every row change fast enough on the tablet?** This needs one tablet test of a curved draw with the floor grid before the design is fixed. If it is slow, the preview could show fewer lines than the draw.
4. **Should the preview show where a vanishing point outside the panel lies,** for example with a small arrow at the panel's edge? Recommendation: no, not in the first version.
5. **Does the fan screen ("One-point perspective") get a preview too,** and do PDFs and real-time recognition notes get one? Recommendation: the guides screen only, in notes and PDFs, as Edwin's choice names; the fan screen is a later question.
6. **Does the picture of the page show the user's own ink, or only the template?** Composition Guides' `generateNotePng` gives the whole page. Recommendation: the whole page, so the user sees the panel as drawn.
