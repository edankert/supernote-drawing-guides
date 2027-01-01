/**
 * The lasso button "Oval" (TASK-0171), against the stand-in SDK: what a lasso of drawn shapes gets, what it leaves to the
 * guides screen, what "Old guides" does with ovals, and a press of another button while a read or a draw runs. That the
 * Supernote draws it as expected is checked on the tablet (TST-0024).
 */
// The stand-in comes first: a copy of the repo under .claude/worktrees holds its own, and the first one loaded is used.
import {BACKGROUND, MAIN, installFileFetch, lineElement, sdk, type NoteElement, type NoteSetup, type Pt} from '../../test-support/sdk';
import {putMarksInNote} from '../../test-support/draw';
import {boxCorner, line, xMark} from '../../test-support/shapes';
import {forgetModules, mountScreen, unmountAll, type Screen} from '../../test-support/screen';
import {faults, measure, type HostNode} from '../../test-support/measure';
import {barFaults} from '../../test-support/moreBelow';
import {BUTTON_DRAW, BUTTON_OVAL} from '../../src/buttons';
import type {MarkShape} from '../../src/marks';
import {setProgressListener} from '../../src/supernote';
import {readTag, writeTag} from '../../src/tag';

const NOTHING = 'Lasso a shape of four straight lines, or a rough oval drawn by hand.';
type Corners = [number, number][];
const sides = (c: Corners, pen?: {penColor?: number; penWidth?: number}): MarkShape[] =>
  c.map(([x, y], i) => ({...line(x, y, ...c[(i + 1) % c.length]), ...pen}) as MarkShape);
const TILE_CORNERS: Corners = [[500, 1900], [1500, 1900], [1250, 1400], [750, 1400]];
const TILE = sides(TILE_CORNERS);
const LEVEL = sides([[200, 300], [1700, 300], [1700, 1200], [200, 1200]]);
const BORDER = sides([[100, 100], [1800, 100], [1800, 2400], [100, 2400]]);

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

type Element = NoteElement & {userData?: string; stroke?: {points: Pt[]}; geometry?: {type: string; points: Pt[]}};
const plain = (elements: unknown): Element[] => JSON.parse(JSON.stringify(elements)) as Element[];
const tagged = () => plain(sdk.note.elements).filter(e => readTag(e.userData) !== null);
const ovalsOn = () => tagged().filter(e => readTag(e.userData)!.part === 'oval');
const guidesOn = () => tagged().filter(e => readTag(e.userData)!.part !== 'oval');
const sticker = () => plain((sdk.callsTo('convertElement2Sticker').slice(-1)[0].args[0] as {elements: unknown[]}).elements);
const pointsOf = (e: Element): Pt[] => e.stroke?.points ?? e.geometry!.points;

/** A note with these shapes drawn on it and lassoed. */
function note(shapes: MarkShape[] = TILE, setup: NoteSetup = {}): void {
  sdk.setNote({layers: [MAIN, BACKGROUND], ...setup});
  putMarksInNote(shapes);
  sdk.setLasso(shapes);
}
async function open(button: number = BUTTON_OVAL, options: Parameters<typeof mountScreen>[0] = {}): Promise<Screen> {
  unmountAll();
  const screen = await mountScreen(options);
  await screen.pressToolbar(button);
  return screen;
}
const guidesScreen = async (options: Parameters<typeof mountScreen>[0] = {}) => {
  unmountAll();
  const screen = await mountScreen(options);
  await screen.pressLasso();
  return screen;
};
async function draw(screen: Screen): Promise<void> {
  await screen.press('Draw');
  await screen.waitForDrawEnd();
}
const bandFor = (n: number) => (n === 1 ? 'Draw adds an oval. Your lines stay.' : 'Draw adds ' + n + ' ovals. Your lines stay.');

