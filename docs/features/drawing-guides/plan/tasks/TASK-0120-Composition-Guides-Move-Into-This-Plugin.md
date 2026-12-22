---
type: "[[task]]"
id: TASK-0120
title: "The composition guides, their pages and their two buttons are in this plugin"
status: doing
phase:
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
source: ["Edwin, 2026-12-22: \"Merge the composition guides into the perspective guides and name it drawing guides from now on. The next release is then 2.0.0 (Ink hub allows to change the title and I assume the package-file-name can be changed as well, is there anything in the plugin packaging that sets an id or something?)\""]
parent: "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"
effort: "L"
due: ""
depends: []
blocks: ["[[TASK-0096-Run-The-Fixes-On-The-Tablet]]"]
related: ["[[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]]", "[[ISS-0012-Two-Files-Hold-The-Calls-To-The-Supernote]]", "[[RISK-0010-Copied-Panel-Files-May-Change-In-Their-Own-Repos]]"]
tests: ["[[TST-0018-Drawing-Guides-On-Device]]", "[[TST-0019-Composition-Guides-On-Device]]"]
---

# The composition guides, their pages and their two buttons are in this plugin

After this task the plugin shows four buttons instead of two, and the two new ones open the pages of the Composition Guides plugin. That plugin's code is copied from `../supernote-composition-guides`, called C below; this repo is called P. No guide, setting or text of either half changes here.

The layout below was decided in the design, not by Edwin.

## Definition of Done
- [x] The four buttons are registered as in the table of [[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]], and each opens its own page.
- [x] The first press after the plugin starts opens the right page. Pressing the same button twice, and going from any button to any other, each opens the page afresh.
- [x] A press with an unknown number opens nothing and changes nothing. Today every number except 400 opens the fan page.
- [x] Choices that are remembered between openings (colour, width, ticks, last panel settings) are still remembered after the other half was used.
- [x] Composition reads the template with P's Kotlin reader. No Kotlin file is added.
- [x] Every file that both plugins share exists once, in `src/`.
- [x] The composition tests run in P and pass, together with all of P's own tests.
- [x] `npm test`, `npx tsc --noEmit` and `cd android && ./gradlew :app:testDebugUnitTest` pass, or fail only where they failed before this task; Notes says which. `npm run lint` shows no new errors (it had 34 on 2026-12-22).

## Steps
### 1. Copy the files
Copy from C's working folder. C has no commits; the state of 2026-12-22 is also kept there as git ref `refs/backup/before-merge-2026-12-22`. Do not edit C.

| From C | To P | Change |
|---|---|---|
| `App.tsx` | `src/composition/CompositionScreen.tsx` | see step 3 |
| `src/plan.ts`, `src/guides.ts`, `src/supernote.ts`, `src/GuidePage.tsx`, `src/Preview.tsx` | `src/composition/`, same names | import paths; see step 4 |
| `src/geometry.ts` | `src/geometry.ts`, replacing P's one-line file | none: byte for byte |
| `src/PanelPicker.tsx` | `src/PanelPicker.tsx` | none: byte for byte |
| `assets/icon.png`, `icon@2x.png`, `icon@3x.png`, `icon.svg` | `assets/composition-icon.png`, `composition-icon@2x.png`, `composition-icon@3x.png`, `composition-icon.svg` | name only |

Do not copy `src/panels.ts`, `src/pixels.ts`, `src/DropDown.tsx` or `src/pako.d.ts`: P has the same bytes. Do not copy C's `android/`, `scripts/`, `buildPlugin.sh` or `PluginConfig.json`. C has no npm dependency that P lacks.

### 2. Buttons
- `src/buttons.ts` gets `BUTTON_COMPOSITION = 410` (lasso) and `BUTTON_PICK_PANEL = 110` (toolbar). In C these are 100 and 101. C's 100 is its lasso button, while P's 100 is the toolbar button, so do not match them by number.
- `index.js` registers them after the two that exist, whose ids, labels and options stay as they are:
  - 110: type 1, `['NOTE']`, name `Composition guides`, `showType: 1`.
  - 410: type 2, `['NOTE']`, name `Composition`, `editDataTypes: [0, 2, 5]`, `showType: 1`.
  - Both use `assets/composition-icon.png`.

