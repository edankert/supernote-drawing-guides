---
type: "[[task]]"
id: TASK-0156
title: "The screens warn before a draw does something unexpected"
status: done
phase:
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Edwin, 2026-12-28, in supernote-comic-panels, passed on by its session: \"make sure this new warning message is communicated to the other plugins and implemented there as well in the same way.\""]
parent: "[[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0155-The-Band-Can-Show-A-Warning]]", "[[TASK-0154-Undo-Works-After-Replacing-Guides-At-The-Page-Edge]]", "[[ISS-0015-No-Undo-When-Both-Kinds-Of-Guides-Share-A-Panel]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# The screens warn before a draw does something unexpected

The band under the title bar shows a warning, a black triangle with "!" and bold text, before a draw does something the user may not expect or cannot take back. The rule for every plugin is in supernote-plugins-common, `docs/reference/REF-0008-Screens-Shared-By-The-Plugins.md`, "A warning in the band". The session of Comic Panels passed it on, with Edwin's words in `source`.

## Which messages are warnings here
| Message | Screens | Warning? |
|---|---|---|
| Undo will not bring the old guides back (new) | perspective, composition | Yes, when the page as it was read shows that the draw must take old guides out through the note's file |
| "The guides of 1 panel are not drawn: …" | composition | Yes: Draw leaves out something the user set up |
| What was found, what to tap, what Draw will do | all | No, a hint |
| Why Draw is grey, such as "No guide line fits inside the panel." | all | No |
| Something could not be read, such as the template | all | No, an error |
| The line about a recognition note or a document, in the place of the layer row | perspective, fan | No change: it is not in the band |

Undo in a document (PDF) gets no warning: nobody has tried it, and the notes disagree ([[FEAT-0015-Undo-A-Drawing-With-One-Tap]], open question 2).

## The undo warning
- The draw decides by what the lasso around the old guides holds. The warning uses the same rules on the elements the screen has already read, so it adds no read of the page that the user waits for.
- It shows only with "Old guides: Replace" and old guides that this draw would remove. It goes when the user picks Keep, another layer, or anything else that makes undo work.
- The fan screen has no undo warning. It does not read the page, and the read takes about 6 s on a busy page.
- When the page was not read, or the answer is not sure, there is no warning. The device log still says after the draw what happened.

- The other pen strokes on the guides' layer are read after the page, with nothing waiting for them. Above 500 of them (`MAX_STROKES_BESIDE`, about 1 s) none is read and there is no undo warning. The tap on Draw stops the read.

## The words
| Case | Warning |
|---|---|
| Old guides are replaced | Undo will not bring the old guides back. To keep them, set "Old guides" to Keep. |
| A cleared panel is among them (composition) | Undo will not bring the removed guides back. |
| Panels whose guides are not drawn (composition) | The guides of 1 panel are not drawn: with these Panel layers its tap is in no panel. |

## Definition of Done
- [x] Both messages of the table show as a warning on the screens named there, and no other message does. (`two-kinds.test.tsx`, `composition/screen.test.tsx` and `composition/panelPickerBand.test.tsx`; the diff was read in the main session on 2026-12-28)
- [x] Tests: the undo warning shows for a panel with both kinds of guides and for the user's own stroke between the old guides; it does not show for a fan over a fan, with Keep, or on an empty page. In each case the draw that follows in the in-memory note agrees with the warning. (`two-kinds.test.tsx`: each case also draws, and the result agrees with the warning)
- [x] `npm test`, `npx tsc --noEmit` and eslint are clean, and a build has it. (2026-12-28, main session: 46 suites and 1737 tests pass, tsc clean, eslint 0 errors; build 1.2.50)
- [x] Edwin has seen a warning on the tablet. (Edwin, 2026-12-28, on 1.2.50: "The warning shows on 1.2.50, and Keep removes it")
- [x] The findings of the independent review are fixed. (Round 2, 2026-12-28: approved; finding 3 is withdrawn, because the case cannot occur)

## Review findings and what was done (2026-12-28)
Two independent reviewers asked for changes. Neither found wrong behaviour in the claims they checked.

| # | Finding | What was done |
|---|---|---|
| 1 | No test failed when the tap on Draw no longer stopped the stroke read on the composition screen | A new test in `two-kinds.test.tsx` |
| 2 | That stop ended with the draw, so a late batch could let the read go on | It now lasts until the next page read, as on the perspective screen; the same test covers it |
| 3 | A circle shape of the user's between the old guides gave no warning | Nothing to fix: nothing on the Supernote makes such a shape. Edwin, 2026-12-28: "circle or ellipse ... why do you thing this is something I can create?" A circle drawn by hand is a pen stroke, and those do give the warning. The code for it in 1.2.51 is out again in 1.2.52, and a test draws a circle by hand |
| 4 | An outdated heading in `two-kinds.test.tsx` | Renamed |
| 5 | No test failed when the composition screen read more than 500 strokes | A new test |
| 6 | No test failed when the perspective screen warned while Draw is off | A new test, with no guide line that fits the panel |
| 7 | No test failed when, with no lines to draw, the composition screen counted more than the cleared panels | A new test in `composition/screen.test.tsx` |
| 8 | A read that failed halfway counted as nothing read | The strokes read before it count |

## Outcome (2026-12-28)
Done in build 1.2.52 (versionCode 128, md5 `f16037fc26e49f24f372b98c7328be61`), which is in `MyStyle` on the tablet. 46 suites and 1746 tests pass, tsc is clean, and eslint gives 0 errors. Edwin saw the warning on 1.2.50; the later builds change nothing a user sees.

Set aside: a warning on the fan screen, because the read of the page takes about 6 s there. Left over, older than this task: `src/marks.ts` still reads a circle shape as the fish-eye circle, which cannot occur either.
