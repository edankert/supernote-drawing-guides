/**
 * The tablet checks whose result is on the plugin's screen alone, run on the computer with the Supernote SDK replaced by an
 * in-memory stand-in (FEAT-0011, TASK-0082). Each test is named by its check step and its step in
 * docs/tests/acceptance/RUN-SHEET-2026-12-17-Device-Checks-On-1.2.0.md; what it checks is that step's row in
 * docs/features/automated-device-checks/plan/PLAN.md, "Which steps go where".
 *
 * The tests render App.tsx as it is. Nothing here checks how the screen looks on the tablet (step 67).
 */
import {CURVED_NEEDS_MESSAGE, NO_FIT_FRAME_MESSAGE, NO_FIT_PANEL_MESSAGE, PAGE_FULL_MESSAGE, PROGRESS_BLOCKS, RECOGNITION_NOTE_MESSAGE, ROW_DESCRIPTIONS, TEMPLATE_FAILED_NOTE} from '../../src/plan';
import {installFileFetch, lineElement, MAIN, BACKGROUND, sdk} from '../../test-support/sdk';
import {comicTemplatePng, encodePng} from '../../test-support/template';
import {boxFace, frame, parallelLines, xMark} from '../../test-support/shapes';
import {forgetModules, mountScreen, unmountAll, type Screen} from '../../test-support/screen';
import {faults, measure, type HostNode} from '../../test-support/measure';
import {line} from '../../test-support/shapes';

const guides = {name: 'Guides', layerId: 1, isVisible: true};
const sketch = {name: 'Sketch', layerId: 2, isVisible: true};
/** A full page: five layers, no "Guides", and "Sketch" is the layer being drawn on. */
const fullPage = [
  {name: 'Sketch', layerId: 3, isVisible: true, isCurrentLayer: true},
  {name: 'Ink', layerId: 2, isVisible: true},
  {name: 'Pencil', layerId: 1, isVisible: true},
  MAIN,
  BACKGROUND,
];

/** A note whose layers are `layers` (top first), with the lasso set to `shapes`. */
function setUp(shapes: unknown[], layers = [MAIN, BACKGROUND]): void {
  sdk.setNote({layers});
  sdk.setLasso(shapes);
}

/** Mounts the screen and presses the lasso button, as a tap on "Perspective" in the lasso menu does. */
async function openGuides(memory: 'fresh' | 'carry' = 'fresh'): Promise<Screen> {
  const screen = await mountScreen({memory});
  await screen.pressLasso();
  return screen;
}

beforeEach(() => {
  sdk.reset();
  forgetModules();
});
afterEach(unmountAll);

describe('the messages that ask for marks of straight lines (TASK-0184)', () => {
  const NONE = 'No cross or box of straight lines found.';
  const ONE_LINE = 'One line alone makes no vanishing point. Draw a second straight line across it, or a box in perspective.';
  const NO_POINT = 'These lines make no vanishing point. Draw a small cross or a box in perspective, with straight lines.';
  /** A cross drawn freehand: two pen strokes that cross. The lasso takes them, and gives no shape for them. */
  const strokes = [[{x: 900, y: 940}, {x: 955, y: 1004}, {x: 1020, y: 1060}], [{x: 900, y: 1060}, {x: 968, y: 996}, {x: 1020, y: 940}]].map((points, i) => ({
    layerNum: 0,
    type: 0,
    thickness: 300,
    uuid: 's' + i,
    stroke: {penColor: 0, points},
  }));
  const loose = [line(20, 1500, 200, 1700), line(20, 2000, 250, 2300), line(1700, 1400, 1850, 1700), line(1750, 2000, 1900, 2400)];

  it('a lassoed freehand cross gets the message on the screen', async () => {
    setUp([]);
    sdk.setLassoElements(strokes);
    const screen = await openGuides();
    expect(screen.has(NONE)).toBe(true);
    expect(screen.isDisabled('Draw')).toBe(true);
  });

  const WINDOWS = [[1024, 1365], [994, 1325], [749, 998], [1365, 1024], [1325, 994], [998, 749]];
  it.each([
    ['a freehand cross', [], NONE],
    ['one line', [line(100, 400, 900, 300)], ONE_LINE],
    ['lines without a point', loose, NO_POINT],
  ])('for %s says it within the two lines of the band in all six windows', async (_name, shapes, message) => {
    for (const [width, height] of WINDOWS) {
      setUp(shapes);
      const screen = await mountScreen({window: {width, height}});
      await screen.pressLasso();
      const seen = measure(screen.tree() as HostNode, width, height);
      expect([width, height, faults(seen, width, height)]).toEqual([width, height, []]);
      expect([width, height, seen.texts.find(t => t.name === message)!.at.height <= 2 * 26]).toEqual([width, height, true]);
      unmountAll();
    }
  });
});

