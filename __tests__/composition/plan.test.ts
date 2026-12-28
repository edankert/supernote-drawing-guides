import {
  DEFAULT_WIDTH,
  GUIDES_LAYER_NAME,
  GUIDE_CHOICES,
  LINE_WIDTHS,
  PEN_WIDTH_MIN,
  ROW_DESCRIPTION_MAX,
  GUIDE_ROW_DESCRIPTIONS,
  defaultLayerChoice,
  freeLayerId,
  freshLayerName,
  holdMs,
  holdPattern,
  isPluginTagged,
  lassoCentre,
  layersVerdict,
  newDrawingId,
  oldGuideNumbers,
  chooseCross,
  lassoBox,
  progressBar,
  readTag,
  resolveLayerChoice,
  writeTag,
  REMOVED_UNDO_WARNING,
  bandWarning,
  outsideMessage,
  type BandState,
  awakeAskedLine,
  asksAgain,
  panelCorner,
  panelsGuideLines,
  SIZE_CHOICES,
  SPIRAL_RULES_DEFAULT,
  type SpiralRules,
  toggleGuide,
  CROSS_EYE_MESSAGE,
  CROSS_SEVERAL_MESSAGE,
  CROSS_USED_MESSAGE,
  crossSentence,
  defaultPanelSettings,
  guideRowValue,
  setGuideRow,
  stepperLimits,
  withSpiral,
  type Layer,
  type LayerElement,
  INSERT_SECONDS_PER_LINE,
  MAKE_SECONDS_PER_LINE,
} from '../../src/composition/plan';
import {MAX_STROKES_BESIDE} from '../../src/elementPoints';
import {UNDO_WARNING} from '../../src/plan';
import {PLUS_PX, SPIRAL_DEFAULT, cornerNearest, guideLines, guidePoints, type GuideId, type GuideSettings} from '../../src/composition/guides';
import {CORNERS, PHI, SPIRAL_DIRECTIONS, SPIRAL_SQUARES, largestOnCross, spiralEye, spiralFrame, type GuideLine} from '../../src/composition/guides';
import {wallsAndCrosses, type ReadElement} from '../../src/panels';

const L = (layerId: number, name = 'L' + layerId, extra: Partial<Layer> = {}): Layer => ({layerId, name, ...extra});
const bg = L(-1, 'Background');
const main = L(0, 'Main Layer', {isCurrentLayer: true});

describe('which layer a new layer gets', () => {
  it('takes 1 on a page with only the Main Layer', () => {
    expect(freeLayerId([bg, main])).toBe(1);
  });
  it('takes the lowest free id when the page is partly full', () => {
    expect(freeLayerId([bg, main, L(1)])).toBe(2);
  });
  it('fills a gap: ids 1 and 3 used gives 2', () => {
    expect(freeLayerId([bg, main, L(1), L(3)])).toBe(2);
    expect(resolveLayerChoice([bg, main, L(1), L(3)], {kind: 'new', name: 'Guides'})).toEqual({layerId: 2, name: 'Guides', exists: false});
  });
  it('has no id on a full page', () => {
    const full = [bg, main, L(1), L(2), L(3)];
    expect(freeLayerId(full)).toBeNull();
    expect(resolveLayerChoice(full, {kind: 'new', name: 'Guides'})).toBeNull();
  });
  it('uses an existing layer of the same name instead of making one', () => {
    expect(resolveLayerChoice([bg, main, L(2, 'Guides')], {kind: 'new', name: 'Guides'})).toEqual({layerId: 2, name: 'Guides', exists: true});
  });
  it('refuses an empty name and a missing layer', () => {
    expect(resolveLayerChoice([bg, main], {kind: 'new', name: '  '})).toBeNull();
    expect(resolveLayerChoice([bg, main], {kind: 'existing', layerId: 3})).toBeNull();
  });
});

describe('the layer the screen starts on', () => {
  it('is the layer called Guides when the page has it', () => {
    expect(defaultLayerChoice([bg, main, L(1, GUIDES_LAYER_NAME)])).toEqual({kind: 'existing', layerId: 1});
  });
  it('is a new layer called Guides on an empty page', () => {
    expect(defaultLayerChoice([bg, main])).toEqual({kind: 'new', name: 'Guides'});
  });
  it('numbers a fresh name when another layer has it', () => {
    expect(freshLayerName([bg, main, L(1, 'Guides')])).toBe('Guides 2');
    expect(freshLayerName([bg, main, L(1, 'Guides'), L(2, 'Guides 2')])).toBe('Guides 3');
  });
  it('is the current layer on a full page', () => {
    expect(defaultLayerChoice([bg, main, L(1), L(2), L(3)])).toEqual({kind: 'existing', layerId: 0});
  });
  it('is the first layer on a full page with no current layer', () => {
    expect(defaultLayerChoice([bg, L(0, 'Main Layer'), L(1), L(2), L(3)])).toEqual({kind: 'existing', layerId: 0});
  });
});

