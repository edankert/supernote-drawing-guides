/**
 * The oval screen (TASK-0166), against the stand-in SDK: when a lasso opens it, what it shows, and what "Draw" puts on the
 * page. That the Supernote draws it as expected is checked on the tablet (TST-0024).
 */
// The stand-in comes first: a copy of the repo under .claude/worktrees holds its own, and the first one loaded is used.
import {BACKGROUND, MAIN, installFileFetch, lineElement, sdk, type NoteElement, type NoteSetup, type Pt} from '../../test-support/sdk';
import {forgetModules, mountScreen, unmountAll, type Screen} from '../../test-support/screen';
import {faults, measure, type HostNode} from '../../test-support/measure';
import {barFaults} from '../../test-support/moreBelow';
import {line} from '../../test-support/shapes';
import {curvedGuides, guideLines, paintGuides} from '../../src/guides';
import {BUTTON_OVAL} from '../../src/buttons';
import {setProgressListener} from '../../src/supernote';
import {readTag, writeTag} from '../../src/tag';

const NO_GUIDES = 'A rough oval needs guides on the page first. Or draw a square with four straight lines and lasso that.';
const CURVED = 'The guides on this page are curved. An oval needs straight guides.';
const POINTS = 'These guides need one or two points on the horizon, and at most one above or below.';
const NO_POINTS = 'No vanishing point was found in the guides on this page.';
const NOT_OVAL = 'The strokes are not oval enough. Draw one oval and lasso it again.';
const NO_SIDE = 'No floor, ceiling or wall can hold this oval. Draw it smaller, or further from the horizon.';

let restoreFetch: () => void;
beforeAll(() => {
  restoreFetch = installFileFetch();
});
afterAll(() => restoreFetch());
beforeEach(() => {
  sdk.reset();
  forgetModules();
});
afterEach(() => {
  unmountAll();
  setProgressListener(null);
});

const PAGE = {width: 1920, height: 2560};
type Element = NoteElement & {userData?: string; stroke?: {points: Pt[]; penColor: number}; geometry?: {type: string; points: Pt[]}};
const plain = (elements: unknown): Element[] => JSON.parse(JSON.stringify(elements)) as Element[];
const tagged = (elements: unknown[]) => plain(elements).filter(e => readTag(e.userData) !== null);
const ovalsOn = () => tagged(sdk.note.elements).filter(e => readTag(e.userData)!.part === 'oval');
const sticker = () => plain((sdk.callsTo('convertElement2Sticker').slice(-1)[0].args[0] as {elements: unknown[]}).elements);

/** The guide elements of a draw for these points. */
const guides = (points: Pt[], size = PAGE): NoteElement[] =>
  paintGuides(guideLines(points, {left: 0, top: 0, right: size.width, bottom: size.height}, 24, {verticals: true}), 0, 0).map(
    ({segment, part}) => ({...lineElement(0, [segment.a, segment.b]), userData: writeTag({drawingId: 'aaaaaa', part})}) as NoteElement,
  );
const ONE = [{x: 960, y: 900}];
const TWO = [{x: 100, y: 900}, {x: 1800, y: 900}];

/** A hand's oval: an ellipse with a little wobble. */
const round = (cx: number, cy: number, a: number, b: number, tilt = 0.1): Pt[] =>
  Array.from({length: 61}, (_, i) => {
    const t = (i / 60) * 2 * Math.PI;
    const r = 1 + 0.02 * Math.sin(5 * t);
    return {x: Math.round(cx + r * (a * Math.cos(t) * Math.cos(tilt) - b * Math.sin(t) * Math.sin(tilt))), y: Math.round(cy + r * (a * Math.cos(t) * Math.sin(tilt) + b * Math.sin(t) * Math.cos(tilt)))};
  });
const ROUGH = round(600, 1700, 170, 70);
const stroke = (points: Pt[]): NoteElement => ({layerNum: 0, type: 0, thickness: 300, uuid: 'rough' + points[0].x, stroke: {penColor: 0, points}}) as unknown as NoteElement;
const circle = {type: 'GEO_circle', ellipseCenterPoint: {x: 600, y: 1700}, ellipseMajorAxisRadius: 90, ellipseMinorAxisRadius: 90, ellipseAngle: 0, penColor: 0, penWidth: 300};

