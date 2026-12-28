/**
 * Perspective guides as pen strokes (FEAT-0020, TASK-0125), against the stand-in SDK: what a draw makes in a note, in a
 * PDF and in a recognition note, what a refusal does, and whether "Old guides: Replace" finds the strokes again. That the
 * Supernote draws them as expected is checked on the tablet (TST-0021).
 */
// The stand-in comes first: a copy of the repo under .claude/worktrees holds its own, and the first one loaded is used.
import {BACKGROUND, MAIN, installFileFetch, lineElement, sdk, type NoteElement, type Pt} from '../../test-support/sdk';
import {noteGuides, noteNumbers, putMarksInNote} from '../../test-support/draw';
import {encodePng} from '../../test-support/template';
import {line, xMark} from '../../test-support/shapes';
import {forgetModules, mountScreen, unmountAll, type Screen} from '../../test-support/screen';
import {pageStrokeKind, lassoMarks} from '../../src/plan';
import {wallKind} from '../../src/panels';
import {makeStroke} from '../../src/penStrokes';
import {drawSegments, setProgressListener} from '../../src/supernote';
import {readTag, writeTag} from '../../src/tag';

const GUIDES_ID = 1;
const PAGE = {width: 1920, height: 2560};
const xOnly = xMark(960, 1000);
const at = (x: number, y: number): Pt => ({x, y});
const TAG = writeTag({drawingId: 'k3x9a2', part: 'guide'});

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

/** An element as plain data, the way the note stores it: a stroke's lists as arrays. */
type Stroke = NoteElement & {userData?: string; stroke: {penType: number; penColor: number; points: Pt[]; pressures: number[]; flagDraw: boolean[]}; recognizeResult: Record<string, unknown>};
const plain = (elements: unknown): Stroke[] => JSON.parse(JSON.stringify(elements)) as Stroke[];
const strokes = (): Stroke[] => plain(sdk.note.elements.filter(e => e.type === 0 && readTag(e.userData) !== null));
const sent = (): Stroke[] => plain((sdk.callsTo('convertElement2Sticker')[0].args[0] as {elements: unknown[]}).elements);
const made = (): unknown[] => sdk.callsTo('createElement').map(c => c.args[0]);

async function logOf(run: () => Promise<unknown>): Promise<string[]> {
  const log = jest.spyOn(console, 'log').mockImplementation(() => {});
  try {
    await run();
    return log.mock.calls.map(c => String(c[0]));
  } finally {
    log.mockRestore();
  }
}

async function open(marks: unknown[] = xOnly): Promise<Screen> {
  unmountAll();
  sdk.setLasso(marks);
  const screen = await mountScreen();
  await screen.pressLasso();
  return screen;
}

async function draw(screen: Screen, button: string = 'Draw'): Promise<void> {
  await screen.press(button);
  await screen.waitForDrawEnd();
}

function noteWithX(): void {
  sdk.setNote({layers: [MAIN, BACKGROUND]});
  putMarksInNote(xOnly);
}

async function fan(): Promise<void> {
  sdk.setLasso([]);
  const screen = await mountScreen();
  await screen.pressFan();
  await draw(screen, 'Draw Fan');
}

