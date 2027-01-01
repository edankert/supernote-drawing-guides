---
type: reference
id: ARCH
status: active
owner: group:maintainers
created: 2026-01-26
updated: 2026-12-22
tags: [architecture]
---

# Architecture (Reference)

Drawing Guides is a Supernote plugin that draws perspective guides and composition guides. A plugin is a React Native app that PluginHost, a Supernote system app, runs inside the NOTE and DOC apps. The plugin talks to the device through `sn-plugin-lib`. It has no server and no internet access; everything happens on the tablet.

## The five buttons
`index.js` registers them, and `src/buttons.ts` holds their ids. `App.tsx` holds the only button listener and only picks the screen: `src/PerspectiveScreen.tsx` for the two perspective buttons, `src/composition/CompositionScreen.tsx` for the two composition buttons, `src/OvalScreen.tsx` for "Oval". Each press reaches the screen as the button's number and a counter, so a second press of the same button opens the page afresh. The device remembers a button by its id, so the ids never change.
- **"Perspective"**, in the lasso menu of notes and documents. It shows when the selection holds straight lines, with or without handwriting. It opens the guides screen.
- **"Perspective"**, in the toolbar of notes and documents. It opens a smaller screen that draws one fan of lines from a point a little above the middle of the page.
- **"Composition"**, in the lasso menu (id 410) and in the toolbar (id 110), in notes only. Both open a picture of the page where panels are picked and given composition guides; the lasso button also picks the panel under the lasso.
- **"Oval"**, in the lasso menu of notes and documents (id 420). It draws circles in perspective, and nothing else does.

## What happens when the user draws guides
1. **Read the selection.** `readLassoShapes` in `src/supernote.ts` asks the device for the straight lines inside the lasso.
2. **Read the marks.** `readMarks` in `src/marks.ts` turns those lines into vanishing points and frames. A mark is a cross, a box in perspective, two long lines that cross, or a horizon with lines across it. A frame is a level rectangle of four lines. Lines the plugin drew itself are left out.
3. **Show the screen.** `guidesScreenState` in `src/plan.ts` decides which rows show for these marks and what each text says. `src/PerspectiveScreen.tsx` only lays the rows out.
4. **Find the panel.** When the user drew no frame, `prepareTemplateRegion` in `src/supernote.ts` finds the panel around the marks. It reads the template's picture, a PNG unpacked with `pako`, and the lines on the layer chosen under "Panel edges". `src/pixels.ts` turns both into a grid of cells and floods outward from the marks until it meets ink. The first draw on a page with a template takes about 45 seconds instead of about 20 because of this read; later draws reuse it until the Supernote restarts the plugin.
5. **Make the lines.** `guideLines` (straight) or `curvedGuides` (curved) in `src/guides.ts` make the guides for the rectangle of the panel. They use the fans in `src/perspective.ts` and the floor grid in `src/grid.ts`. `paintGuides` and `paintCurves` give each line its colour and width, and `cutGuides` and `cutCurves` in `src/plan.ts` cut the lines at the panel's edges.
6. **Draw them.** `drawSegments` in `src/supernote.ts` saves the note, removes the plugin's old guides in the panel when "Old guides" is Replace, makes the layer when it is new, makes one element per line and puts them all on the page as one sticker. When the Supernote refuses or drops the sticker, the same elements go in through the note's file and the note reloads. In a standard note each element is a pen stroke (`src/penStrokes.ts`), which the Supernote writes in about a quarter of the time of a straight line element; in a PDF and a real-time recognition note it is a straight line element. A curve is one element with many points.

## What happens when the user draws ovals
`readOvalSources` in `src/supernote.ts` reads the lasso. When it holds shapes of four joined straight lines (`drawnShapes` in `src/marks.ts`), each gets an oval (`src/ovals.ts`) and the page is not read. Where two shapes share a line, `ovalsApart` in `src/ovals.ts` compares where their ovals touch it; when the points are clearly apart, the screen says the lines are not in correct perspective. When it holds none but has pen strokes or a stored circle, the plugin's guides on the page are read, the vanishing points are found from them (`src/vanishingPoints.ts`) and the rough oval is put right (`src/roughOval.ts`). The ovals carry the tag `pg1|…|oval`; "Old guides: Replace" leaves them.