describe('layersVerdict', () => {
  it('refuses a PDF, waits for layers, refuses a recognition note', () => {
    expect(layersVerdict(null, false).canDraw).toBe(false);
    expect(layersVerdict(null, true)).toEqual({canDraw: false, message: null});
    const r = layersVerdict([], true);
    expect(r.canDraw).toBe(false);
    expect(r.message).toMatch(/no layers/);
    expect(layersVerdict([bg, main], true).canDraw).toBe(true);
  });
});

describe('tags', () => {
  it('writes and reads back', () => {
    const tag = writeTag('k3x9a2', 'spiral');
    expect(tag).toBe('cg1|k3x9a2|spiral');
    expect(readTag(tag)).toEqual({mark: 'cg1', id: 'k3x9a2', part: 'spiral', settings: ''});
  });
  it('makes ids of six characters', () => {
    for (let i = 0; i < 50; i++) {
      expect(newDrawingId()).toMatch(/^[0-9a-z]{6}$/);
    }
    expect(newDrawingId(() => 0)).toBe('000000');
  });
  it('rejects text that is not a tag', () => {
    expect(readTag(undefined)).toBeNull();
    expect(readTag('hello')).toBeNull();
    expect(readTag('cg1|short|x')).toBeNull();
  });
  it('knows every plugin tag and the old tone-fill text', () => {
    expect(isPluginTagged('fg1|abc123|x')).toBe(true);
    expect(isPluginTagged('tone-fill')).toBe(true);
    expect(isPluginTagged('my note')).toBe(false);
  });
});

describe('old guides', () => {
  const pts = [{x: 110, y: 110}, {x: 190, y: 190}];
  const el = (num: number, userData: unknown, layerNum = 1, points = pts): LayerElement => ({numInPage: num, layerNum, userData, geometry: {points}});
  const rects = [{rect: {left: 100, top: 100, right: 200, bottom: 200}, region: null}];
  it('removes only old cg lines on the layer inside the panel', () => {
    const els = [
      el(1, 'cg1|aaaaaa|thirds'),
      el(2, 'cg1|bbbbbb|golden'),
      el(3, undefined),
      el(4, 'fg1|aaaaaa|x'),
      el(5, 'tf1|aaaaaa|x'),
      el(6, 'pg1|aaaaaa|x'),
      el(7, 'cg1|aaaaaa|thirds', 2),
      el(8, 'cg1|aaaaaa|thirds', 1, [{x: 10, y: 10}, {x: 20, y: 20}]),
      el(9, 'cg1|newnew|thirds'),
    ];
    expect(oldGuideNumbers(els, 1, rects, 'newnew')).toEqual([1, 2]);
  });
  it('never goes by pen width or colour', () => {
    const e: LayerElement = {numInPage: 1, layerNum: 1, userData: undefined, geometry: {points: pts, penWidth: 100, penColor: 201}};
    expect(oldGuideNumbers([e], 1, rects, 'newnew')).toEqual([]);
  });
  it('removes nothing when the numbers are missing', () => {
    expect(oldGuideNumbers([{layerNum: 1, userData: 'cg1|aaaaaa|x', geometry: {points: pts}}], 1, rects, 'newnew')).toEqual([]);
  });
});

describe('the cross for a panel', () => {
  const cross = (x: number) => ({centre: {x, y: 100}, refs: [1, 2] as [number, number]});
  it('uses the only cross in the panel', () => {
    expect(chooseCross([cross(100)], null)).toEqual({kind: 'cross', cross: cross(100)});
  });
  it('uses the cross inside the lasso box when there is one there', () => {
    const lasso = {left: 50, top: 50, right: 150, bottom: 150};
    expect(chooseCross([cross(100), cross(400)], lasso)).toEqual({kind: 'cross', cross: cross(100)});
  });
  it('uses none when several crosses sit in the lasso box, or several crosses have no box to pick one', () => {
    const lasso = {left: 50, top: 50, right: 450, bottom: 150};
    expect(chooseCross([cross(100), cross(400)], lasso)).toEqual({kind: 'none', reason: 'several'});
    expect(chooseCross([cross(100), cross(400)], null)).toEqual({kind: 'none', reason: 'several'});
  });
  it('uses none when the panel has no cross', () => {
    expect(chooseCross([], null)).toEqual({kind: 'none', reason: 'none'});
  });
});

describe('the lasso box and the sentences', () => {
  it('reads a lasso box and rejects a broken one', () => {
    expect(lassoBox({left: 1, top: 2, right: 3, bottom: 4})).toEqual({left: 1, top: 2, right: 3, bottom: 4});
    expect(lassoBox({left: 5, top: 2, right: 3, bottom: 4})).toBeNull();
    expect(lassoBox({left: 'a'})).toBeNull();
  });
});