### 3. One listener, two screens
- Move the screen in P's `App.tsx` to `src/PerspectiveScreen.tsx`. The new `App.tsx` holds the only `registerButtonListener` call and shows `PerspectiveScreen` for 100 and 400, and `CompositionScreen` for 110 and 410.
- `App` passes each press to the screen as its button number and a counter that rises with every press. The screen runs its opening code when it first shows and again when the counter changes. Without the counter, a second press of the same button would do nothing.
- The opening code is what each listener does today: in P the body of `onButtonPress`, in C `openMain(true)` for the lasso button and `openMain(false)` for the toolbar button.
- Only the screen in use is on the page. The remembered choices are module variables in both screens, so they outlive the switch. A read or draw still running in the screen that went away must not change the new one or close the plugin; C guards this with `session.run`, P with `openings`. Check that both guards also hold after the screen has gone.
- The two screens keep their own title bar and styles. Joining them is not part of this task.

### 4. The Kotlin reader
`TEMPLATE_DECODER_MODULE` in `src/composition/supernote.ts` (about line 862) becomes `'PerspectiveTemplateDecoder'`. The two readers give the same answer; only their names differ.

### 5. Tests
- Move C's tests to `__tests__/composition/` and correct their imports: `draw`, `geometry`, `guides`, `listWindow`, `nativeTemplate`, `oldGuides`, `panels`, `panelSearch`, `panelSettings`, `pixels`, `plan`, `preview`, `screen`, `titleBar`, `whiteGuides`. Do not move `dropDown` (the same bytes as P's), `bumpVersion` or `installDevice`.
- `nativeTemplate.test.ts` (about lines 149 to 155) checks the module name, a Kotlin path and a package name. Point these at P's.
- Several of these tests mock `sn-plugin-lib` themselves, while P has `__mocks__/sn-plugin-lib.ts`. Their own mock wins in their file; keep it.
- `__tests__/device-checks/buttons.test.tsx` keeps one button per type. There are now two of each, so look them up by id and check all four.
- New screen tests: each of the four numbers opens its own page; an unknown number opens nothing; the same number twice reads the page twice; perspective, then composition, then perspective keeps a changed choice; a composition read that ends after the switch changes nothing.
- `__tests__/shared-files.test.ts`: add `src/PanelPicker.tsx` and `src/geometry.ts` to `COPIES` with their hashes and today's date. Take `supernote-composition-guides` out of `SIBLINGS`, because it gets no new work and the next shared change would fail against it.

### 6. Docs
`docs/ARCHITECTURE.md` and `LLM_BRIEF.md` say where the composition code lives and that `App.tsx` only picks the screen. The README text belongs to [[TASK-0122-The-Plugin-Is-Called-Drawing-Guides]].

## Notes
- Do not make a package for the tablet from this task alone. Until [[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]] is in, "Draw fan" with Replace deletes composition guides.
- Leave the working-tree changes of other tasks as they are; many files here are uncommitted.
- The two files named `supernote.ts` stay two files: [[ISS-0012-Two-Files-Hold-The-Calls-To-The-Supernote]].

## Outcome
The plugin registers four buttons, and the two new ones open the composition pages, which now live in `src/composition/`. `App.tsx` holds the only button listener; the perspective screen moved to `src/PerspectiveScreen.tsx`. Nothing has run on the tablet: the checks are [[TST-0018-Drawing-Guides-On-Device]] and [[TST-0019-Composition-Guides-On-Device]].

**Test runs** (before, then after):
- `npx jest`: 39 suites and 1641 tests passed, then 55 suites and 2153 tests passed. Both counts include the suites under `.claude/worktrees/`.
- `npx tsc --noEmit`: passed both times.
- `npm run lint`: 34 errors and 1679 warnings both times, the errors all in `tools/cockpit/`.
- `./gradlew :app:testDebugUnitTest`: passed both times; 15 tests, 0 failures after.

**Readings and changes beyond a plain copy:**
- Before any press the view shows the fan page, as the old `App.tsx` did, so there is a ✕ if a press never arrives.
- "Number of lines" and the perspective line colour are not remembered. They are reset when the screen is built again, as before ([[TST-0005-Redesigned-Guides-Screen-On-Device]] step 5), and using the other half builds it again. The colour in the list above is the composition colour, which is remembered.
- The perspective draw had no guard against closing the plugin after its screen was left; it has one now. The composition guard did not hold in some steps after the page opened again (`readTemplateFor`, `startReads` and the draw compared against the old session); a left session is now marked retired.
- A composition read that was already waiting for the page still asks for the lasso box and the layers after the switch, and then stops. It changes nothing on the screen.
- `Point`, `Rect`, `Segment`, `Size`, `pageRect` and `clipToPage` are defined once, in `src/geometry.ts`. `showsMoreBelow` and `MORE_BELOW_HEIGHT` are still defined in both `src/plan.ts` and `src/geometry.ts`, with the same behaviour.
- The composition texts that say "Composition Guides" (the permission messages, two refusals and the page title) are unchanged.
