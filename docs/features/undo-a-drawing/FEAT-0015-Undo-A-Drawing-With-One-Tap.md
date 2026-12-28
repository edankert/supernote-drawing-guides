---
type: "[[feature]]"
id: FEAT-0015
title: "Undo takes a whole drawing away at once, not line by line"
status: done
phase:
owner: user:edwin
created: 2026-12-17
updated: 2026-12-28
source: ["Edwin, 2026-12-17: \"Create a corresponding feature in the perspective guides project and tone-fill project. Let's implement this first on the composition guides project.\"", "Edwin, 2026-12-17: \"having each stroke to be undone is definitely not what we want but having a separate button goes to far\"", "Edwin, 2026-12-18: \"Can we include the open issues (I think ISS 0003 and 0001 are fixed?) and FEAT-0008 and FEAT-0015 into this release? I think we should have enough information now for ISS-0005 and ISS-0006 has also been implemented now?\"", "Edwin, 2026-12-18, cockpit card 54e942c19747: \"Build, check early ... I thought this did pass, can you check the common supernote plugin project?\" and \"One sitting only: Everything is tried at the end in TASK-0096\""]
goal: "After a draw in a note, the Supernote's own undo takes all the guides away at once, and the user's earlier strokes can still be undone. When another layer than the guides' layer is open, it is the second tap that takes them."
requirements: []
tasks: ["[[TASK-0107-Guides-Go-On-The-Page-As-One-Sticker]]", "[[TASK-0108-Replace-Takes-Old-Guides-Away-With-The-Lasso]]", "[[TASK-0109-Try-Undo-Of-A-Drawing-On-The-Tablet-Early]]", "[[TASK-0110-Run-Undo-Of-A-Drawing-On-Device]]", "[[TASK-0114-A-Draw-Waits-For-The-Page-After-It-Opens-The-Guides-Layer]]", "[[TASK-0117-A-Dropped-Sticker-Draws-Through-The-Notes-File]]", "[[TASK-0139-The-Help-Says-How-Many-Undo-Taps-A-Drawing-Takes]]", "[[TASK-0144-Undo-Of-A-Drawing-Is-Told-And-Tested-In-Full]]", "[[TASK-0147-The-Composition-Half-Tests-Its-Tag-Check-In-A-Whole-Draw]]", "[[TASK-0154-Undo-Works-After-Replacing-Guides-At-The-Page-Edge]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ["independent-reviewer (claude-opus-5-6, fresh context, reviewer 1)", "independent-reviewer (claude-opus-5-6, fresh context, reviewer 2)", "independent-reviewer (claude-opus-5-6, fresh context, round 2)"]
review_date: 2026-12-28
review_verdict: approved
review_round: 2
related: ["[[FEAT-0012-Guide-Lines-Carry-A-Tag]]", "[[FEAT-0010-Line-Width]]", "[[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]]", "[[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]", "[[RISK-0003-New-SDK-Calls]]", "[[RISK-0005-Drawing-On-A-Users-Layer]]", "[[TST-0017-Undo-A-Drawing-On-Device]]"]
---

# Undo takes a whole drawing away at once, not line by line

After a draw in a note, the Supernote's own undo takes all the guides away at once. When "Main Layer" is open, as it usually is, the first tap changes only the open layer and the second takes the guides. In 1.2.0 a draw greys out the undo button, also for the user's own strokes. (The feature was called "Undo a drawing with one tap" until 2026-12-28.) Edwin asked on 2026-12-18 to bring this into this release (now 2.0.0), so it is planned there, with its tasks in the build order of [[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]]'s plan.

> [!quote] Brought into 1.3.0 (Edwin, 2026-12-18)
> Can we include the open issues (I think ISS 0003 and 0001 are fixed?) and FEAT-0008 and FEAT-0015 into this release?

> [!quote] Build it; the check did pass (Edwin, 2026-12-18, cockpit card 54e942c19747)
> Build, check early ... I thought this did pass, can you check the common supernote plugin project?

The sticker route has passed on the tablet, in supernote-event-probe rather than in a drawing plugin. Its runs TST-0007 and TST-0008 are written up in `../supernote-plugins-common/docs/reference/REF-0004-Notes-Lasso-And-SDK-Behaviour.md`, "Undo":
- Lines put on the page as one sticker are one undo step, and redo brings them back.
- The user's own step from before the sticker can still be undone.
- Old lines taken away with the lasso, then a new sticker, keep undo as two steps: the first undo takes the new lines away, the second brings the old ones back.
- A sticker lands on the layer that is open.

So this feature no longer waits for supernote-composition-guides. That plugin's own undo check (its TST-0004) is still a draft, and it is not a gate for this feature. What the probe did not show is the route inside Perspective Guides, with its curves, its widths and its layers. That is first seen in the one 2.0.0 tablet session ([[TASK-0110-Run-Undo-Of-A-Drawing-On-Device]]); Edwin chose one sitting only on 2026-12-18.

## Findings
The facts below are in `../supernote-plugins-common/docs/reference/REF-0004-Notes-Lasso-And-SDK-Behaviour.md`, "Undo", measured on an A5 X2 with supernote-event-probe (its TST-0006, TST-0007, TST-0008 and TST-0009).
- **Why undo was greyed out in 1.2.0.** In a note, `drawSegments` in `src/supernote.ts` wrote with `insertElements` and then called `reloadFile`. That leaves the undo button greyed out (TST-0006). Removing old guides with `deleteElements` goes the same way. The fan screen emptied its whole layer with `clearLayerElements`; since 1.2.41 it removes only perspective guides ([[TASK-0141-Draw-Fan-Takes-Away-Only-Perspective-Guides]]).
- **The calls that cannot be used.** `insertPageElements` in a note empties the undo list, also for the user's stroke from just before (TST-0006). `batchUpdatePageElements` switches undo off as well (TST-0007), and so does a `modifyPageElements` that answers `true` (supernote-event-probe TST-0012). `deletePageElements` empties the list (TST-0008). So none of the calls the plugin could use to draw or remove lines in place keeps undo.
- **The route that keeps undo: one sticker.** The lines go to a sticker file in the plugin's own folder with `convertElement2Sticker`. `insertSticker` puts it on the page, `resizeLassoRect` moves it to its place, and `setLassoBoxState(2)` closes the selection. That is one undo step, and the user's earlier step stays undoable (TST-0007). The lines stay separate lines and keep their `userData`, so they keep the tag of [[FEAT-0012-Guide-Lines-Carry-A-Tag]]. The sticker file can be deleted at once (TST-0008).
- **A sticker lands on the open layer,** whatever layer its lines name (TST-0008). The plugin opens the guides' layer with `modifyLayers` first and goes back afterwards. Each opening of a layer is an undo step of its own (log of 2026-12-23, build 1.2.38: the list went from 15 to 17 around one draw). So with another layer open, the first tap on undo only takes back the return to the user's layer, and the second takes the guides away ([[TASK-0139-The-Help-Says-How-Many-Undo-Taps-A-Drawing-Takes]]).
- **Old guides come back with undo only when they go with the lasso:** `lassoElements`, then `deleteLassoElements`, before the new lines come in (TST-0008). A lasso takes everything in its rectangle, so the plugin reads what it holds first and deletes only when it is exactly its own old guides. The lasso takes only the open layer (supernote-tone-fill TASK-0099, 2026-12-24; REF-0004).
- **Old guides need the tag.** Guides up to 1.2.0 carry no tag. They go the old way, and undo does not work for that one draw.
- **Time.** 48 lines took about 4 seconds to make with `createElement`, plus about 0.5 seconds to place them (TST-0007). Today `insertElements` takes about 100 ms a line on the tablet, so a draw takes about as long as before.
- **PDFs and recognition notes** draw with `insertPageElements`. Undo of a sticker on a PDF page has never been tried, and neither has undo after `insertPageElements` in a PDF. Both keep their path in 2.0.0; see [[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]], "Undo", and its open question 4.
- **Composition Guides has the same route in code,** in its FEAT-0003 (`src/supernote.ts`, with `__tests__/draw.test.ts`). [[TASK-0107-Guides-Go-On-The-Page-As-One-Sticker]] copied and adapted that code. That plugin is now the composition half of this one.

## Scope
1. [[TASK-0107-Guides-Go-On-The-Page-As-One-Sticker]]: both draw buttons put their guides on the page as one sticker in a standard note, with a fallback to the old way when a call fails.
2. [[TASK-0108-Replace-Takes-Old-Guides-Away-With-The-Lasso]]: "Old guides: Replace" takes the old guides away with the lasso when the lasso holds only them, so undo can bring them back.
3. [[TASK-0117-A-Dropped-Sticker-Draws-Through-The-Notes-File]]: when the Supernote drops the sticker twice, the draw goes through the note's file instead of stopping with "The guides may be in the wrong place", and the two rare draw errors say what the Supernote refused (Edwin, 2026-12-20, option B on cockpit card 566c0ca88434).
4. [[TASK-0139-The-Help-Says-How-Many-Undo-Taps-A-Drawing-Takes]]: the README says how many taps on undo a drawing takes, and the help page says to tap undo until the guides are gone. [[TASK-0144-Undo-Of-A-Drawing-Is-Told-And-Tested-In-Full]] adds to the help page that the first tap can show nothing.
5. [[TASK-0114-A-Draw-Waits-For-The-Page-After-It-Opens-The-Guides-Layer]]: the draw waits until the note has loaded, so the sticker is not dropped.

[[TASK-0110-Run-Undo-Of-A-Drawing-On-Device]], a walk through every step of [[TST-0017-Undo-A-Drawing-On-Device]], is cancelled: Edwin asked for the minimum of testing on 2026-12-24. Its note says which of the device questions have an answer.

[[TASK-0109-Try-Undo-Of-A-Drawing-On-The-Tablet-Early]], a try in an early second sitting, is cancelled: Edwin chose one sitting only on 2026-12-18. Its checks had moved into TASK-0110.

Not in scope: a sticker in a PDF or a recognition note; an undo button of the plugin's own (Edwin, 2026-12-17: "having a separate button goes to far").

## Acceptance
- In a standard note, the guides of one draw are one undo step: they go all at once, and redo brings them back. Opening the guides' layer and going back are steps of their own, so with another layer open it takes a second tap (narrowed on 2026-12-24: the SDK has no call that joins steps). Seen on the tablet on 2026-12-27 for composition guides; for perspective guides only the first tap was tried.
- With "Old guides: Replace", the draw takes the old guides away with the lasso when the lasso holds only them, so the Supernote keeps them as an undo step (`__tests__/device-checks/draw.test.tsx`). That undo then brings them back was seen in supernote-event-probe TST-0008, not in this plugin (narrowed on 2026-12-28).
- A draw by sticker makes no call that empties the undo list, except when old guides have to go through the note's file (see below). So the user's own stroke from before the draw can still be undone. (The calls are checked by the same tests. The undo itself was seen in supernote-event-probe TST-0007, not in this plugin; narrowed on 2026-12-28.)
- On the sticker route, no draw takes away with the lasso a line that lacks the plugin's tag.
- Where undo cannot work for a draw (old untagged guides, a lasso that holds other strokes, a failed sticker call), the draw still works. Since 1.2.25 the screen closes by itself when the guides reached the page and the note loaded again, also then, and the sentence that says undo is lost goes to the device log (`PGLOG after draw:`), as Edwin decided on 2026-12-20 ([[TASK-0117-A-Dropped-Sticker-Draws-Through-The-Notes-File]]).
- `npm test` passes. (CI runs when the work is pushed.)

## Verification
- 2026-12-28, on the code of build 1.2.42: `npm test` 45 suites and 1626 tests pass, and `npx tsc --noEmit` is clean.
- On an A5 X2 with 1.2.42 on 2026-12-27, from Main Layer: 12 composition guides went on the page as one sticker. The first undo tap changed only the open layer, the second took all 12, and redo brought them back. After a draw of 57 perspective guides the first tap and redo were tried. The details are in [[TASK-0138-Guides-Land-On-A-Layer-Made-In-The-Same-Draw]], "Outcome", and the result of [[TST-0017-Undo-A-Drawing-On-Device]] is `partial`.
- Not seen on the tablet: undo that brings back guides a Replace took away, undo of the user's own stroke after a draw, undo of a fan, a curve or a wide line, and a draw on a full page.

## Impact analysis (2026-12-18)
Checked: [[FEAT-0012-Guide-Lines-Carry-A-Tag]], [[FEAT-0010-Line-Width]], [[FEAT-0013-Fixes-From-The-1-2-0-Release-Test]] (TASK-0095, the fan on a user's layer), [[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]], [[FEAT-0004-Guides-Screen-Redesign]] (the "Old guides" row), [[FEAT-0003-Curved-Guides]] (many-point curves), [[ADR-0001-Line-Widths-Shared-By-The-Drawing-Plugins]], and the risks [[RISK-0002-Line-Insert-Speed]], [[RISK-0003-New-SDK-Calls]] and [[RISK-0005-Drawing-On-A-Users-Layer]]. The project has no `REQ-*` notes.
- **No contradiction with a decision.** Nothing promises that a draw greys out undo. The "Old guides" row keeps its meaning.
- **The draw function is shared with three other 1.3.0 tasks.** [[TASK-0073-Guide-Lines-Carry-A-Tag]] adds the tag, [[TASK-0079-Line-Width-Lists-Every-Pen-Size]] the width, and [[TASK-0104-A-Recognition-Note-Draws-Guides-As-A-PDF-Does]] the recognition-note branch, all in `drawSegments`. TASK-0107 depends on all three.
- **The fan on a user's layer (RISK-0005).** [[TASK-0095-New-Layer-Only-When-The-Page-Has-Room]] lets the fan draw on a layer that holds the user's lines. TASK-0108's lasso route must never delete a stroke without the tag there; its tests say so. TASK-0107 depends on TASK-0095.
- **Curves and widths in a sticker** are not measured (FEAT-0003, ADR-0001). TASK-0110 checks both in the one tablet session.
- **The project's own rule that FEAT-0015 waits for Composition Guides** is dropped. Edwin's answer of 2026-12-18 points to the probe runs, which already show the route on the tablet. The risk that remains: the route is proven in supernote-event-probe, not yet in this plugin. It is first seen here in the last session before the release, so a failure there means the sticker route is switched off (the draw goes the old way) or this feature moves to 1.3.1.
- **Risk scan.** Three triggers apply. New SDK calls whose behaviour the plugin depends on (`convertElement2Sticker`, `insertSticker`, `resizeLassoRect`, `setLassoBoxState`, `lassoElements`, `getLassoElements`, `deleteLassoElements`, and `modifyLayers` around a draw): added to [[RISK-0003-New-SDK-Calls]]. A new file path, the sticker file in the plugin's own folder: written and deleted by every draw, also in RISK-0003. The runtime stays about the same (see Findings). No new dependency, environment variable or credential.

## Open questions
1. **Does FEAT-0015 still wait for Composition Guides' undo check?** Answered by Edwin on 2026-12-18 (cockpit card 54e942c19747): build it. It does not wait: the route passed on the tablet in supernote-event-probe TST-0007 and TST-0008 (REF-0004, "Undo"). Composition Guides' own check is no longer a gate.
2. **What does one undo take away on a PDF page, after a draw with `insertPageElements`?** Nobody has tried it, and it is out of scope: a PDF keeps its path in 2.0.0 either way.
3. **Does a curved guide of many points keep its shape in a sticker?** Not seen on the tablet for perspective curves. Since [[FEAT-0020-Guides-Drawn-As-Pen-Strokes]] a curve is a pen stroke with many points.
4. **Should old guides without a tag be removed the old way, so that undo does not work for that one drawing?** Recommendation: yes, and say so on the screen. TASK-0108 builds this.

## Review
Round 1, 2026-12-28: two independent reviewers, each in a fresh context, on packet review-packet-FEAT-0015-r1 (a diff of 1,978 lines, accepted). Combined verdict: **changes-requested**.

| # | Refuted claim | Evidence | What was done |
|---|---|---|---|
| 1 | The help page says how many taps on undo a drawing takes | Both reviewers: the help page says only "until they are gone" | Scope item 4 reworded, and [[TASK-0144-Undo-Of-A-Drawing-Is-Told-And-Tested-In-Full]] adds that the first tap can show nothing |
| 2 | TST-0013 fails when the tag check before a lasso deletion is broken | With a verdict that checks only the count, one unit test failed and no test of a whole draw | A new test in TASK-0144, with the right count and a wrong line |

No fault in how undo works. Also corrected after the remarks: criterion 3 names the case where old guides go through the file, criterion 5 names the reload, and "Findings" says that the lasso takes only the open layer. TASK-0144 also corrects a log line. What the README says about undo in a real-time recognition note is settled with [[FEAT-0008-Guides-In-Real-Time-Recognition-Notes]], after the draw there.

What was independent: fresh contexts, separate sessions, no sight of the author's reasoning. What was not: the model, which is probably the author's.

Round 2, 2026-12-28: one independent reviewer, in a fresh context, on what changed since round 1. Verdict: **approved**. Both findings are fixed. With a verdict that checks only the count, the new test of a whole draw fails, and so does the unit test. The reviewer also saw that the composition half had no such test; [[TASK-0147-The-Composition-Half-Tests-Its-Tag-Check-In-A-Whole-Draw]] adds it. The reviewer made more calls than the 15 allowed for a second round (31 by the count of the harness).

The fix of 2026-12-28 for guides at the edge of the page (TASK-0154) was reviewed with FEAT-0021, by two reviewers. Both say that it holds: with the fix removed, 13 tests fail, among them the four that draw a fan over a fan. See [[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]], "Review".
