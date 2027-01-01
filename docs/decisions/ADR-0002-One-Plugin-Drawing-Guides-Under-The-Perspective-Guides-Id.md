---
type: "[[adr]]"
id: ADR-0002
title: "One plugin, Drawing Guides, holds the perspective and the composition guides, under the Perspective Guides pluginID"
status: accepted
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
source: ["Chat, 2026-12-22, two messages"]
decision: "Composition Guides moves into Perspective Guides. The plugin is called Drawing Guides, keeps the pluginID qy1ef10hdmy5o2cw, and its next release is 2.0.0."
context: "Two plugins take two places on the Supernote and two entries on InkHub, and both draw guide lines in the same panels on the same layer."
alternatives: ["Keep two plugins", "One plugin under a new pluginID"]
consequences: ["An installed Perspective Guides is updated in place", "Guides drawn by the separate Composition Guides plugin cannot be cleared by Drawing Guides", "Each half must leave the other half's guides alone"]
supersedes: ""
superseded: ""
amends: ""
related: ["[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]", "[[RISK-0011-One-Plugin-Holds-Both-Kinds-Of-Guides]]", "[[ISS-0006-Composition-Guides-Plugin-For-Later]]", "[[TASK-0115-Lasso-Menu-Item-Says-Perspective-Guides]]"]
amended_by: ["[[ADR-0003]]"]
---

# One plugin, Drawing Guides, holds the perspective and the composition guides, under the Perspective Guides pluginID

Users install one plugin, Drawing Guides, instead of Perspective Guides and Composition Guides. Someone who has Perspective Guides gets it as an update. The merge, the name and the version 2.0.0 were decided on 2026-12-22. This note was accepted the same day (cockpit card 047a848d0226, recorded in [[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]).

## Context
> [!note] Proposed — 2026-12-22
> One plugin could hold the composition and the perspective guides, each with its own functions, pages and buttons, under the pluginID of Perspective Guides. Then InkHub gets one plugin less, and the user loses one place less of the 10 plugins a Supernote can have installed.

> [!note] Decided — 2026-12-22
> Composition Guides goes into Perspective Guides, which is called Drawing Guides from then on, and the next release is 2.0.0. InkHub lets the title be changed. Two points had to be checked: whether the name of the package file can change too, and whether anything in the package fixes an id.

This reverses two earlier decisions:
- "Own plugin, later" of 2026-12-16 (cockpit card 6f839c6beb40, [[ISS-0006-Composition-Guides-Plugin-For-Later]]).
- The decision of 2026-12-20 to keep the plugin's name (cockpit card 1f3556911945, [[TASK-0115-Lasso-Menu-Item-Says-Perspective-Guides]]). The other half of that decision, the lasso label "Perspective guides", stays. (On 2026-12-28 the label was shortened to "Perspective", [[TASK-0150-The-Buttons-Have-The-Same-Names-In-The-Toolbar-And-The-Lasso-Menu]].)

**What sets the identity of a plugin.** This answers the question about the id from 2026-12-22. It was read from the Supernote's plugin host, PluginHost.apk 1.00.2611200.
- The host finds an installed plugin by its `pluginID` only. The id is in `PluginConfig.json`. `buildPlugin.sh` makes a new one only when that file is missing.
- The name, the package file name and the name of the `.bundle` file can all change.
- The host refuses a versionCode lower than the installed one. It runs the first `.bundle` file it finds in the package.
- The `pluginKey` must equal `name` in `app.json`. Users never see either.

**How many plugins fit.** That host version allows 30 installed plugins, not 10. Whether the 10 comes from an older firmware or from InkHub is not known. One plugin instead of two helps with either limit.

## Options
1. **One plugin under the Perspective Guides pluginID.** Perspective Guides is public since 1.0.0, so its users get an update. Composition Guides was never published, so no public user loses anything.
2. **Keep two plugins.** No merge work, but two places on the tablet, two InkHub entries and two copies of the shared panel code.
3. **One plugin under a new pluginID.** The Supernote would install it beside the old Perspective Guides. Users would have to uninstall the old one by hand, and it could not clear their old guides.

## Decision
Option 1.

Decided in the design, not by the owner:
- The pluginKey, the name in `app.json`, the Kotlin package, the repo folder and the GitHub repo keep their names. Changing them gives users nothing and can break the update.
- The perspective buttons keep the numbers 100 and 400, because the Supernote remembers buttons by number. The composition buttons get 110 and 410.
- Both halves keep drawing on the layer "Guides", and each removes only its own lines.

## Alternatives
Options 2 and 3 above.

## Consequences
- An installed Perspective Guides 1.x is replaced by Drawing Guides when the user installs it.
- Guides drawn by the separate Composition Guides plugin (pluginID `g4u9hhla20mbcmuc`) stay under that id. Drawing Guides cannot replace or clear them. They have to be cleared with the old plugin before it is uninstalled. Only the owner's test pages can have such guides.
- Both halves can now read each other's hidden tags, so each must leave the other's lines alone ([[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]]).
- Every user of the perspective guides gets two more buttons ([[RISK-0011-One-Plugin-Holds-Both-Kinds-Of-Guides]]).
- New work on composition guides happens in this repo. `supernote-composition-guides` is kept as the record of how they were built.