describe('line widths', () => {
  it('follows the standard', () => {
    expect(LINE_WIDTHS.map(w => [w.size, w.units])).toEqual([
      [0.05, 100], [0.075, 144], [0.1, 192], [0.2, 288], [0.3, 384], [0.4, 480], [0.5, 576],
      [0.6, 672], [0.7, 864], [0.8, 960], [0.9, 1056], [1.0, 1152], [1.5, 1728], [2.0, 2304],
    ]);
    expect(LINE_WIDTHS.map(w => w.pixels)).toEqual([
      'about 1 px', 'about 1.5 px', '2 px', '3 px', '4 px', '5 px', '6 px', '7 px', '9 px', '10 px', '11 px', '12 px', '18 px', '24 px',
    ]);
  });
  it('never goes under what the SDK accepts, and starts at 0.1', () => {
    expect(Math.min(...LINE_WIDTHS.map(w => w.units))).toBe(PEN_WIDTH_MIN);
    expect(DEFAULT_WIDTH.size).toBe(0.1);
    expect(DEFAULT_WIDTH).toBe(LINE_WIDTHS.find(w => w.size === 0.1));
  });
});

describe('screen text', () => {
  it('keeps every row description to one line', () => {
    const texts = [
      ...Object.values(GUIDE_ROW_DESCRIPTIONS),
      ...GUIDE_CHOICES.map(g => g.description),
    ];
    expect(texts.length).toBe(18);
    for (const text of texts) {
      expect(text.length).toBeLessThanOrEqual(ROW_DESCRIPTION_MAX);
    }
  });
  it('draws a progress bar of 20 squares', () => {
    expect(progressBar(0)).toBe('□'.repeat(20));
    expect(progressBar(0.5)).toBe('■'.repeat(10) + '□'.repeat(10));
  });
});

describe('lasso centre', () => {
  it('is the middle of the box', () => {
    expect(lassoCentre({left: 100, top: 200, right: 300, bottom: 600})).toEqual({x: 200, y: 400});
    expect(lassoCentre(null)).toBeNull();
    expect(lassoCentre({left: 'a'})).toBeNull();
  });
});

describe('keeping the tablet awake', () => {
  it('holds 300 s when the length is unknown, and logs with CGTIME', () => {
    expect(holdMs(null)).toBe(300_000);
    expect(holdPattern(300_000)).toEqual([300_000, 1]);
    expect(awakeAskedLine(300_000)).toBe('CGTIME awake: asked for 300 s');
  });
  it('clamps and asks again under 30 s', () => {
    expect(holdMs(1)).toBe(60_000);
    expect(holdMs(100000)).toBe(600_000);
    expect(asksAgain(1000 + 29_000, 1000)).toBe(true);
    expect(asksAgain(1000 + 31_000, 1000)).toBe(false);
  });
});

describe('several guides at once', () => {
  it('ticks and unticks guides, and keeps them in the order of the Guide page', () => {
    expect(toggleGuide(['thirds'], 'grid')).toEqual(['thirds', 'grid']);
    expect(toggleGuide(['grid'], 'thirds')).toEqual(['thirds', 'grid']);
    expect(toggleGuide(['thirds', 'grid'], 'thirds')).toEqual(['grid']);
    expect(toggleGuide(['thirds'], 'thirds')).toEqual([]);
  });
});