type Setup = NoteSetup & {points?: Pt[]; drawn?: NoteElement[]; strokes?: Pt[][]; shapes?: unknown[]};
/** A note with guides on the page and something in the lasso. */
function note({points = ONE, drawn, strokes = [ROUGH], shapes = [], ...setup}: Setup = {}): void {
  sdk.setNote({layers: [MAIN, BACKGROUND], ...setup});
  sdk.note.elements.push(...(drawn ?? guides(points, setup.size)));
  sdk.setLasso(shapes);
  sdk.setLassoElements(strokes.map(stroke));
}
async function open(options: Parameters<typeof mountScreen>[0] = {}): Promise<Screen> {
  unmountAll();
  const screen = await mountScreen(options);
  await screen.pressToolbar(BUTTON_OVAL);
  return screen;
}
async function draw(screen: Screen): Promise<void> {
  await screen.press('Draw');
  await screen.waitForDrawEnd();
}
const drawOff = (screen: Screen) => screen.isDisabled('Draw');

describe('when the oval screen opens', () => {
  it.each([
    ['a pen stroke', {}],
    ['two strokes', {strokes: [ROUGH.slice(0, 33), ROUGH.slice(30)]}],
    ['a stored circle', {strokes: [], shapes: [circle]}],
  ])('opens for %s on a page with guides', async (_name, setup) => {
    note(setup);
    const screen = await open();
    expect(screen.has('Oval Guides')).toBe(true);
    expect(screen.rows(['Lies on', 'Centre lines', 'Line colour', 'Line width', 'Layer', 'Old guides', 'Number of lines'])).toEqual(['Lies on', 'Centre lines', 'Line colour', 'Line width', 'Layer']);
    expect(drawOff(screen)).toBe(false);
  });

  it('takes a rough oval with a straight line caught beside it', async () => {
    note({shapes: [line(100, 1400, 600, 1100), line(100, 1800, 600, 1300)]});
    const screen = await open();
    expect(screen.has('Draw adds the oval. Your rough oval stays.')).toBe(true);
    expect(screen.has('Lies on')).toBe(true);
    expect(screen.count('oval-shape')).toBe(0);
    expect(drawOff(screen)).toBe(false);
  });

  it.each([
    ['no guides', [], NO_GUIDES],
    ['curved guides', curvedGuides([ONE[0]], {left: 0, top: 0, right: 1920, bottom: 2560}, 24)!.others.map(points => ({...lineElement(0, points), userData: writeTag({drawingId: 'aaaaaa', part: 'guide'})}) as NoteElement), CURVED],
  ])('says why for a stored circle on a page with %s', async (_name, page, message) => {
    note({drawn: page, strokes: [], shapes: [circle]});
    const screen = await open();
    expect(screen.has('Oval Guides')).toBe(true);
    expect(screen.has(message)).toBe(true);
    expect(drawOff(screen)).toBe(true);
  });

  it('shows the step and the squares while the page is read, with "Draw" grey and "Cancel" working', async () => {
    note();
    const release = sdk.hold('PluginFileAPI', 'getElements');
    const screen = await open();
    expect(screen.has('Reading the guides')).toBe(true);
    expect(screen.texts().some(t => /^[■□]{20}$/.test(t))).toBe(true);
    expect(drawOff(screen)).toBe(true);
    await screen.press('Cancel');
    expect(sdk.callsTo('closePluginView')).toHaveLength(1);
    release();
    await screen.settle();
  });
});