describe('a lasso of drawn shapes', () => {
  it.each([
    ['a tile', TILE, 1],
    ['a box as you see it', boxCorner(), 3],
    ['a level rectangle', LEVEL, 1],
    ['two level rectangles', [...LEVEL, ...sides([[200, 1400], [900, 1400], [900, 2000], [200, 2000]])], 2],
    ['a tile inside a panel border', [...TILE, ...BORDER], 1],
    ['a tile and a cross', [...TILE, ...xMark(300, 2200)], 1],
    ['a stored four-corner polygon', [{type: 'GEO_polygon', points: TILE_CORNERS.map(([x, y]) => ({x, y})), penColor: 0, penWidth: 300} as MarkShape], 1],
  ])('gives %s its ovals, each with two centre lines, and no guides', async (_name, shapes, ovals) => {
    note(shapes);
    const screen = await open();
    expect(screen.has('Oval Guides')).toBe(true);
    expect(screen.has(bandFor(ovals))).toBe(true);
    expect(screen.rows(['Lies on', 'Centre lines', 'Line colour', 'Line width', 'Layer', 'Old guides', 'Number of lines', 'Ovals'])).toEqual(['Centre lines', 'Line colour', 'Line width', 'Layer']);
    expect(screen.count('oval-shape')).toBeGreaterThan(0);
    expect(screen.stylesOf('oval-shape')[0].backgroundColor).toBe('#999999');
    expect(screen.stylesOf('oval-corrected')[0].backgroundColor).toBe('#000000');
    await draw(screen);
    expect(sdk.callsTo('insertSticker')).toHaveLength(1);
    expect(sdk.callsTo('deleteElements')).toHaveLength(0);
    expect(sticker().map(e => readTag(e.userData)!.part)).toEqual(Array(3 * ovals).fill('oval'));
  });

  it('works on a page with guides too, and leaves them', async () => {
    note();
    await draw(await guidesScreen());
    const before = guidesOn().length;
    expect(before).toBeGreaterThan(20);
    sdk.setLasso(TILE);
    await draw(await open());
    expect(ovalsOn()).toHaveLength(3);
    expect(guidesOn()).toHaveLength(before);
  });

  it('does not read the page before the screen is ready', async () => {
    note();
    const screen = await open();
    expect(screen.isDisabled('Draw')).toBe(false);
    expect(sdk.callsTo('getElements')).toHaveLength(0);
  });

  it('takes "Centre lines" off again', async () => {
    note(boxCorner());
    const screen = await open();
    await screen.press('Centre lines');
    await draw(screen);
    expect(sticker()).toHaveLength(3);
  });

  it.each([
    ['a PDF', {filePath: '/sdcard/DOCUMENT/a.pdf', layers: []}],
    ['a recognition note', {}],
  ])('gives %s the ovals as straight line elements', async (name, setup) => {
    note(TILE, setup);
    if (name === 'a recognition note') {
      sdk.fail('PluginFileAPI', 'getLayers', 804, 'real-time recognition note');
    }
    const screen = await open();
    await draw(screen);
    expect(ovalsOn().map(e => e.geometry!.type)).toEqual(['straightLine', 'straightLine', 'straightLine']);
  });

  it('stays inside the drawn shapes of a page of 1404 x 1872 pixels', async () => {
    const corners: Corners = [[350, 1400], [1100, 1400], [920, 1050], [530, 1050]];
    note(sides(corners), {size: {width: 1404, height: 1872}});
    await draw(await open());
    const points = sticker().flatMap(pointsOf);
    expect(points.length).toBeGreaterThan(20);
    expect([Math.min(...points.map(p => p.y)), Math.max(...points.map(p => p.y))]).toEqual([1050, 1400]);
    expect(points.every(p => p.x >= 350 && p.x <= 1100)).toBe(true);
  });

  it('is cut to the page', async () => {
    note(sides([[1400, 1900], [2400, 1900], [2150, 1400], [1650, 1400]]));
    await draw(await open());
    const points = sticker().flatMap(pointsOf);
    expect(points.length).toBeGreaterThan(0);
    expect(points.every(p => p.x >= 0 && p.x <= 1920 && p.y >= 0 && p.y <= 2560)).toBe(true);
  });
});

/** Guide lines of the plugin as straight line elements, as a PDF and a recognition note hold them, with any pen. */
const guideLine = (a: Pt, b: Pt, penWidth: number, penColor: number, part = 'grid'): NoteElement =>
  ({...lineElement(0, [a, b], {penWidth, penColor}), userData: writeTag({drawingId: 'aaaaaa', part})}) as NoteElement;