describe('the lines of the picked panels', () => {
  const rect = {left: 100, top: 200, right: 1000, bottom: 1400};
  const one = (settings: GuideSettings) => panelsGuideLines([{bounds: rect, region: null, spiral: SPIRAL_DEFAULT, settings}]);
  const length = (l: {points: {x: number; y: number}[]}) => Math.hypot(l.points[1].x - l.points[0].x, l.points[1].y - l.points[0].y);

  it('puts a line that two ticked guides share down once', () => {
    const lines = one({guides: ['thirds', 'centre', 'grid'], options: {grid: {across: 4, down: 4}}, show: 'lines'});
    // Thirds 4, centre 4, grid 6 of which the two middle lines are the centre's.
    expect(lines).toHaveLength(12);
  });
  it('with Show on Points draws a plus of 40 px at each crossing and none of the lines', () => {
    const lines = one({guides: ['thirds'], options: {}, show: 'points'});
    const points = guidePoints('thirds', rect);
    expect(lines).toHaveLength(points.length * 2);
    for (const l of lines) {
      expect(l.part).toBe('thirds');
      expect(l.points).toHaveLength(2);
      expect(length(l)).toBeCloseTo(PLUS_PX, 0);
    }
    for (const p of points) {
      const through = lines.filter(l => Math.abs((l.points[0].x + l.points[1].x) / 2 - p.x) <= 1 && Math.abs((l.points[0].y + l.points[1].y) / 2 - p.y) <= 1);
      expect(through).toHaveLength(2);
    }
  });
  it('with Show on Points keeps the other ticked guides as lines', () => {
    const lines = one({guides: ['grid', 'spiral', 'centre', 'armature', 'squares'], options: {grid: {across: 3, down: 3}}, show: 'points'});
    const grid = lines.filter(l => l.part === 'grid');
    expect(grid).toHaveLength(4 * 2);
    expect(grid.every(l => length(l) <= PLUS_PX + 1)).toBe(true);
    expect(lines.filter(l => l.part === 'spiral')).toHaveLength(1);
    expect(lines.filter(l => l.part === 'centre')).toHaveLength(4);
    expect(lines.filter(l => l.part === 'squares').length).toBeGreaterThan(0);
    expect(lines.some(l => l.part === 'armature')).toBe(true);
  });
  it('keeps a plus inside the panel when its point is near the edge', () => {
    const small = {left: 0, top: 0, right: 30, bottom: 30};
    const lines = panelsGuideLines([{bounds: small, region: null, spiral: SPIRAL_DEFAULT, settings: {guides: ['thirds'], options: {}, show: 'points'}}]);
    for (const p of lines.flatMap(l => l.points)) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(30);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(30);
    }
  });
  it('uses each option: the flip of the triangles and the ends of the squares', () => {
    const tri = (flip: 'oneWay' | 'both') => one({guides: ['triangles'], options: {triangles: flip}, show: 'lines'}).length;
    expect([tri('oneWay'), tri('both')]).toEqual([3, 6]);
    const sq = (ends: 'both' | 'start' | 'end') => one({guides: ['squares'], options: {squares: ends}, show: 'lines'});
    expect(sq('both')).toHaveLength(9);
    expect(sq('start')).toHaveLength(5);
    expect(sq('end')).toHaveLength(5);
    // Portrait, 900 wide: the top square's lines lie in its top 900 px, the bottom square's in its bottom 900 px. The centre
    // line down the middle (x 550) still runs the whole height.
    const centre = (l: {points: {x: number}[]}) => l.points.every(p => p.x === 550);
    const ys = (ls: {points: {x: number; y: number}[]}[]) => ls.filter(l => !centre(l)).flatMap(l => l.points.map(p => p.y));
    expect(Math.max(...ys(sq('start')))).toBeLessThanOrEqual(rect.top + 900);
    expect(Math.min(...ys(sq('end')))).toBeGreaterThanOrEqual(rect.bottom - 900);
    for (const ends of ['start', 'end'] as const) {
      expect(sq(ends).filter(centre).map(l => l.points.map(p => p.y).sort((a, b) => a - b))).toEqual([[rect.top, rect.bottom]]);
    }
  });
  it('gives the same lines as the guide alone when one guide is ticked', () => {
    expect(one({guides: ['golden'], options: {}, show: 'lines'})).toEqual(guideLines('golden', rect).map(l => ({part: l.part, points: l.points.map(p => ({x: Math.round(p.x), y: Math.round(p.y)}))})));
  });
  it('gives no lines with nothing ticked', () => {
    expect(one({guides: [], options: {}, show: 'lines'})).toEqual([]);
  });
});

describe('the corner of the spiral in a panel', () => {
  const bounds = {left: 0, top: 0, right: 900, bottom: 1200};
  const cross = (x: number, y: number) => ({centre: {x, y}, refs: [1, 2] as [number, number]});
  const spiral = {corner: 'bottomLeft' as const, direction: 'long' as const};
  it('follows the one cross while the spiral is ticked and the corner was not chosen by hand', () => {
    const near = panelCorner({bounds, region: null}, ['thirds', 'spiral'], spiral, false, [cross(150, 150)], null);
    expect(near.cross).toBe(true);
    expect(near.corner).toBe(cornerNearest(bounds, 'long', {x: 150, y: 150}));
    const far = panelCorner({bounds, region: null}, ['spiral'], spiral, false, [cross(750, 1050)], null);
    expect(far.corner).toBe(cornerNearest(bounds, 'long', {x: 750, y: 1050}));
    expect(far.corner).not.toBe(near.corner);
  });
  it('keeps the Corner row when the spiral is not ticked, the corner was chosen by hand, or there are several crosses', () => {
    expect(panelCorner({bounds, region: null}, ['thirds'], spiral, false, [cross(150, 150)], null)).toMatchObject({corner: 'bottomLeft', cross: false, several: false});
    expect(panelCorner({bounds, region: null}, ['spiral'], spiral, true, [cross(150, 150)], null)).toMatchObject({corner: 'bottomLeft', cross: false, several: false});
    expect(panelCorner({bounds, region: null}, ['spiral'], spiral, false, [cross(150, 150), cross(600, 900)], null)).toMatchObject({corner: 'bottomLeft', cross: false, several: true});
  });
});

