---
type: "[[change]]"
id: CHG-20261229-The-Band-Has-Room-For-Two-Lines
title: "The page no longer moves when a second line appears in the message band"
status: merged
owner: user:edwin
created: 2026-12-29
updated: 2026-12-29
source: ["Edwin, 2026-12-29, for all plugins, passed on by the session of supernote-comic-panels: \"use two lines in the other plugins too\""]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0161-The-Band-Can-Keep-Room-For-Two-Lines]]"]
---

# The page no longer moves when a second line appears in the message band

## Summary
The message band under the title bar is now at least two lines high, 73 instead of 47. Before, a second line pushed the whole page down. A message of more than two lines still makes the band higher.

## Impact
- A page behind a row, such as "Panel Layers", keeps a band of one line.
- The perspective guides screen, the fan screen and the composition main page. On the last one the picture of the page is 26 lower.
- `src/Look.tsx` is shared: Comic Panels, Tone Fill and Figure Guides copy it.

## Evidence
- `npm test` on 2026-12-29: 1773 of 1773; `npx tsc --noEmit` and eslint clean. Edwin tried it on the tablet with build 2.0.1 the same day: "All steps done, ovals work".

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: new
- issues: not-applicable
- tests: updated
- workflows: not-applicable
