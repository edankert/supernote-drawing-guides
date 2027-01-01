---
type: "[[change]]"
id: CHG-20261220-A-Draw-Waits-For-The-Page-After-It-Opens-The-Guides-Layer
title: "A draw from another layer than the guides' layer puts its guides on the page again"
status: merged
owner: user:edwin
created: 2026-12-20
updated: 2026-12-22
source: ["Chat, 2026-12-20, report that perspective guides did not appear on the tablet"]
commit: ""
pr: ""
impacts: []
platforms: ["supernote"]
issues: []
features: ["[[FEAT-0015-Undo-A-Drawing-With-One-Tap]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0114-A-Draw-Waits-For-The-Page-After-It-Opens-The-Guides-Layer]]", "[[TASK-0107-Guides-Go-On-The-Page-As-One-Sticker]]", "[[TST-0017-Undo-A-Drawing-On-Device]]", "[[TST-0013-Draws-Against-An-In-Memory-Note]]"]
---

# A draw from another layer than the guides' layer puts its guides on the page again

## Summary
Build 1.2.23 repairs "Draw" in a note. In 1.2.22 a draw put nothing on the page whenever the open layer was not the guides' layer, and the screen said the guides could not be placed. The plugin sent the guides to the Supernote about 50 ms after it opened the guides' layer, while the note app was still loading the page again, and the Supernote dropped them without saying so. The plugin now waits 1 s after it opens the layer, and sends the guides a second time when the Supernote shows no selection for them.

## Impact
- [[SUR-0006-Note-Page]]: The guides also reach the page when you draw from another layer than the guides' layer.
- A draw from another layer takes 1 s longer. The progress bar's last step ("Drawing N guides") and the time the tablet is kept awake count that second.
- When the first send is dropped, the draw takes about 2 s more for the second send.
- A draw with the guides' layer already open is unchanged. A draw in a document or a real-time recognition note is unchanged.
- "Old guides: Replace" also waits 1 s after it opens the guides' layer, before it lassoes the old guides.
- Device log: `PGLOG layer: opened <id>, waiting 1000 ms for the note to load`, and `PGLOG sticker: no selection box after 10 asks, so the sticker is sent again` with `PGTIME draw: insertSticker, again`.

## Evidence
- The tablet's log of 2026-12-20, five draws between 09:02 and 09:21: each shows `modifyLayers`, then `insertSticker` answered with success, then `getStickerToLayer isLoadNoteDateFinish false`, then `PGTIME draw: wait for the selection` of about 2.2 s with no selection. The lines are in [[TASK-0114-A-Draw-Waits-For-The-Page-After-It-Opens-The-Guides-Layer]].
- `npx jest` without `.claude/worktrees`, 2026-12-20: 815 of 815 tests pass, seven of them new. With the fix taken out, 40 draw tests fail. `npx tsc --noEmit`: no errors.
- 1.2.23 was copied to the tablet, and 1.2.24, which also holds it, after it. Not yet seen on the tablet: the owner's draw from another layer than "Guides".