describe('part 1: straight guides', () => {
  it('TST-0003.1, TST-0005.1 (step 1): one X gives the title, the sentence, the rows in order and a Draw button', async () => {
    setUp(xMark(960, 1000));
    const screen = await openGuides();

    expect(screen.texts()[0]).toBe('Perspective Guides');
    expect(screen.hasPart('Found 1 vanishing point.')).toBe(true);
    expect(screen.rows()).toEqual(['Old guides', 'Number of lines', 'Line colour', 'Line width', 'Horizon', 'Lines', 'Vertical lines', 'Floor grid', 'Panel edges', 'Layer']);
    // Each row has its one line of text under the name.
    for (const key of ['oldGuides', 'count', 'colour', 'horizon', 'lines', 'verticals', 'grid', 'stopAt', 'layer'] as const) {
      expect(screen.has(ROW_DESCRIPTIONS[key])).toBe(true);
    }
    expect(screen.lineCount()).toBe(24);
    expect(screen.isColourChosen('Dark grey')).toBe(true);
    expect(screen.isColourChosen('Black')).toBe(false);
    expect(screen.isColourChosen('Light grey')).toBe(false);
    expect(screen.isChosen('Straight', 'Lines')).toBe(true);
    expect(screen.isChosen('Curved', 'Lines')).toBe(false);
    expect(screen.hasButton('Draw')).toBe(true);
    expect(screen.hasButton('Cancel')).toBe(true);
    expect(screen.hasButton('Back')).toBe(false);
    expect(screen.isDisabled('Draw')).toBe(false);
  });

  it('TST-0005.2 (step 2): "▼ More below" shows until the list is scrolled to its end', async () => {
    setUp(xMark(960, 1000));
    const screen = await openGuides();

    await screen.layoutList(800, 1600, 0);
    expect(screen.has('▼ More below')).toBe(true);
    await screen.scrollList(400);
    expect(screen.has('▼ More below')).toBe(true);
    await screen.scrollList(800);
    expect(screen.has('▼ More below')).toBe(false);
    // A list that fits in its window never shows it.
    await screen.layoutList(800, 700, 0);
    expect(screen.has('▼ More below')).toBe(false);
  });

  it('TST-0005.3 (step 3): "+" raises the count by 4 and stops at 96 with "+" greyed out', async () => {
    setUp(xMark(960, 1000));
    const screen = await openGuides();

    const seen = [screen.lineCount()];
    while (!screen.isDisabled('More lines')) {
      await screen.press('More lines');
      seen.push(screen.lineCount());
    }
    expect(seen).toEqual([24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 68, 72, 76, 80, 84, 88, 92, 96]);
    expect(screen.isDisabled('Fewer lines')).toBe(false);
    await expect(screen.press('More lines')).rejects.toThrow('greyed out');
    expect(screen.lineCount()).toBe(96);
  });

  it('TST-0005.4 (step 4): "−" lowers the count by 4 and stops at 4 with "−" greyed out', async () => {
    setUp(xMark(960, 1000));
    const screen = await openGuides();

    const seen = [screen.lineCount()];
    while (!screen.isDisabled('Fewer lines')) {
      await screen.press('Fewer lines');
      seen.push(screen.lineCount());
    }
    expect(seen).toEqual([24, 20, 16, 12, 8, 4]);
    expect(screen.isDisabled('More lines')).toBe(false);
    await expect(screen.press('Fewer lines')).rejects.toThrow('greyed out');
    expect(screen.lineCount()).toBe(4);
  });

  it('TST-0005.5 (step 5): the first opening has 24 lines and dark grey, and after closing the lasso button opens the screen with the last choice (TASK-0153)', async () => {
    setUp(xMark(960, 1000));
    const same = await openGuides();
    await same.press('Cancel');
    expect(sdk.callsTo('closePluginView')).toHaveLength(1);
    await same.pressLasso();
    expect(same.lineCount()).toBe(24);
    expect(same.isColourChosen('Dark grey')).toBe(true);

    // The tablet builds the screen anew on each press: change the count and colour, close, mount again with the module memory kept.
    for (let i = 0; i < 5; i++) {
      await same.press('Fewer lines');
    }
    await same.press('Light grey');
    expect(same.lineCount()).toBe(4);
    expect(same.isColourChosen('Light grey')).toBe(true);
    await same.press('Cancel');
    unmountAll();

    const rebuilt = await openGuides('carry');
    expect(rebuilt.lineCount()).toBe(4);
    expect(rebuilt.isColourChosen('Light grey')).toBe(true);
    expect(rebuilt.isColourChosen('Dark grey')).toBe(false);
  });

  it('TST-0003.14 (step 18): two parallel lines give the sentence about parallel lines and a greyed-out Draw', async () => {
    setUp(parallelLines());
    const screen = await openGuides();

    expect(screen.sentence('run parallel, or nearly so')).toContain('Two of the lines you selected run parallel');
    expect(screen.rows()).toEqual([]);
    expect(screen.isDisabled('Draw')).toBe(true);
  });

  it('TST-0003.16 (step 20): a box face says how many points it gives and whether they are on the page, with no question', async () => {
    setUp(boxFace());
    const screen = await openGuides();

    const found = screen.sentence('A box:');
    expect(found).toMatch(/^A box: 2 vanishing points, (both |one )?(on|off) the page\. Could not read the template, so the guides cover the page\. fetch failed$/);
    // The one "?" alone is the mark that opens the help.
    expect(screen.texts().filter(t => t.includes('?') && t !== '?')).toEqual([]);
    expect(screen.isDisabled('Draw')).toBe(false);
  });
});