## Source files
- `index.js`: plugin entry; registers the view and the five buttons.
- `App.tsx`: the only button listener; picks the screen for the button pressed.
- `src/PerspectiveScreen.tsx`: the perspective guides screen and the fan screen.
- `src/OvalScreen.tsx`: the oval screen.
- `src/screenState.ts`: what those screens do alike: a fresh opening for each press, the layers, the squares, the end of a draw and the line colour and width. `src/FormRows.tsx` holds the rows they share.
- `src/composition/`: the composition guides. `CompositionScreen.tsx` is the main page, `GuidePage.tsx` the guide page, `Preview.tsx` the lines over a picture, `guides.ts` the lines of each guide, `plan.ts` the choices, texts and rules, `supernote.ts` its calls to `sn-plugin-lib`.
- `src/Look.tsx`: the look of Supernote's own Sticker plugin that every screen uses: the title bar, the status band under it, the ticks and tick boxes, and the sizes and colours. It imports nothing of this plugin, so the other plugins copy it unchanged.
- `src/PanelPicker.tsx`: the picture of the page and its rows, used by the composition screens.
- `src/geometry.ts`: points, rectangles and the fitting of a picture, used by both halves.
- `src/marks.ts`: reads lassoed lines as vanishing points and frames, and tells the plugin's own guides from the user's lines.
- `src/perspective.ts`: the fan of lines from one vanishing point.
- `src/guides.ts`: the guides for any number of vanishing points inside one rectangle, straight and curved.
- `src/grid.ts`: the lines across the floor for the floor grid.
- `src/pixels.ts`: reads a PNG into a grid of cells, finds the region around a point, and cuts lines against it.
- `src/plan.ts`: the screen's choices, texts and rules: which rows show, the layer rules, what a redraw removes, the progress line.
- `src/supernote.ts`: the perspective half's calls to `sn-plugin-lib`.
- `src/stickerPlace.ts`: where the selection box of a new sticker goes, also on a landscape note; both halves use it.
- `src/penStrokes.ts`: makes a guide as a pen stroke and reads the points of our own strokes back; both halves use it.
- `src/elementPoints.ts`: the points of a guide on the page, whether it is a pen stroke or a straight line element; no device calls.
- `scripts/bump-version.js`: raises the version before each build.
- `PluginConfig.json`: plugin name, description, icon, permissions and `pluginID` (never change the id).
- `assets/`: the plugin's icon (`icon.svg`) and the buttons' icons (`perspective-icon.svg` and `composition-icon.svg`), each with the PNG sizes made from it. `docs/images/`: the pictures in the README.
- `android/`: generated by the React Native template, plus `android/app/src/main/java/com/perspectiveguides/TemplateDecoderModule.kt`, a native module that decodes the template picture (FEAT-0016); `npm run build:plugin` builds it into `app.npk`. `ios/`: generated; the plugin build does not use it.
- `docs/`, `tools/`: project-os documentation system.

## Rules the code keeps
- **Device calls stay in one file.** Only `src/supernote.ts`, `src/composition/supernote.ts` and `src/penStrokes.ts` import `sn-plugin-lib`, apart from the button registration in `index.js` and the button listener in `App.tsx`. The other files are plain maths, so the unit tests run them on a computer.
- **Coordinates are page pixels.** The origin is the top-left corner, x runs right and y runs down. The page is 1920 × 2560 pixels. `sn-plugin-lib` is pinned to 0.2.5, because 0.1.65 and earlier use the pen digitiser's units instead.
- **Guides are recognised by their hidden tag, and old untagged ones by their pen.** Every new guide carries a tag in its `userData`; a pen stroke without it is never taken for a guide, so every pen-stroke guide has one. The tags start with `pg1|` for perspective and `cg1|` for composition. Each half removes only its own tagged lines, and neither reads a tagged guide as a mark. Perspective guides from 1.2.0 and older have no tag: an untagged line 100 or 200 wide in black, dark grey or light grey is taken for one (`isPluginGuide` in `src/marks.ts`), and Replace removes it when it lies in the panel on the guides' layer.
- **Everything is a line.** A plugin can add lines and a few closed shapes, and cannot fill an area. Each line is one element, and each element costs time: a draw takes about 20 seconds.
- **Permissions.** File read and file write only (`SECURITY.md`).

## Tests
- Unit tests: `npm test` (Jest, `__tests__/`). They cover the maths and the screen's rules, not the device calls.
- Checks on a Supernote: the acceptance notes under `docs/tests/acceptance/`, run with the owner.

## Build and install
- Build the plugin package: `npm run build:plugin`. It raises the plugin version (`versionCode` by one and the last number of `versionName` by one, in `PluginConfig.json` and `package.json`), then runs `./buildPlugin.sh`, which writes `build/outputs/DrawingGuides.snplg`. Every build gets a new version, so the device always sees an update. `PLUGIN_VERSION=1.0.0 npm run build:plugin` sets an exact version name instead (not lower than the current one); `versionCode` still rises by one.
- Copy the package to a Supernote connected by USB: `npm run install:device` (`adb push` to `MyStyle`, then compares checksums).
- Install: copy the `.snplg` file to `MyStyle` on the device, then Settings → Apps → Plugins → Select Plugin Package.
- A release is a `REL-*` note under `docs/releases/`, a git tag such as `v1.1.0`, and a GitHub release with the `.snplg` file attached.