describe('what a draw in a standard note makes', () => {
  it.each(['guides', 'fan'])('the %s screen makes only pen strokes, each with its tag, pen, page, layer and three equally long lists', async from => {
    if (from === 'fan') {
      sdk.setNote({layers: [MAIN, BACKGROUND]});
      await fan();
    } else {
      noteWithX();
      await draw(await open());
    }
    const elements = sent();
    expect(elements.length).toBeGreaterThan(20);
    expect(made()).toEqual(elements.map(() => 0));
    for (const el of elements) {
      expect(el.type).toBe(0);
      expect(el.geometry).toBeNull();
      expect(readTag(el.userData)).not.toBeNull();
      expect(el.pageNum).toBe(0);
      expect(el.layerNum).toBe(0);
      expect(el.stroke.penType).toBe(10);
      expect([0, 157, 201]).toContain(el.stroke.penColor);
      expect([100, 144, 200]).toContain(el.thickness);
      const {points, pressures, flagDraw} = el.stroke;
      expect(points.length).toBeGreaterThanOrEqual(2);
      expect(pressures).toEqual(points.map(() => 1500));
      expect(flagDraw).toEqual(points.map(() => true));
      expect(el.recognizeResult).toEqual({
        predict_name: 'others',
        up_left_point_x: Math.min(...points.map(p => p.x)),
        up_left_point_y: Math.min(...points.map(p => p.y)),
        down_right_point_x: Math.max(...points.map(p => p.x)),
        down_right_point_y: Math.max(...points.map(p => p.y)),
      });
    }
    // The horizon is black and thicker than the rest, so width and colour are each line's own.
    expect(new Set(elements.map(e => e.thickness)).size).toBeGreaterThan(1);
    expect(new Set(elements.map(e => e.stroke.penColor)).size).toBeGreaterThan(1);
    // The sticker lands on the guides' layer.
    expect(strokes()).toHaveLength(elements.length);
    expect(strokes().every(e => e.layerNum === GUIDES_ID)).toBe(true);
    // One createElement and three setRange calls a stroke, and no size call.
    expect(sdk.callsTo('setRange')).toHaveLength(3 * elements.length);
    expect(sdk.callsTo('size')).toHaveLength(0);
  });

  it('sends whole pixels only, and no point equal to the one before it', async () => {
    const result = await makeStroke({points: [at(10.4, 20.6), at(10.2, 21.4), at(30.5, 40.49), at(30.6, 40), at(10.4, 20.6)], pageNum: 3, layerNum: 2, thickness: 100, penColor: 157, userData: TAG});
    const given = sdk.callsTo('setRange')[0].args;
    expect(given.slice(0, 3)).toEqual(['points', 0, 2]);
    expect(given[3]).toEqual([at(10, 21), at(31, 40), at(10, 21)]);
    expect(plain([(result as {element: unknown}).element])[0]).toMatchObject({pageNum: 3, layerNum: 2, thickness: 100, userData: TAG});
  });

  it.each([
    ['a PDF', () => sdk.setNote({filePath: '/sdcard/Document/a.pdf', layers: []})],
    ['a recognition note', () => {
      noteWithX();
      sdk.fail('PluginFileAPI', 'getLayers', 804, 'real-time recognition note');
    }],
  ])('%s still gets straight line elements only', async (_name, setUp) => {
    setUp();
    await draw(await open());
    expect(made().length).toBeGreaterThan(20);
    expect(made().every(type => type === 700)).toBe(true);
    expect(sdk.callsTo('setRange')).toHaveLength(0);
    const added = sdk.note.elements.filter(e => readTag(e.userData) !== null);
    expect(added.length).toBe(made().length);
    expect(added.every(e => e.geometry?.type === 'straightLine' && e.stroke === undefined)).toBe(true);
  });
});

describe('when the Supernote refuses', () => {
  it.each([
    ['createElement', 'PluginCommAPI', 'createElement', 0, 'createElement failed: no (code 7)'],
    ['the points', 'ElementDataAccessor', 'setRange', 0, 'createElement failed: setRange on stroke.points: '],
    ['the pressures', 'ElementDataAccessor', 'setRange', 1, 'createElement failed: setRange on stroke.pressures: '],
    ['the flags', 'ElementDataAccessor', 'setRange', 2, 'createElement failed: setRange on stroke.flagDraw: '],
  ])('%s: the draw stops with the message in the log, the screen closes and nothing reaches the page', async (_name, api, call, after, message) => {
    noteWithX();
    const screen = await open();
    sdk.fail(api, call, 7, 'no', 1, after);
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    await screen.press('Draw');
    await screen.waitForDrawEnd();
    expect(log.mock.calls.map(c => String(c[0])).filter(l => l.startsWith('PGLOG draw: failed: ' + message))).toHaveLength(1);
    log.mockRestore();
    expect(sdk.callsTo('closePluginView')).toHaveLength(1);
    for (const name of ['convertElement2Sticker', 'insertSticker', 'insertElements', 'insertPageElements']) {
      expect(sdk.callsTo(name)).toHaveLength(0);
    }
    expect(noteNumbers()).toHaveLength(xOnly.length);
  });

  it.each(['convertElement2Sticker', 'insertSticker', 'a dropped sticker'])('%s: the same strokes go through insertElements on the guides layer', async refused => {
    noteWithX();
    if (refused === 'a dropped sticker') {
      sdk.dropStickers();
    } else {
      sdk.fail('PluginCommAPI', refused, 7, 'no', 1);
    }
    await draw(await open());
    const inserted = plain(sdk.callsTo('insertElements')[0].args[2]);
    expect(inserted.every(e => e.type === 0 && e.layerNum === GUIDES_ID)).toBe(true);
    expect(strokes()).toHaveLength(inserted.length);
    expect(strokes().every(e => e.stroke.points.length >= 2)).toBe(true);
    expect(made()).toHaveLength(inserted.length);
  });
});

