# <img src="assets/icon.svg" alt="" width="40" height="40"> Drawing Guides for Supernote

Drawing Guides is a plugin for Supernote tablets that draws guide lines on the page you are working on: perspective guides, composition guides, and circles in perspective. Perspective guides fan out from vanishing points that you mark, so you can sketch a room, a street or a box with the right angles. Composition guides, such as the rule of thirds or the golden spiral, go inside each comic or picture panel you pick, to help place what you draw.

In a note, each kind of guides goes on the "Guides" layer unless you pick another, so you can hide them with one tap in the Layers panel. Each kind replaces and clears only its own guides, so both can share a panel.

Both kinds work in portrait and in landscape notes, whichever way you hold the tablet, and there is nothing to set for it.
The latest release is 2.1.0. Up to version 1.2.0 the plugin was called Perspective Guides, and it drew perspective guides only.

## The five buttons

| Button | Where | What it opens |
|---|---|---|
| Perspective | lasso menu, notes and documents | perspective guides from the marks you selected |
| Perspective | toolbar, notes and documents | a quick one-point fan, with no marks needed |
| Composition | toolbar, notes only | a picture of the page, to pick panels on |
| Composition | lasso menu, notes only | the same picture, with the panel you lassoed in already picked |
| Oval | lasso menu, notes and documents | ovals: circles in perspective, in shapes you drew or from a rough oval |

On each of these screens a "?" under "Draw" (or "Draw Fan") opens a page with the steps.

## Perspective guides

You mark where the vanishing points are, select the marks with the lasso, and tap "Perspective" in the lasso menu. The plugin then draws grey lines that fan out from each vanishing point, plus a darker horizon line. It works in notes, in real-time recognition notes (a note that turns handwriting into text) and in documents, with straight guides for ordinary perspective, curved guides for a fish-eye look, and an optional floor grid.

![A box drawn in two-point perspective, with grey guide lines fanning out from its two vanishing points, vertical lines, and lines across the floor](docs/images/two-point-box.png)

*Guides drawn from a box: the plugin found the box's two vanishing points and drew the lines that run to them, with vertical lines and a floor grid.*

### Draw guides from your marks

