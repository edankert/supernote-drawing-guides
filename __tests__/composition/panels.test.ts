import {
  findCrosses,
  findPanel,
  wallsAndCrosses,
  type ReadElement,
  panelChoices,
  resolvePicks,
  sourcesAfterRemember,
  sourcesSummary,
  stackRanks,
  startingSources,
  tagMarkOf,
  togglePick,
  toggleChoice,
  wallKind,
  wallsFromEntries,
  WHITE_PEN,
  type PanelChoice,
  type PanelElement,
  type PanelSources,
  type WallEntry,
} from '../../src/panels';
import {CELL, applyPageStrokes, type CellGrid, type PageStroke} from '../../src/pixels';
import type {Point} from '../../src/geometry';

const grid = (cols: number, rows: number): CellGrid => ({cols, rows, cell: CELL, cells: new Uint8Array(cols * rows)});
const paint = (g: CellGrid, c0: number, r0: number, c1: number, r1: number) => {
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      g.cells[r * g.cols + c] = 1;
    }
  }
};
/** A 100 x 100 cell page (400 x 400 px) with a box of ink whose border runs from cell (10, 10) to (39, 39). */
function inkBox(): CellGrid {
  const g = grid(100, 100);
  paint(g, 10, 10, 39, 10);
  paint(g, 10, 39, 39, 39);
  paint(g, 10, 10, 10, 39);
  paint(g, 39, 10, 39, 39);
  return g;
}
const PAGE = {width: 400, height: 400};
const dark = (a: Point, b: Point, o = 0, layer = 0): PageStroke => ({points: [a, b], white: false, order: o, straight: true, layer});
const white = (a: Point, b: Point, o = 0, layer = 0): PageStroke => ({points: [a, b], white: true, order: o, straight: true, layer});
const at = (x: number, y: number): Point => ({x, y});
/** The cell value of the grid at a page point (x across, y down). */
const cellAt = (g: CellGrid, x: number, y: number) => g.cells[Math.floor(y / CELL) * g.cols + Math.floor(x / CELL)];

const L = (layerId: number, name: string) => ({layerId, name});
const TEMPLATE = {kind: 'template'} as const;
const layer = (name: string, layerId: number): PanelChoice => ({kind: 'layer', name, layerId});

describe('the Panel layers list', () => {
  it('lists the layers top first, then the background, and leaves out the guides layer and a layer named Guides', () => {
    const choices = panelChoices([L(3, 'Panels'), L(1, 'Sketch'), L(2, 'Guides'), L(0, 'Main Layer'), L(-1, 'Background')], {layerIds: [2], names: ['Guides']});
    expect(choices).toEqual([layer('Panels', 3), layer('Sketch', 1), layer('Main Layer', 0), TEMPLATE]);
  });
  it('leaves out a layer whose name is Guides even when another id is the guides layer', () => {
    const choices = panelChoices([L(0, 'Main Layer'), L(5, 'Guides')], {layerIds: [], names: ['Guides']});
    expect(choices).toEqual([layer('Main Layer', 0), TEMPLATE]);
  });
  it('toggles one choice and keeps the ticked layers in list order', () => {
    const choices = panelChoices([L(3, 'Panels'), L(1, 'Sketch'), L(0, 'Main Layer')], {layerIds: [], names: []});
    const start = {template: true, layers: [{name: 'Main Layer', layerId: 0}]};
    const on = toggleChoice(start, layer('Panels', 3), choices);
    expect(on.layers.map(l => l.name)).toEqual(['Panels', 'Main Layer']);
    expect(toggleChoice(on, layer('Main Layer', 0), choices).layers.map(l => l.name)).toEqual(['Panels']);
    expect(toggleChoice(start, TEMPLATE, choices).template).toBe(false);
  });
});

