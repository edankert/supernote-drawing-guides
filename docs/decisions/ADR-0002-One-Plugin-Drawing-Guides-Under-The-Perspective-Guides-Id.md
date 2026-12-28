---
type: "[[adr]]"
id: ADR-0002
title: "One plugin, Drawing Guides, holds the perspective and the composition guides, under the Perspective Guides pluginID"
status: accepted
owner: user:edwin
created: 2026-12-22
updated: 2026-12-22
source: ["Edwin, 2026-12-22: \"Should we merge the composition guides with the perspective guides plugin, keeping the separate sets of functionality pages and buttons but only one plugin (Guides) using the perspective guides plugin-id? This would limit the number of plugins to provide to the inkhub and would help with the issue of only being allowed to install 10 different plugins at most.\"", "Edwin, 2026-12-22: \"Merge the composition guides into the perspective guides and name it drawing guides from now on. The next release is then 2.0.0 (Ink hub allows to change the title and I assume the package-file-name can be changed as well, is there anything in the plugin packaging that sets an id or something?)\""]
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

Users install one plugin, Drawing Guides, instead of Perspective Guides and Composition Guides. Someone who has Perspective Guides gets it as an update. Edwin decided the merge, the name and the version 2.0.0 on 2026-12-22. Edwin accepted this note the same day (cockpit card 047a848d0226, recorded in [[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]).

## Context
> [!quote] Edwin, 2026-12-22
> Should we merge the composition guides with the perspective guides plugin, keeping the separate sets of functionality pages and buttons but only one plugin (Guides) using the perspective guides plugin-id? This would limit the number of plugins to provide to the inkhub and would help with the issue of only being allowed to install 10 different plugins at most.

> [!quote] Edwin, 2026-12-22
> Merge the composition guides into the perspective guides and name it drawing guides from now on. The next release is then 2.0.0 (Ink hub allows to change the title and I assume the package-file-name can be changed as well, is there anything in the plugin packaging that sets an id or something?)

This reverses two earlier decisions of his:
- "Own plugin, later" of 2026-12-16 (cockpit card 6f839c6beb40, [[ISS-0006-Composition-Guides-Plugin-For-Later]]).
- "Keep name" of 2026-12-20 (cockpit card 1f3556911945, [[TASK-0115-Lasso-Menu-Item-Says-Perspective-Guides]]). The other half of that answer, the lasso label "Perspective guides", stays. (On 2026-12-28 Edwin shortened the label to "Perspective", [[TASK-0150-The-Buttons-Have-The-Same-Names-In-The-Toolbar-And-The-Lasso-Menu]].)

**What sets the identity of a plugin.** This answers the question in his second message. It was read from the Supernote's plugin host, PluginHost.apk 1.00.2611200.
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

Decided in the design, not by Edwin:
- The pluginKey, the name in `app.json`, the Kotlin package, the repo folder and the GitHub repo keep their names. Changing them gives users nothing and can break the update.
- The perspective buttons keep the numbers 100 and 400, because the Supernote remembers buttons by number. The composition buttons get 110 and 410.
- Both halves keep drawing on the layer "Guides", and each removes only its own lines.

## Alternatives
Options 2 and 3 above.

## Consequences
- An installed Perspective Guides 1.x is replaced by Drawing Guides when the user installs it.
- Guides drawn by the separate Composition Guides plugin (pluginID `g4u9hhla20mbcmuc`) stay under that id. Drawing Guides cannot replace or clear them. They have to be cleared with the old plugin before it is uninstalled. Only Edwin's test pages can have such guides.
- Both halves can now read each other's hidden tags, so each must leave the other's lines alone ([[TASK-0121-Each-Half-Leaves-The-Other-Halfs-Guides-Alone]]).
- Every user of the perspective guides gets two more buttons ([[RISK-0011-One-Plugin-Holds-Both-Kinds-Of-Guides]]).
- New work on composition guides happens in this repo. `supernote-composition-guides` is kept as the record of how they were built.
