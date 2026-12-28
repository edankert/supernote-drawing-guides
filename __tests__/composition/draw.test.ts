/**
 * Runs a whole draw against a stand-in for the Supernote: a page with layers, an open layer, a selection and an undo
 * list. Calls that work on the note's file empty the undo list, as they do on the device. As on the device, getElements gives
 * the list from before an insertElements until reloadFile is called.
 */
type Pt = {x: number; y: number};
/** A straight line holds its points in `geometry`; a pen stroke has none, and keeps its three lists as plain arrays. */
type El = {
  numInPage: number;
  layerNum: number;
  userData: string;
  geometry: {points: Pt[]} | null;
  type?: number;
  pageNum?: number;
  thickness?: number;
  stroke?: {penType?: number; penColor: number; points: Pt[]; pressures: number[]; flagDraw: boolean[]};
};
type Box = {left: number; top: number; right: number; bottom: number};

const mockNote = {
  layers: [] as {layerId: number; name: string; isCurrentLayer: boolean; isVisible: boolean}[],
  page: [] as El[],
  sticker: [] as El[],
  held: null as El[] | null,
  box: null as Box | null,
  /** What the page held before each step that undo can take back. */
  undo: [] as El[][],
  before: null as El[] | null,
  /** What getElements gives between an insertElements and the next reloadFile. */
  stale: null as El[] | null,
  /** How many reads after a reloadFile still give the list from before the insert. */
  lateReads: 0,
  reloadedLate: false,
  calls: [] as string[],
  /** The calls on the lists of pen strokes, such as "size" and "setRange points". */
  listCalls: [] as string[],
  refuse: [] as string[],
  /** The element numbers the next `lassoElements` selects instead of those in its rectangle; null uses the rectangle. */
  lassoTakes: null as number[] | null,
  next: 100,
  /** How many of the next stickers the device answers with success and places nothing, as when the note is still loading. */
  dropStickers: 0,
  /** The plugin's waits add up on this clock. The load after insertLayer takes `madeLoadMs` and ends at `madeLoadedAt` (TASK-0138). */
  clock: 0,
  madeLoadMs: 135,
  madeLoadedAt: 0,
  /** insertLayer makes the layer but leaves the open one as it was. */
  keepShut: false,
  /** Every modifyLayers answers success and changes nothing. */
  loseModify: false,
  /** getLayers gives no list once a layer was made or opened. */
  noListAfterOpen: false,
  /** How many getLayers reads that follow a modifyLayers give no list. */
  failReadsAfterOpen: 0,
};
const mockOpen = () => mockNote.layers.find(l => l.isCurrentLayer)!.layerId;
const mockPoints = (e: El): Pt[] => (e.geometry ?? e.stroke!).points;
const mockBounds = (els: El[]): Box => {
  const pts = els.flatMap(mockPoints);
  const xs = pts.map(p => p.x);
  const ys = pts.map(p => p.y);
  return {left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys)};
};
const mockAnswer = (name: string, run: () => unknown = () => true) => {
  mockNote.calls.push(name);
  if (mockNote.refuse.includes(name)) {
    return {success: false, error: {code: 1, message: 'refused'}};
  }
  const result = run();
  return result === undefined ? {success: false, error: {code: 904, message: 'no lasso'}} : {success: true, result};
};
const mockShift = (el: El, dx: number, dy: number): El => {
  const moved = mockPoints(el).map(p => ({x: p.x + dx, y: p.y + dy}));
  return el.geometry ? {...el, geometry: {points: moved}} : {...el, stroke: {...el.stroke!, points: moved}};
};
/**
 * One of a pen stroke's lists, as the SDK's `ElementDataAccessor`: `setRange` on an empty list inserts every value,
 * `size` of an empty list is -1 and `getRange` past the end gives nothing. "setRange points" in `refuse` refuses it.
 */
const mockList = (name: string, values: unknown[]) => ({
  size: async () => {
    mockNote.listCalls.push('size');
    return values.length || -1;
  },
  getRange: async (start: number, count: number) => {
    mockNote.listCalls.push('getRange');
    return start + count > values.length ? [] : values.slice(start, start + count);
  },
  setRange: async (start: number, end: number, given: unknown[]) => {
    mockNote.listCalls.push('setRange ' + name);
    if (mockNote.refuse.includes('setRange ' + name)) {
      return false;
    }
    values.splice(values.length ? start : 0, values.length ? end - start + 1 : 0, ...given);
    return true;
  },
  toJSON: () => values,
});
/** An element as the note keeps it: a stroke's lists as plain arrays. */
const mockStored = (el: El): El => JSON.parse(JSON.stringify(el));
/** An element as the device hands it out: a stroke's lists as list objects again. */
const mockHandOut = (el: El): El =>
  el.stroke ? ({...el, stroke: {...el.stroke, points: mockList('points', el.stroke.points), pressures: mockList('pressures', el.stroke.pressures), flagDraw: mockList('flagDraw', el.stroke.flagDraw)}} as unknown as El) : el;

jest.mock('sn-plugin-lib', () => ({
  PluginManager: {hasPermission: async () => 1, getDeviceType: async () => 5, getPluginDirPath: async () => '/plugin'},
  FileUtils: {},
  PluginNoteAPI: {saveCurrentNote: async () => mockAnswer('saveCurrentNote')},
  PluginCommAPI: {
    createElement: async (type: number) =>
      mockNote.refuse.includes('createElement')
        ? {success: false, error: {code: 1, message: 'refused'}}
        : {success: true, result: type === 0 ? {type, geometry: null, stroke: {points: mockList('points', []), pressures: mockList('pressures', []), flagDraw: mockList('flagDraw', [])}} : {type}},
    reloadFile: async () =>
      mockAnswer('reloadFile', () => {
        mockNote.undo = [];
        if (mockNote.lateReads > 0) {
          mockNote.reloadedLate = true;
        } else {
          mockNote.stale = null;
        }
        return true;
      }),
    convertElement2Sticker: async (p: {elements: El[]; stickerPath: string}) =>
      mockAnswer('convertElement2Sticker', () => {
        mockNote.sticker = p.elements.map(mockStored);
        // As on the device: a sticker whose marks name a layer other than the main layer is refused.
        return p.stickerPath === '/plugin/guides.sticker' && p.elements.every(e => e.layerNum === 0);
      }),
    insertSticker: async () =>
      mockAnswer('insertSticker', () => {
        if (mockNote.dropStickers > 0) {
          mockNote.dropStickers--;
          return true;
        }
        mockNote.before = mockNote.page;
        // In the middle of the page, on the open layer, whatever layer the elements name.
        const b = mockBounds(mockNote.sticker);
        const dx = 960 - (b.left + b.right) / 2;
        const dy = 1280 - (b.top + b.bottom) / 2;
        mockNote.held = mockNote.sticker.map(e => ({...mockShift(e, dx, dy), layerNum: mockOpen(), numInPage: mockNote.next++}));
        mockNote.page = [...mockNote.page, ...mockNote.held];
        mockNote.box = {left: b.left + dx - 8, top: b.top + dy - 8, right: b.right + dx + 8, bottom: b.bottom + dy + 8};
        return true;
      }),
    getLassoRect: async () => mockAnswer('getLassoRect', () => mockNote.box ?? undefined),
    resizeLassoRect: async (to: Box) =>
      mockAnswer('resizeLassoRect', () => {
        const dx = to.left - mockNote.box!.left;
        const dy = to.top - mockNote.box!.top;
        const moved = mockNote.held!.map(e => mockShift(e, dx, dy));
        mockNote.page = mockNote.page.map(e => moved.find(m => m.numInPage === e.numInPage) ?? e);
        mockNote.box = to;
        return true;
      }),
    setLassoBoxState: async () =>
      mockAnswer('setLassoBoxState', () => {
        if (!mockNote.held) {
          return undefined;
        }
        if (mockNote.before) {
          mockNote.undo.push(mockNote.before);
        }
        Object.assign(mockNote, {held: null, box: null, before: null});
        return true;
      }),
    lassoElements: async (r: Box) =>
      mockAnswer('lassoElements', () => {
        const inside = (e: El) => mockPoints(e).every(p => p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom);
        const takes = mockNote.lassoTakes;
        mockNote.held = mockNote.page.filter(e => (takes ? takes.includes(e.numInPage) : e.layerNum === mockOpen() && inside(e)));
        mockNote.lassoTakes = null;
        mockNote.box = r;
        return true;
      }),
    getLassoElements: async () => mockAnswer('getLassoElements', () => mockNote.held?.map(mockHandOut)),
    deleteLassoElements: async () =>
      mockAnswer('deleteLassoElements', () => {
        const gone = mockNote.held!;
        const left = mockNote.page.filter(e => !gone.some(g => g.numInPage === e.numInPage));
        mockNote.undo.push(mockNote.before ?? mockNote.page);
        Object.assign(mockNote, {page: left, held: null, box: null, before: null});
        return true;
      }),
  },
  PluginFileAPI: {
    getLayers: async () => (mockNote.calls.at(-1) !== 'getLayers' && mockNote.calls.includes('modifyLayers') && mockNote.failReadsAfterOpen > 0 && mockNote.failReadsAfterOpen--) ? {success: false, error: {code: 1, message: 'no list'}} : mockNote.noListAfterOpen && (mockNote.calls.includes('insertLayer') || mockNote.calls.includes('modifyLayers')) ? {success: false, error: {code: 1, message: 'no list'}} : mockAnswer('getLayers', () => [...mockNote.layers, {layerId: -1, name: 'Background Layer', isCurrentLayer: false, isVisible: true}]),
    modifyLayers: async (_f: string, _p: number, layers: typeof mockNote.layers) =>
      mockAnswer('modifyLayers', () => {
        if (layers.some(l => l.layerId < 0)) {
          return false;
        }
        // Lost: the load after insertLayer read the old list and writes it back over this one (TASK-0138).
        if (!mockNote.loseModify && mockNote.clock >= mockNote.madeLoadedAt) {
          mockNote.layers = layers;
        }
        return true;
      }),
    insertLayer: async (_f: string, _p: number, layer: (typeof mockNote.layers)[0]) =>
      mockAnswer('insertLayer', () => {
        const opens = layer.isCurrentLayer && !mockNote.keepShut;
        mockNote.layers = [{...layer, isCurrentLayer: opens}, ...mockNote.layers.map(l => (opens ? {...l, isCurrentLayer: false} : l))];
        mockNote.madeLoadedAt = mockNote.clock + mockNote.madeLoadMs;
        return true;
      }),
    getElements: async () =>
      mockAnswer('getElements', () => {
        const list = mockNote.stale ?? mockNote.page;
        if (mockNote.reloadedLate && --mockNote.lateReads === 0) {
          Object.assign(mockNote, {stale: null, reloadedLate: false});
        }
        return list.map(mockHandOut);
      }),
    insertElements: async (_f: string, _p: number, els: El[]) =>
      mockAnswer('insertElements', () => {
        mockNote.stale ??= mockNote.page;
        mockNote.page = [...mockNote.page, ...els.map(e => ({...mockStored(e), numInPage: mockNote.next++}))];
        return true;
      }),
    deleteElements: async (_f: string, _p: number, nums: number[]) =>
      mockAnswer('deleteElements', () => {
        mockNote.page = mockNote.page.filter(e => !nums.includes(e.numInPage));
        return true;
      }),
  },
}));