describe('pluses and the cross search', () => {
  const page = {width: 1920, height: 2560};
  const layers = new Set([0, 1, 2]);
  const ranks = new Map([[0, 2], [1, 1], [2, 0]]);
  /** A plus the plugin drew around (500, 600), as the page gives its two lines, on a layer and with a tag or none. */
  const plus = (layerNum: number, userData: string | undefined): ReadElement[] => {
    const lines = panelsGuideLines([
      {bounds: {left: 400, top: 500, right: 600, bottom: 700}, region: null, spiral: SPIRAL_DEFAULT, settings: {guides: ['grid'], options: {grid: {across: 2, down: 2}}, show: 'points'}},
    ]);
    expect(lines).toHaveLength(2);
    const read = (ref: number, points: {x: number; y: number}[], layer: number, data: string | undefined): ReadElement => ({
      ref,
      el: {layerNum: layer, userData: data, geometry: {points, penColor: 0}},
      points,
      white: false,
      order: ref,
      straight: true,
    });
    // The panel around the plus: four lines the user drew on Main Layer.
    const corners = [{x: 300, y: 400}, {x: 700, y: 400}, {x: 700, y: 800}, {x: 300, y: 800}];
    const panel = corners.map((c, i) => read(10 + i, [c, corners[(i + 1) % 4]], 0, undefined));
    return [...panel, ...lines.map((l, i) => read(i, l.points, layerNum, userData))];
  };
  const crosses = (els: ReadElement[], guidesLayerId: number | null) => wallsAndCrosses(null, page, els, layers, guidesLayerId, ranks, layers).crosses;

  it("is taken for the user's cross only when it carries no tag", () => {
    expect(crosses(plus(0, undefined), 2)).toHaveLength(1);
  });
  it("carries the plugin's tag, so it is never taken for the user's cross, on the guides layer or on any other layer", () => {
    const tag = writeTag('k3x9a2', 'grid');
    expect(readTag(tag)).toMatchObject({mark: 'cg1', id: 'k3x9a2', part: 'grid'});
    for (const layer of [0, 1, 2]) {
      expect(crosses(plus(layer, tag), 2)).toEqual([]);
      expect(crosses(plus(layer, tag), null)).toEqual([]);
    }
  });
});

// ---- The spiral's rows, its true shape and the spiral on the cross (TASK-0014) ----------------------------------------

describe('the rows of the spiral', () => {
  it('names the sizes and starts on Squares on, Fill panel, Nearest corner and Full', () => {
    expect(SIZE_CHOICES.map(c => [c.label, c.value])).toEqual([
      ['Full', 1],
      ['Three quarters', 0.75],
      ['Half', 0.5],
    ]);
    expect(SPIRAL_RULES_DEFAULT).toEqual({cross: 'nearest', size: 1, look: {squares: true, shape: 'fill'}, directionByHand: false});
  });
});

