---
type: "[[task]]"
id: TASK-0085
title: "A scripted run of the 24 tablet steps that writes its results into the checks"
status: cancelled
phase:
owner: user:edwin
created: 2026-12-17
updated: 2026-12-17
source: ["Chat, 2026-12-17, on which tests can be automated", "Chat, 2026-12-17, on who does the manual tests"]
parent: "[[FEAT-0011-Automated-Device-Checks]]"
effort: "M"
due: ""
depends: ["[[TASK-0083-State-Lines-In-The-Device-Log]]", "[[TASK-0084-Device-Check-Script]]"]
blocks: []
related: []
tests: []
---

# A scripted run of the 24 tablet steps that writes its results into the checks

> [!note] Cancelled on 2026-12-17
> Decided 2026-12-17: the owner does the manual tests on the Supernote, and everything that can be tested on the computer is automated there. Nothing drives the tablet by command now. [[FEAT-0011-Automated-Device-Checks]] tests on the computer instead, and the owner keeps the steps only the tablet can show. No box below was ticked, and nothing was built or injected.

## Definition of Done
- [ ] One command runs the 24 B steps of `plan/PLAN.md` in the run sheet's order on the scratch note, its PDF and its recognition note. Each step uses the read-back its row names.
- [ ] It writes a dated Evidence block into TST-0003, TST-0004 and TST-0005: for each B step a result, the measured numbers and the build version; A steps name the Jest test note; C steps are left for the owner.
- [ ] The first run happens with the owner by the tablet, so he can stop it. Its result is in the test note below.
- [ ] A test note for the run is made with `tools/skills/test-authoring/SKILL.md`, with the command and `needs: [device]`, and linked from this task and from the feature.

## Steps
- [ ] Write the run on top of the script's commands.
- [ ] Run it in the background and check it every four minutes (`LIFECYCLE.md`, "Execution").

## Notes
The run draws the "Sketch" guides of step 55 in black and the "Guides" guides in light grey, so the two sets can be told apart; that is the one place it changes a row the run sheet leaves alone.
