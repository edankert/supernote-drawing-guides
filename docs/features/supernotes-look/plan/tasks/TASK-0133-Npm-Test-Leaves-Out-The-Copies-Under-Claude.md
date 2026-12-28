---
type: "[[task]]"
id: TASK-0133
title: "npm test leaves out the copies under .claude"
status: done
phase:
owner: user:edwin
created: 2026-12-23
updated: 2026-12-23
source: ["Found on 2026-12-23 while checking the test counts of build 1.2.33"]
parent: "[[FEAT-0021-The-Screens-Look-Like-Supernotes-Own-Plugin]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0131-The-Screens-Take-Over-Supernotes-Look]]"]
tests: []
---

# npm test leaves out the copies under .claude

`npm test` runs only the tests of this project. Until now it also ran 18 old test files from a copy of the repo under `.claude/worktrees`, so the counts in recent notes are too high: 2295 tests instead of 1514. The Jest crashes (SIGSEGV) seen on 2026-12-23 were on files in that copy too.

The task has FEAT-0021 as its parent only because it was found there. It changes nothing in the plugin.

## Change
- `jest.config.js`: leave out `.claude/` in `testPathIgnorePatterns`, and in `modulePathIgnorePatterns`, so Jest does not read the copy's `package.json` either. The pattern starts from `<rootDir>`, so the tests still run when somebody works inside such a copy.
- The copy itself stays: it belongs to another branch.

## Checks
- [x] `npm test` runs 41 suites, all of this project, and passes. Evidence, 2026-12-23: 41 suites and 1514 tests passed, 0 failed.
- [x] `npx jest --listTests` names no file under `.claude/`. Evidence, 2026-12-23: it lists 41 files, none with `/.claude/` in its path.

## Older counts
The counts in notes from before this task stay as they were written. They include the copy.
