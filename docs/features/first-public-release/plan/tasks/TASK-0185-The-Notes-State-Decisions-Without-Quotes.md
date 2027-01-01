---
type: "[[task]]"
id: TASK-0185
title: "The notes state decisions without quotes"
status: done
phase:
owner: user:edwin
created: 2027-01-01
updated: 2027-01-01
source: ["Chat, 2027-01-01, on quotes in public repositories"]
parent: "[[FEAT-0005-First-Public-Release]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[RISK-0006-Private-Material-In-A-Public-Repo]]"]
tests: []
---

# The notes state decisions without quotes

This repository is public. Its notes, comments and CLAUDE.md no longer repeat what was typed in a chat or on a cockpit card. They state what was decided, reported or required, in plain words and with the date. Running text says "the owner" instead of a first name.

## Definition of Done
- [x] No note, comment or test title repeats chat or card text, and no running text holds the first name. Screen texts, log lines, file names, paths, the licence and the author field stay.
- [x] Numbers, dates, ids, links and statuses are the same as before.
- [x] A question, a doubt or a suggestion still reads as one, not as a decision.
- [x] The docs validator gives no new finding, and the type check and the tests pass as before.

## Notes
Only comments and test titles change in code. The files shared with the other plugins (`__tests__/shared-files.test.ts`) stay as they are. The history in Git is not rewritten, so older commits still hold the old texts.

## Outcome (2027-01-01)
Done. The notes, `ROADMAP.md`, the snapshot, the comments and a few test titles hold no quoted chat or card text any more, and CLAUDE.md states its rule with a date. Questions, doubts and suggestions read as such, not as decisions. The type check is clean and all 63 test suites pass. The docs validator gives the same findings as before, apart from its warning for every edited note of an earlier release.

Nothing that the plugin does has changed, so there is no change note and no new risk. File names that hold the first name stay, because other notes link to them.