describe('the starting ticks', () => {
  it('are Background Layer, Main Layer and Panels when the page has them', () => {
    const choices = panelChoices([L(3, 'Panels'), L(1, 'Sketch'), L(0, 'Main Layer')], {layerIds: [], names: []});
    expect(startingSources(choices)).toEqual({template: true, layers: [{name: 'Panels', layerId: 3}, {name: 'Main Layer', layerId: 0}]});
  });
  it('use the layer with id 0 as Main Layer when no layer has that name', () => {
    const choices = panelChoices([L(0, 'Ink')], {layerIds: [], names: []});
    expect(startingSources(choices)).toEqual({template: true, layers: [{name: 'Ink', layerId: 0}]});
  });
  it('are the Background Layer alone on a page with neither', () => {
    const choices = panelChoices([L(1, 'Sketch')], {layerIds: [], names: []});
    expect(startingSources(choices)).toEqual({template: true, layers: []});
  });
});

describe('the remembered ticks', () => {
  const choices = panelChoices([L(1, 'Sketch'), L(0, 'Main Layer')], {layerIds: [], names: []});
  const starting: PanelSources = {template: true, layers: [{name: 'Main Layer', layerId: 0}]};
  it('starts from the page when nothing was remembered', () => {
    expect(sourcesAfterRemember(choices, null, starting)).toEqual(starting);
  });
  it('keeps the template tick and the layer names this page has, with this page ids', () => {
    const remembered: PanelSources = {template: false, layers: [{name: 'Sketch', layerId: 9}]};
    expect(sourcesAfterRemember(choices, remembered, starting)).toEqual({template: false, layers: [{name: 'Sketch', layerId: 1}]});
  });
  it('uses the starting ticks when the remembered layers are gone and nothing else was ticked', () => {
    const remembered: PanelSources = {template: false, layers: [{name: 'Gone', layerId: 7}]};
    expect(sourcesAfterRemember(choices, remembered, starting)).toEqual(starting);
  });
  it('keeps nothing ticked when nothing was ticked before', () => {
    expect(sourcesAfterRemember(choices, {template: false, layers: []}, starting)).toEqual({template: false, layers: []});
  });
});

describe('the one-line summary', () => {
  it('says None, the template, and the names', () => {
    expect(sourcesSummary({template: false, layers: []})).toBe('None');
    expect(sourcesSummary({template: true, layers: []})).toBe('Background Layer');
    expect(sourcesSummary({template: true, layers: [{name: 'Main Layer', layerId: 0}]})).toBe('Background Layer, Main Layer');
  });
  it('shows the first name and a count when the full text is long', () => {
    const many = {template: true, layers: [{name: 'Panels', layerId: 3}, {name: 'Sketch', layerId: 1}, {name: 'Main Layer', layerId: 0}]};
    expect(sourcesSummary(many)).toBe('Background Layer + 3 layers');
    expect(sourcesSummary({template: false, layers: [{name: 'A', layerId: 1}, {name: 'B', layerId: 2}, {name: 'Lots of ink here', layerId: 3}, {name: 'Another long name', layerId: 4}]})).toBe('A + 3 layers');
  });
});