describe('what the oval screen shows', () => {
  it('opens for a rough oval just below the horizon, one corner of whose square would lie past it (TASK-0181)', async () => {
    const [cos, sin] = [Math.cos(-0.146), Math.sin(-0.146)];
    const stroked = Array.from({length: 61}, (_, i) => {
      const t = (i / 60) * 2 * Math.PI;
      return {x: Math.round(1097 + 258 * Math.cos(t) * cos - 175 * Math.sin(t) * sin), y: Math.round(1216 + 258 * Math.cos(t) * sin + 175 * Math.sin(t) * cos)};
    });
    note({points: [{x: 406, y: 983}, {x: 1065, y: 983}], strokes: [stroked]});
    const screen = await open();
    expect(screen.has('Lies on')).toBe(true);
    expect(screen.count('oval-corrected')).toBeGreaterThan(2);
    expect(drawOff(screen)).toBe(false);
    // The floor is the side whose square reaches past the horizon, and it is offered all the same.
    await screen.press('▾', 'Lies on');
    expect(screen.openList()!.labels).toContain('Floor');
    await screen.pickFromList('Floor');
    await draw(screen);
    // The oval and its two centre lines.
    expect(sticker().map(e => readTag(e.userData)!.part)).toEqual(['oval', 'oval', 'oval']);
  });

  it('has the rough oval in grey, the corrected one in black and guides near them', async () => {
    note();
    const screen = await open();
    for (const [id, colour] of [['oval-rough', '#999999'], ['oval-corrected', '#000000'], ['oval-guide', '#cccccc']]) {
      expect(screen.count(id)).toBeGreaterThan(0);
      expect(screen.stylesOf(id)[0].backgroundColor).toBe(colour);
    }
  });

  it('offers only the sides that can hold the oval, starts on the best one each time, and changes the preview', async () => {
    note({points: TWO});
    const screen = await open();
    const best = screen.rowValue('Lies on');
    const shown = () => JSON.stringify(screen.stylesOf('oval-corrected'));
    const first = shown();
    await screen.press('▾', 'Lies on');
    const {labels} = screen.openList()!;
    expect(labels[0]).toBe(best);
    expect(labels.every(l => ['Floor', 'Wall to the left', 'Wall to the right'].includes(l))).toBe(true);
    expect(labels.length).toBeGreaterThan(1);
    await screen.pickFromList(labels[1]);
    expect(screen.rowValue('Lies on')).toBe(labels[1]);
    expect(shown()).not.toBe(first);
    await screen.pressToolbar(BUTTON_OVAL);
    expect(screen.rowValue('Lies on')).toBe(best);
  });

  it('names the sides of one point "Floor" and "Wall"', async () => {
    note();
    const screen = await open();
    await screen.press('▾', 'Lies on');
    expect([...screen.openList()!.labels].sort()).toEqual(['Floor', 'Wall']);
  });

  it.each([
    ['a level horizon', ONE, round(600, 250, 170, 70)],
    // The oval lies below the left point, and above the line through both.
    ['a leaning horizon', [{x: 100, y: 500}, {x: 1800, y: 1300}], round(1400, 750, 150, 60, 0.4)],
  ])('calls the floor "Ceiling" for an oval above %s', async (_name, points, rough) => {
    note({points, strokes: [rough]});
    const screen = await open();
    await screen.press('▾', 'Lies on');
    const {labels} = screen.openList()!;
    expect(labels).toContain('Ceiling');
    expect(labels).not.toContain('Floor');
  });

  it('writes one PGTIME line for the sums, with the number of guide lines and of sides', async () => {
    const log = jest.spyOn(console, 'log');
    note();
    const screen = await open();
    await screen.press('▾', 'Lies on');
    await screen.pickFromList('Wall');
    const lines = log.mock.calls.map(c => String(c[0])).filter(t => t.startsWith('PGTIME oval: sums'));
    log.mockRestore();
    expect(lines).toEqual([expect.stringMatching(new RegExp('^PGTIME oval: sums for ' + guides(ONE).length + ' guide lines, 2 sides \\d+ ms$'))]);
  });

  it('has "Centre lines" as a switch that is on at first, changes the preview, and remembers the choice', async () => {
    note();
    const screen = await open();
    expect(screen.isSwitchedOn('Centre lines')).toBe(true);
    const pieces = screen.count('oval-corrected');
    await screen.press('ON', 'Centre lines');
    expect(screen.isSwitchedOn('Centre lines')).toBe(false);
    expect(screen.count('oval-corrected')).toBe(pieces - 2);
    const again = await open({memory: 'carry'});
    expect(again.isSwitchedOn('Centre lines')).toBe(false);
    // A tap on the row, beside the switch, switches it too.
    await again.press('Centre lines');
    expect(again.isSwitchedOn('Centre lines')).toBe(true);
  });

  it('shares "Line colour" and "Line width" with the guides screen', async () => {
    note();
    const screen = await open();
    await screen.press('Black');
    await screen.pickFrom('Line width', '0.3');
    sdk.setLasso([line(100, 1400, 600, 1100), line(100, 1800, 600, 1300)]);
    unmountAll();
    const marks = await mountScreen({memory: 'carry'});
    await marks.pressLasso();
    expect(marks.isColourChosen('Black')).toBe(true);
    expect(marks.rowValue('Line width')).toBe('0.3');
  });

  it('picks the layer on a page of its own', async () => {
    note({layers: [{name: 'Ink', layerId: 1}, MAIN, BACKGROUND]});
    const screen = await open();
    await screen.press('Layer');
    await screen.press('Ink');
    expect(screen.rowValue('Layer')).toBe('Ink');
  });

  it('has no "Layer" row in a PDF', async () => {
    note({filePath: '/sdcard/DOCUMENT/a.pdf', layers: []});
    const screen = await open();
    expect(screen.has('Oval Guides')).toBe(true);
    expect(screen.has('Layer')).toBe(false);
  });

  it.each([
    ['no guides on the page', NO_GUIDES, {drawn: []}],
    ['curved guides', CURVED, {drawn: curvedGuides([ONE[0]], {left: 0, top: 0, right: 1920, bottom: 2560}, 24)!.others.map(points => ({...lineElement(0, points), userData: writeTag({drawingId: 'aaaaaa', part: 'guide'})}) as NoteElement)}],
    ['three points on the horizon', POINTS, {points: [{x: 200, y: 900}, {x: 900, y: 900}, {x: 1700, y: 900}]}],
    ['guides that run to no point', NO_POINTS, {drawn: [0, 1, 2].map(i => ({...lineElement(0, [{x: 100, y: 100 + 200 * i}, {x: 900, y: 100 + 200 * i}]), userData: writeTag({drawingId: 'aaaaaa', part: 'guide'})}) as NoteElement)}],
    ['a straight stroke', NOT_OVAL, {strokes: [[{x: 300, y: 1500}, {x: 900, y: 1900}]]}],
    ['an oval round the point', NO_SIDE, {strokes: [round(960, 900, 200, 90)]}],
  ])('with %s says so, and "Draw" is grey', async (_name, message, setup) => {
    note(setup);
    const screen = await open();
    expect(screen.has('Oval Guides')).toBe(true);
    expect(screen.has(message)).toBe(true);
    expect(drawOff(screen)).toBe(true);
    expect(screen.has('Lies on')).toBe(false);
    expect(screen.has('Cancel')).toBe(true);
  });
});

