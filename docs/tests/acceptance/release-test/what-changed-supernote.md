---
type: "[[reference]]"
title: "What changed on supernote since v1.2.0"
status: active
owner: user:edwin
created: 2026-12-22
updated: 2026-12-28
tag: "v1.2.0"
---

# What changed on supernote since v1.2.0

The release test prints each line under its screen, in the section that tests that screen. The lines were written for the test of build 1.2.46, which is planned to be released as 2.0.0.

- [[SUR-0004-Plugin-List]]: One plugin, "Drawing Guides", replaces Perspective Guides and the separate Composition Guides plugin. ([[CHG-20261222-Composition-Guides-Join-The-Plugin-Now-Called-Drawing-Guides]])
- [[SUR-0004-Plugin-List]]: Drawing Guides has a new icon: a fan of lines in a panel. ([[CHG-20261223-The-Plugin-Has-An-Icon-Of-Its-Own]])
- [[SUR-0005-Toolbar-And-Lasso-Menu]]: The lasso menu says "Perspective" where it said "Draw guides". ([[CHG-20261220-Lasso-Menu-Item-Says-Perspective-Guides]], [[CHG-20261228-The-Buttons-Are-Called-Perspective-And-Composition]])
- [[SUR-0005-Toolbar-And-Lasso-Menu]]: In a note, the toolbar and the lasso menu also have "Composition". ([[CHG-20261222-Composition-Guides-Join-The-Plugin-Now-Called-Drawing-Guides]])
- [[SUR-0001-Guides-Screen]]: "Cancel" at the top left replaces ✕, and "Draw" is at the top right. Nothing is at the bottom. ([[CHG-20261223-The-Screens-Look-Like-Supernotes-Own-Plugin]])
- [[SUR-0001-Guides-Screen]]: Every message and the progress squares stand in one band under the title bar. ([[CHG-20261223-The-Screens-Look-Like-Supernotes-Own-Plugin]])
- [[SUR-0001-Guides-Screen]]: A round "?" under "Draw" opens the page "Perspective Help". ([[CHG-20261223-The-Screens-Look-Like-Supernotes-Own-Plugin]])
- [[SUR-0001-Guides-Screen]]: During a draw the title says "Drawing…", and "Cancel" and "Draw" are grey. ([[CHG-20261223-The-Screens-Look-Like-Supernotes-Own-Plugin]])
- [[SUR-0001-Guides-Screen]]: The text is smaller, the names of the rows are bold and the lines are thinner. "Panel Edges" has square boxes. ([[CHG-20261223-The-Screens-Look-Like-Supernotes-Own-Plugin]])
- [[SUR-0001-Guides-Screen]]: "▼ More below" sits in its own bar and covers no row. A tap on "Line width" opens a list of fourteen sizes over the screen. ([[CHG-20261219-More-Below-Bar-And-Line-Width-Drop-Down]])
- [[SUR-0001-Guides-Screen]]: The screen closes by itself after every draw, also with "Old guides: Keep" and after a draw that failed. ([[CHG-20261220-A-Dropped-Sticker-Draws-Through-The-Notes-File]], [[CHG-20261228-Every-Draw-Closes-The-Screen]])
- [[SUR-0001-Guides-Screen]]: The screen reads the template as soon as it opens. "Draw" is greyed out until that ends, and stays greyed out when no guide fits. ([[CHG-20261220-Draw-Stays-Off-Until-The-Guides-Are-Known-To-Fit]])
- [[SUR-0001-Guides-Screen]]: In a real-time recognition note "Draw" works, without the rows for layers. ([[CHG-20261228-Guides-Work-In-A-Real-Time-Recognition-Note]])
- [[SUR-0001-Guides-Screen]]: "Perspective Help" has a topic on fish-eye and 4-point guides. ([[CHG-20261228-The-Help-Covers-Fish-Eye-And-4-Point-Guides]])
- [[SUR-0002-Fan-Screen]]: The screen closes by itself after every draw, also after one that failed. ([[CHG-20261228-Every-Draw-Closes-The-Screen]])
- [[SUR-0002-Fan-Screen]]: New rows "Lines", "Spokes", "Bend", "Vertical lines" and "Floor grid". Both screens share the last choice. ([[CHG-20261228-The-Fan-Screen-Has-The-Rows-Of-One-Cross]])
- [[SUR-0001-Guides-Screen]]: "Number of lines" and "Line colour" keep the last choice. ([[CHG-20261228-The-Fan-Screen-Has-The-Rows-Of-One-Cross]])
- [[SUR-0006-Note-Page]]: A default fan also has vertical lines. ([[CHG-20261228-The-Fan-Screen-Has-The-Rows-Of-One-Cross]])
- [[SUR-0001-Guides-Screen]]: "Perspective Help" says which rows the fan has. ([[CHG-20261228-The-Fan-Screen-Has-The-Rows-Of-One-Cross]])
- [[SUR-0002-Fan-Screen]]: "Draw Fan" works in a real-time recognition note. ([[CHG-20261228-Guides-Work-In-A-Real-Time-Recognition-Note]])
- [[SUR-0002-Fan-Screen]]: The fan screen has the same "▼ More below" bar and the same "Line width" list. ([[CHG-20261219-More-Below-Bar-And-Line-Width-Drop-Down]])
- [[SUR-0002-Fan-Screen]]: "Draw Fan" is at the top right, and the messages stand under the title bar. ([[CHG-20261223-The-Screens-Look-Like-Supernotes-Own-Plugin]])
- [[SUR-0002-Fan-Screen]]: A round "?" under "Draw Fan" opens the page "Perspective Help". ([[CHG-20261223-The-Screens-Look-Like-Supernotes-Own-Plugin]])
- [[SUR-0002-Fan-Screen]]: "Draw Fan" with "Old guides: Replace" takes away only perspective guides. Everything else on the layer "Guides" stays. ([[CHG-20261222-Composition-Guides-Join-The-Plugin-Now-Called-Drawing-Guides]], [[CHG-20261224-Draw-Fan-Removes-Only-Perspective-Guides]])
- [[SUR-0001-Guides-Screen]]: The first draw on a page puts the guides on the new layer "Guides", also when "Main Layer" is open. ([[CHG-20261223-Guides-Land-On-A-Layer-Made-In-The-Same-Draw]])
- [[SUR-0001-Guides-Screen]]: "Panel edges" shows a count when the names do not fit. No page opens while a draw runs. ([[CHG-20261224-Draw-Fan-Removes-Only-Perspective-Guides]])
- [[SUR-0003-Composition-Guides-Screen]]: No page opens while a draw runs. ([[CHG-20261224-Draw-Fan-Removes-Only-Perspective-Guides]])
- [[SUR-0006-Note-Page]]: "Old guides: Replace" no longer deletes a line of the Figure Guides plugin that is on the same layer. ([[CHG-20261218-Guide-Lines-Carry-A-Tag]])
- [[SUR-0006-Note-Page]]: The guides also reach the page when you draw from another layer than the guides' layer. ([[CHG-20261220-A-Draw-Waits-For-The-Page-After-It-Opens-The-Guides-Layer]])
- [[SUR-0006-Note-Page]]: Replacing perspective guides leaves the composition guides, and replacing or clearing composition guides leaves the perspective guides. ([[CHG-20261222-Composition-Guides-Join-The-Plugin-Now-Called-Drawing-Guides]])
- [[SUR-0006-Note-Page]]: The guides reach the page faster and look the same as before. The lasso selects a guide only when the whole guide lies inside it. ([[CHG-20261222-Guides-Are-Drawn-As-Pen-Strokes]])
- [[SUR-0003-Composition-Guides-Screen]]: "Cancel" is at the top left, "Draw" at the top right, and the messages stand under the title bar. ([[CHG-20261223-The-Screens-Look-Like-Supernotes-Own-Plugin]])
- [[SUR-0003-Composition-Guides-Screen]]: A round "?" under "Draw" opens the page "Composition Help". ([[CHG-20261223-The-Screens-Look-Like-Supernotes-Own-Plugin]])
- [[SUR-0003-Composition-Guides-Screen]]: On a page without panels, or mostly outside them, the whole page is already selected, and the message says so. ([[CHG-20261223-Composition-Guides-Take-The-Whole-Page-When-There-Are-No-Panels]])
- [[SUR-0003-Composition-Guides-Screen]]: The first draw on a page puts the guides on the new layer "Guides". ([[CHG-20261223-Guides-Land-On-A-Layer-Made-In-The-Same-Draw]])
- [[SUR-0003-Composition-Guides-Screen]]: "Draw" is grey when no guide line fits, and the screen says so. ([[CHG-20261228-Every-Draw-Closes-The-Screen]])
- [[SUR-0003-Composition-Guides-Screen]]: Guides that version 1.2.0 drew are never the cross of "On the cross". ([[CHG-20261228-The-Help-Covers-Fish-Eye-And-4-Point-Guides]])
- [[SUR-0003-Composition-Guides-Screen]]: This screen is new here. It shows a picture of the page, where you pick panels and the guides for each. ([[CHG-20261222-Composition-Guides-Join-The-Plugin-Now-Called-Drawing-Guides]])
- [[SUR-0001-Guides-Screen]]: A warning in bold says when undo will not bring the old guides back. ([[CHG-20261228-The-Screens-Warn-Before-A-Draw]])
- [[SUR-0003-Composition-Guides-Screen]]: The same warning about undo, and a warning when the guides of a panel are not drawn. ([[CHG-20261228-The-Screens-Warn-Before-A-Draw]])
- [[SUR-0006-Note-Page]]: After a fan is drawn over a fan, undo brings the first fan back. ([[CHG-20261228-Undo-Works-After-Replacing-Guides-At-The-Page-Edge]])