describe('the guides of the plugin in the lasso', () => {
  const loop = (penWidth: number, penColor: number) =>
    BORDER.map(s => guideLine(s.points![0], s.points![1], penWidth, penColor));
  const lassoWith = (guides: NoteElement[], shapes: MarkShape[]) => {
    note(shapes, {filePath: '/sdcard/DOCUMENT/a.pdf', layers: []});
    sdk.note.elements.push(...guides);
    const own = guides as unknown as Element[];
    const drawn = shapes.map(s => ({type: 700, layerNum: 0, geometry: s}));
    sdk.setLasso([...own.map(e => e.geometry), ...shapes]);
    sdk.setLassoElements([...guides, ...drawn]);
  };

  it.each([
    [100, 0],
    [500, 157],
    [900, 254],
  ])('are not drawn shapes, with pen width %i and colour %i, though four of them close a loop', async (penWidth, penColor) => {
    lassoWith(loop(penWidth, penColor), []);
    const screen = await open();
    expect(screen.has(NOTHING)).toBe(true);
    expect(screen.isDisabled('Draw')).toBe(true);
  });

  it('leaves the tile drawn among them the only shape', async () => {
    lassoWith(loop(500, 157), TILE);
    const screen = await open();
    expect(screen.has(bandFor(1))).toBe(true);
  });
});

describe('a lasso with nothing to make an oval of', () => {
  it.each([
    ['nothing', []],
    ['a cross', xMark(960, 1000)],
    ['three lines', TILE.slice(0, 3)],
  ])('says for %s what to lasso, with "Draw" grey', async (_name, shapes) => {
    note(shapes);
    const screen = await open();
    expect(screen.has('Oval Guides')).toBe(true);
    expect(screen.has(NOTHING)).toBe(true);
    expect(screen.isDisabled('Draw')).toBe(true);
    expect(screen.has('Centre lines')).toBe(false);
    expect(sdk.callsTo('getElements')).toHaveLength(0);
  });
});

describe('the guides screen', () => {
  it.each([
    ['a tile', TILE],
    ['a box', boxCorner()],
  ])('has no row "Ovals" for %s and draws no oval', async (_name, shapes) => {
    note(shapes);
    const screen = await guidesScreen();
    expect(screen.has('Perspective Guides')).toBe(true);
    expect(screen.has('Ovals')).toBe(false);
    await draw(screen);
    expect(ovalsOn()).toHaveLength(0);
    expect(guidesOn().length).toBeGreaterThan(20);
  });

  it.each([
    ['a pen stroke', [], [[{x: 400, y: 1500}, {x: 700, y: 1600}, {x: 500, y: 1700}]]],
    ['a stored circle', [{type: 'GEO_circle', ellipseCenterPoint: {x: 600, y: 1700}, ellipseMajorAxisRadius: 90, ellipseMinorAxisRadius: 90, ellipseAngle: 0, penColor: 0, penWidth: 300} as MarkShape], []],
  ])('stays the guides screen for %s, and reads nothing for ovals', async (_name, shapes, strokes) => {
    note(shapes);
    sdk.setLassoElements(strokes.map((points, i) => ({layerNum: 0, type: 0, thickness: 300, uuid: 's' + i, stroke: {penColor: 0, points}})));
    const screen = await guidesScreen();
    expect(screen.has('Perspective Guides')).toBe(true);
    expect(screen.has('Oval Guides')).toBe(false);
    expect(sdk.callsTo('getElements')).toHaveLength(0);
  });
});