1. Draw the vanishing points as marks on the page, made of straight lines (see "Marks the plugin understands" below).
2. Select the marks with the lasso. When the selection holds straight lines, the lasso menu has a "Perspective" item (in the "⋯" list when the menu is full). The lasso may also catch some of your sketch lines: the plugin reads only the straight lines and ignores the rest.

   ![Two crosses selected with the lasso, and the lasso menu's list open with the items Perspective and Composition](docs/images/lasso-draw-guides.png)

3. Tap "Perspective". The guides screen opens and tells you what it found, for example "Found 2 vanishing points".
4. Change a setting if you like (see "The guides screen" below), then tap "Draw" at the top right. "Cancel" at the top left closes the screen without drawing.
5. While it draws, the title reads "Drawing…" and the line under it says what the plugin is doing ("Reading the strokes on Main Layer", "Drawing 47 guides") with a bar of blocks that fills up. "Cancel" is greyed out then, because a draw cannot be stopped halfway. A draw in a note takes about 6 seconds; one with many guides takes longer, and so does a draw in a document. On a page with a template the plugin first reads the template, which takes about a second. Later draws reuse it until the Supernote restarts the plugin.
6. When the draw ends, the screen closes and the guides appear on the page. It closes after every draw, also when the draw failed. If the Supernote refused the guides, nothing is drawn. If the note could not be reloaded after the draw, close and reopen the note to see the guides.

In a note, the Supernote's undo takes the whole drawing away at once, and your own strokes from before the draw can still be undone. The plugin puts the guides on the page as one sticker, and the Supernote counts that as one step. Opening another layer is a step too. So when you draw on "Main Layer" and the guides go on "Guides", the first tap on undo changes nothing you can see, and the next one takes the guides away. The layer "Guides" is then the open one: tap undo once more, or pick your own layer in the Layers panel. With "Old guides: Replace", the plugin takes the old perspective guides away with the lasso, so the undo after the one that takes the new guides away brings the old ones back. It does this only when the lasso around the old guides holds nothing but the plugin's own guides. If it also holds a stroke of yours or a composition guide, or an old guide was drawn by version 1.2.0 or earlier (those have no tag), the old guides go through the note's file, which empties the undo list, so undo will not take this drawing away. When the plugin can tell this before the draw, a warning stands under the title bar: a black triangle with "!" and "Undo will not bring the old guides back." The toolbar screen that draws a fan has no such warning. In a real-time recognition note there are no layers, so there is no step for a layer: undo takes the guides away. A draw in a document cannot be undone this way. If the Supernote refuses a step of the sticker, or drops the sticker (no selection appears after two tries), the plugin draws the old way, through the note's file. The guides still reach the page and the screen closes, but undo will not take this drawing away.

Drawing again with the same marks replaces the old perspective guides in that area (ovals stay), unless "Old guides" is set to Keep (see below). Your own lines stay where they are.

#### Marks the plugin understands

The marks for vanishing points and frames must be straight lines, the only shapes a Supernote draws for you: a freehand cross or box does not work. A rough oval is not a mark for guides: it is a freehand pen stroke for the "Oval" button (see "Ovals" below).

- **A cross (X).** Two short straight lines that cross each other. The vanishing point is where they cross. Each line may be about 250 pixels long at most (the page is 1920 × 2560 pixels). When one cross is your only mark, its flatter bar sets how far the horizon tilts, to the whole degree the Supernote shows while you draw that line; an X, with both bars at about 45 degrees, keeps a level horizon. The tilt applies to straight guides and to curved guides from that one point (fish-eye): the whole fish-eye picture turns about the cross. The vertical lines stand at right angles to the tilted horizon, and the screen names the tilt before you draw, for example "Tilted horizon: 12 degrees."
- **A box in perspective.** Draw a box from straight lines, with the sides that run away from you leaning together. The plugin finds the vanishing points where those sides would meet: one, two or three, depending on the box.
- **Two long lines that cross.** The vanishing point is where they cross. When they are your only marks and cross at roughly a right angle, the flatter line sets the tilt of the horizon.
- **A horizon line with lines across it.** If you select more than two loose lines, the flat line that the most others cross is the horizon, and each line that crosses it gives a vanishing point. Lines that fit no mark are left out, and the screen says how many.
- **A frame (a panel).** Draw a level rectangle from four lines joined in a loop, or use a panel from your template. The guides are drawn inside the frame only. A frame you draw yourself wins over a template box.

Do not draw your own marks with the thinnest pen width in black, dark grey or light grey. The plugin takes such a line for an old guide (one drawn before guides carried a tag) and ignores it. Use another pen or a wider width.

Every guide the plugin draws carries a hidden tag, and that tag is how it recognises its own lines at any width when you select a frame that already has guides in it. Guides drawn by an earlier version have no tag; the plugin still takes a line in the thinnest pen width (100 units, or 200 for an old thick horizon) in black, dark grey or light grey for one of those old guides.

![Four panels with straight guides: a floor tile with one vanishing point, a floor tile with two, a box with two vanishing points, and a box with three](docs/images/straight-from-boxes.png)

*Straight guides drawn from shapes. From the top: a floor tile with one vanishing point and the floor grid, a floor tile with two vanishing points, a box with two, and a box with three, whose horizon tilts. The guides run through the vanishing points that the shapes' sides point to.*

![A cube in three-point perspective on a full page, with guides to two vanishing points beside the page and vertical lines leaning toward a third point below it](docs/images/three-point-cube.png)

*A cube seen from above gives three vanishing points. The vertical lines lean toward the third point, below the page.*

### The guides screen

The screen opens when you tap "Perspective" in the lasso menu. At the top it says what it found. Below that is one row for each setting, with its name and one line of explanation. The bullets below explain each row in full. Some rows only appear when they apply to your marks. The rows, apart from Layer, keep your last choice until the Supernote restarts the plugin. When the rows do not all fit on the screen, "▼ More below" shows in a bar at the foot of the list while part of a row is hidden.

![The guides screen in a real-time recognition note: number of lines, line colour, line width, horizon, straight or curved lines, vertical lines and floor grid](docs/images/guides-screen.png)

*The guides screen in a real-time recognition note, after two crosses. In a standard note there are three more rows: "Old guides", "Panel edges" and "Layer".*

- **Old guides.** Shown in notes, as the first row. Replace removes the old perspective guides in the same area on the layer first; composition guides and ovals stay. Keep adds the new guides to them, to combine guides from several sets of marks in one panel. A later draw with Replace removes all of them at once, because the plugin cannot tell one set of its guides from another; put a set you want to redraw alone on its own layer. Drawing the same marks twice with Keep draws every line twice. After a draw with Keep the screen closes, as after any draw whose guides reached the page. It starts on Replace, and a choice of Keep stays until the Supernote restarts the plugin. In a document (a PDF) and in a real-time recognition note there is no Old guides row, because nothing is removed there.
- **Number of lines.** Sets how many guide lines fan out from each vanishing point. A point on the horizon gets about a third more lines than this number when it is inside the panel, and fewer when it is outside, closer together near the horizon. More lines make a denser grid. The upright lines use this number. Use the − and + buttons; the number goes from 4 to 96 in steps of 4. It starts at 24, and your last number is remembered until the Supernote restarts the plugin.
- **Line colour.** The colour of the guide lines: black, dark grey or light grey. It starts on dark grey, and your last colour is remembered until the Supernote restarts the plugin. Light grey is the easiest to draw over. A line of yours drawn with the thinnest pen in black or grey is still taken for an old guide, so draw your marks with another pen.
- **Line width.** How wide the guides are drawn, chosen from a list that opens on the row when you tap its box; it lists the Supernote's pen sizes: 0.05, 0.075, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.5 and 2.0. It starts on 0.05, the thinnest, and keeps your last choice until the Supernote restarts the plugin. 0.05 and 0.075 are thinner than the Supernote's own pens. New guides carry the hidden tag, so they are recognised at every width.
- **Horizon.** Thick or Thin; it starts on Thick. The horizon is the line through your vanishing points on the horizon. It is level, unless two of those points sit at different heights or one leaning cross is your only mark; then it tilts. It is drawn one shade darker than the guides (black when the guides are dark grey or black). Thick draws it one size wider than the lines, and the same size at 2.0, so it stands out; Thin draws it at the line size.
- **Lines.** It starts on Straight. Straight: ordinary perspective, every guide is a ruler line. Curved: fish-eye perspective, guides bend like a wide-angle lens and meet at your vanishing points. With two vanishing points, or three from a box or three crosses, the curves from each point on the horizon sit closer together near the horizon, as the straight lines from those points do. The curves from the point above or below the horizon stay evenly spread.
- **Spokes.** Shown for fish-eye guides from one vanishing point. The spokes are the lines from the vanishing point; like the straight fan, there are about a third more than "Number of lines" of them, closer together near the horizon. Straight keeps the spokes straight, as a real lens does. Bent curves them for a livelier look; no real lens bends these lines, so Bent is for effect only. It starts on Straight.
- **Bend.** Shown below Spokes while Spokes is Bent. To vertical: every bent spoke curves away from the horizon, toward the vertical line through the vanishing point. To horizon: every bent spoke curves the other way, flattening toward the horizon. Either way the spokes next to the horizon and next to the vertical line stay almost straight, and those halfway between bend the most. It starts on To vertical, and a choice stays until the Supernote restarts the plugin.
- **Type.** Shown for curved guides from two level vanishing points. 2-point: the curves meet at your two vanishing points, as the two sides of a box do. 4-point: the two points are read as the far left and right of the view, and two more are added above and below the middle, so arcs run through all four. It starts on 2-point.
- **Vertical lines.** Shown for straight guides, and starts On. Adds evenly spaced vertical lines for walls and posts. When the horizon tilts, because two vanishing points sit at different heights or one cross leans, the vertical lines lean with it and stay at right angles to the horizon. With three vanishing points the third point has its own lines, so none are added.
- **Floor grid.** Shown for straight guides when your marks give one or two vanishing points on the horizon, with at most one more point above or below the panel (as a box can give). On adds lines across the floor below the horizon. They get closer together toward the horizon, the way equal steps on a floor do, so figures standing on one line are the same size. A higher number of lines puts them closer together. The lines from the vanishing points, the horizon and the upright lines are the same with the grid on or off. The lines across stop a little below the horizon, where they would run into each other. When the horizon is below the whole panel there is no floor to draw on, so the lines go on the ceiling instead. The row also shows for curved guides from one point (fish-eye), and for the 4-point curved grid (two points on the horizon with Type: 4-point, not 2-point). There the lines across are arcs through the far left and right of the view, and they take the place of the evenly spread arcs across below the horizon. In the 4-point grid only the arcs inside the circle through the two points are replaced; the arcs beyond it stay evenly spread. It starts Off.
- **Panel edges.** Shown in notes when you did not draw a frame. The row shows what is ticked, on one line ("None" when nothing is); tap it to open a list in the order of the Layers panel, top layer first, then "Background Layer", the template (named as in the Layers panel). Every line has a box; tap a line to tick or untick it. The page stays open and ‹ goes back. The guides stop at the edges of the panel around your marks, made of the straight lines drawn on every ticked layer (a dark line counts only when it is at least 4 px wide; thinner ones are ignored, and a white line clears at any width) and, when "Background Layer" is ticked, the template's boxes. The layers count in the order of the Layers panel: white pen on a layer removes the panel lines on the template and on the layers below it, but not on the layers above it, so you can split or merge the template's boxes. Lines on unticked layers do not stop the guides. With nothing ticked the guides cover the whole page. It starts with "Background Layer" and Main Layer ticked.
- **Layer.** Shown in notes. The layer the guides go on. It starts on a layer called "Guides", or on a new layer of that name if the page has none. Tap the row to pick another layer or to type the name of a new one. With "Old guides" on Replace, drawing again removes the old perspective guides in the same area on that layer; your own lines always stay. Hide the layer in the Layers panel to see your drawing alone. In a document (a PDF) and in a real-time recognition note there is no layer row and the guides go on the current layer; a recognition note draws the way a PDF does. When the sticker does not work there, the guides still go on the page, but that draw clears undo, so writing from before the guides can't be undone.

![Four panels with curved guides: two crosses on a horizon, one cross, two crosses off the horizon, and three crosses](docs/images/curved-guides.png)

*Curved guides from crosses. From the top: two crosses on a level horizon, one cross (fish-eye) with the floor grid, two crosses that are not level, and three crosses.*

![One panel with fish-eye guides from a single cross](docs/images/fish-eye-one-cross.png)

*One cross with "Lines" set to "Curved" gives fish-eye guides: the lines bend away from the cross like a wide-angle lens.*

The Layers panel of the Supernote shows the "Guides" layer. Hide it to see your drawing without the guides.

![The Supernote Layers panel listing the layers Guides, Main Layer and Background Layer](docs/images/layers-panel.png)

### Ovals: a circle in perspective

A wheel, a cup rim or a round window is a circle on the floor or on a wall. In perspective it looks like an oval. The lasso button "Oval" draws that oval in two ways: inside a shape you draw, or from a rough oval you draw. It does not draw perspective guides, and "Perspective" does not draw ovals. The oval goes on the guides layer in a note, and you draw over it.

![Three pairs of pictures: a square drawn in perspective and its oval with two centre lines, a box and an oval in each side, and a rough oval on guides and the same oval put right](docs/images/inkhub/7-ovals.png)

What you lasso decides which way is used:

- A shape of four joined straight lines: each shape gets an oval. No vanishing points are needed.
- No such shape, but a pen stroke: the plugin takes it for a rough oval.
- Neither: the screen says what to lasso, and "Draw" is grey.

#### An oval in a drawn square

1. Draw a square as it looks in perspective, from four straight lines joined into one shape. It can be a floor tile or a side of a box.
2. Select the shape with the lasso, and tap "Oval" in the lasso menu.
3. Check the preview, then tap "Draw".

Each shape gets one oval that touches its four sides, and two centre lines through the middle of the circle. A floor tile gets one oval. A box as you see it gets up to three, and a box drawn with its hidden lines gets up to six. A level rectangle beside tiles or box sides is taken for the panel's border and gets no oval. With only level rectangles lassoed, each gets an oval. The ovals stop at the edge of the page, not at a panel.

When two shapes share an edge, the screen checks that their ovals touch it at the same point. If the two points are clearly apart, it says "Your lines are not in correct perspective, so the ovals can look a little strange." before you tap "Draw". "Draw" still adds the ovals.

The plugin cannot know whether your four lines stand for a real square. A longer tile gives a stretched circle.

#### An oval from a rough one

1. Draw straight guides on the page first. The plugin finds the vanishing points from them.
2. Draw one rough oval where the circle belongs, as a freehand pen stroke.
3. Select the oval with the lasso. The lasso takes a pen stroke only when all of it lies inside. A straight line caught beside it does no harm.
4. Tap "Oval" in the lasso menu.
5. Check the preview, change a row if you like, then tap "Draw".

The plugin puts your oval right: the place and size stay about as you drew them, and the outline and tilt are corrected. "Draw" adds the corrected oval. It stops at the edge of the page, not at a panel. Your rough oval stays, so erase it yourself if you do not want it.

This needs guides with one or two vanishing points on the horizon, and at most one above or below. Curved guides cannot be used. When the strokes are not oval enough, or the oval reaches the horizon or another line where a side disappears, the screen says so.

#### The oval screen

The screen is titled "Oval Guides". The preview shows what you drew in grey and the ovals "Draw" adds in black. For a rough oval it also shows the guides near it. "Cancel" closes the screen without drawing. The "?" opens the help page with the oval steps at the top.

- **Lies on.** Shown for a rough oval. The side the circle lies on: "Floor" or "Wall" with one vanishing point on the horizon, "Floor", "Wall to the left" or "Wall to the right" with two. "Floor" reads "Ceiling" when your oval is above the horizon. Only sides that can hold your oval are listed, and it starts on the side that fits best.
- **Centre lines.** Two lines through the middle of the circle, for spokes or clock hands. It starts ON.
- **Line colour** and **Line width.** The same choices as on the guides screen, and both screens remember the same choice.
- **Layer.** Shown in notes, as on the guides screen.

The oval screen has no "Old guides" row, so it removes nothing. "Old guides" on "Replace" leaves ovals where they are too. To take an oval away, tap the Supernote's undo right after the draw, or use the eraser on the guides layer.

### The "Perspective" button in the toolbar

The toolbar has a "Perspective" button in notes and in documents. It opens a smaller screen that draws one fan of lines for one-point perspective, from a vanishing point in the middle of the page, a little above the centre. In a real-time recognition note it draws the fan on the page with your writing, and undo takes it away. It has the "Number of lines", "Line colour", "Line width", "Horizon", "Lines", "Vertical lines" and "Floor grid" rows of the guides screen, and "Draw Fan" at the top right. With "Lines" on "Curved" the fan is a fish-eye view: a "Spokes" row takes the place of "Vertical lines", and "Bend" shows for bent spokes. "Vertical lines" starts on and "Floor grid" off. Both screens remember the same choice for "Old guides", "Number of lines", "Line colour", "Line width", "Horizon", "Lines", "Spokes", "Bend", "Vertical lines" and "Floor grid". In a note it also has the "Old guides" row, at the top: Replace takes the old perspective guides off the "Guides" layer before the fan is drawn; your own strokes and the guides of other kinds on that layer stay. Keep adds the fan to what is already on that layer. Use it when you want a quick one-point fan and have no marks to draw.

## Composition guides

Composition guides work in notes. You open a picture of the page, tap one or more panels to select them, tap "Guides", tick the guides you want, go back, and tap "Draw". Each panel gets its own guides, and they all go in at once.

### The guides

- **Rule of thirds:** two lines across and two down, dividing the panel into nine equal parts.
- **Golden section:** the same four lines at 0.382 and 0.618 of each side.
- **Golden spiral:** a spiral of quarter circles through eight squares. Draw chooses spiral and squares, spiral only, or squares only. Corner chooses where it starts, unless a cross in the panel sets it; Direction chooses whether the first square is cut off the long or the short side.
- **Squares from each end:** a square laid in from each end of the panel, with its diagonals and centre lines.
- **Centre and diagonals:** one line across and one down through the middle, and the two diagonals.
- **Golden triangles:** one diagonal and, from each of the other two corners, the line that meets it at a right angle.
- **Armature:** 14 lines: the two diagonals, the lines from each corner to the middles of the two sides it does not touch, and the lines that join the middles of neighbouring sides.
- **Grid:** equal parts, from 2 to 12 across and from 2 to 12 down.

You can tick several guides for one panel, and each panel has its own. A line that two guides share is drawn once. Golden section and Centre and diagonals ticked together give the phi grid with diagonals.

![Eight panels of the same shape, each with one composition guide: rule of thirds, golden section, golden spiral, squares from each end, centre and diagonals, golden triangles, armature and grid](docs/images/composition-guides.png)

*The eight guides, each in a panel of the same shape. Each one takes the shape of the panel it is drawn in.*

### Draw composition guides

1. Open the note page and tap "Composition" in the toolbar. Or lasso something inside a panel and tap "Composition" in the lasso menu: the main page opens with the panel under the middle of the lasso box already selected. When the page has no panels, or more than half of it is empty space around the panels, the whole page is already selected.
   ![The Composition Guides screen: a picture of a comic page with four panels, one of them with new guides, and rows for the panel layers, the layer, old guides, line width and line colour](docs/images/composition-screen.png)

2. The main page shows a picture of the page. Tap a panel to select it: it is shaded. Tap more panels to select them too; a second tap on a selected panel takes it out of the selection. The row right under the picture says how many panels are selected. When the page has no panels, or more than half of it is empty space around the panels, the whole page is selected for you, the row says "Whole page selected" and the message says so, so you can go straight to "Guides". On such a page you have either the whole page selected or panels: a tap on a panel selects it and takes the whole page out, and a tap outside the panels selects the whole page and takes the panels out. A second tap takes the selection away. Guides set for the whole page and for panels are all drawn. On other pages, such as a comic page, a tap between the panels selects nothing.
3. Tap "Guides" in that row. With one panel selected the page is called "Guides For This Panel" and its preview shows that panel. With the whole page selected it is called "Guides For The Whole Page". With several it is called, for example, "Guides For 3 Panels", and the preview shows the first panel you selected as a plain white shape, because each panel gets the guides in its own shape. A panel that you set up before opens with its own settings. When the selected panels have different settings, the page opens with those of the panel you set up last; when none has a guide yet, with a copy of the panel you set up last anywhere. The first panel starts with Rule of thirds.
4. Tick the guides you want. Under each ticked guide sit its own options. A small preview of the panel stays at the top and changes with each option. ‹ goes back to the main page and gives every selected panel its own copy of what you set. The selection is then cleared.
5. Back on the main page, each panel that has guides shows them over the picture. Select panels again and tap "Guides" to change them. "Clear" takes the guides away from the selected panels; with nothing selected the button reads "Clear All". Composition guides already drawn in those panels, on the layer picked under Layer, are painted over in white on the picture. The note does not change until you tap Draw: Draw then takes those guides off the note, together with any new guides it puts in. "Cancel" leaves the note as it was. "Clear" and Replace on the whole page take every composition guide on that layer, also those inside a panel. On a panel they take only the guides that lie inside it, so a line of the whole page that crosses the panel stays.
6. "Panel layers" lists the layers of the page, top first, then "Background Layer", the template. Tick the layers that hold the panel borders. "Background Layer", "Main Layer" and "Panels" start ticked when the page has them. Ticking changes the outlines at once, and the ticks are remembered until the Supernote restarts the plugin. With nothing ticked, or when the ticked layers hold no panel, the whole page is the only panel. A panel is at least 100 pixels wide and high, about 8 mm. When a change of ticks brings panels that leave no more than half of the page empty around them, the selection of the whole page is taken away.
7. Four rows sit under Panel layers. "Layer" starts on the layer called "Guides", or makes it; a page has room for three extra layers, and when all are used, pick an existing layer. "Old guides" starts on Replace: the composition guides drawn earlier in each panel you set up, on the same layer, are taken away first; Keep adds the new guides to them. "Line width" is a list of pen sizes and starts at 0.1. "Line colour" is Black, Dark grey, Light grey or White and starts on Light grey. White is for drawing over dark areas.
8. Tap "Draw". Every panel that has guides gets them, whether it is selected or not, all as one draw, and the plugin closes. The tablet is kept awake while it works. The plugin also closes when something fails, so look at the page to see that the guides are there.
9. To take the drawing away, tap the Supernote's own undo until the guides are gone, and then look which layer is open. That is two taps when the guides went on another layer than the open one. After a draw with Replace, the next undo brings the old guides back, one panel at a time. Undo works until you turn the page.

### The options under each guide

Rows with three or more choices are lists: the row shows its value and ▾, a tap opens the list, and a tap on a choice or outside closes it.

- **Show** (lines or points) is under Rule of thirds, Golden section, Grid and Golden triangles. Points draws a small plus where their lines cross and no lines.
- **Flip** (one way, other way, both) is under Golden triangles.
- **Across and Down,** with − and +, are under Grid.
- **Ends** (both, top or left, bottom or right) is under Squares from each end.
- **Golden spiral** has Draw, Corner, Direction, Fit and Size. Fit is Fill panel, which stretches the spiral to the panel; True shape, which keeps the golden rectangle in its real proportion, as large as fits, centred; or On the cross, which shows only in a panel with a cross. Size (Full, Three quarters or Half) shows only with On the cross.
- **A cross sets where the spiral ends.** A cross is two straight lines, each 30 to 250 pixels long, that cross each other near the middle of both. The spiral ends at the corner nearest the cross. A panel with several crosses uses the one inside the lasso box; with several crosses and no lasso box, the panel uses no cross. A corner you choose by hand wins over the cross. On the cross puts the eye of the spiral, the point it winds in to, on the cross. Unless you set Corner or Direction by hand, the plugin takes the corner and direction that give the largest spiral.

Replace and Clear remove only composition guides, and only inside the panels concerned. Your own lines, your crosses and the perspective guides stay.

### Limits of composition guides

- Notes only, and one page at a time. A PDF or other document is not drawn on.
- Real-time recognition notes have no layers, so composition guides cannot be drawn in them.
- A tap finds a panel only where lines close it in. Lines of the page's template thinner than 4 pixels or shorter than 48 pixels are not panel borders. So a ruled, dotted or grid page usually has no panels, and the whole page is selected. The whole page is also selected when more than half of the page is empty space around the panels found. When the panel borders are on a layer that is not ticked, the whole page is selected too, so check the picture before you tap "Draw".
- Undo does not take a drawing away when other lines lie between the old guides on the same layer, when the Supernote refuses a step, or when it drops the sticker (no selection appears after two tries). The guides still reach the page.
- Reading a page's template for the first time usually takes about a second. If the fast reader cannot run, it takes about 25 seconds on a full page.

## A long draw and the tablet's sleep

The Supernote goes to sleep 20 seconds after the last touch, even with the plugin's screen showing, and nothing runs while it sleeps. A draw can take longer than that, so the plugin asks the tablet to stay awake from the start of a draw until it ends. If a draw still seems to stand still, switch off "No Load Shutdown" in the tablet's Settings, under Battery. The tablet then stays awake between touches, at the cost of battery.

## Install

The [latest release](https://github.com/edankert/supernote-drawing-guides/releases/latest) has the package, `DrawingGuides.snplg`. Up to version 1.2.0 the file was called `PerspectiveGuides.snplg`.

Download the package from the release and install it like any other Supernote plugin: copy it to the `MyStyle` folder, then on the Supernote open Settings → Apps → Plugins → Select Plugin Package and pick the file. The plugin can also be installed from InkHub, the Supernote plugin directory, which may still list it under its old name.

**If you have Perspective Guides:** install Drawing Guides over it. It replaces Perspective Guides, and you do not need to uninstall anything first.

**If you have the separate Composition Guides test plugin:** first clear its guides with that plugin ("Clear all", then "Draw", on each page that has them), then uninstall it. Drawing Guides cannot clear or replace guides that the old plugin drew.

## Build from source

You need Node 18 or newer, JDK 19 or newer and the Android SDK 35 (see the [Supernote environment guide](https://docs.supernote.com/en/environment.md)).

```bash
npm install
npm test                  # unit tests for the geometry and the screen logic
npm run build:plugin      # raises the version, then writes build/outputs/DrawingGuides.snplg
npm run install:device    # copies the package to MyStyle on a Supernote connected by USB (needs adb)
```

Every `npm run build:plugin` raises the version: `versionCode` goes up by one and the last number of `versionName` goes up by one (0.0.4 becomes 0.0.5). Build with `npm run build:plugin`, not with `./buildPlugin.sh` alone, so that every build that reaches a device has a new version.

To build an exact version name, for example for a release, set `PLUGIN_VERSION`:

```bash
PLUGIN_VERSION=1.0.0 npm run build:plugin
```

`versionName` then becomes 1.0.0 in `PluginConfig.json` and `package.json`, and `versionCode` still goes up by one. The value must look like 1.2.3 and may not be lower than the current version.

Where things are:

- `src/perspective.ts` and `src/guides.ts`: the geometry, with no device calls. Unit-tested in `__tests__/`.
- `src/marks.ts`: reads the lasso's shapes as vanishing points, frames and circles.
- `src/ovals.ts`: the oval a circle makes inside a square seen in perspective. `src/roughOval.ts` puts a rough oval right, and `src/vanishingPoints.ts` finds the vanishing points again from the guides on the page.
- `src/OvalScreen.tsx`: the oval screen, behind the "Oval" button. `src/FormRows.tsx` holds the rows and controls it shares with the guides screen, and `src/screenState.ts` how a screen opens, reads and closes.
- `src/plan.ts`: the perspective screens' choices, texts and rules, also unit-tested.
- `src/supernote.ts`: the perspective calls to `sn-plugin-lib`.
- `src/penStrokes.ts`: makes a guide as a pen stroke and reads its points back, for both halves. `src/elementPoints.ts`: where a guide on the page lies, pen stroke or straight line.
- `src/composition/`: the composition guides, their screens and their calls to `sn-plugin-lib`.
- `App.tsx`: picks the screen for the button pressed. `index.js`: registers the five buttons.
- `PluginConfig.json`: the plugin's identity. Keep `pluginID` unchanged, or the device treats a rebuild as a different plugin.

`sn-plugin-lib` is pinned to 0.2.5. Versions 0.1.65 and earlier use digitiser (EMR) coordinates instead of page pixels, and this code assumes pixels. The plugin asks the device for file read and write permission, to read the page and the lasso selection and to add and remove guides; it has no internet access (see `SECURITY.md`).

## Versions

Each release is listed on the [releases page](https://github.com/edankert/supernote-drawing-guides/releases) with what changed in it. `ROADMAP.md` says what is being worked on and what may come later.

- **2.1.0, 30 December 2026.** A new lasso button "Oval" draws circles in perspective, inside a drawn square or from a rough oval. Guides have the right size and place on landscape notes, and with the tablet held the other way from the note. All screens work with the tablet sideways. Guides stop at slanted borders of a template.
- **2.0.0, 28 December 2026.** The plugin is now called Drawing Guides and draws composition guides as well as perspective guides. The package is `DrawingGuides.snplg`. The screens have a new look and a help page. Guides in a note are drawn in less than half the time, and undo takes a whole drawing away at once. The toolbar's fan can also be curved and have vertical lines and a floor grid.
- **1.2.0, 15 December 2026.** A "Floor grid" row for straight guides from one or two vanishing points, for fish-eye guides and for the 4-point curved grid. One leaning cross tilts the horizon, and the vertical lines stay at right angles to a tilted horizon. More guide lines near the horizon, also for curved guides. A "Bend" row for bent fish-eye spokes. An "Old guides" row to keep the guides already in a panel. A shorter guides screen, with one line of explanation per row. The tablet stays awake during a draw.
- **1.1.0, 11 December 2026.** Guides fill the panel as you drew it: a line across a template box splits it, and white pen over a template line merges two boxes. A "Panel edges" row, a progress bar while drawing, and a tidier guides screen.
- **1.0.0, 10 December 2026.** The first public release: guides from your marks for one, two and three vanishing points, curved guides for fish-eye and four-point views, and the toolbar's "Perspective" fan.

## Problems and ideas

Report a problem or suggest something on the [issues page](https://github.com/edankert/supernote-drawing-guides/issues). It helps to say which version of the plugin you have and what you lassoed.

## Licence

MIT. See `LICENSE`. Copyright (c) 2026 Edwin Dankert.

Drawing Guides was developed using an LLM.