describe('which element is a wall', () => {
  const ticked = new Set([5]);
  const straight = (userData?: string, layerNum = 5): PanelElement => ({layerNum, userData, geometry: {points: [at(0, 0), at(10, 0)], penColor: 0}});
  const freehand = (penColor: number, layerNum = 5): PanelElement => ({layerNum, geometry: null, stroke: {penColor}});

  it('a dark straight line on a ticked layer is a wall', () => {
    expect(wallKind(straight(), ticked, null)).toBe('line');
  });
  it('a line on a layer that is not ticked is not read', () => {
    expect(wallKind(straight(undefined, 6), ticked, null)).toBe('skip');
  });
  it('a line on the guides layer is not read', () => {
    expect(wallKind(straight(), ticked, 5)).toBe('skip');
  });
  it('a line tagged as a panel border (cp and digits) is a wall on a ticked layer', () => {
    expect(wallKind(straight('cp1|k3x9a2|p1'), ticked, null)).toBe('line');
  });
  it('a line tagged as a guide by any plugin is never a wall', () => {
    for (const tag of ['cg1|k3x9a2|spiral', 'fg1|k3x9a2|x', 'tf1|k3x9a2|x', 'pg1|k3x9a2|x', 'tone-fill']) {
      expect({tag, kind: wallKind(straight(tag), ticked, null)}).toEqual({tag, kind: 'skip'});
    }
  });
  it('a dark freehand stroke is never a wall', () => {
    expect(wallKind(freehand(0), ticked, null)).toBe('skip');
  });
  it('a white freehand stroke on a ticked layer clears walls', () => {
    expect(wallKind(freehand(WHITE_PEN), ticked, null)).toBe('white-stroke');
  });
  describe('a dark straight line under 4 px is no wall (TASK-0032)', () => {
    /** A straight line with a width in pen units: 96 to a page pixel, so 384 is 4 px. */
    const wide = (thickness: number | undefined, userData?: string, penColor = 0): PanelElement => ({...straight(userData), thickness, geometry: {points: [at(0, 0), at(10, 0)], penColor}});
    it('383 units is skipped and 384 is a wall, with and without the tag of a panel border', () => {
      for (const tag of [undefined, 'cp1|k3x9a2|p1']) {
        expect([tag, wallKind(wide(383, tag), ticked, null), wallKind(wide(384, tag), ticked, null)]).toEqual([tag, 'skip', 'line']);
      }
    });
    it('a line whose element gives no width is a wall', () => {
      expect(wallKind(wide(undefined), ticked, null)).toBe('line');
      expect(wallKind(wide(0), ticked, null)).toBe('line');
    });
    it('a thin white line still clears a wall', () => {
      expect(wallKind(wide(100, undefined, WHITE_PEN), ticked, null)).toBe('line');
      const el = (ref: number, thickness: number, penColor: number): ReadElement => {
        const points = [at(40, 200), at(360, 200)];
        return {ref, el: {layerNum: 5, thickness, geometry: {points, penColor}}, points, white: penColor === WHITE_PEN, order: ref, straight: true, widthPx: thickness / 96};
      };
      const wallAt = (els: ReadElement[]) => cellAt(wallsAndCrosses(null, PAGE, els, ticked, null, new Map([[5, 0]]), ticked).walls, 200, 200);
      expect(wallAt([el(0, 384, 0)])).toBe(1);
      expect(wallAt([el(0, 384, 0), el(1, 100, WHITE_PEN)])).toBe(0);
    });
  });
  it('reads the tag mark only from the first part', () => {
    expect(tagMarkOf('cp1|k3x9a2|p1')).toBe('cp1');
    expect(tagMarkOf('tone-fill')).toBeNull();
    expect(tagMarkOf(undefined)).toBeNull();
  });
});

describe('crosses', () => {
  const ln = (a: Point, b: Point, ref: number) => ({a, b, ref});
  it('an X inside the panel is one cross at its middle', () => {
    const crosses = findCrosses([ln(at(60, 60), at(140, 140), 0), ln(at(140, 60), at(60, 140), 1)]);
    expect(crosses).toHaveLength(1);
    expect(crosses[0].centre.x).toBeCloseTo(100);
    expect(crosses[0].centre.y).toBeCloseTo(100);
    expect(crosses[0].refs.sort()).toEqual([0, 1]);
  });
  it('two X shapes give two crosses', () => {
    const crosses = findCrosses([
      ln(at(60, 60), at(140, 140), 0),
      ln(at(140, 60), at(60, 140), 1),
      ln(at(200, 60), at(280, 140), 2),
      ln(at(280, 60), at(200, 140), 3),
    ]);
    expect(crosses).toHaveLength(2);
  });
  it('a crossing near the end of a line is not a cross', () => {
    expect(findCrosses([ln(at(0, 0), at(100, 0), 0), ln(at(10, -50), at(10, 50), 1)])).toHaveLength(0);
  });
  it('a line longer than 250 px is not part of a cross', () => {
    expect(findCrosses([ln(at(0, 0), at(300, 0), 0), ln(at(150, -50), at(150, 50), 1)])).toHaveLength(0);
  });
  it('a line shorter than 30 px is not part of a cross', () => {
    expect(findCrosses([ln(at(0, 0), at(20, 0), 0), ln(at(10, -10), at(10, 10), 1)])).toHaveLength(0);
  });
  it('parallel lines do not cross', () => {
    expect(findCrosses([ln(at(0, 0), at(100, 0), 0), ln(at(0, 10), at(100, 10), 1)])).toHaveLength(0);
  });
});