describe('the spiral on the cross in a panel', () => {
  /** A panel like the user's, about 1658 by 555 px. */
  const bounds = {left: 168, top: 1299, right: 1826, bottom: 1854};
  const cross = (x: number, y: number) => ({centre: {x, y}, refs: [1, 2] as [number, number]});
  const rows = {corner: 'bottomLeft' as const, direction: 'long' as const};
  const onCross = (extra: Partial<SpiralRules> = {}): SpiralRules => ({...SPIRAL_RULES_DEFAULT, cross: 'onCross', ...extra});
  const dist = (a: {x: number; y: number}, b: {x: number; y: number}) => Math.hypot(a.x - b.x, a.y - b.y);
  const area = (r: {left: number; top: number; right: number; bottom: number}) => (r.right - r.left) * (r.bottom - r.top);
  const spiralOnly = (spiral: Parameters<typeof panelsGuideLines>[0][number]['spiral'], options: GuideSettings['options'] = {}) =>
    panelsGuideLines([{bounds, region: null, spiral, settings: {guides: ['spiral'], options, show: 'lines'}}]);
  // Near the top left corner, where the usual way (bottom left, long side) gives a small spiral.
  const at = {x: 230, y: 1330};

  it("puts the eye on the cross, within 1 px, at each size, and the draw's curve winds in to it", () => {
    const frames: number[] = [];
    for (const size of [1, 0.75, 0.5]) {
      for (const point of [at, {x: 900, y: 1500}, {x: 1700, y: 1800}]) {
        const pc = panelCorner({bounds, region: null}, ['spiral'], rows, false, [cross(point.x, point.y)], null, onCross({size}));
        expect(pc).toMatchObject({cross: true, several: false, hasCross: true});
        expect(pc.spiral).toMatchObject({eye: point, size});
        expect(dist(spiralEye(bounds, pc.spiral), point)).toBeLessThan(1);
        const f = spiralFrame(bounds, pc.spiral);
        const lines = spiralOnly(pc.spiral);
        const curve = lines.find(l => l.part === 'spiral')!.points;
        const lastSquare = Math.min(f.right - f.left, f.bottom - f.top) / PHI ** (SPIRAL_SQUARES - 1);
        expect(dist(curve[curve.length - 1], point)).toBeLessThan(lastSquare + 1);
        if (point === at) {
          frames.push(f.right - f.left);
        }
      }
    }
    expect(frames[1] / frames[0]).toBeCloseTo(0.75, 9);
    expect(frames[2] / frames[0]).toBeCloseTo(0.5, 9);
  });
  it('takes the corner and direction of the largest spiral when neither was set by hand', () => {
    const pc = panelCorner({bounds, region: null}, ['spiral'], rows, false, [cross(at.x, at.y)], null, onCross());
    expect({corner: pc.corner, direction: pc.direction}).toEqual(largestOnCross(bounds, at, rows));
    expect({corner: pc.spiral.corner, direction: pc.spiral.direction}).toEqual({corner: pc.corner, direction: pc.direction});
    const chosen = area(spiralFrame(bounds, pc.spiral));
    for (const corner of CORNERS) {
      for (const direction of SPIRAL_DIRECTIONS) {
        expect(chosen).toBeGreaterThanOrEqual(area(spiralFrame(bounds, {corner, direction, eye: at})) - 1e-6);
      }
    }
    expect(chosen).toBeGreaterThan(area(spiralFrame(bounds, {...rows, eye: at})));
  });
  it('keeps both rows when the corner or the direction was set by hand', () => {
    const byCorner = panelCorner({bounds, region: null}, ['spiral'], rows, true, [cross(at.x, at.y)], null, onCross());
    const byDirection = panelCorner({bounds, region: null}, ['spiral'], rows, false, [cross(at.x, at.y)], null, onCross({directionByHand: true}));
    for (const pc of [byCorner, byDirection]) {
      expect(pc).toMatchObject({...rows, cross: true, hasCross: true});
      expect(pc.spiral).toEqual({...rows, eye: at, size: 1});
      expect(dist(spiralEye(bounds, pc.spiral), at)).toBeLessThan(1);
    }
  });
  it('a panel with no cross draws as with Nearest corner, with the Shape chosen', () => {
    for (const shape of ['fill', 'true'] as const) {
      const look = {squares: true, shape};
      const pc = panelCorner({bounds, region: null}, ['spiral'], rows, false, [], null, onCross({look}));
      expect(pc).toEqual({...rows, spiral: rows, cross: false, several: false, hasCross: false});
      const lines = spiralOnly(pc.spiral, {spiral: look});
      expect(lines).toEqual(spiralOnly(rows, {spiral: look}));
      const pts = lines.flatMap(l => l.points);
      const f = spiralFrame(bounds, rows, look);
      expect(Math.abs(Math.min(...pts.map(p => p.x)) - f.left)).toBeLessThanOrEqual(1);
      expect(Math.abs(Math.max(...pts.map(p => p.x)) - f.right)).toBeLessThanOrEqual(1);
    }
  });
  it('Nearest corner stays the default: the cross sets the corner, as before, and the spiral fills the panel', () => {
    const pc = panelCorner({bounds, region: null}, ['spiral'], rows, false, [cross(at.x, at.y)], null);
    expect(pc.corner).toBe(cornerNearest(bounds, 'long', at));
    expect(pc.spiral).toEqual({corner: pc.corner, direction: 'long'});
    expect(spiralFrame(bounds, pc.spiral)).toEqual(bounds);
  });
  it('Squares off leaves out the 8 lines that cut the squares off, and the curve is one line in every setting', () => {
    // The largest way for the cross, as On the cross takes it: with the usual way, the spiral at that cross is so small
    // that its last square line rounds to one pixel.
    const way = largestOnCross(bounds, at, rows);
    const settings: Parameters<typeof spiralOnly>[0][] = [rows, {...way, eye: at, size: 1}, {...way, eye: at, size: 0.5}];
    for (const spiral of settings) {
      for (const shape of ['fill', 'true'] as const) {
        const on = spiralOnly(spiral, {spiral: {squares: true, shape}});
        const off = spiralOnly(spiral, {spiral: {squares: false, shape}});
        // The 8 lines, and the sides of the golden rectangle that are not on the panel's edge.
        expect(on.filter((l: GuideLine) => l.part === 'boxes').length).toBeGreaterThanOrEqual(SPIRAL_SQUARES);
        expect(off).toHaveLength(1);
        expect(off[0].part).toBe('spiral');
        expect(on.filter((l: GuideLine) => l.part === 'spiral')).toHaveLength(1);
      }
    }
  });
});