describe('"Old guides: Replace" and the ovals on the page', () => {
  async function guidesThenOvals(setup: NoteSetup = {}): Promise<void> {
    note(TILE, setup);
    await draw(await guidesScreen());
    sdk.setLasso(TILE);
    await draw(await open(BUTTON_OVAL, {memory: 'carry'}));
    sdk.setLasso(TILE);
  }

  it('replaces the guides of a note and leaves the ovals', async () => {
    await guidesThenOvals();
    const guides = guidesOn().length;
    const ids = new Set(guidesOn().map(e => readTag(e.userData)!.drawingId));
    expect(ovalsOn()).toHaveLength(3);
    const log = jest.spyOn(console, 'log');
    await draw(await guidesScreen({memory: 'carry'}));
    const lines = log.mock.calls.map(c => String(c[0]));
    log.mockRestore();
    expect(ovalsOn()).toHaveLength(3);
    expect(guidesOn()).toHaveLength(guides);
    expect(guidesOn().some(e => ids.has(readTag(e.userData)!.drawingId))).toBe(false);
    expect(lines.filter(t => t.startsWith('PGLOG removed '))).toEqual([expect.stringMatching(new RegExp('^PGLOG removed ' + guides + ' old guides'))]);
  });

  // No old guide is removed in a PDF or a recognition note.
  it.each([
    ['a PDF', {filePath: '/sdcard/DOCUMENT/a.pdf', layers: []}],
    ['a recognition note', {layers: [MAIN, BACKGROUND]}],
  ])('keeps the ovals of %s when guides are drawn again', async (name, setup) => {
    if (name === 'a recognition note') {
      sdk.fail('PluginFileAPI', 'getLayers', 804, 'real-time recognition note');
    }
    await guidesThenOvals(setup);
    if (name === 'a recognition note') {
      sdk.fail('PluginFileAPI', 'getLayers', 804, 'real-time recognition note');
    }
    await draw(await guidesScreen({memory: 'carry'}));
    expect(ovalsOn()).toHaveLength(3);
  });

  it('leaves them when the toolbar fan replaces the guides of the layer', async () => {
    await guidesThenOvals();
    const screen = await open(BUTTON_DRAW, {memory: 'carry'});
    await screen.press('Draw Fan');
    await screen.waitForDrawEnd();
    expect(ovalsOn()).toHaveLength(3);
  });

  it('counts no oval as an old guide on a page that has ovals alone', async () => {
    note();
    await draw(await open());
    sdk.setLasso(TILE);
    const log = jest.spyOn(console, 'log');
    const screen = await guidesScreen({memory: 'carry'});
    expect(screen.texts().join(' ')).not.toContain('Undo will not');
    await draw(screen);
    const lines = log.mock.calls.map(c => String(c[0]));
    log.mockRestore();
    expect(lines.some(t => t.startsWith('PGLOG removed '))).toBe(false);
    expect(ovalsOn()).toHaveLength(3);
    expect(sdk.callsTo('deleteElements')).toHaveLength(0);
  });
});

describe('a press of another button while the screen reads or draws', () => {
  const settled = async (screen: Screen, release: () => void) => {
    release();
    await screen.settle();
  };

  it('shows what is read, with the squares and "Draw" grey', async () => {
    note();
    const release = sdk.hold('PluginCommAPI', 'getLassoElements');
    const screen = await open();
    expect(screen.has('Oval Guides')).toBe(true);
    expect(screen.has('Reading your selection')).toBe(true);
    expect(screen.texts().some(t => /^[■□]{20}$/.test(t))).toBe(true);
    expect(screen.isDisabled('Draw')).toBe(true);
    await settled(screen, release);
    expect(screen.has(bandFor(1))).toBe(true);
  });

  it('drops the oval screen\'s read when "Perspective" is pressed', async () => {
    note();
    const release = sdk.hold('PluginCommAPI', 'getLassoElements');
    const screen = await open();
    await screen.pressLasso();
    await settled(screen, release);
    expect(screen.has('Perspective Guides')).toBe(true);
    expect(screen.has('Oval Guides')).toBe(false);
    expect(screen.has('Number of lines')).toBe(true);
  });

  it('drops the guides screen\'s read when "Oval" is pressed', async () => {
    note();
    const release = sdk.hold('PluginCommAPI', 'getLassoGeometries');
    const screen = await guidesScreen();
    await screen.pressToolbar(BUTTON_OVAL);
    await settled(screen, release);
    expect(screen.has('Oval Guides')).toBe(true);
    expect(screen.has('Perspective Guides')).toBe(false);
    expect(screen.has(bandFor(1))).toBe(true);
  });

  it('reads afresh at a second press of "Oval", and the first answer changes nothing', async () => {
    note();
    const release = sdk.hold('PluginCommAPI', 'getLassoElements');
    const screen = await open();
    sdk.setLasso(boxCorner());
    await screen.pressToolbar(BUTTON_OVAL);
    await settled(screen, release);
    expect(screen.has(bandFor(3))).toBe(true);
  });

  it.each([
    ['"Oval" to "Perspective"', BUTTON_OVAL, 400, 'Perspective Guides'],
    ['"Perspective" to "Oval"', 400, BUTTON_OVAL, 'Oval Guides'],
  ])('keeps the new screen open when a draw ends after a press from %s', async (_name, from, to, title) => {
    note();
    const screen = await open(from);
    const release = sdk.hold('PluginCommAPI', 'insertSticker');
    await screen.press('Draw');
    await screen.pressToolbar(to);
    release();
    await screen.settleUntil(() => sdk.callsTo('insertSticker').length > 0);
    await new Promise<void>(resolve => setTimeout(resolve, 900));
    await screen.settle();
    expect(screen.has(title)).toBe(true);
    expect(sdk.callsTo('closePluginView')).toHaveLength(0);
  });
});