describe('part 2: curved guides', () => {
  const panelWithX = [...frame(480, 800, 1440, 1700), ...xMark(960, 1250)];

  it('TST-0004.1 (step 24): choosing Curved shows "Spokes" and "Floor grid", and neither "Vertical lines" nor "Type"', async () => {
    setUp(panelWithX);
    const screen = await openGuides();
    expect(screen.rows()).toContain('Vertical lines');

    await screen.press('Curved');
    expect(screen.isChosen('Curved', 'Lines')).toBe(true);
    const rows = screen.rows();
    expect(rows).toContain('Spokes');
    expect(rows).toContain('Floor grid');
    expect(rows).not.toContain('Vertical lines');
    expect(rows).not.toContain('Type');
    expect(rows).not.toContain('Bend');
  });

  it('TST-0004.3 (step 26): choosing Bent adds a "Bend" row under "Spokes", on "To vertical"', async () => {
    setUp(panelWithX);
    const screen = await openGuides();
    await screen.press('Curved');
    expect(screen.rows()).not.toContain('Bend');

    await screen.press('Bent', 'Spokes');
    const rows = screen.rows();
    expect(rows.indexOf('Bend')).toBe(rows.indexOf('Spokes') + 1);
    expect(screen.isChosen('To vertical', 'Bend')).toBe(true);
    expect(screen.isChosen('To horizon', 'Bend')).toBe(false);
  });

  it('TST-0004.5 (step 28): opened again, the screen still has Curved, Bent and To vertical chosen', async () => {
    setUp(panelWithX);
    const first = await openGuides();
    await first.press('Curved');
    await first.press('Bent', 'Spokes');
    await first.press('Cancel');
    unmountAll();

    const again = await openGuides('carry');
    expect(again.isChosen('Curved', 'Lines')).toBe(true);
    expect(again.isChosen('Bent', 'Spokes')).toBe(true);
    expect(again.isChosen('To vertical', 'Bend')).toBe(true);
    unmountAll();

    // The choices live in the plugin's memory, not in the note: a plugin that was restarted starts on Straight.
    const restarted = await openGuides('fresh');
    expect(restarted.isChosen('Straight', 'Lines')).toBe(true);
    expect(restarted.rows()).not.toContain('Spokes');
  });

  it('TST-0004.6 (step 29): two level Xs in a frame give a "Type" row with 2-point and 4-point, and no "Spokes"', async () => {
    setUp([...frame(300, 800, 1620, 1700), ...xMark(500, 1250), ...xMark(1420, 1250)]);
    const screen = await openGuides();
    await screen.press('Curved');

    const rows = screen.rows();
    expect(rows).toContain('Type');
    expect(rows).not.toContain('Spokes');
    expect(screen.hasButton('2-point', 'Type')).toBe(true);
    expect(screen.hasButton('4-point', 'Type')).toBe(true);
    expect(screen.isChosen('2-point', 'Type')).toBe(true);
    expect(screen.isChosen('4-point', 'Type')).toBe(false);
  });

  it('TST-0004.10 (step 33): four Xs with Curved give the "Curved guides need one point…" sentence and a greyed-out Draw', async () => {
    setUp([...frame(200, 300, 1720, 2200), ...xMark(500, 800), ...xMark(1400, 800), ...xMark(500, 1700), ...xMark(1400, 1700)]);
    const screen = await openGuides();
    expect(screen.isDisabled('Draw')).toBe(false);

    await screen.press('Curved');
    expect(screen.has(CURVED_NEEDS_MESSAGE)).toBe(true);
    expect(screen.sentence('Curved guides need one point')).toBe(CURVED_NEEDS_MESSAGE);
    expect(screen.isDisabled('Draw')).toBe(true);
  });

  it('TST-0004.11 (step 34): choosing Straight again removes the sentence and enables Draw', async () => {
    setUp([...frame(200, 300, 1720, 2200), ...xMark(500, 800), ...xMark(1400, 800), ...xMark(500, 1700), ...xMark(1400, 1700)]);
    const screen = await openGuides();
    await screen.press('Curved');
    expect(screen.isDisabled('Draw')).toBe(true);

    await screen.press('Straight', 'Lines');
    expect(screen.hasPart('Curved guides need one point')).toBe(false);
    expect(screen.isDisabled('Draw')).toBe(false);
  });
});

