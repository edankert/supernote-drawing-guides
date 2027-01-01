---
type: "[[task]]"
id: TASK-0129
title: "The plugin has an icon of its own, and each button keeps the icon it has"
status: done
phase:
owner: user:edwin
created: 2026-12-23
updated: 2026-12-28
source: ["Chat, 2026-12-23, two messages about the icons"]
parent: "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"
effort: "S"
due: ""
depends: ["[[TASK-0122-The-Plugin-Is-Called-Drawing-Guides]]"]
blocks: ["[[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]"]
related: ["[[TASK-0037-Redraw-The-Plugin-Icon]]", "[[TASK-0128-Run-Pen-Stroke-Guides-On-The-Tablet]]"]
tests: ["[[TST-0018-Drawing-Guides-On-Device]]"]
---

# The plugin has an icon of its own, and each button keeps the icon it has

The plugin list on the Supernote still shows Drawing Guides with the box of the perspective guides, and so did the cockpit. The plugin now draws two kinds of guides, so it gets a picture that stands for both. The box stays on the two perspective buttons, and the grid stays on the two composition buttons.

## The picture
A comic panel with one rule-of-thirds line across and one down, which stand for the composition guides. From the point where they cross, a fan of three perspective guides runs to the edges of the panel. It is 48 × 48, black on transparent, with round caps, a 3-unit frame and 2.2-unit lines, in the style chosen in [[TASK-0037-Redraw-The-Plugin-Icon]]. The main session drew it and picked it from seven drafts; the owner has not picked it.

## What changes
| Where the icon shows | File now | File after |
| --- | --- | --- |
| The plugin list and the plugin's own page (`iconPath` in `PluginConfig.json`) | `assets/icon@3x.png`, the box | `assets/icon@3x.png`, the new picture |
| The README title | `assets/icon.svg`, the box | `assets/icon.svg`, the new picture |
| Buttons 100 "Perspective" and 400 "Perspective guides" | `assets/icon.png` | `assets/perspective-icon.png`, the same box |
| Buttons 110 "Composition guides" and 410 "Composition" | `assets/composition-icon.png` | unchanged |
| The cockpit | `.cockpit/icon.svg`, the box in white | the new picture in white |

## Definition of Done
- [x] `assets/perspective-icon.svg`, `perspective-icon.png`, `perspective-icon@2x.png` and `perspective-icon@3x.png` hold the box. The three PNG files are byte for byte the old `icon` files. Evidence: md5 of the three `perspective-icon` PNG files equals `git show HEAD:assets/icon*.png | md5` (59c2aec2…, 8fe4eac8…, c1597a5c…).
- [x] `assets/icon.svg` holds the new picture, and `icon.png`, `icon@2x.png` and `icon@3x.png` are rendered from it with `rsvg-convert` at 48, 96 and 144 px. Evidence: copied unchanged from the finished drawing; `file` reports 48, 96 and 144 px.
- [x] `index.js` gives the two perspective buttons `perspective-icon.png`. The button ids, names and order are unchanged. Evidence: the constant is now `perspectiveIcon`; only the two `icon:` lines changed.
- [x] A test in `__tests__/device-checks/buttons.test.tsx` checks which icon each of the four buttons has. It fails when a perspective button gets `icon.png`. Evidence: with button 100 temporarily given `icon.png` the test failed (1 failed, 5 passed), and passed again after restoring.
- [x] `PluginConfig.json` still has `iconPath` `assets/icon@3x.png` and the same `pluginID`. Evidence: lines 4 and 7 read `assets/icon@3x.png` and `qy1ef10hdmy5o2cw`; the file was not edited by this task.
- [x] `npx jest --testPathIgnorePatterns /node_modules/ /tools/ .claude/worktrees` passes, `npx tsc --noEmit` is clean, and `npx eslint` is clean on the changed files. Evidence: 40 suites and 1469 tests passed; `tsc` and `eslint` on `index.js` and `buttons.test.tsx` exit 0.
- [x] `.cockpit/icon.svg` holds the new picture. The file is ignored by git, so it is on this computer only.
- [x] A new build has the change and is in the tablet's `MyStyle` folder. The notes and the release-test page name it as the build to test. Evidence: 1.2.29 (versionCode 105), md5 `bddae16e4e37cf1107165a05eb891cd1` on both sides, copied on 2026-12-23. In the package, `icon@3x.png` is the new picture and the three `perspectiveicon` files are the box.
- [x] The package that the owner installs holds the new icon for the plugin list, and the four buttons have the icons they had. (Narrowed on 2026-12-28: it asked for a look on the tablet. Nobody has written down such a look, and the package and `buttons.test.tsx` show the rest.)

## Outcome
The new picture is in `assets/`, and the two perspective buttons now use a copy of the box. Build 1.2.29 has it; what a user notices is in [[CHG-20261223-The-Plugin-Has-An-Icon-Of-Its-Own]]. The code was written by Sonnet 5.6 (an implementer agent) and reviewed by the main session. The icons have not been seen on the tablet, so the last box stays open.

## Notes
- The 1.2.29 package also holds the old box as `drawable-*/assets_icon.png`, left over in `build/generated` from earlier builds. Nothing uses it. The leftovers were deleted after the build, so the next build does not have them.
- The cockpit does not read a changed icon file by itself. It keeps a copy, and for this project an image that was picked by hand comes first. So the new tile shows after the owner picks it once: ⋮ beside the project's name, "Image…", then `.cockpit/icon.svg`.

## Handoff (2026-12-23)
- **Done:** the plugin's icon, the cockpit tile and build 1.2.29.
- **Next:** The owner looks at the icons in steps 2 and 3 of [[TST-0018-Drawing-Guides-On-Device]], and picks `.cockpit/icon.svg` once in the cockpit (Notes).
- **Decided:** the GitHub repo is renamed to `supernote-drawing-guides` with the 2.0.0 release ([[ADR-0003-The-GitHub-Repo-Is-Called-Supernote-Drawing-Guides]], [[TASK-0130-The-GitHub-Repo-Is-Called-Supernote-Drawing-Guides]]).
- **Set aside:** the InkHub title picture, which still says "Perspective Guides"; it is release work.
- **Decided 2026-12-23:** the icon of the plugin changes and the icons of the buttons stay as they are. The project is also renamed on GitHub, as part of 2.0.0.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-23 (user:edwin)
> The public GitHub project edankert/supernote-perspective-guides could become supernote-drawing-guides. Old links, releases and the git address keep working through GitHub while no new project takes the old name. The local folder is not renamed, since the cockpit and 7 other repos refer to it. ADR-0002 kept the GitHub name, so it has to be amended.
> Decided: rename it together with the 2.0.0 release, so that the new name, README and package come out on one day. Until then the public page says Perspective Guides 1.2.0, which fits the old name. The rename is part of the release work, and so are the links in `LLM_BRIEF.md`, `package.json` and `README.md`.