import type {Rect} from '../../src/geometry';
import {guideLines, type GuideLine} from '../../src/composition/guides';
import {CLEAR_FAILED_MESSAGE, MISPLACED_MESSAGE, drawOutcomeLine, ownGuides, panelsGuideLines, readTag, roundGuideLines} from '../../src/composition/plan';
import {PLUS_PX, SPIRAL_DEFAULT, type GuideSettings} from '../../src/composition/guides';
import {LAYER_LOAD_MS, drawGuideLines, readPageElements, removeGuides} from '../../src/composition/supernote';

const PAGE = {filePath: '/a.note', page: 0, size: {width: 1920, height: 2560}};
const LEFT: Rect = {left: 100, top: 200, right: 900, bottom: 1200};
const RIGHT: Rect = {left: 930, top: 200, right: 1800, bottom: 1200};
const STYLE = {penColor: 201, penWidth: 200};
const guide = (rect: Rect, kind: 'thirds' | 'golden' = 'thirds') => roundGuideLines(guideLines(kind, rect));
const draw = (lines: GuideLine[], rects: Rect[], opts: {layerId?: number; keep?: boolean} = {}) =>
  drawGuideLines(lines, PAGE, {
    layer: opts.layerId === undefined ? {kind: 'new', name: 'Guides'} : {kind: 'existing', layerId: opts.layerId},
    targets: rects.map(rect => ({rect, region: null})),
    oldGuides: opts.keep ? 'keep' : 'replace',
    style: STYLE,
  });
const stroke = (numInPage: number, layerNum: number): El => ({numInPage, layerNum, userData: '', geometry: {points: [{x: 400, y: 600}, {x: 450, y: 650}]}});
const tagged = () => mockNote.page.filter(e => readTag(e.userData));
const onlyFileCalls = ['insertElements', 'deleteElements', 'reloadFile'];
const undoOnce = () => {
  mockNote.page = mockNote.undo.pop()!;
};