describe('"Old guides: Replace" with pen strokes', () => {
  /** A first draw, then what `between` puts on the guides layer, then a second draw. */
  async function drawTwice(between: () => void = () => {}): Promise<{old: number[]; log: string[]; from: number}> {
    noteWithX();
    await draw(await open());
    const old = strokes().map(e => e.numInPage as number);
    between();
    const screen = await open();
    const from = sdk.calls.length;
    const log = await logOf(() => draw(screen));
    return {old, log, from};
  }
  const put = (el: NoteElement): number => sdk.addElement({layerNum: GUIDES_ID, ...el}).numInPage as number;
  /** A pen stroke in the guide pen. */
  const penStroke = (points: Pt[], userData?: string): NoteElement => ({type: 0, thickness: 100, geometry: null, stroke: {penColor: 201, points}, ...(userData ? {userData} : {})});

  it('removes tagged strokes, tagged straight lines and untagged old guides, and keeps an untagged stroke in the guide pen', async () => {
    let gone: number[] = [];
    let mine = 0;
    const {old, log} = await drawTwice(() => {
      gone = [
        put({...lineElement(GUIDES_ID, [at(100, 2000), at(600, 2000)], {penColor: 201}), userData: TAG}),
        put(lineElement(GUIDES_ID, [at(100, 2100), at(600, 2100)], {penColor: 201})),
      ];
      mine = put(penStroke([at(100, 2200), at(600, 2200)]));
    });
    expect(old.length).toBeGreaterThan(20);
    for (const n of [...old, ...gone]) {
      expect(noteNumbers()).not.toContain(n);
    }
    expect(noteNumbers()).toContain(mine);
    expect(noteGuides(GUIDES_ID)).toHaveLength(old.length);
    // Only our own strokes are read: the untagged one is not among the size calls.
    expect(log.filter(l => l.startsWith('PGTIME read the points'))).toContainEqual(expect.stringMatching(new RegExp('^PGTIME read the points of ' + old.length + ' guide strokes \\d+ ms$')));
  });

  it('asks for the size of our own strokes only, never of the user\'s', async () => {
    const {old, from} = await drawTwice(() => {
      put(penStroke([at(100, 2200), at(600, 2200)]));
      put(penStroke([at(100, 2300), at(600, 2300)], 'fg1|k3x9a2|ball'));
      put(penStroke([at(100, 2400), at(600, 2400)], 'cg1|k3x9a2|thirds'));
    });
    expect(sdk.calls.slice(from).filter(c => c.name === 'size')).toHaveLength(old.length);
  });

  it.each(['a list that is empty (size -1)', 'a size answer of 0'])('a tagged stroke with %s does not stop the draw and stays', async which => {
    let rubbed = 0;
    const {old} = await drawTwice(() => {
      rubbed = put(penStroke([], TAG));
      if (which === 'a size answer of 0') {
        // The first size call of the second draw is the first old guide's, which then counts as having no points and stays.
        sdk.fail('ElementDataAccessor', 'size', 0, 'no', 1);
      }
    });
    expect(noteNumbers()).toContain(rubbed);
    expect(old.filter(n => noteNumbers().includes(n))).toHaveLength(which === 'a size answer of 0' ? 1 : 0);
    expect(noteGuides(GUIDES_ID).length).toBeGreaterThanOrEqual(old.length);
  });

  it('finds every guide of a draw again, after rounding, in a slanted panel that the plugin found itself', async () => {
    // A slanted four-sided panel on the template: the guides are cut at its edges, at fractions of a pixel.
    const corners = [at(301, 413), at(1583, 297), at(1667, 2203), at(233, 2089)];
    const nearSide = (x: number, y: number, a: Pt, b: Pt): boolean => {
      const t = Math.max(0, Math.min(1, ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2)));
      return Math.hypot(x - a.x - t * (b.x - a.x), y - a.y - t * (b.y - a.y)) <= 5;
    };
    sdk.setTemplatePicture(encodePng(PAGE.width, PAGE.height, (x, y) => corners.some((c, i) => nearSide(x, y, c, corners[(i + 1) % 4]))));
    const marks = [line(900, 940, 1020, 1060), line(900, 1060, 1020, 940)];
    sdk.setNote({layers: [MAIN, BACKGROUND], template: {name: 'slanted', md5: 'slanted'}});
    putMarksInNote(marks);
    await draw(await open(marks));
    const old = strokes().map(e => e.numInPage as number);
    // The panel was found: no guide reaches the page's edges.
    expect(strokes().flatMap(e => e.stroke.points).every(p => p.x > 200 && p.x < 1700 && p.y > 250 && p.y < 2250)).toBe(true);
    expect(old.length).toBeGreaterThan(20);
    await draw(await open(marks));
    expect(old.filter(n => noteNumbers().includes(n))).toEqual([]);
    expect(strokes()).toHaveLength(old.length);
  }, 60000);

  it('a straight line under the lasso is selected when the lasso only touches it, a pen stroke only when it lies wholly inside', async () => {
    sdk.setNote({layers: [MAIN, BACKGROUND]});
    const crossing = sdk.addElement(lineElement(0, [at(0, 50), at(500, 50)])).numInPage;
    sdk.addElement({layerNum: 0, ...penStroke([at(0, 60), at(500, 60)])});
    const inside = sdk.addElement({layerNum: 0, ...penStroke([at(120, 60), at(180, 60)])}).numInPage;
    const lasso = jest.requireMock<typeof import('sn-plugin-lib')>('sn-plugin-lib');
    await lasso.PluginCommAPI.lassoElements({left: 100, top: 0, right: 200, bottom: 100});
    await lasso.PluginCommAPI.deleteLassoElements();
    expect(sdk.lassoDeletions[0].nums).toEqual([crossing, inside]);
  });
});

