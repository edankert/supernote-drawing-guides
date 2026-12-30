---
type: "[[task]]"
id: TASK-0177
title: "The \"▼ More below\" bar is bold and in the middle"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2026-12-30"
source: ["Edwin to the Comic Panels session, 2026-12-30, passed on by it: \"this more below option is better than what we used so far can we update all plugins to use this new More below option?\""]
parent: "[[FEAT-0025-Guides-For-A-Page-Held-Sideways]]"
effort: "XS"
due: ""
depends: []
blocks: []
related: ["[[TASK-0112-More-Below-Bar-Follows-The-Shared-Rule]]", "[[TASK-0176-Every-Page-Of-The-Plugin-Works-On-A-Sideways-Tablet]]"]
tests: ["[[TST-0012-Screen-Tests-With-The-SDK-Mocked]]"]
---

# The "▼ More below" bar is bold and in the middle

On every list of the plugin the words "▼ More below" stand in the middle of their bar, in bold, and the line above the bar is twice as thick as the lines between rows. The bar is then easier to see, which matters more now that sideways pages scroll more often. The rule is in REF-0009 of supernote-plugins-common, "The rule: on a smaller screen a page may scroll".

## Design
- In `src/ListWindow.tsx` and `src/PanelPicker.tsx`: `moreBelow` gets `alignItems: 'center'` and `borderTopWidth: 2 * LINE`, and `moreBelowText` gets `fontWeight: '600'`.
- The size of the text (20), the height of the bar (40) and the rule for when it shows stay as they are.
- `PanelPicker.tsx` is shared with Comic Panels, which copies it once it is committed here.

## Acceptance
- [x] Both lists have the new styles, and a test checks them. (`__tests__/listWindow.test.tsx` and `__tests__/composition/listWindow.test.tsx`.)
- [x] The hash of `PanelPicker.tsx` in `__tests__/shared-files.test.ts` is the new one.
- [x] All tests pass and `tsc` has no errors. (61 suites, 2108 of 2108 tests.)
- [x] Edwin sees the new bar on the tablet. Edwin did the five checks with build 2.0.5 on 2026-12-30 and said: "All checks done, sideways pages and lists work".

## Outcome
Both lists have the new bar, and `src/PanelPicker.tsx` has its new hash. In build 2.0.3, copied to the tablet on 2026-12-30; tried by Edwin with 2.0.5 the same day.