describe('a draw on the Supernote', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(global, 'setTimeout').mockImplementation(((fn: () => void, ms?: number) => {
      mockNote.clock += ms ?? 0;
      Promise.resolve().then(fn);
      return 0;
    }) as never);
    Object.assign(mockNote, {
      layers: [{layerId: 0, name: 'Main Layer', isCurrentLayer: true, isVisible: true}],
      page: [stroke(1, 0)],
      undo: [[]],
      held: null,
      box: null,
      before: null,
      stale: null,
      lateReads: 0,
      reloadedLate: false,
      calls: [],
      listCalls: [],
      refuse: [],
      next: 100,
      dropStickers: 0,
      clock: 0,
      madeLoadMs: 135,
      madeLoadedAt: 0,
      keepShut: false,
      loseModify: false,
      noListAfterOpen: false,
      failReadsAfterOpen: 0,
    });
  });
  afterEach(() => jest.restoreAllMocks());

  it('puts the lines in their place on a new layer as one undo step, and goes back to the layer of the user', async () => {
    const lines = guide(LEFT);
    const report = await draw(lines, [LEFT]);
    expect(report).toMatchObject({inserted: 4, failed: 0, undo: 'works', leftOnLayer: false, layerCreated: true, old: 'none'});
    expect(tagged().map(mockPoints)).toEqual(lines.map(l => l.points));
    expect(tagged().every(e => e.layerNum === 1)).toBe(true);
    expect(mockOpen()).toBe(0);
    expect(mockNote.calls.filter(c => onlyFileCalls.includes(c))).toEqual([]);
    expect(mockNote.undo).toHaveLength(2);
    undoOnce();
    expect(mockNote.page).toEqual([stroke(1, 0)]);
    expect(drawOutcomeLine(report)).toBe('CGTIME draw: outcome: drew 4 of 4 lines on Guides (a new layer), old guides none, removed 0, undo works, reloaded yes, left on the guides layer no, ' + report.totalMs + ' ms');
  });

  it('when the Supernote refuses to close the selection: the lines stay, and the log does not say that undo works (TASK-0144)', async () => {
    mockNote.refuse = ['setLassoBoxState'];
    const report = await draw(guide(LEFT), [LEFT]);
    expect(report).toMatchObject({inserted: 4, failed: 0, undo: 'works', leftOnLayer: false});
    expect(tagged()).toHaveLength(4);
    const log = (console.log as jest.Mock).mock.calls.map(c => String(c[0]));
    expect(log.filter(l => l.includes('undo works'))).toEqual([]);
    expect(log).toContain('CGTIME draw: guides placed, the selection did not close, removed 0, left on the guides layer false');
  });

  it('writes only main-layer marks to the sticker, and the lines still end on the guides layer', async () => {
    const report = await draw(guide(LEFT), [LEFT]);
    expect(report).toMatchObject({inserted: 4, undo: 'works'});
    expect(mockNote.sticker).toHaveLength(4);
    expect(mockNote.sticker.every(e => e.layerNum === 0)).toBe(true);
    expect(tagged().every(e => e.layerNum === 1)).toBe(true);
  });

  it('by way of the file, the elements name the guides layer', async () => {
    mockNote.refuse = ['insertSticker'];
    const report = await draw(guide(LEFT), [LEFT]);
    expect(report).toMatchObject({inserted: 4, undo: 'refused'});
    expect(tagged()).toHaveLength(4);
    expect(tagged().every(e => e.layerNum === 1)).toBe(true);
  });

  it('several ticked guides go down as one sticker, and one undo takes them all away', async () => {
    const settings: GuideSettings = {guides: ['thirds', 'centre', 'grid', 'spiral'], options: {grid: {across: 6, down: 6}}, show: 'lines'};
    const lines = panelsGuideLines([{bounds: LEFT, region: null, spiral: SPIRAL_DEFAULT, settings}]);
    // Thirds 4, centre 4, the spiral and its 8 squares 9, and the grid 10, of which 6 are already there (thirds 4, centre 2).
    expect(lines).toHaveLength(4 + 4 + 9 + 4);
    const report = await draw(lines, [LEFT]);
    expect(report).toMatchObject({inserted: lines.length, failed: 0, undo: 'works'});
    expect(mockNote.calls.filter(c => c === 'convertElement2Sticker')).toHaveLength(1);
    expect(mockNote.calls.filter(c => c === 'insertSticker')).toHaveLength(1);
    expect(tagged().map(mockPoints)).toEqual(lines.map(l => l.points));
    expect(mockNote.undo).toHaveLength(2);
    undoOnce();
    expect(mockNote.page).toEqual([stroke(1, 0)]);
  });

  it('pluses carry the tag, and Replace removes the pluses of an older drawing like any other old guide', async () => {
    const pluses = panelsGuideLines([{bounds: LEFT, region: null, spiral: SPIRAL_DEFAULT, settings: {guides: ['thirds'], options: {}, show: 'points'}}]);
    expect(pluses).toHaveLength(8);
    await draw(pluses, [LEFT]);
    expect(tagged()).toHaveLength(8);
    for (const e of tagged()) {
      expect(readTag(e.userData)).toMatchObject({mark: 'cg1', part: 'thirds'});
      const [a, b] = mockPoints(e);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBe(PLUS_PX);
    }
    const report = await draw(guide(LEFT, 'golden'), [LEFT], {layerId: 1});
    expect(report).toMatchObject({undo: 'works', old: 'removed', removed: 8, inserted: 4});
    expect(tagged()).toHaveLength(4);
    expect(tagged().every(e => readTag(e.userData)?.part === 'golden')).toBe(true);
  });

  it('saves the note between placing the lines and changing the layer back', async () => {
    await draw(guide(LEFT), [LEFT]);
    const {calls} = mockNote;
    expect(calls.lastIndexOf('saveCurrentNote')).toBeGreaterThan(calls.lastIndexOf('insertSticker'));
    expect(calls.lastIndexOf('modifyLayers')).toBeGreaterThan(calls.lastIndexOf('saveCurrentNote'));
  });

  it('changes no layer when the chosen layer is the open one', async () => {
    const report = await draw(guide(LEFT), [LEFT], {layerId: 0});
    expect(report.undo).toBe('works');
    expect(mockNote.calls).not.toContain('modifyLayers');
  });

  it('a selection that is still open is not taken for the new lines', async () => {
    mockNote.held = [stroke(1, 0)];
    mockNote.box = {left: 390, top: 590, right: 460, bottom: 660};
    const lines = guide(LEFT);
    await draw(lines, [LEFT]);
    expect(tagged().map(mockPoints)).toEqual(lines.map(l => l.points));
  });

  it('Replace: the first undo takes the new guides away, the second brings the old ones back', async () => {
    await draw(guide(LEFT), [LEFT]);
    const old = mockNote.page;
    const report = await draw(guide(LEFT, 'golden'), [LEFT], {layerId: 1});
    expect(report).toMatchObject({undo: 'works', old: 'removed', removed: 4});
    expect(tagged()).toHaveLength(4);
    undoOnce();
    expect(tagged()).toHaveLength(0);
    undoOnce();
    expect(mockNote.page).toEqual(old);
  });

  it('Replace leaves the guides of a panel next to it alone', async () => {
    await draw([...guide(LEFT), ...guide(RIGHT)], [LEFT, RIGHT]);
    const report = await draw(guide(LEFT, 'golden'), [LEFT], {layerId: 1});
    expect(report.removed).toBe(4);
    expect(tagged().filter(e => mockPoints(e)[0].x >= RIGHT.left)).toHaveLength(4);
    expect(tagged()).toHaveLength(8);
  });

  it('Replace in two panels takes the old guides of both', async () => {
    await draw([...guide(LEFT), ...guide(RIGHT)], [LEFT, RIGHT]);
    const report = await draw([...guide(LEFT, 'golden'), ...guide(RIGHT, 'golden')], [LEFT, RIGHT], {layerId: 1});
    expect(report).toMatchObject({undo: 'works', removed: 8, inserted: 8});
    expect(tagged()).toHaveLength(8);
  });

  it('a stroke of the user between the old guides stays, and the log says that undo does not work', async () => {
    await draw(guide(LEFT), [LEFT]);
    const mine = {...stroke(50, 1), userData: ''};
    mockNote.page = [...mockNote.page, mine];
    const report = await draw(guide(LEFT, 'golden'), [LEFT], {layerId: 1});
    expect(mockNote.calls).not.toContain('deleteLassoElements');
    expect(mockNote.page).toContainEqual(mine);
    expect(report).toMatchObject({undo: 'strokes', removed: 4, inserted: 4, leftOnLayer: false});
    expect(tagged()).toHaveLength(4);
    expect(mockOpen()).toBe(0);
    expect(drawOutcomeLine(report)).toContain('removed 4, undo strokes,');
  });

  it('with the right number in the lasso, one old guide missed and one stroke of the user caught: the stroke stays (TASK-0147)', async () => {
    await draw(guide(LEFT), [LEFT]);
    const mine = stroke(50, 1);
    mockNote.page = [...mockNote.page, mine];
    mockNote.lassoTakes = [...tagged().slice(1).map(e => e.numInPage), mine.numInPage];
    const report = await draw(guide(LEFT, 'golden'), [LEFT], {layerId: 1});
    expect(mockNote.calls).toContain('getLassoElements');
    expect(mockNote.calls).not.toContain('deleteLassoElements');
    expect(mockNote.page).toContainEqual(mine);
    expect(report).toMatchObject({undo: 'refused', removed: 4, inserted: 4});
    expect(tagged()).toHaveLength(4);
  });

  it('Keep lassoes nothing', async () => {
    await draw(guide(LEFT), [LEFT]);
    await draw(guide(LEFT, 'golden'), [LEFT], {layerId: 1, keep: true});
    expect(mockNote.calls).not.toContain('lassoElements');
    expect(tagged()).toHaveLength(8);
  });

  it.each(['convertElement2Sticker', 'modifyLayers', 'insertSticker', 'resizeLassoRect'])('draws by way of the file when %s is refused', async name => {
    mockNote.refuse = [name];
    if (name === 'modifyLayers') {
      // Only a layer the page already has is opened with modifyLayers.
      mockNote.layers = [{layerId: 1, name: 'Guides', isCurrentLayer: false, isVisible: true}, ...mockNote.layers];
    }
    const lines = guide(LEFT);
    const report = await draw(lines, [LEFT], name === 'modifyLayers' ? {layerId: 1} : undefined);
    expect(report).toMatchObject({inserted: 4, undo: 'refused', reloaded: true});
    expect(tagged().map(mockPoints)).toEqual(lines.map(l => l.points));
    expect(tagged().every(e => e.layerNum === 1)).toBe(true);
    expect(mockNote.calls).toContain('reloadFile');
    expect(drawOutcomeLine(report)).toContain('undo refused, reloaded yes,');
  });

  it.each(['lassoElements', 'getLassoElements', 'deleteLassoElements'])('replaces by way of the file when %s is refused', async name => {
    await draw(guide(LEFT), [LEFT]);
    mockNote.refuse = [name];
    const report = await draw(guide(LEFT, 'golden'), [LEFT], {layerId: 1});
    expect(report).toMatchObject({undo: 'refused', removed: 4, old: 'removed'});
    expect(tagged()).toHaveLength(4);
  });

  it('by way of the file, Replace removes the old guides of the picked panel and leaves those of the panel next to it', async () => {
    await draw([...guide(LEFT), ...guide(RIGHT)], [LEFT, RIGHT]);
    const oldLeft = tagged().filter(e => mockPoints(e)[0].x < RIGHT.left);
    const oldRight = tagged().filter(e => mockPoints(e)[0].x >= RIGHT.left);
    expect([oldLeft.length, oldRight.length]).toEqual([4, 4]);
    mockNote.refuse = ['lassoElements'];
    mockNote.calls = [];
    const lines = guide(LEFT, 'golden');
    const report = await draw(lines, [LEFT], {layerId: 1});
    expect(report).toMatchObject({undo: 'refused', inserted: 4, removed: 4, old: 'removed', reloaded: true});
    const nums = mockNote.page.map(e => e.numInPage);
    expect(oldLeft.filter(e => nums.includes(e.numInPage))).toEqual([]);
    expect(mockNote.page).toEqual(expect.arrayContaining(oldRight));
    expect(tagged()).toHaveLength(8);
    expect(tagged().filter(e => mockPoints(e)[0].x < RIGHT.left).map(mockPoints)).toEqual(lines.map(l => l.points));
    // The last reload shows the user's own layer, opened again.
    const fileSteps = mockNote.calls.slice(mockNote.calls.indexOf('insertElements')).filter(c => [...onlyFileCalls, 'getElements', 'modifyLayers'].includes(c));
    expect(fileSteps).toEqual(['insertElements', 'reloadFile', 'getElements', 'deleteElements', 'reloadFile', 'modifyLayers', 'reloadFile']);
  });

  it('by way of the file, Replace reads the page again until the new lines are there', async () => {
    await draw(guide(LEFT), [LEFT]);
    mockNote.refuse = ['lassoElements'];
    mockNote.lateReads = 2;
    mockNote.calls = [];
    const report = await draw(guide(LEFT, 'golden'), [LEFT], {layerId: 1});
    expect(report).toMatchObject({removed: 4, old: 'removed'});
    expect(tagged()).toHaveLength(4);
    const afterInsert = mockNote.calls.slice(mockNote.calls.indexOf('insertElements'));
    expect(afterInsert.filter(c => c === 'getElements')).toHaveLength(3);
  });

  it('by way of the file, Replace removes nothing when the new lines are never found, and the log says the old ones stay', async () => {
    await draw(guide(LEFT), [LEFT]);
    const old = tagged();
    mockNote.refuse = ['lassoElements'];
    mockNote.lateReads = 100;
    mockNote.calls = [];
    const report = await draw(guide(LEFT, 'golden'), [LEFT], {layerId: 1});
    expect(mockNote.calls).not.toContain('deleteElements');
    expect(report).toMatchObject({inserted: 4, removed: 0, old: 'failed'});
    expect(mockNote.page).toEqual(expect.arrayContaining(old));
    expect(tagged()).toHaveLength(8);
    expect(drawOutcomeLine(report)).toContain('old guides failed, removed 0,');
  });

  it("draws through the note's file when the Supernote never gives a selection box", async () => {
    mockNote.refuse = ['getLassoRect'];
    const report = await draw(guide(LEFT), [LEFT]);
    expect(report).toMatchObject({inserted: 4, failed: 0, undo: 'dropped', reloaded: true, leftOnLayer: false});
    expect(mockNote.calls.filter(c => c === 'insertSticker')).toHaveLength(2);
    expect(mockNote.calls.filter(c => c === 'insertElements')).toHaveLength(1);
    expect(mockOpen()).toBe(0);
  });

  it('says the guides are in the middle of the page when they can be neither moved nor deleted', async () => {
    mockNote.refuse = ['resizeLassoRect', 'deleteLassoElements'];
    await expect(draw(guide(LEFT), [LEFT])).rejects.toThrow(MISPLACED_MESSAGE);
    expect(MISPLACED_MESSAGE).toContain('they are in the middle of the page');
    expect(mockNote.calls.filter(c => c === 'insertSticker')).toHaveLength(1);
    expect(mockNote.calls.filter(c => onlyFileCalls.includes(c))).toEqual([]);
    expect(mockOpen()).toBe(0);
  });

  describe('on the layer that the same draw makes (TASK-0138)', () => {
    const guidesAreOnGuides = () => expect([tagged().length, tagged().every(e => e.layerNum === 1), mockOpen()]).toEqual([4, true, 0]);
    /** A page that has the layer "Guides" with four guides of an earlier draw, and Main Layer open. */
    const withOldGuides = async () => {
      await draw(guide(LEFT), [LEFT]);
      mockNote.calls = [];
    };

    it('puts the guides on "Guides", not on the Main Layer among the user\'s ink', async () => {
      const report = await draw(guide(LEFT), [LEFT]);
      expect(report).toMatchObject({undo: 'works', layerCreated: true});
      guidesAreOnGuides();
      expect(mockNote.page.filter(e => e.layerNum === 0)).toHaveLength(1);
      expect((console.log as jest.Mock).mock.calls.map(l => String(l[0]))).toContain('CGTIME layer: made 1, waiting 1000 ms for the note to load');
    });

    /** Every wait of the draw, written into the list of device calls as "wait N". */
    const waits = () =>
      jest.spyOn(global, 'setTimeout').mockImplementation(((fn: () => void, ms?: number) => {
        mockNote.calls.push('wait ' + ms);
        mockNote.clock += ms ?? 0;
        Promise.resolve().then(fn);
        return 0;
      }) as never);
    const layerCalls = () => mockNote.calls.filter(c => ['insertLayer', 'modifyLayers', 'getLayers', 'insertSticker', 'wait ' + LAYER_LOAD_MS].includes(c));

    it('makes the layer as the open one, waits, sees that it is open and places the sticker with no modifyLayers before it', async () => {
      waits();
      await draw(guide(LEFT), [LEFT]);
      // The first getLayers is the read before the draw; the only modifyLayers opens the user's layer again.
      expect(layerCalls()).toEqual(['getLayers', 'insertLayer', 'wait 1000', 'getLayers', 'insertSticker', 'modifyLayers']);
      guidesAreOnGuides();
    });

    it('opens the new layer the ordinary way when insertLayer left it shut', async () => {
      mockNote.keepShut = true;
      waits();
      const report = await draw(guide(LEFT), [LEFT]);
      expect(report).toMatchObject({undo: 'works', leftOnLayer: false});
      expect(layerCalls()).toEqual(['getLayers', 'insertLayer', 'wait 1000', 'getLayers', 'modifyLayers', 'wait 1000', 'getLayers', 'insertSticker', 'modifyLayers']);
      guidesAreOnGuides();
    });

    it.each([
      ['the sticker is refused', () => (mockNote.refuse = ['insertSticker'])],
      ['the sticker file cannot be written', () => (mockNote.refuse = ['convertElement2Sticker'])],
      ['the sticker is dropped twice', () => (mockNote.dropStickers = 2)],
    ])('when %s after the layer was made, the user is on their own layer again', async (_what, arrange) => {
      arrange();
      waits();
      const report = await draw(guide(LEFT), [LEFT]);
      expect(report).toMatchObject({inserted: 4, undo: expect.not.stringMatching('works'), leftOnLayer: false});
      expect(mockOpen()).toBe(0);
      expect(mockNote.calls.indexOf('modifyLayers')).toBeGreaterThan(mockNote.calls.indexOf('wait 1000'));
    });

    it('when the draw ends in an error after the layer was made, the user is on their own layer again', async () => {
      const push = mockNote.calls.push.bind(mockNote.calls);
      mockNote.calls.push = (name: string) => {
        if (name === 'insertSticker') {
          // The sticker is refused, and then the note cannot be saved for the way through the file.
          mockNote.refuse = ['insertSticker', 'saveCurrentNote'];
        }
        return push(name);
      };
      await expect(draw(guide(LEFT), [LEFT])).rejects.toThrow();
      expect(mockNote.layers.map(l => l.layerId)).toContain(1);
      expect(mockOpen()).toBe(0);
    });

    it.each([
      ['the layer stays shut', () => Object.assign(mockNote, {keepShut: true, loseModify: true})],
      ['the layers cannot be listed afterwards', () => (mockNote.noListAfterOpen = true)],
    ])('when %s, no sticker and no lasso is sent, and the guides go on "Guides" through the file', async (_what, arrange) => {
      arrange();
      const report = await draw(guide(LEFT), [LEFT]);
      expect(report).toMatchObject({inserted: 4, undo: 'refused'});
      expect(mockNote.calls.filter(c => ['insertSticker', 'lassoElements'].includes(c))).toEqual([]);
      expect([tagged().length, tagged().every(e => e.layerNum === 1)]).toEqual([4, true]);
    });

    it('with Replace on a layer that does not open, takes the old guides out through the file, with no lasso', async () => {
      await withOldGuides();
      mockNote.loseModify = true;
      const report = await draw(guide(LEFT, 'golden'), [LEFT], {layerId: 1});
      expect(report).toMatchObject({inserted: 4, removed: 4, undo: 'refused'});
      expect(mockNote.calls.filter(c => ['insertSticker', 'lassoElements'].includes(c))).toEqual([]);
      guidesAreOnGuides();
    });

    it('Clear on a layer that does not open takes the guides out through the file, with no lasso', async () => {
      await withOldGuides();
      mockNote.loseModify = true;
      const report = await removeGuides(PAGE, {layerId: 1, targets: [{rect: LEFT, region: null}]});
      expect(report).toMatchObject({removed: 4, failed: false, undo: 'refused'});
      expect(mockNote.calls).not.toContain('lassoElements');
      expect(tagged()).toHaveLength(0);
    });

    it('waits once for a new layer and once for a layer the page has', async () => {
      const waited = () => mockNote.calls.filter(c => c === 'wait ' + LAYER_LOAD_MS).length;
      jest.spyOn(global, 'setTimeout').mockImplementation(((fn: () => void, ms?: number) => {
        mockNote.calls.push('wait ' + ms);
        mockNote.clock += ms ?? 0;
        Promise.resolve().then(fn);
        return 0;
      }) as never);
      await draw(guide(LEFT), [LEFT]);
      expect(waited()).toBe(1);
      mockNote.calls = [];
      await draw(guide(LEFT, 'golden'), [LEFT], {layerId: 1});
      expect(waited()).toBe(1);
    });
  });

  describe('on a layer the page has, when the read after opening it fails (TASK-0138)', () => {
    /** A page with the layer "Guides", closed, and Main Layer open. */
    beforeEach(() => {
      mockNote.layers = [{layerId: 1, name: 'Guides', isCurrentLayer: false, isVisible: true}, ...mockNote.layers];
    });

    it('a draw opens the user layer again', async () => {
      mockNote.failReadsAfterOpen = 1;
      const report = await draw(guide(LEFT), [LEFT], {layerId: 1});
      expect(report).toMatchObject({inserted: 4, undo: 'refused', leftOnLayer: false});
      expect(mockOpen()).toBe(0);
    });

    it('Clear opens the user layer again', async () => {
      await draw(guide(LEFT), [LEFT], {layerId: 1});
      mockNote.calls = [];
      mockNote.failReadsAfterOpen = 1;
      const report = await removeGuides(PAGE, {layerId: 1, targets: [{rect: LEFT, region: null}]});
      expect(report).toMatchObject({removed: 4, leftOnLayer: false});
      expect(mockOpen()).toBe(0);
    });

    it('a refused modifyLayers does not say that the user is left on the guides layer', async () => {
      mockNote.refuse = ['modifyLayers'];
      const report = await draw(guide(LEFT), [LEFT], {layerId: 1});
      expect(report).toMatchObject({inserted: 4, undo: 'refused', leftOnLayer: false});
      expect(mockOpen()).toBe(0);
    });
  });

  describe('when the layer changes, as on 2026-12-19 when the first draw lost its lines', () => {
    /** Every wait of the draw, in milliseconds, written into the list of device calls as "wait N". */
    const recordWaits = () =>
      jest.spyOn(global, 'setTimeout').mockImplementation(((fn: () => void, ms?: number) => {
        mockNote.calls.push('wait ' + ms);
        mockNote.clock += ms ?? 0;
        Promise.resolve().then(fn);
        return 0;
      }) as never);
    const logged = () => (console.log as jest.Mock).mock.calls.map(c => String(c[0]));
    const pageSteps = ['setLassoBoxState', 'lassoElements', 'insertSticker'];

    it('waits after opening the guides layer, before the next step on the page', async () => {
      mockNote.layers = [{layerId: 1, name: 'Guides', isCurrentLayer: false, isVisible: true}, ...mockNote.layers];
      recordWaits();
      await draw(guide(LEFT), [LEFT], {layerId: 1});
      const {calls} = mockNote;
      const opened = calls.indexOf('modifyLayers');
      expect(calls[opened + 1]).toBe('wait ' + LAYER_LOAD_MS);
      expect(calls.slice(0, opened).some(c => pageSteps.includes(c))).toBe(false);
      expect(LAYER_LOAD_MS).toBe(1000);
      expect(logged()).toContain('CGTIME layer: opened 1, waiting 1000 ms for the note to load');
    });

    it('waits before the lasso around old guides too', async () => {
      mockNote.layers = [
        {layerId: 1, name: 'Guides', isCurrentLayer: true, isVisible: true},
        {layerId: 0, name: 'Main Layer', isCurrentLayer: false, isVisible: true},
      ];
      await draw(guide(LEFT), [LEFT], {layerId: 1});
      mockNote.layers = mockNote.layers.map(l => ({...l, isCurrentLayer: l.layerId === 0}));
      mockNote.calls = [];
      recordWaits();
      const report = await draw(guide(LEFT, 'golden'), [LEFT], {layerId: 1});
      expect(report).toMatchObject({undo: 'works', removed: 4});
      const {calls} = mockNote;
      expect(calls.indexOf('wait ' + LAYER_LOAD_MS)).toBe(calls.indexOf('modifyLayers') + 1);
      expect(calls.indexOf('lassoElements')).toBeGreaterThan(calls.indexOf('wait ' + LAYER_LOAD_MS));
    });

    it('does not wait, and sends one sticker, when the guides layer is already open', async () => {
      recordWaits();
      const report = await draw(guide(LEFT), [LEFT], {layerId: 0});
      expect(report.undo).toBe('works');
      const waits = mockNote.calls.filter(c => c.startsWith('wait '));
      // One ask for the selection box (0.2 s) and the time for the undo list (1.5 s): as before the wait was added.
      expect(waits).toEqual(['wait 200', 'wait 1500']);
      expect(mockNote.calls.filter(c => c === 'insertSticker')).toHaveLength(1);
      expect(logged().some(l => l.includes('waiting'))).toBe(false);
    });

    it('sends the sticker again when the first brings no selection box, and the lines are drawn as one undo step', async () => {
      mockNote.dropStickers = 1;
      const lines = guide(LEFT);
      const report = await draw(lines, [LEFT]);
      expect(report).toMatchObject({inserted: 4, failed: 0, undo: 'works', leftOnLayer: false});
      expect(mockNote.calls.filter(c => c === 'insertSticker')).toHaveLength(2);
      expect(mockNote.calls.filter(c => onlyFileCalls.includes(c))).toEqual([]);
      expect(tagged().map(mockPoints)).toEqual(lines.map(l => l.points));
      expect(tagged().every(e => e.layerNum === 1)).toBe(true);
      expect(logged()).toContain('CGTIME sticker: no selection box after 10 asks, so the sticker is sent again');
      undoOnce();
      expect(mockNote.page).toEqual([stroke(1, 0)]);
    });

    /** A draw whose sticker the Supernote dropped: the lines came through the note's file, and the log says why. */
    const expectDrawnThroughFile = (report: Awaited<ReturnType<typeof draw>>, lines: GuideLine[]) => {
      expect(report).toMatchObject({inserted: 4, failed: 0, undo: 'dropped', reloaded: true, leftOnLayer: false});
      expect(mockNote.calls.filter(c => c === 'insertSticker')).toHaveLength(2);
      // The second reload loads the user's own layer, opened again, as after any draw by way of the file.
      expect(mockNote.calls.filter(c => onlyFileCalls.includes(c))).toEqual(['insertElements', 'reloadFile', 'reloadFile']);
      expect(tagged().map(mockPoints)).toEqual(lines.map(l => l.points));
      expect(tagged().every(e => e.layerNum === 1)).toBe(true);
      expect(mockNote.page).toContainEqual(stroke(1, 0));
      expect(mockOpen()).toBe(0);
      const why = logged().indexOf('CGTIME sticker: no selection came for the sticker after two sends');
      expect(why).toBeGreaterThan(-1);
      expect(logged().indexOf('CGTIME draw: by way of the file, because: dropped')).toBeGreaterThan(why);
      expect(drawOutcomeLine(report)).toContain('undo dropped,');
    };
    /** Makes the Supernote refuse the second sticker it is sent. */
    const refuseSecondSticker = () => {
      const push = mockNote.calls.push.bind(mockNote.calls);
      mockNote.calls.push = (name: string) => {
        if (name === 'insertSticker' && mockNote.calls.includes('insertSticker')) {
          mockNote.refuse = ['insertSticker'];
        }
        return push(name);
      };
    };

    it("draws through the note's file when neither sticker brings a box, after exactly two tries", async () => {
      mockNote.dropStickers = 99;
      const lines = guide(LEFT);
      expectDrawnThroughFile(await draw(lines, [LEFT]), lines);
    });

    it("draws through the note's file when the second sticker is refused after a dropped first one", async () => {
      mockNote.dropStickers = 1;
      refuseSecondSticker();
      const lines = guide(LEFT);
      expectDrawnThroughFile(await draw(lines, [LEFT]), lines);
    });

    it('with Replace, a dropped sticker leaves only the new guides, and saves the lasso deletion before the insert', async () => {
      await draw(guide(LEFT), [LEFT]);
      // On the guides' layer, below the panel, so the lasso around the old guides does not hold them.
      const below = {points: [{x: 120, y: 1300}, {x: 300, y: 1400}]};
      const mine = {...stroke(50, 1), geometry: below};
      const perspective = {...stroke(51, 1), userData: 'pg1|k3x9a2|guide', geometry: below};
      mockNote.page = [...mockNote.page, mine, perspective];
      mockNote.dropStickers = 99;
      mockNote.calls = [];
      const lines = guide(LEFT, 'golden');
      const report = await draw(lines, [LEFT], {layerId: 1});
      expect(report).toMatchObject({inserted: 4, removed: 4, old: 'removed', undo: 'dropped', reloaded: true, leftOnLayer: false});
      const ours = tagged().filter(e => e.userData.startsWith('cg'));
      expect(ours.map(mockPoints)).toEqual(lines.map(l => l.points));
      expect(mockNote.page).toEqual([stroke(1, 0), mine, perspective, ...ours]);
      const {calls} = mockNote;
      const deleted = calls.indexOf('deleteLassoElements');
      const inserted = calls.indexOf('insertElements');
      expect(deleted).toBeGreaterThan(-1);
      expect(calls.slice(deleted, inserted)).toContain('saveCurrentNote');
      expect(calls).not.toContain('deleteElements');
      expect(mockOpen()).toBe(0);
    });
  });

  it('logs that the user is left on the guides layer when their own layer cannot be opened again', async () => {
    const ask = draw(guide(LEFT), [LEFT]);
    const push = mockNote.calls.push.bind(mockNote.calls);
    mockNote.calls.push = (name: string) => {
      if (name === 'insertSticker') {
        mockNote.refuse = ['modifyLayers'];
      }
      return push(name);
    };
    const report = await ask;
    expect(report).toMatchObject({undo: 'works', leftOnLayer: true});
    expect(drawOutcomeLine(report)).toContain('left on the guides layer yes,');
  });
});