describe('walls built from the entries', () => {
  const page = PAGE;
  it('the two lines of a cross are taken out even on a ticked layer', () => {
    const entries: WallEntry[] = [
      {stroke: dark(at(100, 40), at(100, 300), 0, 0), ref: 0},
      {stroke: dark(at(40, 200), at(300, 200), 1, 0), ref: 1},
    ];
    const walls = wallsFromEntries(null, page, entries, new Set([1]));
    expect(cellAt(walls, 60, 200)).toBe(0);
    expect(cellAt(walls, 100, 120)).toBe(1);
  });
  it('a white line on an upper layer clears a dark line on a lower layer', () => {
    const entries: WallEntry[] = [
      {stroke: dark(at(40, 200), at(300, 200), 0, 0), ref: 0},
      {stroke: white(at(40, 200), at(300, 200), 0, 1), ref: 1},
    ];
    const walls = wallsFromEntries(null, page, entries, new Set());
    expect(walls.cells[Math.floor(200 / CELL) * walls.cols + Math.floor(100 / CELL)]).toBe(0);
  });
  it('a white line on a lower layer does not clear a dark line on an upper layer', () => {
    const entries: WallEntry[] = [
      {stroke: white(at(40, 200), at(300, 200), 0, 0), ref: 0},
      {stroke: dark(at(40, 200), at(300, 200), 0, 1), ref: 1},
    ];
    const walls = wallsFromEntries(null, page, entries, new Set());
    expect(walls.cells[Math.floor(200 / CELL) * walls.cols + Math.floor(100 / CELL)]).toBe(1);
  });
  it('the template ink stays, and lines on the template are walls too', () => {
    const template = inkBox();
    const walls = wallsFromEntries(template, page, [], new Set());
    expect(walls.cells[10 * 100 + 10]).toBe(1);
    expect(walls.cells[25 * 100 + 25]).toBe(0);
  });
});

describe('layer order for walls', () => {
  it('the bottom layer has rank 0 and the top layer the highest rank', () => {
    const ranks = stackRanks([L(3, 'Panels'), L(0, 'Main Layer'), L(-1, 'Background')]);
    expect(ranks.get(0)).toBe(0);
    expect(ranks.get(3)).toBe(1);
  });
});

describe('finding a panel from a tap', () => {
  it('a tap inside a box finds the box and its bounds', () => {
    const f = findPanel(inkBox(), at(100, 100));
    expect(f.kind).toBe('panel');
    if (f.kind === 'panel') {
      expect(f.bounds).toEqual({left: 44, top: 44, right: 156, bottom: 156});
    }
  });
  it('a tap outside the box finds no panel: the outside reaches every edge of the page', () => {
    expect(findPanel(inkBox(), at(10, 10))).toEqual({kind: 'none', reason: 'whole-page'});
  });
  it('a tap on a line inside the box moves to an empty cell beside it, so the panel is still found', () => {
    const walls = applyPageStrokes(inkBox(), [dark(at(60, 100), at(140, 100))]).walls;
    expect(cellAt(walls, 100, 100)).toBe(1);
    const f = findPanel(walls, at(100, 100));
    expect(f.kind).toBe('panel');
    if (f.kind === 'panel') {
      expect(f.bounds).toEqual({left: 44, top: 44, right: 156, bottom: 156});
    }
  });
  it('a tap off the page finds nothing', () => {
    expect(findPanel(inkBox(), at(-5, 100))).toEqual({kind: 'none', reason: 'off-page'});
  });
});

describe('picks', () => {
  it('two picks in one merged panel become one', () => {
    const r = resolvePicks(inkBox(), [at(100, 100), at(60, 60)]);
    expect(r.panels).toHaveLength(1);
    expect(r.dropped).toEqual([]);
  });
  it('a pick in no panel is dropped and named by its index', () => {
    const r = resolvePicks(inkBox(), [at(100, 100), at(10, 10)]);
    expect(r.panels).toHaveLength(1);
    expect(r.dropped).toEqual([1]);
  });
  it('a pick is dropped after its layer is unticked, because its point is in no panel now', () => {
    const ticked = inkBox();
    expect(resolvePicks(ticked, [at(100, 100)]).panels).toHaveLength(1);
    const unticked = grid(100, 100);
    const r = resolvePicks(unticked, [at(100, 100)]);
    expect(r.panels).toHaveLength(0);
    expect(r.dropped).toEqual([0]);
  });
  it('a second tap on a picked panel unpicks it', () => {
    const first = togglePick(inkBox(), [], at(100, 100));
    expect(first.outcome).toBe('added');
    const second = togglePick(inkBox(), first.points, at(120, 120));
    expect(second.outcome).toBe('removed');
    expect(second.points).toEqual([]);
  });
  it('a tap outside every panel adds nothing', () => {
    const t = togglePick(inkBox(), [], at(10, 10));
    expect(t.outcome).toBe('whole-page');
    expect(t.points).toEqual([]);
  });
});

