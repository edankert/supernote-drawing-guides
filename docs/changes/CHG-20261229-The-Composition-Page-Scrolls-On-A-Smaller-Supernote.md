---
type: "[[change]]"
id: CHG-20261229-The-Composition-Page-Scrolls-On-A-Smaller-Supernote
title: "On a smaller Supernote the composition page scrolls, and its picture is large enough to tap"
status: merged
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["Edwin, 2026-12-29, in the session of supernote-comic-panels: \"Can you make sure none of the other plugins would have issues when running them on the nomad (or A5X)?\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0169-The-Composition-Page-Scrolls-On-A-Smaller-Supernote]]"]
---

# On a smaller Supernote the composition page scrolls, and its picture is large enough to tap

## Summary
On a Nomad the picture of the page on the "Composition Guides" screen was about 26 wide and 34 high with the longest warning and message, too small to tap a panel on. Now the picture is 337 wide and 449 high there, and everything under the message band scrolls, with "▼ More below". The title bar and the band stay in place. An A5 X and an A5 X2 look as before. Nobody has seen this on a Nomad or an A5 X: it was only measured on the computer.

## Impact
- A window lower than 1150 units gets the scrolling layout (`LOW_WINDOW_HEIGHT` in `src/PanelPicker.tsx`).
- `src/PanelPicker.tsx` is shared: Comic Panels copies it. Its exports are unchanged.

## Evidence
- `npm test` on 2026-12-29: 1826 of 1826; `npx tsc --noEmit` clean; eslint clean on the changed files.

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: new
- issues: not-applicable
- tests: updated
- workflows: not-applicable