describe('Clear takes guides already drawn off the note (TASK-0028)', () => {
  const clear = (rects: Rect[], layerId = 1) => removeGuides(PAGE, {layerId, targets: rects.map(rect => ({rect, region: null}))});
  /** This plugin's lines in each panel; another plugin's tag does not count. */
  const ours = () => tagged().filter(e => e.userData.startsWith('cg'));
  const leftOf = () => ours().filter(e => mockPoints(e)[0].x < RIGHT.left);
  const rightOf = () => ours().filter(e => mockPoints(e)[0].x >= RIGHT.left);

  beforeEach(async () => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(global, 'setTimeout').mockImplementation(((fn: () => void, ms?: number) => {
      mockNote.calls.push('wait ' + ms);
      mockNote.clock += ms ?? 0;
      Promise.resolve().then(fn);
      return 0;
    }) as never);
    Object.assign(mockNote, {
      layers: [{layerId: 0, name: 'Main Layer', isCurrentLayer: true, isVisible: true}],
      page: [stroke(1, 0)],
      undo: [[]],
      held: null,
      box: null,
      before: null,
      stale: null,
      lateReads: 0,
      reloadedLate: false,
      calls: [],
      listCalls: [],
      refuse: [],
      next: 100,
      dropStickers: 0,
      clock: 0,
      madeLoadMs: 135,
      madeLoadedAt: 0,
      keepShut: false,
      loseModify: false,
      noListAfterOpen: false,
      failReadsAfterOpen: 0,
    });
    // Guides in two panels on the new layer "Guides" (1); the user is back on Main Layer.
    await draw([...guide(LEFT), ...guide(RIGHT)], [LEFT, RIGHT]);
    mockNote.calls = [];
    mockNote.undo = [[]];
  });
  afterEach(() => jest.restoreAllMocks());

  it("removes exactly the picked panel's tagged lines by a lasso, after opening the guides layer and waiting, and goes back", async () => {
    const right = rightOf();
    const report = await clear([LEFT]);
    expect(report).toEqual({removed: 4, failed: false, undo: 'works', reloaded: true, leftOnLayer: false, layerName: 'Guides'});
    expect(leftOf()).toEqual([]);
    expect(rightOf()).toEqual(right);
    expect(mockNote.page).toContainEqual(stroke(1, 0));
    const {calls} = mockNote;
    expect(calls.filter(c => onlyFileCalls.includes(c))).toEqual([]);
    expect(calls.indexOf('wait ' + LAYER_LOAD_MS)).toBe(calls.indexOf('modifyLayers') + 1);
    expect(calls.indexOf('lassoElements')).toBeGreaterThan(calls.indexOf('wait ' + LAYER_LOAD_MS));
    expect(calls.filter(c => c === 'deleteLassoElements')).toHaveLength(1);
    // Saved after the lasso, then the user's layer opened again.
    expect(calls.lastIndexOf('saveCurrentNote')).toBeGreaterThan(calls.indexOf('deleteLassoElements'));
    expect(calls.lastIndexOf('modifyLayers')).toBeGreaterThan(calls.lastIndexOf('saveCurrentNote'));
    expect(mockOpen()).toBe(0);
    // The note's undo brings them back.
    undoOnce();
    expect(tagged()).toHaveLength(8);
  });

  it('Clear all takes the guides of every panel, one lasso per panel, and no untagged line', async () => {
    const mine = {...stroke(60, 1), geometry: {points: [{x: 120, y: 1300}, {x: 300, y: 1400}]}};
    mockNote.page = [...mockNote.page, mine];
    const report = await clear([LEFT, RIGHT]);
    expect(report).toMatchObject({removed: 8, failed: false, undo: 'works'});
    expect(tagged()).toEqual([]);
    expect(mockNote.page).toEqual([stroke(1, 0), mine]);
    expect(mockNote.calls.filter(c => c === 'lassoElements')).toHaveLength(2);
    expect(mockNote.calls.filter(c => onlyFileCalls.includes(c))).toEqual([]);
  });

  it('changes no layer when the guides layer is the open one', async () => {
    mockNote.layers = mockNote.layers.map(l => ({...l, isCurrentLayer: l.layerId === 1}));
    const report = await clear([LEFT]);
    expect(report).toMatchObject({removed: 4, undo: 'works', leftOnLayer: false});
    expect(mockNote.calls).not.toContain('modifyLayers');
  });

  it('when the lasso holds something else too, the lasso deletes nothing and the lines go through the file', async () => {
    const mine = {...stroke(50, 1), userData: ''};
    const other = {...stroke(51, 1), userData: 'cp1|abcdef|border'};
    mockNote.page = [...mockNote.page, mine, other];
    const right = rightOf();
    const report = await clear([LEFT]);
    expect(mockNote.calls).not.toContain('deleteLassoElements');
    expect(report).toMatchObject({removed: 4, failed: false, undo: 'strokes', reloaded: true, leftOnLayer: false});
    expect(leftOf()).toEqual([]);
    expect(rightOf()).toEqual(right);
    expect(mockNote.page).toEqual(expect.arrayContaining([stroke(1, 0), mine, other]));
    // Saved before the file is read, then deleted in the file, the user's layer opened again, and the note loaded again.
    const steps = mockNote.calls.slice(mockNote.calls.lastIndexOf('setLassoBoxState')).filter(c => [...onlyFileCalls, 'saveCurrentNote', 'getElements', 'modifyLayers'].includes(c));
    expect(steps).toEqual(['saveCurrentNote', 'getElements', 'deleteElements', 'modifyLayers', 'reloadFile']);
    expect(mockOpen()).toBe(0);
  });

  it.each(['lassoElements', 'getLassoElements', 'deleteLassoElements', 'modifyLayers'])('goes through the file when %s is refused', async name => {
    mockNote.refuse = [name];
    const report = await clear([LEFT]);
    expect(report).toMatchObject({removed: 4, failed: false, undo: 'refused', reloaded: true});
    expect(leftOf()).toEqual([]);
    expect(rightOf()).toHaveLength(4);
    expect(mockNote.calls).toContain('reloadFile');
  });

  it('reports a failure, and the guides stay, when the file will not delete them', async () => {
    mockNote.refuse = ['lassoElements', 'deleteElements'];
    const report = await clear([LEFT]);
    expect(report).toMatchObject({removed: 0, failed: true});
    expect(tagged()).toHaveLength(8);
  });

  it('says so, and changes nothing, when the note cannot be saved first', async () => {
    mockNote.refuse = ['saveCurrentNote'];
    await expect(clear([LEFT])).rejects.toThrow(CLEAR_FAILED_MESSAGE);
    expect(tagged()).toHaveLength(8);
  });

  // ---- Clear marks panels on the main page; their guides go at Draw (TASK-0029) ------------------------------------------

  /** A draw on the layer "Guides" (1) of new lines in `rects`, with the panels `cleared` on the main page. */
  const drawCleared = (lines: GuideLine[], rects: Rect[], cleared: Rect[], keep = false) =>
    drawGuideLines(lines, PAGE, {
      layer: {kind: 'existing', layerId: 1},
      targets: rects.map(rect => ({rect, region: null})),
      oldGuides: keep ? 'keep' : 'replace',
      style: STYLE,
      cleared: cleared.map(rect => ({rect, region: null})),
    });

  it("with Replace, a cleared panel's guides go by the lasso before the sticker, with the old guides of the panel drawn in", async () => {
    const report = await drawCleared(guide(RIGHT, 'golden'), [RIGHT], [LEFT]);
    expect(report).toMatchObject({inserted: 4, removed: 8, old: 'removed', undo: 'works', leftOnLayer: false});
    expect(leftOf()).toEqual([]);
    expect(rightOf()).toHaveLength(4);
    expect(rightOf().every(e => e.userData.endsWith('golden'))).toBe(true);
    const {calls} = mockNote;
    expect(calls.filter(c => c === 'deleteLassoElements')).toHaveLength(2);
    expect(calls.lastIndexOf('deleteLassoElements')).toBeLessThan(calls.indexOf('insertSticker'));
    expect(calls.filter(c => onlyFileCalls.includes(c))).toEqual([]);
    expect(drawOutcomeLine(report)).toContain('drew 4 of 4 lines on Guides, old guides removed, removed 8, undo works,');
  });

  it("with Keep, a cleared panel's guides go while another panel's old guides stay", async () => {
    const right = rightOf();
    const report = await drawCleared(guide(RIGHT, 'golden'), [RIGHT], [LEFT], true);
    expect(report).toMatchObject({inserted: 4, removed: 4, old: 'kept', undo: 'works'});
    expect(leftOf()).toEqual([]);
    expect(rightOf()).toHaveLength(8);
    expect(rightOf()).toEqual(expect.arrayContaining(right));
    const {calls} = mockNote;
    expect(calls.filter(c => c === 'deleteLassoElements')).toHaveLength(1);
    expect(calls.indexOf('deleteLassoElements')).toBeLessThan(calls.indexOf('insertSticker'));
    expect(calls.filter(c => onlyFileCalls.includes(c))).toEqual([]);
  });

  it('a cleared panel that gets new guides loses its old ones with Keep picked', async () => {
    const report = await drawCleared(guide(LEFT, 'golden'), [LEFT], [LEFT], true);
    expect(report).toMatchObject({inserted: 4, removed: 4, undo: 'works'});
    expect(leftOf()).toHaveLength(4);
    expect(leftOf().every(e => e.userData.endsWith('golden'))).toBe(true);
    expect(rightOf()).toHaveLength(4);
  });

  it("by way of the file, with Keep, the cleared panel's guides still go and the others stay", async () => {
    mockNote.refuse = ['lassoElements'];
    const report = await drawCleared(guide(RIGHT, 'golden'), [RIGHT], [LEFT], true);
    expect(report).toMatchObject({inserted: 4, removed: 4, old: 'kept', undo: 'refused'});
    expect(leftOf()).toEqual([]);
    expect(rightOf()).toHaveLength(8);
    expect(mockNote.calls).toContain('deleteElements');
  });

  it('a draw with no cleared panel and Keep still lassoes nothing', async () => {
    await drawCleared(guide(RIGHT, 'golden'), [RIGHT], [], true);
    expect(mockNote.calls).not.toContain('lassoElements');
    expect(mockNote.calls).not.toContain('getElements');
  });

  it('makes no lasso and no file call when the panel holds no guides on that layer', async () => {
    const empty: Rect = {left: 100, top: 1300, right: 900, bottom: 2300};
    expect(await clear([empty])).toMatchObject({removed: 0, failed: false});
    expect(await clear([LEFT], 0)).toMatchObject({removed: 0, failed: false});
    expect(mockNote.calls.filter(c => ['lassoElements', 'modifyLayers', ...onlyFileCalls].includes(c))).toEqual([]);
    expect(tagged()).toHaveLength(8);
  });
});