describe('the words for a page with no guides (TASK-0184)', () => {
  it.each([[1024, 1365], [994, 1325], [749, 998], [1365, 1024], [1325, 994], [998, 749]])('stand within the two lines of the band at %i x %i', async (width, height) => {
    note({drawn: []});
    const screen = await open({window: {width, height}});
    const seen = measure(screen.tree() as HostNode, width, height);
    expect(faults(seen, width, height)).toEqual([]);
    expect(seen.texts.find(t => t.name === NO_GUIDES)!.at.height).toBeLessThanOrEqual(2 * 26);
  });
});

describe('the "?" of the oval screen', () => {
  it('opens the help page with the two oval topics at the top', async () => {
    note();
    const screen = await open();
    await screen.press('?');
    const names = ['An oval from a rough one', 'An oval in a drawn square', 'Draw guides from a cross'];
    expect(screen.texts().filter(t => names.includes(t))).toEqual(names);
  });
});

describe('"Draw" on the oval screen', () => {
  it.each([
    ['on', 3],
    ['off', 1],
  ])('with "Centre lines" %s adds %i lines in one sticker, and removes nothing', async (choice, lines) => {
    note();
    const before = sdk.note.elements.length;
    const screen = await open();
    if (choice === 'off') {
      await screen.press('Centre lines');
    }
    await draw(screen);
    expect(sdk.callsTo('insertSticker')).toHaveLength(1);
    expect(sdk.callsTo('deleteElements')).toHaveLength(0);
    const sent = sticker();
    expect(sent.map(e => readTag(e.userData)!.part)).toEqual(Array(lines).fill('oval'));
    expect(sdk.note.elements).toHaveLength(before + lines);
    expect(sdk.callsTo('closePluginView')).toHaveLength(1);
  });

  it.each([
    ['a PDF', {filePath: '/sdcard/DOCUMENT/a.pdf', layers: []}],
    ['a recognition note', {}],
  ])('gives %s straight line elements', async (name, setup) => {
    note(setup);
    if (name === 'a recognition note') {
      sdk.fail('PluginFileAPI', 'getLayers', 804, 'real-time recognition note');
    }
    const screen = await open();
    await draw(screen);
    expect(ovalsOn().map(e => e.geometry!.type)).toEqual(['straightLine', 'straightLine', 'straightLine']);
    expect(ovalsOn()[0].geometry!.points.length).toBeGreaterThan(20);
    expect(sdk.callsTo('closePluginView')).toHaveLength(1);
  });

  it('closes the screen when the draw failed', async () => {
    note();
    const screen = await open();
    sdk.fail('PluginCommAPI', 'insertSticker', 1, 'no');
    await draw(screen);
    expect(sdk.callsTo('closePluginView')).toHaveLength(1);
  });

  it.each([
    ['a Manta', PAGE, round(70, 1900, 170, 70), ONE],
    ['a Nomad or an A5X', {width: 1404, height: 1872}, round(50, 1400, 130, 55), [{x: 700, y: 650}]],
  ])('stops the oval at the edge of the page of %s, and not at a panel', async (_name, size, rough, points) => {
    note({size, strokes: [rough], points});
    const screen = await open();
    await draw(screen);
    const all = sticker().flatMap(e => e.stroke!.points);
    expect(all.length).toBeGreaterThan(20);
    for (const {x, y} of all) {
      expect(x >= 0 && x <= size.width && y >= 0 && y <= size.height).toBe(true);
    }
    expect(all.some(p => p.x <= 1)).toBe(true);
    // The oval lies where the rough one was.
    expect(all.every(p => p.x < 2 * 200 + 130 && Math.abs(p.y - rough[0].y) < 250)).toBe(true);
  });
});