describe('crosses are read from any layer except the guides layer', () => {
  const seg = (ref: number, layerNum: number, a: Point, b: Point): ReadElement => ({
    ref,
    el: {layerNum, geometry: {points: [a, b]}},
    points: [a, b],
    white: false,
    order: ref,
    straight: true,
  });
  const page = {width: 400, height: 400};
  it('two crossing lines under 4 px are still found as a cross, and are no walls (TASK-0032)', () => {
    const thin = (e: ReadElement): ReadElement => ({...e, el: {...e.el, thickness: 200}, widthPx: 200 / 96});
    const els = [thin(seg(0, 0, {x: 100, y: 200}, {x: 300, y: 200})), thin(seg(1, 0, {x: 200, y: 150}, {x: 200, y: 250}))];
    const r = wallsAndCrosses(null, page, els, new Set([0]), 7, new Map(), new Set([0]));
    expect(r.crosses).toEqual([{centre: {x: 200, y: 200}, refs: [0, 1]}]);
    expect(r.walls.cells.some(c => c === 1)).toBe(false);
  });
  it('a cross on a layer that is not ticked is still found, but is no wall', () => {
    const els = [seg(0, 5, {x: 100, y: 200}, {x: 300, y: 200}), seg(1, 5, {x: 200, y: 150}, {x: 200, y: 250})];
    const r = wallsAndCrosses(null, page, els, new Set([0]), 7, new Map(), new Set([0, 5]));
    expect(r.crosses.length).toBe(1);
    expect(cellAt(r.walls, 200, 200)).toBe(0);
  });
  it('lines on the guides layer make no cross', () => {
    const els = [seg(0, 7, {x: 100, y: 200}, {x: 300, y: 200}), seg(1, 7, {x: 200, y: 150}, {x: 200, y: 250})];
    expect(wallsAndCrosses(null, page, els, new Set([7]), 7, new Map(), new Set([7])).crosses).toEqual([]);
  });
});

describe('faults found in review', () => {
  const seg = (ref: number, a: Point, b: Point, isWhite = false, userData?: string): ReadElement => ({
    ref,
    el: {layerNum: 0, userData, geometry: {points: [a, b], penColor: isWhite ? WHITE_PEN : 0}},
    points: [a, b],
    white: isWhite,
    order: ref,
    straight: true,
  });
  const build = (els: ReadElement[]) => wallsAndCrosses(null, PAGE, els, new Set([0]), null, new Map([[0, 0]]), new Set([0]));
  it('a white straight line clears the dark line under it and is not a wall', () => {
    const r = build([seg(0, at(40, 200), at(360, 200)), seg(1, at(40, 200), at(360, 200), true)]);
    expect(cellAt(r.walls, 200, 200)).toBe(0);
  });
  it('white lines and panel borders make no cross', () => {
    const a: [Point, Point] = [at(100, 200), at(300, 200)];
    const b: [Point, Point] = [at(200, 150), at(200, 250)];
    expect(build([seg(0, ...a, true), seg(1, ...b, true)]).crosses).toEqual([]);
    expect(build([seg(0, ...a, false, 'cp1|abc|p1'), seg(1, ...b, false, 'cp1|abc|p2')]).crosses).toEqual([]);
  });
  it('a panel is searched once for each set of walls, so a second look gives the same answer object', () => {
    const walls = inkBox();
    expect(findPanel(walls, at(120, 120))).toBe(findPanel(walls, at(60, 60)));
  });
});
