---
type: "[[adr]]"
id: ADR-0003
title: "The GitHub repo is renamed to supernote-drawing-guides with the 2.0.0 release"
status: accepted
owner: user:edwin
created: 2026-12-23
updated: 2026-12-23
source: ["Chat, 2026-12-23, on the name of the GitHub repo", "Cockpit card 5348fe1f743e, 2026-12-23"]
decision: "The GitHub repo edankert/supernote-perspective-guides becomes edankert/supernote-drawing-guides as part of the 2.0.0 release. The folder on the owner's computer keeps its name."
context: "The plugin is called Drawing Guides from 2.0.0 on, and the public repo still has the old name."
alternatives: ["Rename now", "Keep the old name"]
consequences: ["GitHub forwards old links and git addresses, as long as no new repo takes the old name", "The folder and the GitHub repo have different names"]
supersedes: ""
superseded: ""
amends: "[[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]]"
related: ["[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]", "[[TASK-0130-The-GitHub-Repo-Is-Called-Supernote-Drawing-Guides]]"]
---

# The GitHub repo is renamed to supernote-drawing-guides with the 2.0.0 release

Someone who looks for Drawing Guides on GitHub finds a repo with that name once 2.0.0 is out. This was decided on 2026-12-23, in the chat and on cockpit card 5348fe1f743e (recorded in [[TASK-0129-The-Plugin-Has-An-Icon-Of-Its-Own]]). It changes one point of [[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]], which said that the GitHub repo keeps its name. The rest of that decision stands.

## Context
> [!note] Requested — 2026-12-23
> The project on GitHub should get the new name too, if that is possible.

Read on GitHub on 2026-12-23, without changing anything:
- The repo is public and has the releases 1.0.0, 1.1.0 and 1.2.0. The owner can rename it.
- The name `supernote-drawing-guides` is free on the owner's account.
- After a rename GitHub forwards the old web pages, the releases and the git address. This stops when a new repo takes the old name.

## Options
1. **Rename with the 2.0.0 release.** The new name appears together with the plugin it names.
2. **Rename now.** Until 2.0.0 is out, a repo called Drawing Guides would offer only Perspective Guides 1.2.0.
3. **Keep the old name.** No work, but the repo and the plugin have different names.

## Decision
Option 1. The work is [[TASK-0130-The-GitHub-Repo-Is-Called-Supernote-Drawing-Guides]].

The folder `supernote-perspective-guides` on the owner's computer keeps its name. Seven other repos and the cockpit point to it, and users never see it.

## Alternatives
Options 2 and 3 above.

## Consequences
- No new repo on the owner's account may be called `supernote-perspective-guides`, because the old links would then stop working.
- Links in finished notes and in old release texts can stay as they are.
- The folder and the GitHub repo have different names from 2.0.0 on.

## Decision record

> [!note] Accept — 2026-12-23 (user:edwin)
> When is the GitHub repo renamed? Decided: together with the release of 2.0.0.
