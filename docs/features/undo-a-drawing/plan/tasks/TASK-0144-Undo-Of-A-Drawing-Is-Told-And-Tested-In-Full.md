---
type: "[[task]]"
id: TASK-0144
title: "The help page says that the first undo tap can show nothing, and the tag check has a test of a whole draw"
status: done
phase:
owner: user:edwin
created: 2026-12-28
updated: 2026-12-28
source: ["Independent review of FEAT-0015, round 1, 2026-12-28"]
parent: "[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0139-The-Help-Says-How-Many-Undo-Taps-A-Drawing-Takes]]", "[[TASK-0108-Replace-Takes-Old-Guides-Away-With-The-Lasso]]"]
tests: ["[[TST-0013-Draws-Against-An-In-Memory-Note]]", "[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# The help page says that the first undo tap can show nothing, and the tag check has a test of a whole draw

The help page of Perspective Guides says to tap undo until the guides are gone. It does not say that the first tap can show nothing, so a user may think undo is broken. The second part closes a gap in the tests.

## Change
- **Help.** The step about undo in `src/helpTopics.ts` also says that the first tap can show no change. A step has at most 20 words.
- **Test.** With "Old guides: Replace" the plugin selects the old guides with the lasso and deletes them only when the selection is exactly those guides. The tests of a whole draw always put one line too many in the selection, so the count alone saved the user's stroke. A new test has the right count: the lasso misses one guide and catches one stroke of the user. The stroke stays.
- **Log.** When the Supernote refuses to close the selection (`setLassoBoxState`), the log no longer says that undo works. Undo gets its step only when the selection closes.

## Definition of Done
- [x] The help step says it, and the test on the length of the steps passes. ("To remove them in a note, tap the Supernote's undo until they are gone. The first tap may change nothing.")
- [x] The new test in `__tests__/device-checks/draw.test.tsx` fails when `lassoVerdict` checks only the count. (with only the count checked, it fails, and so does the unit test)
- [x] A test shows the log line after a refused `setLassoBoxState`, in both halves. The guides stay on the page and the screen closes as before. (one test in each half; each fails when the log always says "undo works")
- [x] `npm test`, `npx tsc --noEmit` and eslint on the plugin's own files are clean, and a build has it. (45 suites, 1632 tests; build 1.2.43)

## Outcome
`placeSticker` in both halves also says whether the selection closed, and the log line follows it: "guides placed, the selection did not close". The stand-in of the tablet (`test-support/sdk.ts`) can now be told what the lasso selects.