describe('the oval screen in the windows of the three Supernotes', () => {
  const WINDOWS = [
    {width: 749, height: 998},
    {width: 994, height: 1325},
    {width: 1024, height: 1365},
    {width: 1365, height: 1024},
    {width: 1325, height: 994},
    {width: 998, height: 749},
  ];
  it.each(WINDOWS)('fits at $width x $height, with the pages behind it', async window => {
    note({points: TWO, layers: [{name: 'Ink', layerId: 1}, MAIN, BACKGROUND]});
    const screen = await open({window});
    const check = () => {
      const seen = measure(screen.tree() as HostNode, window.width, window.height);
      expect(faults(seen, window.width, window.height)).toEqual([]);
    expect(barFaults(screen.moreBelow(seen))).toEqual([]);
      return seen;
    };
    const main = check();
    expect(main.texts.map(t => t.name)).toEqual(expect.arrayContaining(['Lies on', 'Centre lines', 'Line colour', 'Line width', 'Layer']));
    const {width, height} = main.places['oval-preview'];
    console.log('PREVIEW ' + window.width + 'x' + window.height + ': ' + Math.round(width) + ' x ' + Math.round(height));
    await screen.press('Layer');
    check();
    await screen.press('Back');
    await screen.press('?');
    check();
  });
});

describe('going back to the oval screen finds it where it was left (TASK-0179)', () => {
  it('from the "Layer" page and from the help, and starts at the top when it is opened again', async () => {
    note({points: TWO, layers: [{name: 'Ink', layerId: 1}, MAIN, BACKGROUND]});
    const screen = await open();
    let y = 100;
    for (const row of ['Layer', '?']) {
      y += 50;
      screen.scrollPageTo(y);
      await screen.press(row);
      expect(screen.layOutList()).toEqual([]);
      await screen.press('Back');
      expect([row, screen.layOutList()]).toEqual([row, [y]]);
    }
    await screen.pressToolbar(BUTTON_OVAL);
    await screen.press('?');
    await screen.press('Back');
    expect(screen.layOutList()).toEqual([]);
  });
});
