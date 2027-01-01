---
type: "[[task]]"
id: TASK-0083
title: "The plugin logs its screen state and what a draw did"
status: cancelled
phase:
owner: user:edwin
created: 2026-12-17
updated: 2026-12-17
source: ["Chat, 2026-12-17, about the tests to automate"]
parent: "[[FEAT-0011-Automated-Device-Checks]]"
effort: "S"
due: ""
depends: []
blocks: []
related: []
tests: []
---

# The plugin logs its screen state and what a draw did

> [!note] Cancelled on 2026-12-17
> Decided 2026-12-17: the manual checks on the Supernote are done by hand, and the automation covers whatever a computer can test. Nothing drives the tablet by command now. [[FEAT-0011-Automated-Device-Checks]] tests on the computer instead, and the owner keeps the steps only the tablet can show. No box below was ticked, and nothing was built or injected.

## Definition of Done
- [ ] Lines with the prefix `PGSTATE` and one JSON object each go to the device log: when the screen opens (file path, page, which button); whenever what the screen shows changes (the found sentence, the rows with their values, the message, whether Draw is enabled, the sub-page); after each draw (the draw report, the inserted segments with colour and width, the layers top first); and when the screen closes.
- [ ] The element count per layer after a draw needs one more `getElements` call, about 6 s on a busy page. It runs only when a flag is set that the device-check script can set; the task decides the flag and writes how to set it below.
- [ ] A long line is split so `adb logcat` does not cut it, and the script can put it back together.
- [ ] Nothing the owner sees changes, and a draw without the flag takes no longer than before (PGTIME lines compared).
- [ ] The line format is a pure function in `src/plan.ts` with unit tests.
- [ ] Built with `npm run build:plugin`; the owner is told the new version.

## Steps
- [ ] Add the line builder to `src/plan.ts` and its tests.
- [ ] Log from `App.tsx` and `src/supernote.ts`.
- [ ] Build and install on the tablet; read the lines with `adb logcat -d | rg PGSTATE`.

## Notes
Log-only, like the `PGTIME` lines. The segments let a screenshot check sample pixels exactly where each guide should be.
