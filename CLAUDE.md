# Project: supernote-perspective-guides (the plugin is called Drawing Guides)

Read SNAPSHOT.yaml at session start to understand current project state and focus.
Read CONTEXT.md for the full edit policy and invariants.

## project-os documentation system (core rules -- always active)

@tools/instructions/LIFECYCLE.md

## Reference instructions (read when relevant)

These files contain detailed rules. Read them when performing the related operation:
- Status taxonomies and transitions: tools/instructions/STATUSES.md
- Quality, close-out, and verification gating: tools/instructions/QUALITY.md
- Snapshot structure and update rules: tools/instructions/SNAPSHOT.md
- Allowed taxonomy values: tools/instructions/TAXONOMY.md
- Required link graphs: tools/instructions/TRACEABILITY.md
- ADR conventions: tools/instructions/DECISIONS.md
- Ownership rules: tools/instructions/OWNERSHIP.md
- Obsidian conventions: tools/instructions/OBSIDIAN.md
- Writing clearly (prose, commit messages, replies): tools/instructions/WRITING.md
- Markdown authoring: tools/instructions/MARKDOWN.md
- Handoff/recovery: tools/instructions/HANDOFF.md
- Importing from existing projects: tools/instructions/IMPORTING.md
- Acceptance test sections and lifecycle: tools/instructions/TESTING.md
- Test runs and CI results you can watch: tools/instructions/TEST-RUNS.md
- When the person is needed again (estimates): tools/instructions/ESTIMATES.md
- Hook contracts: tools/instructions/HOOKS.md
- Syncing template updates: tools/instructions/SYNCING.md

## Skill playbooks (read before performing these operations)

- Issue intake: tools/skills/issue-intake/SKILL.md
- Phase planning: tools/skills/phase-planning/SKILL.md
- Feature scaffold: tools/skills/feature-scaffold/SKILL.md
- Task breakdown: tools/skills/task-breakdown/SKILL.md
- Close-out: tools/skills/close-out/SKILL.md
- Change note: tools/skills/change-note/SKILL.md
- Status transition: tools/skills/status-transition/SKILL.md
- Snapshot sync: tools/skills/snapshot-sync/SKILL.md
- Test authoring: tools/skills/test-authoring/SKILL.md
- ADR authoring: tools/skills/adr-authoring/SKILL.md
- Risk scan: tools/skills/risk-scan/SKILL.md
- Independent review: tools/skills/independent-review/SKILL.md
- Docs audit: tools/skills/docs-audit/SKILL.md
- Ad-hoc intake: tools/skills/ad-hoc-intake/SKILL.md
- Inbox triage: tools/skills/inbox-triage/SKILL.md
- Workflow authoring: tools/skills/workflow-authoring/SKILL.md
- Backlog grooming: tools/skills/backlog-grooming/SKILL.md
- Risk mitigation: tools/skills/risk-mitigation-planning/SKILL.md
- Impact analysis: tools/skills/impact-analysis/SKILL.md
- Release preparation: tools/skills/release-prep/SKILL.md
- Release verification: tools/skills/release-verification/SKILL.md
- Release test procedure: tools/skills/release-test-procedure/SKILL.md
- Release test preparation: tools/skills/release-test-prep/SKILL.md
- Adapter sync: tools/skills/adapter-sync/SKILL.md
- Project init: tools/skills/project-init/SKILL.md
- Project derive: tools/skills/project-derive/SKILL.md
- Design authoring: tools/skills/design-authoring/SKILL.md

## Project-specific notes

Before writing or changing code that calls the Supernote, read the guide REF-0019, "How To Build A Supernote Plugin", in `docs/reference` of the repo `supernote-plugins-common` next to this one. It tells how to build a plugin with `sn-plugin-lib`, which rules keep the user's ink safe, and what each call was seen to do on a Supernote.

**Every new or changed page and function must work on three Supernote models, held upright: the Manta, the A5X and the Nomad** (Edwin, 2026-12-29: "make sure future pages and functionality support all 3"). Before its task is done, test its pages in windows of 1024 × 1365, 994 × 1325 and 749 × 998 units, and what it does on the note on a page of 1404 × 1872 pixels too. The sizes and the full check are in REF-0009, "Screen Sizes And The Supernote Models", in `docs/reference` of `supernote-plugins-common`, under "The check for every page and function". Sideways needs no work. Only a Manta is there to try things on, so never say that something was tried on the other two.

A Supernote plugin: a React Native 0.79.2 app built with Supernote's `sn-plugin-lib` and packaged into `build/outputs/DrawingGuides.snplg` by `npm run build:plugin`, which raises the plugin version and then runs `./buildPlugin.sh`. Always build with `npm run build:plugin`, never `./buildPlugin.sh` alone, so every build that reaches the device has a new version. `npm run install:device` copies the package to `MyStyle` on a Supernote connected by USB. Line maths lives in `src/perspective.ts` (unit-tested with `npm test`); every device call lives in `src/supernote.ts`, those of the composition guides in `src/composition/supernote.ts`, and those that make a guide as a pen stroke and read its points back, for both halves, in `src/penStrokes.ts`. Never delete `PluginConfig.json` or change its `pluginID`: the Supernote would then see a different plugin. Plugin API docs: https://docs.supernote.com/llms.txt.