describe('lines that are not in correct perspective (TASK-0174)', () => {
  /** The seven lines of a box with two sides in view: the shared edge and each side's three other edges. */
  const box = (right: Pt): MarkShape[] => {
    const [t, b, lt, lb, rb]: Corners = [[924.4, 626.4], [925.2, 1090], [660.8, 775.6], [608, 1001.2], [1156, 968.4]];
    const rt: [number, number] = [right.x, right.y];
    return [[t, b], [t, lt], [lt, lb], [lb, b], [t, rt], [rt, rb], [rb, b]].map(([p, q]) => line(...p, ...q) as MarkShape);
  };
  /** The owner's box, read off a screenshot of his page. */
  const OWNER = box({x: 1167.6, y: 782});
  const OFF = 'Your lines are not in correct perspective, so the ovals can look a little strange. Draw adds 2 ovals.';

  it("says so for the owner's box, and Draw still adds both ovals", async () => {
    note(OWNER);
    const screen = await open();
    expect(screen.has(OFF)).toBe(true);
    expect(screen.isDisabled('Draw')).toBe(false);
    await draw(screen);
    expect(sticker()).toHaveLength(6);
  });

  it.each([
    ['a single tile', TILE, 1],
    ['an exact corner of a box', boxCorner(), 3],
    ['two separate tiles', [...LEVEL, ...sides([[200, 1400], [900, 1400], [900, 2000], [200, 2000]])], 2],
  ])('says nothing of it for %s', async (_name, shapes, ovals) => {
    note(shapes);
    const screen = await open();
    expect(screen.has(bandFor(ovals))).toBe(true);
  });

  it.each([
    {width: 749, height: 998},
    {width: 994, height: 1325},
    {width: 1024, height: 1365},
    {width: 1365, height: 1024},
    {width: 1325, height: 994},
    {width: 998, height: 749},
  ])('says it in at most two lines in a window of $width x $height, and fits', async window => {
    note(OWNER);
    const screen = await open(BUTTON_OVAL, {window});
    const seen = measure(screen.tree() as HostNode, window.width, window.height);
    expect(faults(seen, window.width, window.height)).toEqual([]);
    expect(barFaults(screen.moreBelow(seen))).toEqual([]);
    const said = seen.texts.find(t => t.name === OFF)!;
    expect(said.at.height).toBeLessThanOrEqual(2 * 40);
  });
});

describe('the oval screen with drawn shapes in the windows of the three Supernotes', () => {
  const WINDOWS = [
    {width: 749, height: 998},
    {width: 994, height: 1325},
    {width: 1024, height: 1365},
    {width: 1365, height: 1024},
    {width: 1325, height: 994},
    {width: 998, height: 749},
  ];
  const check = (screen: Screen, window: {width: number; height: number}) => {
    const seen = measure(screen.tree() as HostNode, window.width, window.height);
    expect(faults(seen, window.width, window.height)).toEqual([]);
    expect(barFaults(screen.moreBelow(seen))).toEqual([]);
    return seen;
  };

  it.each(WINDOWS)('fits at $width x $height, with the pages behind it', async window => {
    note(boxCorner(), {layers: [{name: 'Ink', layerId: 1}, MAIN, BACKGROUND]});
    const screen = await open(BUTTON_OVAL, {window});
    const main = check(screen, window);
    expect(main.texts.map(t => t.name)).toEqual(expect.arrayContaining(['Centre lines', 'Line colour', 'Line width', 'Layer']));
    await screen.press('Layer');
    check(screen, window);
    await screen.press('Back');
    await screen.press('?');
    check(screen, window);
  });

  it.each(WINDOWS)('says what to lasso in at most two lines at $width x $height', async window => {
    note([]);
    const screen = await open(BUTTON_OVAL, {window});
    const seen = check(screen, window);
    const said = seen.texts.find(t => t.name === NOTHING)!;
    expect(said.at.height).toBeLessThanOrEqual(2 * 40);
  });
});