describe('perspective guides on the same layer are left alone (TASK-0121, already right)', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(global, 'setTimeout').mockImplementation(((fn: () => void, ms?: number) => {
      mockNote.clock += ms ?? 0;
      Promise.resolve().then(fn);
      return 0;
    }) as never);
    Object.assign(mockNote, {
      layers: [
        {layerId: 1, name: 'Guides', isCurrentLayer: false, isVisible: true},
        {layerId: 0, name: 'Main Layer', isCurrentLayer: true, isVisible: true},
      ],
      page: [],
      undo: [[]],
      held: null,
      box: null,
      before: null,
      stale: null,
      lateReads: 0,
      reloadedLate: false,
      calls: [],
      listCalls: [],
      refuse: [],
      next: 100,
      dropStickers: 0,
    });
  });
  afterEach(() => jest.restoreAllMocks());

  /** A perspective line inside the left panel, and one as 1.2.0 drew it, with no tag. */
  const theirs = (): El[] => [
    {...stroke(50, 1), userData: 'pg1|k3x9a2|guide'},
    {...stroke(51, 1), userData: ''},
  ];
  const onLeft = () => ({layerId: 1, targets: [{rect: LEFT, region: null}]});

  it.each([[[] as string[]], [['lassoElements']]])('Clear keeps them, with these calls refused: %j', async refuse => {
    await draw(guide(LEFT), [LEFT], {layerId: 1});
    mockNote.page = [...mockNote.page, ...theirs()];
    mockNote.refuse = refuse;
    mockNote.calls = [];
    const report = await removeGuides(PAGE, onLeft());
    expect(report).toMatchObject({removed: 4, failed: false});
    expect(mockNote.calls).not.toContain('deleteLassoElements');
    expect(mockNote.page).toEqual(theirs());
  });

  it.each([[[] as string[]], [['lassoElements']]])('Replace keeps them, with these calls refused: %j', async refuse => {
    await draw(guide(LEFT), [LEFT], {layerId: 1});
    mockNote.page = [...mockNote.page, ...theirs()];
    mockNote.refuse = refuse;
    const report = await draw(guide(LEFT, 'golden'), [LEFT], {layerId: 1});
    expect(report).toMatchObject({removed: 4});
    expect(mockNote.page).toEqual(expect.arrayContaining(theirs()));
    expect(tagged().filter(e => e.userData.startsWith('cg'))).toHaveLength(4);
  });

  it('with no composition guides there, Clear takes nothing', async () => {
    mockNote.page = theirs();
    const report = await removeGuides(PAGE, onLeft());
    expect(report).toMatchObject({removed: 0, failed: false});
    expect(mockNote.calls).not.toContain('lassoElements');
    expect(mockNote.page).toEqual(theirs());
  });
});

