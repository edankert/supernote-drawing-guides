---
type: "[[task]]"
id: TASK-0155
title: "The band can show a warning"
status: done
phase:
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Edwin, 2026-12-28, in supernote-comic-panels: \"Also, make sure this new warning message is communicated to the other plugins and implemented there as well in the same way. (this I think needs to be described as part of the common plugin docs or it should be shared functionality?)\""]
parent: "[[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]"
related: ["[[TASK-0131-The-Screens-Take-Over-Supernotes-Look]]"]
---

# The band can show a warning

The message band under the title bar can now show a warning: a black triangle with a white "!" at the left, and the message in bold. The screens of this plugin use it since [[TASK-0156-The-Screens-Warn-Before-A-Draw]]. It is written here because `src/Look.tsx` is the file every plugin copies.

## Decided by Edwin, 2026-12-28 (card e3d44d351d4e, in supernote-comic-panels)
"Triangle with "!" and bold text (Recommended): A black triangle with an exclamation mark stands at the left of the message, and the message is bold. Ordinary messages stay as they are."

## What changed
- `StatusBand` in `src/Look.tsx` takes `warning`, a text. It stands on the first line. `text`, when it is not empty, goes on the line under it. While the progress squares show, only the progress shows. Without `warning` the band is as it was.
- The rule for what is a warning is in supernote-plugins-common, `docs/reference/REF-0008-Screens-Shared-By-The-Plugins.md`, "A warning in the band".
- Which messages of this plugin are warnings is separate work, for the session of this plugin.

## Definition of Done
- [x] Failing tests first: the sign and the bold text show for a warning, another message goes under it, and there is no sign without a warning or during a run. Two of the three new tests failed before the change; the third says what must stay.
- [x] The new fingerprints are in `__tests__/shared-files.test.ts`.
- [x] Tests, 2026-12-28: `look.test.tsx` 17 of 17 and `shared-files.test.ts` 16 of 16. `npm test` ran just before the new fingerprints: 1692 of 1694, and the two that failed were those fingerprints. `npx tsc --noEmit` and eslint on the changed files are clean.

Seen on the tablet by Edwin on 2026-12-28, in build 1.2.50.
