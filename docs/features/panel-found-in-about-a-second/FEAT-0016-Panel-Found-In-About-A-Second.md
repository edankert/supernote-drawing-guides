---
type: "[[feature]]"
id: FEAT-0016
title: "The panel is found in about a second: the template picture is decoded natively"
status: done
phase:
owner: user:edwin
created: 2026-12-18
updated: "2026-12-18"
source: ["Chat, 2026-12-18, the go-ahead for the proposal on cockpit card 8507d776400e to probe native PNG decoding", "Chat, 2026-12-18, the reason for it", "Cockpit card 8c18a0df0ab1, 2026-12-18: TASK-0099 now, in 1.3.0, without TASK-0100"]
goal: "The first draw on a template page after the plugin starts takes about a second to read the template, not 26 seconds, because Android decodes the template picture natively and the plugin no longer unpacks it in JavaScript."
requirements: []
tasks: ["[[TASK-0097-Probe-Native-Template-Decoding]]", "[[TASK-0098-Run-The-Native-Decode-On-The-Tablet]]", "[[TASK-0099-Native-Decoding-In-Every-Panel-Plugin]]", "[[TASK-0100-Remember-Template-Ink-Maps-And-Read-Early]]", "[[TASK-0101-Fix-The-Review-Findings-Of-The-Native-Decode]]", "[[TASK-0102-Test-The-Kotlin-Decoder-On-The-Mac]]", "[[TASK-0103-Ship-Only-The-Plugins-Own-Native-Code]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: "independent-reviewer x2 (model:claude-opus-5-5, clean context)"
review_date: "2026-12-18"
review_verdict: "approved"
review_round: "2"
related: ["[[FEAT-0006-Panels-Drawn-On-The-Page]]", "[[RISK-0004-Png-Decoding-Dependency]]", "[[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]]", "[[RISK-0002-Line-Insert-Speed]]", "[[TASK-0016-Probe-Page-Pictures]]", "[[TASK-0017-Guides-Stop-At-Template-Lines]]", "[[TASK-0044-One-Page-Read-Per-Draw]]", "[[TASK-0046-Show-Progress-While-Drawing]]", "[[FEAT-0009-Panel-Edges-From-Several-Layers]]"]
---

# The panel is found in about a second: the template picture is decoded natively

## Goal
The first draw on a template page after the plugin starts spends about 26 seconds reading the template. This feature brings that down to about a second by letting Android decode the template picture in native code, instead of the plugin decoding it byte by byte in JavaScript. It starts with a probe: a small native module, built with `npm run build:plugin`, that the owner runs on the tablet. Only if the probe passes does the plugin switch for good.

The probe passed on the tablet on 2026-12-18: the template read took 573 ms instead of 25 s, with the same ink map ([[TASK-0098-Run-The-Native-Decode-On-The-Tablet]]). It was then decided to put the feature into 1.3.0 and to drop [[TASK-0100-Remember-Template-Ink-Maps-And-Read-Early]] (cockpit card 8c18a0df0ab1). [[TASK-0099-Native-Decoding-In-Every-Panel-Plugin]] finishes it.

> [!note] Decided — 2026-12-18
> The proposed probe of native PNG decoding goes ahead.

> [!note] The reason — 2026-12-18
> The settings screen of Composition Guides shows the page with its panels almost at once, although it must read the same data. Finding the panels from that data afterwards is slow. So a faster way to read it is needed. One question with it: is the JavaScript library needed, or can the plugin have code of its own for this?

The decision answers the proposal on cockpit card 8507d776400e: plan a probe of native PNG decoding to replace the 26-second JavaScript decode of the template picture.

## Findings (checked 2026-12-18)
- **Where the 26 seconds go.** The 1.2.0 release test log shows "PGTIME panel: template 26270 ms", made of "template unpack 12019 ms, unfilter 13446 ms". Everything else in a draw is small next to it: a cached template read takes 0 to 24 ms, `getElements` 30 ms to 2.2 s, the flood fill about 590 ms, and cutting the guides 255 to 308 ms.
- **When it happens.** The template is read on the first draw per template after each plugin start. The result is kept in `inkMaps` in `src/supernote.ts`, which is module memory, so a restart loses it.
- **The picture.** The SDK renders the template to a 1920 × 2560 RGBA PNG, about 20 MB once unpacked.
- **Writing our own JavaScript decoder would not help.** The question was whether the plugin could do without the JavaScript library. Only half of the time is the library: `pako` unpacks the data in 12 s. The other half, the row unfilter (13.5 s, `inkMapRows` in `src/pixels.ts`), is already the plugin's own code, and it is just as slow. The cause is the tablet's JavaScript engine running loops over 20 million bytes, whoever writes the loop.
- **Why Composition Guides is fast.** Its settings screen shows the same kind of picture at once with React Native's `<Image source={{uri}}>` (`src/PanelPicker.tsx` line 179 in that repo). Android decodes that picture in native code; no JavaScript touches the pixels. This feature uses the same native decoder, and reads the pixels back from it.
- **Supernote's build supports native code.** `buildPlugin.sh` finds Kotlin or Java `ReactPackage` classes in `android/app/src/main/java` that are registered in `MainApplication`. It builds them with the gradle task `buildCustomApkDebug`, puts the APK into the `.snplg` as `app.npk`, and sets `"nativeCodePackage": "/app.npk"` in the generated `PluginConfig.json`. The Mac has JDK 21 and the Android SDK at `/Users/edwin/Library/Android/sdk`.
- **Not yet proven.** None of the owner's plugins has shipped native code. Nobody has tried the native build here, and nobody knows yet whether PluginHost on the tablet loads the native package. `docs/ARCHITECTURE.md` (line 41) says `android/` is unused unless native modules are added.

## Scope
In scope:
1. **A native module with one method** ([[TASK-0097-Probe-Native-Template-Decoding]]). It takes the PNG path and the cell size, decodes the picture with Android's `BitmapFactory`, applies the plugin's ink rule to each pixel, pools the pixels into 4 × 4 cells, and returns the cells with the width, the height and the time it took.
2. **The JavaScript decode stays as the fallback.** When the native module is missing or fails, the plugin decodes in JavaScript as today, and the device log says why.
3. **The build makes and ships the native package** with `npm run build:plugin`.
4. **A tablet run** ([[TASK-0098-Run-The-Native-Decode-On-The-Tablet]]) measures the native decode and checks that it finds the same panel as the JavaScript decode.
5. **Afterwards, only if the probe passes** ([[TASK-0099-Native-Decoding-In-Every-Panel-Plugin]]): the plugin uses the native decode for good, and Composition Guides and Comic Panels get the same module through a shared note in `supernote-plugins-common`.

Out of scope:
- Keeping the ink map in a file across plugin restarts, and the other parked speed ideas in [[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]]. They stay parked; with a one-second read, the file cache may no longer be worth building.
- Any change to which pixels count as ink, how the panel is found, or what the report says.
- The device calls of a draw (inserting, fetching and deleting lines; [[RISK-0002-Line-Insert-Speed]]).

## Assumptions
These are the readings the request most directly supports. The implementer builds them unless something else is decided.
- **The ink rule stays exactly the same.** A pixel is ink when its alpha is above 128 and `299r + 587g + 114b` is below 128000 (`isInkPixel` in `src/pixels.ts`). The native code repeats this rule, so the panel does not change.
- **The progress bar shows one step.** The native call is a single call, so "Reading the template" fills at once rather than in blocks. At about a second, nobody needs the blocks.
- **The probe ships inside the normal build.** It is not a separate test build. If the native package does not load, the plugin falls back and behaves as today, so the build is safe to install.

## Acceptance
- After a plugin restart, the first draw on a template page logs "PGTIME panel: native decode N ms" with N under 2000.
- That draw finds the same panel as a build that decodes in JavaScript: on the same page and with the same crosses, the same panel sentence on the screen and the same number of guide lines as build 1.2.0 gave. Build 1.2.1 also logged the count of ink cells for both decodes (4,422 and 4,422); build 1.2.2 and later do not, so the count is no longer part of the check.
- When the native module is not there, the draw still works through the JavaScript decode and logs "PGTIME panel: native decode unavailable: …".
- `npm run build:plugin` makes a `.snplg` that holds `app.npk`, and its `PluginConfig.json` has `"nativeCodePackage": "/app.npk"`.

## Verification
Full run on 2026-12-18 after TASK-0099 (commit 0480957): `npm test` passed 14 suites, 632 tests. `unpackInkBits` in `__tests__/pixels.test.ts` checks that the native answer unpacks to the same cell grid as `inkMapFromRaw`. The decode itself runs only on Android: [[TST-0015-Panel-Found-In-About-A-Second-On-Device]] passed on a Nomad with build 1.2.1 on 2026-12-18 ([[TASK-0098-Run-The-Native-Decode-On-The-Tablet]]): 573 ms against 25.3 s in JavaScript, and the same 4,422 ink cells. Build 1.2.5, which has no comparison and a 0.68 MB `app.npk`, passed it again on 2026-12-18 at 16:50: the small package loaded and the first template read took 554 ms.

## Spec-ambiguity check (2026-12-18)
- Terms: "decode natively" means Android's own image decoder, called from a Kotlin module inside the plugin. "The template picture" is the PNG that `generateNoteTemplatePng` writes, as in [[FEAT-0006-Panels-Drawn-On-The-Page]].
- Observable: each acceptance line names a log line, a time or a file in the package.
- Bounded: the probe changes how the picture is decoded, not what counts as ink or how the panel is found. Carrying the module to the other plugins is a separate backlog task.
- Verifiable: [[TST-0015-Panel-Found-In-About-A-Second-On-Device]] is written.
- Conflicts: no `REQ-*` exists in this project. The one `ADR-*` is about line widths. Tensions are under Impact.
- No requirement note is made, as in the other features of this project: the acceptance lines above are the criteria.
- Sibling search: no earlier issue about template decoding speed (searched `docs/issues/` for "template", "decode", "slow", "26 s"). [[ISS-0003-A-Draw-Stops-While-The-Tablet-Sleeps]] mentions the 26-second decode only because a sleeping tablet pauses it; a one-second native call makes that pause much less likely. The earlier work is in [[RISK-0004-Png-Decoding-Dependency]] and the tasks it links.

## Impact
Checked: [[FEAT-0006-Panels-Drawn-On-The-Page]] (`done`), [[TASK-0016-Probe-Page-Pictures]] and [[TASK-0017-Guides-Stop-At-Template-Lines]] (the JavaScript decode), [[TASK-0044-One-Page-Read-Per-Draw]], [[TASK-0046-Show-Progress-While-Drawing]], [[FEAT-0009-Panel-Edges-From-Several-Layers]] (`planned`, 1.3.0), [[RISK-0004-Png-Decoding-Dependency]], [[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]], `docs/ARCHITECTURE.md`. Tensions:
- **The progress bar of TASK-0046 shows fewer steps.** The "Reading the template" step fills in one go on the native path. The JavaScript path keeps its blocks.
- **FEAT-0009 changes the same function.** Its [[TASK-0075-Panel-Read-From-The-Ticked-Layers-In-Layer-Order]] changes `prepareTemplateRegion`, which calls `readTemplateInkMap`. This feature changes only the decode inside `readTemplateInkMap` (`decodeTemplate`), so the two meet at one call and do not overlap. Whichever lands second rebases on the first.
- **"Device calls stay in one file" (`docs/ARCHITECTURE.md`).** The native module is reached through `NativeModules`, which counts as a device call, so the wrapper lives in `src/supernote.ts`. The Kotlin code is a new place for logic; ARCHITECTURE.md gets a line for it.
- **Phases.** The project uses no active phase; nothing here depends on parked work in PHASE-999.

## Risks
- [[RISK-0004-Png-Decoding-Dependency]] is the risk this feature answers. It gains the new hazards: a native build step that may fail on the Mac, a longer build, and a native package PluginHost may refuse to load. [[TASK-0097-Probe-Native-Template-Decoding]] updates it with what the build and the tablet show.
- [[RISK-0008-Panel-Found-From-The-Page-May-Be-Wrong-Or-Slow]]: its parked speed follow-ups now point here.
- Risk scan: two triggers apply. A new build step (gradle builds an APK inside `npm run build:plugin`, which also makes each build slower) and a new artifact in the package (`app.npk`, and `nativeCodePackage` in `PluginConfig.json`). No new environment variable is needed beyond the Android SDK the Mac already has. No new licence exposure: `BitmapFactory` is part of Android. No new permission: the plugin already writes and reads the PNG in its own folder.

## Review
Round 1, 2026-12-18, two independent reviewers on packet review-packet-FEAT-0016-r1 (commits up to 0480957). Combined verdict: **changes requested**. No claim about the code was refuted.

| # | Claim | Verdict | Evidence |
|---|---|---|---|
| 1 | The first draw logs "native decode N ms" with N under 2000 | holds for 1.2.1 | 573 ms on the Nomad (TST-0015); 1.2.2 not run on the tablet |
| 2 | The same panel: the same panel sentence and the same ink-cell count | **refuted for 1.2.2 and later** | TASK-0099 removed the "ink cells native … js …" line, so the shipped build cannot show the count |
| 3 | Without the module, the JavaScript decode runs and logs "unavailable" | holds | Code path read; changing `if (!map)` to `if (false)` failed 23 device-check tests. No test checks the log text |
| 4 | The build ships `app.npk` and `nativeCodePackage` | holds | `unzip` of the 1.2.2 package |
| T1 | TST-0001 fails when the behaviour breaks | holds for `unpackInkBits` and the fallback; **refuted for the Kotlin decode and the native branch** | The test's `pack` is a hand copy of the Kotlin; no test drives `readTemplateInkMap` through a native module |
| T2 | TST-0015 fails when the behaviour breaks | **refuted for 1.2.2 and later** | Its Setup names the probe build and its Expect needs the removed comparison line |
| A1 | Fallback on a missing or rejecting module | holds | as 3 |
| A2 | The Kotlin ink rule, cell pooling and bit order match `src/pixels.ts` | holds by reading and the one device run (differ 0) | no automated check of the Kotlin |

Other observations, to fix in this feature: the bar still plans 26 s for "Reading the template" on the native path (`say('template', …, 26)`); `decodeTemplateNative` trusts the module's `cell`, `cols` and `rows`; `BitmapFactory` may apply a PNG's colour chunks (iCCP, gAMA, sRGB) that the JavaScript decode ignored, which only one template has tested.

Round 2, 2026-12-18, one reviewer on review-packet-FEAT-0016-r2 (commits since 0480957, fixes in d2623fd, build 1.2.3). Criterion 2 and TST-0015: **fixed** (reworded to the same panel sentence and line count as 1.2.0). The native branch of `readTemplateInkMap`: **fixed** (`__tests__/native-decode.test.ts`; forcing `map = null` failed it). The answer check and the bar: **fixed**. The Kotlin decode itself: **not fixed**: no computer test runs `TemplateDecoderModule.kt`; it is checked only on the tablet (TST-0015), as TST-0001 now says. Also noted: the colour-chunk hazard is recorded in RISK-0004 but not tested, and the fallback's own `say('template', …, 26)` call has no test that fails without it.

Verdict stays **changes requested** on that one point. There is no round three (QUALITY.md); the owner decides whether the tablet check is enough for the Kotlin decode, or whether a computer test of it is added first.

Resolution, 2026-12-18: it was decided to add a small test (cockpit card 3a6802a6ac0e), and [[TASK-0102-Test-The-Kotlin-Decoder-On-The-Mac]] did it. The Kotlin ink rule and bit order now have 9 JUnit tests (`cd android && ./gradlew :app:testDebugUnitTest`: 9 tests, 0 failures), and a fixture shared with `npm test` (16 suites, 639 tests passed) checks that Kotlin and JavaScript agree. The one outstanding point is resolved, so no third round runs; the verdict is recorded as approved on that basis, not as a new reviewer verdict. Only Android's own PNG reading stays checked on the tablet alone. [[TASK-0103-Ship-Only-The-Plugins-Own-Native-Code]] then cut `app.npk` from 7.0 MB to 0.68 MB, and build 1.2.5 passed [[TST-0015-Panel-Found-In-About-A-Second-On-Device]] on the tablet (554 ms first read).

## Links
- Shared note for the other panel plugins: `supernote-plugins-common/docs/reference/REF-0013-Native-Code-In-A-Plugin.md`.
- Plan: `docs/features/panel-found-in-about-a-second/plan/PLAN.md`
- Tasks: [[TASK-0097-Probe-Native-Template-Decoding]], [[TASK-0098-Run-The-Native-Decode-On-The-Tablet]], [[TASK-0099-Native-Decoding-In-Every-Panel-Plugin]]
- Tests: [[TST-0015-Panel-Found-In-About-A-Second-On-Device]], [[TST-0001-Geometry-Unit-Tests]]
- Code: `src/supernote.ts` (`readTemplateInkMap`, `decodeTemplate`, `inkMaps`), `src/pixels.ts` (`isInkPixel`, `inkMapRows`, `inkMapFromRaw`, `CellGrid`, `CELL`), `android/app/src/main/java/com/perspectiveguides/MainApplication.kt`, `buildPlugin.sh`
- Shared panel rules for Composition Guides and Comic Panels: `/Users/Edwin/Dev/repos/supernote-plugins-common/docs/reference/REF-0012-Picking-A-Panel.md`

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-18 (user:edwin)
> Which options for a faster panel search are planned? The first draw on a template after a start of the plugin spends 26 s on decoding its picture, later draws 1-3 s on the panel.
> Decided: none of the offered options. A native solution is built.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-18 (user:edwin)
> Is a probe of native PNG decoding planned (a small Kotlin module, shipped as app.npk), in place of the 26 s JavaScript decode? This replaces the earlier speed card 646c352f1070.
> Decided: option 2, the probe and the cache. The cache is also the safe fallback now: each template's ink map is saved to a file, and reading starts when the screen opens. Condition: where the saved files would be kept, and how many there would be, must be known first.

The cockpit wrote both answers into FEAT-0013, the focus item when the cards were filed; they were moved here. The cache and the early read are [[TASK-0100-Remember-Template-Ink-Maps-And-Read-Early]], which answers where the files live and how many there are.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-18 (user:edwin)
> Are the ink-map files (TASK-0100) built, together with an early start of the template read? They would be in the plugin's folder: one of about 38 KB for each template, named by its checksum, at most 50 (about 2 MB), the oldest deleted first.
> Decided: option 2, after the probe. The tablet run of 1.2.1 (TASK-0098) comes first. If the native decode takes well under a second, the file saves little and may not be worth it.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-18 (user:edwin)
> What comes next for FEAT-0016, now that the native decode takes 573 ms and not 25 s, with an equal result?
> Decided: option 1, finish it in 1.3.0. TASK-0099 comes now: the slow JavaScript comparison goes, so every first draw is fast, and the shared note for the other panel plugins is written. TASK-0100 (the ink-map files) is dropped, because it would win 0.6 s at the very most.

> [!note] Answered in the bar, asked by agent:claude — 2026-12-18 (user:edwin)
> How does FEAT-0016 close? The review has one open point: no computer test runs the Kotlin decoder, only the tablet check (TST-0015, passed on 1.2.1).
> Decided: option 1, add a small test. The decoder's pixel loop moves into a plain Kotlin function and is tested on the Mac with JUnit (gradle), so a test checks the ink rule and the bit order. Only Android's own PNG reading stays tablet-only. No new library beyond JUnit. The estimate of one hour was questioned, because it did not say whose time was meant.
