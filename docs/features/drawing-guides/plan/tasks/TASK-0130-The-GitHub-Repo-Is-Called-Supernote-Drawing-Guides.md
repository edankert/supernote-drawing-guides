---
type: "[[task]]"
id: TASK-0130
title: "The GitHub repo is called supernote-drawing-guides"
status: done
phase: "[[PHASE-999-Parking-Lot]]"
owner: user:edwin
created: 2026-12-23
updated: 2026-12-28
source: ["Edwin, 2026-12-23: \"Any chance we could change the project name in github as well?\"", "Edwin, 2026-12-23: \"I agree, let's do it with the 2.0.0 release\""]
parent: ""
origin: "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"
effort: "S"
due: ""
depends: ["[[TASK-0123-Run-Drawing-Guides-On-The-Tablet]]"]
blocks: []
related: ["[[ADR-0003-The-GitHub-Repo-Is-Called-Supernote-Drawing-Guides]]", "[[ADR-0002-One-Plugin-Drawing-Guides-Under-The-Perspective-Guides-Id]]", "[[TASK-0122-The-Plugin-Is-Called-Drawing-Guides]]"]
tests: []
---

# The GitHub repo is called supernote-drawing-guides

After this task the plugin's page on GitHub has the plugin's name. Edwin chose on 2026-12-23 to do it with the 2.0.0 release ([[ADR-0003-The-GitHub-Repo-Is-Called-Supernote-Drawing-Guides]]). Nothing on GitHub changes before then.

On 2026-12-28 it left FEAT-0019, so that the feature can close. It is still to be done, at the start of the 2.0.0 release.

## When
Edwin has to have asked for the 2.0.0 release, and the tablet session has to be over. The rename then comes before the 2.0.0 build and its tag, so that the released files hold the new links.

## Definition of Done
- [x] `gh repo view edankert/supernote-drawing-guides` shows the repo with its three old releases, and its description names both kinds of guides. (2026-12-28: 1.0.0, 1.1.0 and 1.2.0 are there next to 2.0.0; the description names perspective guides and composition guides)
- [x] `git remote -v` in this folder shows the new address, and `git fetch` works. (2026-12-28)
- [x] The links in `README.md`, `package.json` and `LLM_BRIEF.md` have the new name, in the commit that is tagged `v2.0.0`. (`git rev-parse v2.0.0^{commit}` is 99ac77a, whose files hold the new name)
- [x] The old address of the 1.2.0 release page still opens it. (2026-12-28: it answers 200)

## Steps
1. Check that `supernote-drawing-guides` is still free on Edwin's account.
2. Rename the repo with `gh repo rename supernote-drawing-guides`, and set the address of `origin`.
3. Change the repo's description, which names perspective guides only.
4. Change the links in `README.md` (three), `package.json` (three) and `LLM_BRIEF.md` (one).
5. Change the link in the README of `../supernote-composition-guides`, which sends readers here.
6. Look whether the plugin's InkHub entry links to GitHub, and give Edwin the new address for it.

## Notes
- The folder on Edwin's computer keeps its name, because seven other repos and the cockpit point to it.
- Links in finished notes and old release texts stay. GitHub forwards them.
- Never make a new repo with the old name; the old links would stop working.
