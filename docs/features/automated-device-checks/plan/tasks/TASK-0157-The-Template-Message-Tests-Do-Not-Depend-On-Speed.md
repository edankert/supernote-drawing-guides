---
type: "[[task]]"
id: TASK-0157
title: "Three tests of the message \"Reading the template\" fail on GitHub's machine"
status: doing
phase: ""
owner: unassigned
created: 2026-12-28
updated: 2026-12-28
source: ["CI run 52357160228 on commit 9fd8042 (the push of 2.0.0), 2026-12-28: TST-0001, TST-0004 and TST-0005 failing; 3 failed, 1736 passed"]
parent: ""
origin: "[[FEAT-0011-Automated-Device-Checks]]"
effort: "S"
due: ""
depends: []
blocks: ["[[REL-0004-v2.0.0]]"]
related: ["[[TASK-0130-The-GitHub-Repo-Is-Called-Supernote-Drawing-Guides]]"]
tests: ["[[TST-0001-Geometry-Unit-Tests]]"]
---

# Three tests of the message "Reading the template" fail on GitHub's machine

GitHub's check for the 2.0.0 push failed, so the release waits. Three tests expect the message "Reading the template" while the screen opens, and on GitHub they never see it. On Edwin's Mac they pass.

## Why it happens
GitHub runs the tests with Node 20, and Edwin's Mac with Node 24. Under Node 20 the screen in the test was not redrawn while the template was read. It stayed at "Finding the panel" for about 15 timer rounds, and then showed Draw switched on. So the message was never on the test's screen, and looking more often could not have found it.

React in Jest redraws through `setImmediate`. A probe showed that Node 24 runs `setImmediate` between the timer rounds, and that Node 20 ran the rounds one after another without it. Why Node 20 does so is an inference from how it handles timers; a small script with one chain of timers did not show it.

The first guess in this note was wrong: that the read fell between two looks at the screen. With looks slowed to 50 ms, all 47 tests in the two files still passed.

Nothing points to a fault in the plugin, because the tablet does not run Node. This was not checked on the tablet.

The three tests:
- `screen.test.tsx`, "TST-0005.9: on a page with a template box, …" (line 597)
- `template.test.tsx`, "TST-0004.13, TST-0005.9 (step 36, computer part): …" (line 111)
- `template.test.tsx`, "TST-0005.10 (step 44, other side): after the plugin restarts, …" (line 192)

## Definition of Done
- [x] The cause is shown on this computer. (Node 20.18.1: the step 36 test and the TST-0005.9 test in `screen.test.tsx` fail as on GitHub. The third, the plugin restart, never failed here. Slower looks, the first guess, made nothing fail)
- [x] The tests hold the read until they have looked at the screen, so the speed of the machine does not matter. They still fail when the message is not shown. (`pressLassoHoldingTemplate` stops the read twice; with the first `say('template', …)` line taken out, all three fail under Node 24 and Node 20)
- [x] No other test has the same weakness, or it is fixed too. (the checks that the message is not shown depended on speed too, and now hold the picture; `screens.test.tsx` and `perspectiveLook.test.tsx` already hold their calls)
- [x] No change to `src/`, so the 2.0.0 package stays the same. (`git diff` of `src`, `package.json` and `PluginConfig.json` is empty; md5 still `7afb97f4e6475e09114c9e505d9c9daf`)
- [ ] Every test passes here, and GitHub's run is green.

## Handoff (2026-12-28, 18:40)
- **Done:** the rename on GitHub, build 2.0.0 (versionCode 129, md5 `7afb97f4e6475e09114c9e505d9c9daf`, also on the tablet) and the push of `main` (9fd8042). GitHub's run 52357160228 failed on the three tests above.
- **Now:** the tests are changed; here 46 suites and 1746 tests pass, `tsc` is clean and eslint gives 0 errors. The change is committed and pushed, and GitHub's run is awaited.
- **Next:** wait for GitHub's run (about 16 minutes). When it is green: tag `v2.0.0` on that commit, make the GitHub release with the package that is already built, and compare the md5 of the downloaded file. Then close TASK-0130 and [[REL-0004-v2.0.0]].
- **If the plugin is at fault** and not the tests: `src/` changes, so 2.0.0 has to be built again, and Edwin is told.
- **Edwin's decision**, 2026-12-28, in the question dialog: "Yes, publish 2.0.0 (Recommended)", which includes waiting "until the checks on GitHub are green".