describe('composition guides are pen strokes (FEAT-0020, TASK-0126)', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(global, 'setTimeout').mockImplementation(((fn: () => void, ms?: number) => {
      mockNote.clock += ms ?? 0;
      Promise.resolve().then(fn);
      return 0;
    }) as never);
    Object.assign(mockNote, {
      layers: [
        {layerId: 1, name: 'Guides', isCurrentLayer: false, isVisible: true},
        {layerId: 0, name: 'Main Layer', isCurrentLayer: true, isVisible: true},
      ],
      page: [],
      undo: [[]],
      held: null,
      box: null,
      before: null,
      stale: null,
      lateReads: 0,
      reloadedLate: false,
      calls: [],
      listCalls: [],
      refuse: [],
      next: 100,
      dropStickers: 0,
    });
  });
  afterEach(() => jest.restoreAllMocks());

  const logged = () => (console.log as jest.Mock).mock.calls.map(c => String(c[0]));
  const readLines = () => logged().filter(l => l.startsWith('CGTIME read the points of '));
  const sizeCalls = () => mockNote.listCalls.filter(c => c === 'size').length;
  const inLeft = [{x: 120, y: 1000}, {x: 300, y: 1100}];
  /** A pen stroke in the guide pen on the guides layer; without a tag it is the user's own. */
  const penStroke = (numInPage: number, userData = '', points: Pt[] = inLeft): El => ({
    numInPage,
    layerNum: 1,
    userData,
    type: 0,
    thickness: STYLE.penWidth,
    geometry: null,
    stroke: {penColor: STYLE.penColor, points, pressures: points.map(() => 1500), flagDraw: points.map(() => true)},
  });
  /** A guide as builds before this one drew it: a tagged straight line. */
  const straight = (numInPage: number): El => ({...stroke(numInPage, 1), userData: 'cg1|abcdef|thirds'});
  const clearLeft = () => removeGuides(PAGE, {layerId: 1, targets: [{rect: LEFT, region: null}]});

  it('a draw makes only type 0 elements, each with its tag, width, colour and three equally long lists', async () => {
    const lines = guide(LEFT, 'golden');
    await draw(lines, [LEFT], {layerId: 1});
    expect(mockNote.sticker).toHaveLength(lines.length);
    for (const [i, el] of mockNote.sticker.entries()) {
      expect(el).toMatchObject({type: 0, pageNum: 0, layerNum: 0, thickness: STYLE.penWidth, geometry: null, stroke: {penType: 10, penColor: STYLE.penColor}});
      expect(readTag(el.userData)).toMatchObject({mark: 'cg1', part: 'golden'});
      expect(el.stroke!.points).toEqual(lines[i].points);
      expect(el.stroke!.pressures).toHaveLength(lines[i].points.length);
      expect(el.stroke!.flagDraw).toHaveLength(lines[i].points.length);
    }
  });

  it.each(['createElement', 'setRange points', 'setRange pressures', 'setRange flagDraw'])('a refused %s stops the draw, and nothing is put on the page', async refused => {
    mockNote.refuse = [refused];
    await expect(draw(guide(LEFT), [LEFT], {layerId: 1})).rejects.toThrow('The Supernote would not make a line, so nothing was drawn.');
    expect(mockNote.page).toEqual([]);
    expect(mockNote.calls.filter(c => ['convertElement2Sticker', ...onlyFileCalls].includes(c))).toEqual([]);
    expect(logged()).toContainEqual(expect.stringContaining('CGTIME ' + (refused === 'createElement' ? refused : 'setRange on stroke.' + refused.split(' ')[1]) + ' failed: '));
  });

  it.each(['convertElement2Sticker', 'insertSticker', 'a dropped sticker'])('%s: the guides go through insertElements as pen strokes', async refused => {
    if (refused === 'a dropped sticker') {
      mockNote.dropStickers = 2;
    } else {
      mockNote.refuse = [refused];
    }
    const lines = guide(LEFT);
    await draw(lines, [LEFT], {layerId: 1});
    expect(mockNote.calls).toContain('insertElements');
    expect(tagged().map(e => [e.type, e.layerNum])).toEqual(lines.map(() => [0, 1]));
    expect(tagged().map(mockPoints)).toEqual(lines.map(l => l.points));
  });

  const ways = [['the lasso', [] as string[]], ['the file', ['lassoElements']]] as const;

  it.each(ways)('Clear takes pen strokes and tagged straight lines of the picked panel by %s; an untagged stroke and the next panel stay', async (_way, refuse) => {
    const mine = penStroke(50);
    const next = penStroke(51, 'cg1|abcdef|thirds', [{x: 1000, y: 1000}, {x: 1100, y: 1100}]);
    mockNote.page = [penStroke(1, 'cg1|abcdef|thirds'), straight(2), mine, next];
    mockNote.refuse = [...refuse];
    const report = await clearLeft();
    expect(report).toMatchObject({removed: 2, failed: false});
    expect(mockNote.page).toEqual([mine, next]);
    expect(readLines()[0]).toMatch(/^CGTIME read the points of 2 guide strokes \d+ ms$/);
  });

  it.each(ways)('Replace takes old pen strokes and tagged straight lines by %s, and an untagged stroke stays', async (_way, refuse) => {
    const mine = penStroke(50);
    mockNote.page = [penStroke(1, 'cg1|abcdef|thirds'), straight(2), mine];
    mockNote.refuse = [...refuse];
    const report = await draw(guide(LEFT), [LEFT], {layerId: 1});
    expect(report).toMatchObject({removed: 2, inserted: 4});
    expect(mockNote.page).toContainEqual(mine);
    expect(mockNote.page.map(e => e.numInPage)).not.toEqual(expect.arrayContaining([1]));
    expect(mockNote.page.map(e => e.numInPage)).not.toEqual(expect.arrayContaining([2]));
    expect(mockNote.page).toHaveLength(5);
  });

  it('by way of the file, the points are read once after the new lines are found, not at every read', async () => {
    mockNote.page = [penStroke(1, 'cg1|abcdef|thirds')];
    mockNote.refuse = ['lassoElements'];
    mockNote.lateReads = 2;
    const report = await draw(guide(LEFT), [LEFT], {layerId: 1});
    expect(report).toMatchObject({removed: 1});
    // One read for the lasso's way, and one after the insert: the old stroke, then the old one and the 4 new ones.
    expect(mockNote.calls.slice(mockNote.calls.indexOf('insertElements')).filter(c => c === 'getElements')).toHaveLength(3);
    expect(readLines().map(l => l.replace(/ \d+ ms$/, ''))).toEqual(['CGTIME read the points of 1 guide strokes', 'CGTIME read the points of 5 guide strokes']);
    expect(sizeCalls()).toBe(6);
  });

  it('a perspective pen stroke is left alone and its points are not read', async () => {
    // Outside the lasso around the composition guide, so the lasso holds only that one.
    const theirs = penStroke(1, 'pg1|k3x9a2|guide', [{x: 500, y: 300}, {x: 600, y: 300}]);
    mockNote.page = [theirs, penStroke(2, 'cg1|abcdef|thirds')];
    await clearLeft();
    expect(mockNote.page).toEqual([theirs]);
    expect(sizeCalls()).toBe(1);
  });

  describe('the page read for the panels', () => {
    const white = (userData: string, num: number): El => {
      const el = penStroke(num, userData);
      return {...el, stroke: {...el.stroke!, penColor: 254}};
    };

    it('reads a white guide once, gives a dark one its points too, and leaves the user\'s dark stroke unread', async () => {
      mockNote.page = [white('cg1|abcdef|thirds', 1), penStroke(2, 'cg1|abcdef|thirds'), penStroke(3), white('', 4)];
      const read = await readPageElements(PAGE);
      expect(sizeCalls()).toBe(3);
      expect(read.map(r => [r.points, r.white, r.straight])).toEqual([
        [inLeft, true, false],
        [inLeft, false, false],
        [null, false, false],
        [inLeft, true, false],
      ]);
      expect(ownGuides(read.map(r => r.el)).map(e => e.numInPage)).toEqual([1, 2]);
      expect(readLines()).toHaveLength(1);
    });
  });
});