describe('part 3: the guides screen, the fan screen and the recognition note', () => {
  const edgesNote = [sketch, guides, MAIN, BACKGROUND];

  it('TST-0005.11 (step 45): the "Panel edges" page lists the layers without "Guides", then "Background Layer", with ticks on "Main Layer" and "Background Layer"', async () => {
    setUp(xMark(960, 1000), edgesNote);
    const screen = await openGuides();

    await screen.press('Panel edges');
    expect(screen.texts()[0]).toBe('Panel Edges');
    expect(screen.hasButton('Back')).toBe(true);
    expect(screen.hasButton('Cancel')).toBe(false);
    expect(screen.rows(['Sketch', 'Guides', 'Main Layer', 'Background Layer'])).toEqual(['Sketch', 'Main Layer', 'Background Layer']);
    expect(screen.isTicked('Main Layer')).toBe(true);
    expect(screen.isTicked('Background Layer')).toBe(true);
    expect(screen.isTicked('Sketch')).toBe(false);
    // A tap ticks or unticks the row and the page stays open.
    await screen.press('Sketch');
    expect(screen.isTicked('Sketch')).toBe(true);
    expect(screen.texts()[0]).toBe('Panel Edges');
  });

  it('TST-0005.11 (step 45, the row): names that do not fit the row show as the first name and a count, kept to one line (TASK-0140)', async () => {
    const long = 'L'.repeat(22);
    setUp(xMark(960, 1000), [{name: long, layerId: 5, isVisible: true}, MAIN, BACKGROUND]);
    const screen = await openGuides();
    // "Background Layer" and "Main Layer" are ticked at the start.
    expect(screen.rowValue('Panel edges')).toBe('Background Layer + 1');
    await screen.press('Panel edges');
    await screen.press(long);
    await screen.press('Back');
    expect(screen.rowValue('Panel edges')).toBe('Background Layer + 2');
    expect(screen.rowValueIsOneLine('Panel edges')).toBe(true);
  });

  it('TST-0005.13 (step 47): after unticking every row, opening the screen again shows "None" on the "Panel edges" row', async () => {
    setUp(xMark(960, 1000), edgesNote);
    const first = await openGuides();
    await first.press('Panel edges');
    await first.press('Main Layer');
    await first.press('Background Layer');
    await first.press('Back');
    expect(first.rowValue('Panel edges')).toBe('None');
    await first.press('Cancel');
    unmountAll();

    const again = await openGuides('carry');
    expect(again.rowValue('Panel edges')).toBe('None');
    unmountAll();
    // A restarted plugin goes back to the starting ticks: the template and the Main Layer.
    const restarted = await openGuides('fresh');
    expect(restarted.rowValue('Panel edges')).toBe('Background Layer + 1');
  });

  it('TST-0005.14 (step 48): ticking "Main Layer" and "Background Layer" again shows both on the row', async () => {
    setUp(xMark(960, 1000), edgesNote);
    const screen = await openGuides();
    await screen.press('Panel edges');
    await screen.press('Main Layer');
    await screen.press('Background Layer');
    await screen.press('Back');
    expect(screen.rowValue('Panel edges')).toBe('None');

    await screen.press('Panel edges');
    await screen.press('Main Layer');
    await screen.press('Back');
    expect(screen.texts()[0]).toBe('Perspective Guides');
    expect(screen.rowValue('Panel edges')).toBe('Main Layer');
  });

  it('TASK-0079, TASK-0113: the guides screen shows "Line width" after "Line colour" as a drop-down; its list holds fourteen sizes with a tick on 0.05, a pick of 1.0 closes it, and a tap outside changes nothing', async () => {
    setUp(xMark(960, 1000), edgesNote);
    const screen = await openGuides();
    const rows = screen.rows();
    expect(rows.indexOf('Line width')).toBe(rows.indexOf('Line colour') + 1);
    expect(screen.isDropDown('Line width')).toBe(true);
    expect(screen.rowValue('Line width')).toBe('0.05');
    expect(screen.has(ROW_DESCRIPTIONS.width)).toBe(true);
    expect(screen.openList()).toBeNull();

    // A tap on the box opens the list over the guides screen; no page opens.
    await screen.press('Line width');
    expect(screen.texts()[0]).toBe('Perspective Guides');
    expect(screen.hasButton('Back')).toBe(false);
    const sizes = ['0.05', '0.075', '0.1', '0.2', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9', '1.0', '1.5', '2.0'];
    expect(screen.openList()).toEqual({labels: sizes, ticked: ['0.05']});

    // A pick closes the list and the box shows it.
    await screen.pickFromList('1.0');
    expect(screen.openList()).toBeNull();
    expect(screen.texts()[0]).toBe('Perspective Guides');
    expect(screen.rowValue('Line width')).toBe('1.0');

    // Opened again, the tick is on 1.0; a tap outside closes the list and changes nothing.
    await screen.press('Line width');
    expect(screen.openList()?.ticked).toEqual(['1.0']);
    await screen.pressOutside();
    expect(screen.openList()).toBeNull();
    expect(screen.texts()[0]).toBe('Perspective Guides');
    expect(screen.rowValue('Line width')).toBe('1.0');

    // The choice stays while the plugin runs.
    unmountAll();
    const again = await openGuides('carry');
    expect(again.rowValue('Line width')).toBe('1.0');
  });

  it('TASK-0079, TASK-0113: the fan screen shows "Line width" after "Line colour" as the same drop-down', async () => {
    sdk.setNote({layers: [MAIN, BACKGROUND]});
    const screen = await mountScreen();
    await screen.pressFan();
    expect(screen.rows()).toEqual(['Old guides', 'Number of lines', 'Line colour', 'Line width', 'Horizon', 'Lines', 'Vertical lines', 'Floor grid']);
    expect(screen.isDropDown('Line width')).toBe(true);
    expect(screen.rowValue('Line width')).toBe('0.05');

    await screen.press('Line width');
    expect(screen.texts()[0]).toBe('One-Point Perspective');
    expect(screen.openList()?.labels).toHaveLength(14);
    expect(screen.openList()?.ticked).toEqual(['0.05']);
    await screen.pressOutside();
    expect(screen.openList()).toBeNull();
    expect(screen.rowValue('Line width')).toBe('0.05');

    await screen.press('Line width');
    await screen.pickFromList('2.0');
    expect(screen.openList()).toBeNull();
    expect(screen.texts()[0]).toBe('One-Point Perspective');
    expect(screen.rowValue('Line width')).toBe('2.0');
  });

  it('TST-0005.18 (step 52): the "Layer" page lists Sketch, Guides and Main Layer, no background, the tick on Guides and "+ New layer" last', async () => {
    setUp(xMark(960, 1000), edgesNote);
    sdk.note.elements.push(lineElement(2, [{x: 0, y: 0}, {x: 5, y: 5}]));
    const screen = await openGuides();
    expect(screen.rowValue('Layer')).toBe('Guides');

    await screen.press('Layer');
    expect(screen.texts()[0]).toBe('Layer');
    expect(screen.hasButton('Back')).toBe(true);
    expect(screen.hasButton('Cancel')).toBe(false);
    expect(screen.rows(['Sketch', 'Guides', 'Main Layer', 'Background Layer', '+ New layer'])).toEqual(['Sketch', 'Guides', 'Main Layer', '+ New layer']);
    expect(screen.isTicked('Guides')).toBe(true);
    expect(screen.isTicked('Sketch')).toBe(false);
    expect(screen.isTicked('Main Layer')).toBe(false);
    expect(screen.isTicked('+ New layer')).toBe(false);
  });

  it('TST-0005.18 (step 28): on a full page the Layer page greys out "+ New layer", says why, and tapping it changes nothing', async () => {
    setUp(xMark(960, 1000), fullPage);
    const screen = await openGuides();
    // No "Guides" layer on a full page: the row starts on the current layer.
    expect(screen.rowValue('Layer')).toBe('Sketch');

    await screen.press('Layer');
    expect(screen.isDisabled('+ New layer')).toBe(true);
    expect(screen.has(PAGE_FULL_MESSAGE)).toBe(true);
    await expect(screen.press('+ New layer')).rejects.toThrow('greyed out');
    expect(screen.isTicked('Sketch')).toBe(true);
    expect(screen.isTicked('+ New layer')).toBe(false);
    expect(screen.hasButton('Back')).toBe(true);
  });

  it('TST-0005.18 (step 28): on a page with room "+ New layer" can be pressed and there is no sentence', async () => {
    setUp(xMark(960, 1000), edgesNote);
    const screen = await openGuides();
    await screen.press('Layer');
    expect(screen.isDisabled('+ New layer')).toBe(false);
    expect(screen.has(PAGE_FULL_MESSAGE)).toBe(false);
  });

  it('TST-0005.29 (step 28a): on a full page with no "Guides" layer the fan screen shows a Layer row on the current layer, and the Layer page has only the back button', async () => {
    sdk.setNote({layers: fullPage});
    const screen = await mountScreen();
    await screen.pressFan();

    expect(screen.rows()).toEqual(['Old guides', 'Number of lines', 'Line colour', 'Line width', 'Horizon', 'Lines', 'Vertical lines', 'Floor grid', 'Layer']);
    expect(screen.rowValue('Layer')).toBe('Sketch');
    await screen.press('Layer');
    expect(screen.texts()[0]).toBe('Layer');
    expect(screen.hasButton('Back')).toBe(true);
    expect(screen.hasButton('Cancel')).toBe(false);
    expect(screen.rows(['Sketch', 'Ink', 'Pencil', 'Main Layer', 'Background Layer', '+ New layer'])).toEqual(['Sketch', 'Ink', 'Pencil', 'Main Layer', '+ New layer']);
    expect(screen.isDisabled('+ New layer')).toBe(true);
    expect(screen.has(PAGE_FULL_MESSAGE)).toBe(true);

    await screen.press('Pencil');
    expect(screen.texts()[0]).toBe('One-Point Perspective');
    expect(screen.rowValue('Layer')).toBe('Pencil');
    expect(screen.hasButton('Cancel')).toBe(true);
  });

  it('TST-0005.29 (step 28a): the fan screen has no Layer row on a page with room, or on a full page that has a Guides layer', async () => {
    sdk.setNote({layers: edgesNote});
    const room = await mountScreen();
    await room.pressFan();
    expect(room.rows()).toEqual(['Old guides', 'Number of lines', 'Line colour', 'Line width', 'Horizon', 'Lines', 'Vertical lines', 'Floor grid']);
    unmountAll();

    sdk.setNote({layers: [{name: 'Guides', layerId: 3, isVisible: true}, ...fullPage.slice(1)]});
    const withGuides = await mountScreen();
    await withGuides.pressFan();
    expect(withGuides.rows()).toEqual(['Old guides', 'Number of lines', 'Line colour', 'Line width', 'Horizon', 'Lines', 'Vertical lines', 'Floor grid']);
  });

  it('TST-0005.22 (step 56): "+ New layer" shows a name field with "Guides 2" and the tick on "+ New layer"', async () => {
    setUp(xMark(960, 1000), edgesNote);
    const screen = await openGuides();
    await screen.press('Layer');
    await screen.press('+ New layer');

    expect(screen.nameField()).toBe('Guides 2');
    expect(screen.isTicked('+ New layer')).toBe(true);
    expect(screen.isTicked('Guides')).toBe(false);
  });

  it('TST-0005.24 (step 58): with the name cleared, the "Layer" row says "New layer" and Draw is greyed out', async () => {
    setUp(xMark(960, 1000), edgesNote);
    const screen = await openGuides();
    await screen.press('Layer');
    await screen.press('+ New layer');
    expect(screen.nameField()).toBe('Guides 2');

    await screen.typeName('');
    await screen.press('Back');
    expect(screen.texts()[0]).toBe('Perspective Guides');
    expect(screen.rowValue('Layer')).toBe('New layer');
    expect(screen.isDisabled('Draw')).toBe(true);

    // With a name typed the same row shows it, and Draw works.
    await screen.press('Layer');
    await screen.typeName('Perspective 1');
    await screen.press('Back');
    expect(screen.rowValue('Layer')).toBe('Perspective 1');
    expect(screen.isDisabled('Draw')).toBe(false);
  });

  it('TST-0005.27 (step 61): opened again, the "Layer" row shows "Guides" again', async () => {
    setUp(xMark(960, 1000), edgesNote);
    const screen = await openGuides();
    await screen.press('Layer');
    await screen.press('Sketch');
    expect(screen.rowValue('Layer')).toBe('Sketch');
    await screen.press('Cancel');

    await screen.pressLasso();
    expect(screen.rowValue('Layer')).toBe('Guides');

    // The same holds for a screen mounted again with the plugin's memory kept.
    await screen.press('Layer');
    await screen.press('+ New layer');
    await screen.typeName('Elsewhere');
    unmountAll();
    const again = await openGuides('carry');
    expect(again.rowValue('Layer')).toBe('Guides');
  });

  it('TST-0005.29 (step 63): the toolbar button opens "One-point perspective" with the page size, eight rows and "Draw fan"', async () => {
    sdk.setNote({layers: [guides, MAIN, BACKGROUND], size: {width: 1920, height: 2560}, page: 0});
    const screen = await mountScreen();
    await screen.pressFan();

    expect(screen.texts()[0]).toBe('One-Point Perspective');
    expect(screen.has('Page 1: 1920 × 2560 px')).toBe(true);
    expect(screen.rows()).toEqual(['Old guides', 'Number of lines', 'Line colour', 'Line width', 'Horizon', 'Lines', 'Vertical lines', 'Floor grid']);
    expect(screen.hasButton('Draw Fan')).toBe(true);
    expect(screen.hasButton('Cancel')).toBe(true);
    expect(screen.hasButton('Back')).toBe(false);
    expect(screen.isDisabled('Draw Fan')).toBe(false);
    expect(screen.lineCount()).toBe(24);
  });

  it('TST-0005.32 (step 66, TASK-0104): a note whose getLayers fails with code 804 shows the recognition-note sentence, the PDF rows, and an enabled Draw', async () => {
    setUp(xMark(960, 1000));
    sdk.fail('PluginFileAPI', 'getLayers', 804, 'real-time recognition note');
    const screen = await openGuides();

    expect(screen.has(RECOGNITION_NOTE_MESSAGE)).toBe(true);
    expect(screen.rows()).toEqual(['Number of lines', 'Line colour', 'Line width', 'Horizon', 'Lines', 'Vertical lines', 'Floor grid']);
    expect(screen.isDisabled('Draw')).toBe(false);
  });

  it('TASK-0104: the guides screen and the fan screen of a recognition note show no undo sentence before a draw', async () => {
    setUp(xMark(960, 1000));
    sdk.fail('PluginFileAPI', 'getLayers', 804, 'real-time recognition note');
    const guidesScreen = await openGuides();
    expect(guidesScreen.has(RECOGNITION_NOTE_MESSAGE)).toBe(true);
    expect(guidesScreen.hasPart('clears undo')).toBe(false);
    unmountAll();

    const fanScreen = await mountScreen();
    await fanScreen.pressFan();
    expect(fanScreen.hasPart('clears undo')).toBe(false);
    expect(fanScreen.has(RECOGNITION_NOTE_MESSAGE)).toBe(true);
    expect(fanScreen.rows()).toEqual(['Number of lines', 'Line colour', 'Line width', 'Horizon', 'Lines', 'Vertical lines', 'Floor grid']);
    expect(fanScreen.isDisabled('Draw Fan')).toBe(false);
  });

  it.each([
    ['a standard note', 'the guides screen', '/sdcard/Note/a.note'],
    ['a standard note', 'the fan screen', '/sdcard/Note/a.note'],
    ['a PDF', 'the guides screen', '/sdcard/DOCUMENT/Sketches.pdf'],
    ['a PDF', 'the fan screen', '/sdcard/DOCUMENT/Sketches.pdf'],
  ])('TASK-0104: %s does not show or log the undo warning on %s, before or after a draw', async (kind, which, filePath) => {
    sdk.setNote(kind === 'a PDF' ? {filePath, layers: []} : {filePath, layers: [MAIN, BACKGROUND]});
    sdk.setLasso(xMark(960, 1000));
    const fan = which === 'the fan screen';
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    try {
      const screen = fan ? await mountScreen() : await openGuides();
      if (fan) {
        await screen.pressFan();
      }
      expect(screen.hasPart('clears undo')).toBe(false);
      await screen.press(fan ? 'Draw Fan' : 'Draw');
      await screen.waitForDrawEnd();
      expect(screen.hasPart('clears undo')).toBe(false);
      // The screen closes after a draw, so what it has to say goes to the device log (TASK-0117).
      expect(sdk.callsTo('closePluginView')).toHaveLength(1);
      expect(log.mock.calls.map(c => String(c[0])).filter(l => l.includes('clears undo'))).toEqual([]);
    } finally {
      log.mockRestore();
    }
  });
});

describe('TASK-0116: the guides screen finds the panel when it opens, and keeps Draw off when no guide line would fit', () => {
  let restoreFetch: () => void;
  beforeAll(() => {
    restoreFetch = installFileFetch();
  });
  afterAll(() => restoreFetch());

  const isBar = (t: string) => /^[■□]+$/.test(t);
  const templateCalls = () => sdk.callsTo('getNotePageTemplate').length;
  const elementCalls = () => sdk.callsTo('getElements').length;
  /**
   * A template with one tiny box around (960, 1000): 8 px inside, so no piece of a curve cut to it is long enough to keep.
   * Its outside is 81 px across, so its sides are template ink at least 48 px long and stay walls (TASK-0118).
   */
  const tinyBox = () =>
    encodePng(1920, 2560, (x, y) => x >= 920 && x <= 1000 && y >= 960 && y <= 1040 && !(x >= 956 && x <= 964 && y >= 996 && y <= 1004));

  it('TST-0005.9: on a page with a template box, "Reading the template" shows with its bar right after the screen opens, Draw is greyed out during the read, and Draw turns on when the read ends', async () => {
    sdk.setTemplatePicture(comicTemplatePng());
    sdk.setNote({layers: [MAIN, BACKGROUND], template: {name: 'style_comic4', md5: 'comic-4-panel'}});
    sdk.setLasso(xMark(960, 980));
    const screen = await mountScreen();
    const reads = await screen.pressLassoHoldingTemplate();

    expect(reads).toHaveLength(2);
    for (const s of reads) {
      expect(s.texts).toContain('Reading the template');
      expect(s.drawOn).toBe(false);
      expect(s.texts.find(isBar)).toHaveLength(PROGRESS_BLOCKS);
    }
    expect(screen.isDisabled('Draw')).toBe(false);
    expect(screen.hasPart('Reading the template')).toBe(false);
    expect(screen.texts().some(isBar)).toBe(false);
    expect(sdk.callsTo('generateNoteTemplatePng')).toHaveLength(1);
  });

  it('TST-0005 (no guide line fits): a panel where the cut leaves no line shows the panel sentence before any tap, with Draw greyed out; the ticks read the page again, "Number of lines" cuts again without a read', async () => {
    sdk.setTemplatePicture(tinyBox());
    sdk.setNote({layers: [MAIN, BACKGROUND], template: {name: 'tiny', md5: 'tiny-box'}});
    sdk.setLasso(xMark(960, 1000));
    const screen = await openGuides();
    // Straight guides pass through the marks' centre, so some piece of them is always left; Curved pieces this short are not.
    expect(screen.isDisabled('Draw')).toBe(false);
    expect([templateCalls(), elementCalls()]).toEqual([1, 1]);

    await screen.press('Curved');
    const sentence = screen.sentence(NO_FIT_PANEL_MESSAGE);
    expect(sentence).toMatch(/^Found 1 vanishing point\. No guide line fits inside the panel around your marks\. Select the marks again, or change the ticks under Panel edges\. Panel: the box around your marks, from the template/);
    expect(screen.isDisabled('Draw')).toBe(true);
    // Choosing Curved cut the guides again from the panel already found: no read.
    expect([templateCalls(), elementCalls()]).toEqual([1, 1]);

    await screen.press('More lines');
    expect(screen.lineCount()).toBe(28);
    expect(screen.hasPart(NO_FIT_PANEL_MESSAGE)).toBe(true);
    expect([templateCalls(), elementCalls()]).toEqual([1, 1]);

    // A change of the ticks reads the page again, once, on the return to the main screen.
    await screen.press('Panel edges');
    await screen.press('Main Layer');
    expect([templateCalls(), elementCalls()]).toEqual([1, 1]);
    await screen.press('Back');
    expect([templateCalls(), elementCalls()]).toEqual([2, 1]);
    expect(screen.hasPart(NO_FIT_PANEL_MESSAGE)).toBe(true);
    expect(screen.isDisabled('Draw')).toBe(true);

    // With nothing ticked the guides cover the page, and Draw turns on with no read.
    await screen.press('Panel edges');
    await screen.press('Background Layer');
    await screen.press('Back');
    expect([templateCalls(), elementCalls()]).toEqual([2, 1]);
    expect(screen.hasPart('No guide line fits')).toBe(false);
    expect(screen.isDisabled('Draw')).toBe(false);
  });

  it('TST-0005 (no guide line fits, a frame): a lassoed frame where no line fits shows the frame sentence at once, with no progress row', async () => {
    // A frame high on the page with an X in it, and a large circle low on the page. The circle sets the fish-eye: its curves
    // stay inside the circle, so none reaches the frame. Straight guides from the X fill the frame.
    const circle = {type: 'GEO_circle', ellipseCenterPoint: {x: 300, y: 2300}, ellipseMajorAxisRadius: 250, ellipseMinorAxisRadius: 250, penWidth: 920, penColor: 0, penType: 10};
    setUp([...frame(1000, 200, 1800, 800), ...xMark(1400, 500), circle]);
    const screen = await openGuides();
    expect(screen.isDisabled('Draw')).toBe(false);
    const calls = sdk.calls.length;

    await screen.press('Curved');
    expect(screen.hasPart(NO_FIT_FRAME_MESSAGE)).toBe(true);
    expect(screen.isDisabled('Draw')).toBe(true);
    expect(screen.texts().some(isBar)).toBe(false);
    expect(screen.hasPart('Reading the template')).toBe(false);
    expect(sdk.calls.slice(calls).map(c => c.name)).toEqual([]);
  });

  it('TST-0005: a failed template read shows "Could not read the template, so the guides cover the page." above Draw, and Draw stays on', async () => {
    setUp(xMark(960, 1000));
    sdk.fail('PluginFileAPI', 'getNotePageTemplate', 500, 'no template');
    const screen = await openGuides();

    expect(screen.sentence(TEMPLATE_FAILED_NOTE)).toBe('Found 1 vanishing point. ' + TEMPLATE_FAILED_NOTE + ' getNotePageTemplate failed: no template (code 500)');
    expect(screen.isDisabled('Draw')).toBe(false);
  });

  it('TASK-0117: after a failed template read, Draw closes the screen and writes the sentence to the device log', async () => {
    setUp(xMark(960, 1000));
    sdk.fail('PluginFileAPI', 'getNotePageTemplate', 500, 'no template');
    const screen = await openGuides();
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    let lines: string[] = [];
    try {
      await screen.press('Draw');
      await screen.waitForDrawEnd();
      lines = log.mock.calls.map(c => String(c[0]));
    } finally {
      log.mockRestore();
    }

    expect(sdk.callsTo('closePluginView')).toHaveLength(1);
    const said = lines.filter(l => l.startsWith('PGLOG after draw: '));
    expect(said).toHaveLength(1);
    expect(said[0]).toContain(TEMPLATE_FAILED_NOTE);
  });

  it('TST-0004 (gap 1): two level Xs in a frame, lassoed with a thin second frame for which they are not level, grey out Draw for Curved before any tap', async () => {
    setUp([...frame(300, 800, 1620, 1700), ...frame(300, 2000, 1620, 2100), ...xMark(500, 1250), ...xMark(1420, 1250)]);
    const screen = await openGuides();
    expect(screen.isDisabled('Draw')).toBe(false);

    await screen.press('Curved');
    expect(screen.has(CURVED_NEEDS_MESSAGE)).toBe(true);
    expect(screen.isDisabled('Draw')).toBe(true);
  });
});