describe('pen-stroke guides under the lasso and beside a panel', () => {
  it('a lasso over marks with pen-stroke guides under them gives the same marks as without the guides', () => {
    const shape = (y: number) => ({type: 'straightLine' as const, points: [at(100, y), at(300, y)], penWidth: 920, penColor: 0});
    const marks = [shape(1), shape(2)];
    const elements = marks.map(g => ({type: 700, geometry: g}));
    const stroke = {type: 0, geometry: null, userData: TAG};
    expect(lassoMarks(marks, [...elements, stroke]).shapes).toEqual(lassoMarks(marks, elements).shapes);
    // A tagged stroke has no shape among the geometries, and must not send the reading to the elements instead.
    expect(lassoMarks(marks, [elements[0], stroke]).shapes).toEqual(marks);
    expect(lassoMarks(null, [...elements, stroke]).shapes).toEqual(marks);
  });

  // A white stroke of the user's clears a panel edge; a dark pen stroke is never a wall, tagged or not.
  it('a tagged white pen stroke clears no panel edge', () => {
    const stroke = (userData: string) => ({type: 0, layerNum: 0, userData, thickness: 2304, geometry: null, stroke: {penColor: 254}});
    expect(pageStrokeKind(stroke(TAG), new Set([0]), null, [])).toBe('skip');
    expect(wallKind(stroke(TAG), new Set([0]), null)).toBe('skip');
    expect(pageStrokeKind(stroke(''), new Set([0]), null, [])).not.toBe('skip');
  });
});

describe('the time estimates of a draw', () => {
  const lines = Array.from({length: 100}, (_, i) => ({a: at(100, 100 + 20 * i), b: at(900, 100 + 20 * i)}));
  const parts = lines.map(() => 'guide');

  async function estimates(filePath: string): Promise<Record<string, number | undefined>> {
    const seen: Record<string, number | undefined> = {};
    setProgressListener((stage, _label, _fraction, expected) => {
      seen[stage] = expected;
    });
    await drawSegments(lines, {filePath, page: 0, size: {width: 1920, height: 2560}}, null, undefined, undefined, {parts});
    return seen;
  }

  it('a note: 0.03 s to make a guide, and 0.045 s to insert one through the file', async () => {
    sdk.setNote({layers: [MAIN, BACKGROUND]});
    sdk.fail('PluginCommAPI', 'convertElement2Sticker', 7, 'no', 1);
    const seen = await estimates(sdk.note.filePath);
    expect(seen.make).toBeCloseTo(100 * 0.03, 9);
    expect(seen.draw).toBeCloseTo(100 * 0.045, 9);
  });

  it('a recognition note keeps 0.083 s to make a straight line', async () => {
    sdk.setNote({layers: [MAIN, BACKGROUND]});
    sdk.fail('PluginFileAPI', 'getLayers', 804, 'real-time recognition note');
    expect((await estimates(sdk.note.filePath)).make).toBeCloseTo(100 * 0.083, 9);
  });
});