// ---- The rows under each guide on the guide page (TASK-0020) ---------------------------------------------------------

describe('the rows under each guide on the guide page', () => {
  const shown = {corner: 'topRight' as const, direction: 'short' as const};

  it('shows each row its value: Corner and Direction as the spiral uses them, Fit as the panel draws it, Show per guide', () => {
    const s = defaultPanelSettings();
    s.show.grid = 'points';
    const value = (guide: GuideId, key: Parameters<typeof guideRowValue>[2], hasCross = false) => guideRowValue(s, guide, key, shown, hasCross);
    expect(value('spiral', 'draw')).toBe('both');
    expect(value('spiral', 'corner')).toBe('topRight');
    expect(value('spiral', 'direction')).toBe('short');
    expect(value('spiral', 'fit')).toBe('fill');
    expect(value('spiral', 'size')).toBe(1);
    expect(value('triangles', 'flip')).toBe(s.flip);
    expect([value('grid', 'across'), value('grid', 'down')]).toEqual([4, 4]);
    expect(value('squares', 'ends')).toBe('both');
    expect(value('grid', 'show')).toBe('points');
    expect(value('thirds', 'show')).toBe('lines');
    s.spiral.fit = 'onCross';
    expect(value('spiral', 'fit')).toBe('true');
    expect(value('spiral', 'fit', true)).toBe('onCross');
  });

  it('a change of Corner marks it as set by hand and keeps the Direction shown, without marking it', () => {
    const s = defaultPanelSettings();
    const next = setGuideRow(s, 'spiral', 'corner', 'bottomRight', shown);
    expect(next.spiral).toMatchObject({corner: 'bottomRight', direction: 'short', cornerByHand: true, directionByHand: false});
    expect(s.spiral).toMatchObject({corner: defaultPanelSettings().spiral.corner, cornerByHand: false});
  });

  it('a change of Direction marks it as set by hand and keeps the Corner shown, without marking it', () => {
    const next = setGuideRow(defaultPanelSettings(), 'spiral', 'direction', 'long', shown);
    expect(next.spiral).toMatchObject({corner: 'topRight', direction: 'long', cornerByHand: false, directionByHand: true});
  });

  it('sets Draw, Fit, Size, Flip and Ends, and changes nothing for a value the row does not offer', () => {
    const s = defaultPanelSettings();
    expect(setGuideRow(s, 'spiral', 'draw', 'squares', shown).spiral.draw).toBe('squares');
    expect(setGuideRow(s, 'spiral', 'fit', 'onCross', shown).spiral.fit).toBe('onCross');
    expect(setGuideRow(s, 'spiral', 'size', 0.5, shown).spiral.size).toBe(0.5);
    expect(setGuideRow(s, 'triangles', 'flip', 'both', shown).flip).toBe('both');
    expect(setGuideRow(s, 'squares', 'ends', 'end', shown).ends).toBe('end');
    for (const key of ['draw', 'corner', 'direction', 'fit', 'size', 'flip', 'ends', 'show'] as const) {
      expect(setGuideRow(s, 'thirds', key, 'nonsense', shown)).toEqual(s);
    }
    // Draw, Fit and Size are no hand-set marks.
    expect(setGuideRow(s, 'spiral', 'fit', 'true', shown).spiral).toMatchObject({cornerByHand: false, directionByHand: false});
  });

  it('keeps Across and Down from 2 to 12, and − is off at 2 and + at 12', () => {
    const s = defaultPanelSettings();
    expect(setGuideRow(s, 'grid', 'across', 13, shown).grid).toEqual({across: 12, down: 4});
    expect(setGuideRow(s, 'grid', 'down', 1, shown).grid).toEqual({across: 4, down: 2});
    expect(stepperLimits(2)).toEqual({less: false, more: true});
    expect(stepperLimits(7)).toEqual({less: true, more: true});
    expect(stepperLimits(12)).toEqual({less: true, more: false});
  });

  it("sets Show for the guide the row sits under, and no other guide's", () => {
    const next = setGuideRow(defaultPanelSettings(), 'triangles', 'show', 'points', shown);
    expect(next.show).toEqual({thirds: 'lines', golden: 'lines', grid: 'lines', triangles: 'points'});
  });

  it('says what the cross in the panel does to the spiral', () => {
    const bounds = {left: 168, top: 1299, right: 1826, bottom: 1854};
    const cross = (x: number, y: number) => ({centre: {x, y}, refs: [1, 2] as [number, number]});
    const rows = {corner: 'bottomLeft' as const, direction: 'long' as const};
    const pc = (crosses: ReturnType<typeof cross>[], rules = SPIRAL_RULES_DEFAULT, byHand = false) => panelCorner({bounds, region: null}, ['spiral'], rows, byHand, crosses, null, rules);
    expect(crossSentence(pc([cross(300, 1400)]))).toBe(CROSS_USED_MESSAGE);
    expect(crossSentence(pc([cross(300, 1400)], {...SPIRAL_RULES_DEFAULT, cross: 'onCross'}))).toBe(CROSS_EYE_MESSAGE);
    expect(crossSentence(pc([cross(300, 1400), cross(1500, 1700)]))).toBe(CROSS_SEVERAL_MESSAGE);
    expect(crossSentence(pc([]))).toBeNull();
    // A Corner set by hand: the cross no longer sets it, so nothing is said.
    expect(crossSentence(pc([cross(300, 1400)], SPIRAL_RULES_DEFAULT, true))).toBeNull();
    expect(withSpiral(defaultPanelSettings(), {corner: 'topLeft'}).spiral.cornerByHand).toBe(true);
  });
});

