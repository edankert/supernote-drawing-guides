---
type: "[[task]]"
id: TASK-0122
title: "The plugin is called Drawing Guides and its package is DrawingGuides.snplg"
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
related: ["[[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]]", "[[RISK-0011-One-Plugin-Holds-Both-Kinds-Of-Guides]]", "[[TASK-0115-Lasso-Menu-Item-Says-Perspective-Guides]]"]
tests: ["[[TST-0018-Drawing-Guides-On-Device]]"]
---

# The plugin is called Drawing Guides and its package is DrawingGuides.snplg

After this task the plugin list on the Supernote, the README and the package file say "Drawing Guides". Edwin chose the name on 2026-12-22 and set the next release to 2.0.0. What changes and what stays was decided in the design, not by Edwin.

## Definition of Done
- [x] `npm run build:plugin` writes `build/outputs/DrawingGuides.snplg`, and `unzip -l` on it lists exactly one file ending in `.bundle`. Evidence (2026-12-22): the build made 1.2.26; `unzip -l build/outputs/DrawingGuides.snplg` lists one bundle, `DrawingGuides.bundle`.
- [x] `PluginConfig.json` in the package has the name "Drawing Guides", the pluginID `qy1ef10hdmy5o2cw`, the pluginKey `PerspectiveGuides`, and a versionCode above 101. Evidence (2026-12-22): `PluginConfig.json` inside the 1.2.26 package has these values, with versionCode 102.
- [x] No text on a screen, in a permission request or in the README calls the plugin "Perspective Guides" or "Composition Guides", except where the README explains the old plugins.
- [x] `npm test` and `npx tsc --noEmit` pass, `npm run lint` shows no new errors, and the build passes its own check for the native code. Evidence (2026-12-22): `npx jest --testPathIgnorePatterns /node_modules/ /tools/ .claude/worktrees` (the run `npm test` makes, without the linked worktree) passed 1393 of 1393 tests in 39 suites; `npx tsc --noEmit` was clean; `npm run lint` had 34 errors, the same 34 in `tools/cockpit` as before; the build's native-code check passed.

## Steps
### 1. The build must drop the old bundle
`buildPlugin.sh` copies files into `build/generated` and zips that folder, but never empties it. The folder holds `PerspectiveGuides.bundle` from 2026-12-20. After the rename the package would hold two `.bundle` files. The Supernote takes the first it finds, so the tablet could run the old code under the new name.
- Remove old `.bundle` files from `build/generated` before the new one is written, and stop the build when the package holds more or fewer than one.
- Check that the build fails when a second `.bundle` is in the package.

### 2. What changes

| File | Change |
|---|---|
| `PluginConfig.json` | `name` "Drawing Guides"; `desc` names both kinds of guides and how to start each |
| `package.json` | `name` `DrawingGuides` (the package and bundle take their name from it); `description`; `keywords`; the file name in `install:device` |
| `package-lock.json` | the same name |
| `src/plan.ts` | `NO_LAYERS_MESSAGE` (about line 128), with its test in `__tests__/plan.test.ts` (about line 455) |
| `src/supernote.ts` | the permission texts (about lines 30 and 31) |
| `src/composition/plan.ts` | the recognition-note sentence and `NOTES_ONLY_MESSAGE` (C's lines 128 and 129) |
| `src/composition/supernote.ts` | the permission texts (C's lines 79 and 80) |
| `README.md` | see step 3 |
| `LLM_BRIEF.md`, `SECURITY.md`, `ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/GLOSSARY.md`, `docs/INDEX.md` | the plugin's name, both kinds of guides, and the package path |

The page titles stay: "Perspective guides", "One-point perspective" and "Composition Guides" (`SCREEN_TITLE`) name a page, not the plugin. The four button labels stay.

### 3. README
- The title and first paragraph say that Drawing Guides draws perspective guides and composition guides.
- Add the composition parts of C's `README.md`: the guides, how to draw one, the settings, and the limits. Drop its install and build parts.
- Installing: the file is `DrawingGuides.snplg` from 2.0.0 on. Until 2.0.0 is released, the latest GitHub release still offers `PerspectiveGuides.snplg`, so say which file belongs to which version.
- Say that it replaces Perspective Guides when installed over it. For users of the separate Composition Guides test plugin: clear its guides with that plugin first, then uninstall it, because Drawing Guides cannot clear them.
- The GitHub address stays, because the repo keeps its name. (Edwin decided on 2026-12-23 to rename it with the 2.0.0 release: [[ADR-0003-The-GitHub-Repo-Is-Called-Supernote-Drawing-Guides]].)

### 4. What stays
The pluginID, the pluginKey, `name` and `displayName` in `app.json`, the Kotlin package `com.perspectiveguides`, the check for it in `buildPlugin.sh` (about line 738), `ios/`, the repo folder and the GitHub repo. The pluginKey must equal the name in `app.json`, or the plugin does not start. Never delete `PluginConfig.json`: the build would then make a new pluginID, and the Supernote would see a different plugin.

### 5. Version
Test builds go on from 1.2.26 with `npm run build:plugin`. The release build sets the version itself: `PLUGIN_VERSION=2.0.0 npm run build:plugin`. Do not build 2.0.0 in this task.

### 6. Change note
Write one `CHG-*` note for the merge and the new package name.

## Notes
- `CLAUDE.md` names `build/outputs/PerspectiveGuides.snplg` under "Project-specific notes". It is an instruction file, so changing that line needs Edwin's or the main session's say.
- `docs/images/lasso-draw-guides.png` is retaken on the tablet in [[TASK-0096-Run-The-Fixes-On-The-Tablet]].
- InkHub's title and package name are changed by hand when 2.0.0 is published there. That is part of the release, not of this task.

## Outcome
The plugin is called Drawing Guides, and build 1.2.26 of `DrawingGuides.snplg` is in the tablet's `MyStyle` folder (md5 `fa6d5bd6ed268b1648c16db0dda23259`, the same on the Mac and the tablet). Edwin has not installed it yet, so the task stays `doing` until the tablet run ([[TASK-0123-Run-Drawing-Guides-On-The-Tablet]], [[TST-0018-Drawing-Guides-On-Device]]).

- `buildPlugin.sh` now deletes old `.bundle` files under `build/generated` before it writes the new one (`remove_old_bundles`). After zipping it stops unless the package holds exactly one (`verify_package_has_one_bundle`), and it also stops when the zip cannot be made. `__tests__/build-bundle.test.ts` runs both functions on temporary folders with zero, one and two bundles. No real build was run.
- Run on 2026-12-22, with TASK-0121 partly in the same tree: `npx jest --testPathIgnorePatterns /node_modules/ /tools/ .claude/worktrees` gave 38 suites and 1377 tests passing (before: 37 and 1372). `npx tsc --noEmit` was clean. `npm run lint` had the same 34 errors as before. The later run with all of TASK-0121 is under the fourth box.
- The README says the composition guides come with 2.0.0, which is not released. It leaves out the old README's "not yet tried on a Supernote" warning, because 2.0.0 is released only after the tablet run.
- The README's sentence on "Draw fan" with Replace describes TASK-0121's rule: it empties the "Guides" layer, unless composition guides are on it.
- The recognition-note and PDF sentences of the composition half were reworded, not only renamed: the PDF one now reads "Drawing Guides draws composition guides in notes only, not in a PDF."
- The change note of step 6 is [[CHG-20261222-Composition-Guides-Join-The-Plugin-Now-Called-Drawing-Guides]].
- `buildPlugin.ps1`, the Windows build script, still does not remove old bundles or check the count.
