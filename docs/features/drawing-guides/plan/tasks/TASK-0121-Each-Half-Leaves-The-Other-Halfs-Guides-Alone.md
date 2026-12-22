---
type: "[[task]]"
id: TASK-0121
title: "Drawing one kind of guides never removes or misreads the other kind"
status: doing
phase:
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
source: ["Edwin, 2026-12-22: \"Merge the composition guides into the perspective guides and name it drawing guides from now on. The next release is then 2.0.0 (Ink hub allows to change the title and I assume the package-file-name can be changed as well, is there anything in the plugin packaging that sets an id or something?)\""]
parent: "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"
effort: "M"
due: ""
depends: ["[[TASK-0120-Composition-Guides-Move-Into-This-Plugin]]"]
blocks: ["[[TASK-0096-Run-The-Fixes-On-The-Tablet]]"]
related: ["[[FEAT-0012-Guide-Lines-Carry-A-Tag]]", "[[RISK-0005-Drawing-On-A-Users-Layer]]", "[[RISK-0011-One-Plugin-Holds-Both-Kinds-Of-Guides]]"]
tests: ["[[TST-0018-Drawing-Guides-On-Device]]"]
---

# Drawing one kind of guides never removes or misreads the other kind

After this task a user can have perspective guides and composition guides on one page, and redraw or clear either without losing the other. Today "Draw fan" with "Old guides: Replace" empties the whole "Guides" layer, composition guides included.

Every guide line carries a tag, a hidden text in the line's `userData`. A perspective line's tag starts with `pg1|` and a composition line's with `cg1|`. The Supernote gives a plugin only its own tags, so the two halves can read each other's tags now that they are one plugin. The rules below were decided in the design, not by Edwin.

## Definition of Done
- [x] "Draw fan" with Replace keeps every `cg` line on the layer.
- [x] The guides page's Replace keeps every `cg` line, on both ways of removing: the lasso, and the note's file.
- [x] Composition's Replace and Clear keep every `pg` line, on both ways of removing.
- [x] `cg` lines in the lasso are not marks. The other lines are read as before.
- [x] Neither half takes the other's lines for a panel border, at any line width. `pg` lines are never the cross that places the spiral.
- [x] Each rule has a test that fails without it, or a test of behaviour that was already right; Notes says which is which.
- [x] `npm test` and `npx tsc --noEmit` pass, and `npm run lint` shows no new errors.

## Steps
1. **The fan's Replace** (`src/supernote.ts`, about lines 541 to 560, `oldGuidesAction` value `'clear-layer'`).
   - When the layer holds a `cg` line, remove only the perspective guides: lines tagged `pg`, and untagged lines in the old guide pen. `guideElementsToRemove` over the whole page picks exactly those.
   - When the layer holds no `cg` line, nothing changes; the existing tests in `__tests__/device-checks/draw.test.tsx` (about lines 1617 to 1646) stay as they are.
   - When the lines on the layer cannot be read, do not empty the layer. Draw, and treat the old guides as not removed, as the guides page does.
   - The quick way with the lasso (`oldGuidesLasso`, `lassoVerdict`) counts every line on the layer. With `cg` lines on it the count must be of the perspective guides only, or that way must be skipped. It must never delete a lasso that holds a `cg` line.
2. **The lasso marks** (`lassoMarks` in `src/plan.ts`, about line 507). Take out `cg` lines as well as `pg` lines. Tags of other plugins, such as `fg`, stay marks (`__tests__/plan.test.ts`, about line 901).
3. **Composition's Replace and Clear.** `isOwnMark` already keeps other tags. Check the use of `readTag` in `src/composition/supernote.ts` (about line 504): it accepts any plugin's tag, so a lasso that holds a `pg` line could count as all guides. Such a lasso must not be deleted.
4. **Panel borders and crosses.** `pageStrokeKind` (`src/plan.ts`) and `wallKind` (`src/panels.ts`) already skip both tags, so borders need only tests, in both directions and with a wide line. For the cross, test two short `pg` lines that cross in a picked panel. If they are taken for a cross, fix it in `src/composition/`. `src/panels.ts` is a shared file and is not edited here.
5. **README:** one sentence that each kind of guides replaces and clears only its own.

## Notes
- Guides from Perspective Guides 1.2.0 and older have no tag. Composition treats them as the user's thin lines: it never removes them, and they are too thin (under 4 pixels) to be a panel border.
- Guides drawn by the old, separate Composition Guides plugin stay under that plugin's id. This plugin cannot see their tags. What it can and cannot do with those lines is stated in [[RISK-0011-One-Plugin-Holds-Both-Kinds-Of-Guides]], under "Old composition guides stay behind".

## Outcome

Redrawing or clearing one kind of guides now keeps the other kind on the same layer. Checked by computer tests only; the tablet checks are still to run.

What changed:
- "Draw fan" with Replace, on a layer that holds a composition line, removes only the perspective guides and never empties the layer. The same way as on the guides page is used: the lasso first, and the note's file when the lasso holds anything else.
- "Draw fan" with Replace, when the page's lines cannot be read, removes nothing and draws. This holds with or without composition guides, because the plugin cannot tell which it is.
- Composition lines in the lasso are no longer read as marks.
- A line counts as a composition line when its tag starts with "cg", digits and "|" (`isCompositionTag` in `src/tag.ts`). The rest of the tag is not checked, so a doubtful line is kept.
- The README sentence of step 5 was written under TASK-0122.
- The device log's lasso line now reads "N guide lines of the plugin left out".

**What the user loses.** With composition guides on the same layer, the fan's lasso nearly always also takes a composition line, because the fan covers the page. The old fan then goes through the note's file, which empties the Supernote's undo list. The same happens on the guides page when a composition line lies among the old guides. The screen already says so in that case.

Tests that fail without the change (`__tests__/device-checks/two-kinds.test.tsx`, tried on a copy with the change taken out): the four "Draw fan" tests and the two lasso-marks tests. Tests of behaviour that was already right: Replace on the guides page (both ways), borders with wide tagged lines, the cross, and composition's Clear and Replace (`__tests__/composition/draw.test.ts`, last block).

Every call that removes, empties or replaces something:

| Call | Where | Why the other kind is safe |
|---|---|---|
| `clearLayerElements` | perspective, fan Replace | Runs only when the lines were read and none on the layer has a `cg` tag. |
| `deleteElements` | perspective, `takeOff` | Numbers come from `guideElementsToRemove`, which skips `cg` lines. |
| `deleteLassoElements`, old guides | perspective, `lassoOldGuides` | `lassoVerdict` wants exactly the expected count, each with a `pg1` tag of an old drawing. |
| `deleteLassoElements`, old guides | composition, `lassoAway` (Replace, Clear, cleared panels) | `lassoVerdict` wants exactly the group, each with a `cg` tag of an old drawing. |
| `deleteElements` | composition, `drawThroughFile` and `removeGuides` | Numbers come from `oldGuideGroups`, which takes this kind's own tag only. |
| `deleteLassoElements`, new lines | both halves, `placeSticker` | Runs on the selection of the sticker just placed, when it cannot be moved into place. |
| `modifyLayers` | both halves | Sends every layer back with only the open one changed. |
| `insertSticker`, `insertElements`, `insertPageElements`, `insertLayer` | both halves | Add only. |
| `saveCurrentNote`, `reloadFile` | both halves | Write or load the note; they pick no lines. |
| `deleteFile`, `recycleElement` | picture, sticker file, lasso copies | Remove the plugin's temporary files and copies, not lines in the note. |

Composition's white paint over old guides is drawn on the plugin's page only and picks its own tag only (`ownGuides`).