describe('how long the progress bar expects a line to take (FEAT-0020)', () => {
  it('has the times of pen strokes', () => {
    expect([MAKE_SECONDS_PER_LINE, INSERT_SECONDS_PER_LINE]).toEqual([0.03, 0.045]);
  });
});

describe('the warning of the composition screen (TASK-0156)', () => {
  const PANEL = {left: 0, top: 0, right: 900, bottom: 900};
  const OTHER = {left: 1000, top: 0, right: 1900, bottom: 900};
  const target = (rect: typeof PANEL) => ({rect, region: null});
  const line = (numInPage: number, x: number, userData?: string): LayerElement => ({
    numInPage,
    layerNum: 1,
    userData,
    geometry: {points: [{x, y: 100}, {x: x + 100, y: 800}]},
  });
  const tag = writeTag('k3x9a2', 'thirds');
  /** Guides in both panels, and a line of the user's among those of the panel at `x`. */
  const listed = (x: number) => [line(1, 100, tag), line(2, 600, tag), line(3, 1100, tag), line(4, 1600, tag), line(5, x)];
  const state = (more: Partial<BandState>): BandState => ({
    listed: listed(300),
    layerId: 1,
    page: {width: 1920, height: 2560},
    cleared: [],
    replaced: [target(PANEL)],
    oldGuides: 'replace',
    outside: 0,
    ...more,
  });

  it.each<[string, Partial<BandState>, string]>([
    ['a replaced panel loses undo', {}, UNDO_WARNING],
    ['a cleared panel loses undo', {replaced: [], cleared: [target(PANEL)]}, REMOVED_UNDO_WARNING],
    ['a cleared panel loses undo, whatever "Old guides" says', {replaced: [], cleared: [target(PANEL)], oldGuides: 'keep'}, REMOVED_UNDO_WARNING],
    ['a cleared and a replaced panel, undo lost in the cleared one', {replaced: [target(OTHER)], cleared: [target(PANEL)]}, REMOVED_UNDO_WARNING],
    ['a cleared and a replaced panel, undo lost in the replaced one: the cleared guides go too', {replaced: [target(PANEL)], cleared: [target(OTHER)]}, REMOVED_UNDO_WARNING],
    ['the same with Keep, which leaves the replaced one alone', {replaced: [target(PANEL)], cleared: [target(OTHER)], oldGuides: 'keep'}, ''],
    ['Keep', {oldGuides: 'keep'}, ''],
    ['nothing among the old guides', {replaced: [target(OTHER)]}, ''],
    ['no old guide in the panel', {listed: [line(5, 300)]}, ''],
    ['a layer not made yet', {layerId: null}, ''],
    ['the elements not known', {listed: null}, ''],
    ['a panel outside', {listed: null, outside: 1}, outsideMessage(1)],
    ['both, the one that cannot be taken back first', {outside: 2}, UNDO_WARNING + ' ' + outsideMessage(2)],
  ])('%s', (_case, more, words) => {
    expect(bandWarning(state(more))).toBe(words);
  });

  it('says nothing about undo when more strokes lie beside the old guides than are read', () => {
    const stroke = (numInPage: number): LayerElement => ({numInPage, layerNum: 1, type: 0, stroke: {points: {size: () => 0}}} as LayerElement);
    const beside = (count: number) => [...listed(300), ...Array.from({length: count}, (_, i) => stroke(100 + i))];
    expect(bandWarning(state({listed: beside(MAX_STROKES_BESIDE)}))).toBe(UNDO_WARNING);
    expect(bandWarning(state({listed: beside(MAX_STROKES_BESIDE + 1)}))).toBe('');
  });
});
