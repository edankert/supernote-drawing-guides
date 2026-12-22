import {
  CELL,
  TEMPLATE_WALL_MIN_LENGTH_PX,
  TEMPLATE_WALL_MIN_THICKNESS_PX,
  applyPageStrokes,
  cutPolyline,
  cutSegment,
  fillInkIslands,
  floodFill,
  inkMapFromRaw,
  regionRectangles,
  templateWalls,
  unpackInkBits,
  type CellGrid,
  type PageStroke,
} from '../../src/pixels';
import {findPanel} from '../../src/panels';
import {CORNERS, SPIRAL_DIRECTIONS, SPIRAL_SIZES, spiralLines, thirdsLines, type SpiralChoice, type SpiralLook} from '../../src/composition/guides';
import type {Point, Rect} from '../../src/geometry';

const grid = (cols: number, rows: number): CellGrid => ({cols, rows, cell: CELL, cells: new Uint8Array(cols * rows)});

/** Sets the cells from (c0, r0) to (c1, r1), both included, to v. */
function paint(g: CellGrid, c0: number, r0: number, c1: number, r1: number, v = 1): void {
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      g.cells[r * g.cols + c] = v;
    }
  }
}

/** A region of a grid: the cells from (c0, r0) to (c1, r1), both included. */
function regionOf(cols: number, rows: number, c0: number, r0: number, c1: number, r1: number): CellGrid {
  const g = grid(cols, rows);
  paint(g, c0, r0, c1, r1);
  return g;
}

/** A 100 x 100 cell page with a box of ink whose border runs from cell (c0, r0) to (c1, r1). */
function inkBox(c0: number, r0: number, c1: number, r1: number): CellGrid {
  const g = grid(100, 100);
  paint(g, c0, r0, c1, r0);
  paint(g, c0, r1, c1, r1);
  paint(g, c0, r0, c0, r1);
  paint(g, c1, r0, c1, r1);
  return g;
}

const dark = (a: Point, b: Point, order = 0): PageStroke => ({points: [a, b], white: false, order, straight: true});

/** The cell of a page point, read from a grid: 1 when the point's cell is in the region. */
function inCell(g: CellGrid, p: Point): number {
  return g.cells[Math.floor(p.y / CELL) * g.cols + Math.floor(p.x / CELL)];
}

/** A wide or tall frame, in page pixels, whose edges are on cell lines: the same cells as its region. */
const WIDE: Rect = {left: 40, top: 40, right: 340, bottom: 240};
const TALL: Rect = {left: 40, top: 40, right: 240, bottom: 340};
const FRAMES: [string, Rect][] = [
  ['wide', WIDE],
  ['tall', TALL],
];

/** The cells of a rectangle in page pixels that is on cell lines. */
function cellsOfRect(r: Rect): CellGrid {
  return regionOf(100, 100, r.left / CELL, r.top / CELL, r.right / CELL - 1, r.bottom / CELL - 1);
}

describe('the spiral cut to an empty panel is one piece', () => {
  const settings: SpiralChoice[] = [];
  for (const corner of CORNERS) {
    for (const direction of SPIRAL_DIRECTIONS) {
      settings.push({corner, direction});
    }
  }
  it.each(FRAMES)('in a %s panel, all 8 settings', (_name, frame) => {
    const region = cellsOfRect(frame);
    for (const choice of settings) {
      const curve = spiralLines(frame, choice)[0];
      const pieces = cutPolyline(curve.points, region, null);
      expect({choice, pieces: pieces.length}).toEqual({choice, pieces: 1});
    }
  });
  it.each(FRAMES)('in a %s panel, in its true shape and on a cross, with Squares on or off', (_name, frame) => {
    const region = cellsOfRect(frame);
    const looks: SpiralLook[] = [
      {squares: true, shape: 'true'},
      {squares: false, shape: 'true'},
      {squares: false, shape: 'fill'},
    ];
    const eyes = [
      {x: 100, y: 100},
      {x: 200, y: 150},
    ];
    for (const choice of settings) {
      const ways: [SpiralChoice, SpiralLook][] = looks.map(look => [choice, look]);
      for (const eye of eyes) {
        for (const size of SPIRAL_SIZES) {
          ways.push([{...choice, eye, size}, looks[0]]);
        }
      }
      for (const [way, look] of ways) {
        const curve = spiralLines(frame, way, look)[0];
        expect(curve.part).toBe('spiral');
        const pieces = cutPolyline(curve.points, region, null);
        expect({way, look, pieces: pieces.length}).toEqual({way, look, pieces: 1});
      }
    }
  });
});

describe('cutting along the right and bottom edges of the panel', () => {
  const region = cellsOfRect(WIDE); // cells 10..84 across, 10..59 down: right edge x 340, bottom edge y 240
  it('keeps a segment that runs along the right edge', () => {
    const seg = cutSegment({a: {x: 340, y: 60}, b: {x: 340, y: 200}}, region, null, []);
    expect(seg).toEqual({a: {x: 340, y: 60}, b: {x: 340, y: 200}});
  });
  it('keeps a segment that runs along the bottom edge', () => {
    const seg = cutSegment({a: {x: 60, y: 240}, b: {x: 200, y: 240}}, region, null, []);
    expect(seg).toEqual({a: {x: 60, y: 240}, b: {x: 200, y: 240}});
  });
  it('keeps a curve that touches the right edge at one point', () => {
    const pieces = cutPolyline([{x: 300, y: 60}, {x: 340, y: 100}, {x: 300, y: 140}], region, null);
    expect(pieces).toHaveLength(1);
  });
});

describe('ink that closes nothing off is filled into the panel', () => {
  // A box of ink from cell 10 to 39 (page pixels 40 to 160); its inside is the panel.
  const box = inkBox(10, 10, 39, 39);
  const start = {col: 15, row: 15};
  const withLines = (...lines: PageStroke[]): CellGrid => applyPageStrokes(box, lines).walls;
  const panelOf = (walls: CellGrid, from = start) => fillInkIslands(floodFill(walls, from), walls);
  // Off the arms of the X and the diagonal, which pass through cell (15, 15).
  const clear = {col: 17, row: 25};

  it('adds a lone straight line inside the box', () => {
    const walls = withLines(dark({x: 60, y: 100}, {x: 140, y: 100}));
    expect(inCell(panelOf(walls), {x: 100, y: 100})).toBe(1);
  });
  it('adds an X inside the box', () => {
    const walls = withLines(dark({x: 60, y: 60}, {x: 140, y: 140}), dark({x: 140, y: 60}, {x: 60, y: 140}));
    expect(inCell(panelOf(walls, clear), {x: 100, y: 100})).toBe(1);
  });
  it('adds a shallow X inside the box, where a wedge of empty cells is cut off', () => {
    const walls = withLines(dark({x: 60, y: 100}, {x: 140, y: 110}), dark({x: 60, y: 110}, {x: 140, y: 100}));
    expect(inCell(panelOf(walls), {x: 100, y: 105})).toBe(1);
  });
  it('adds a diagonal line inside the box whole', () => {
    const walls = withLines(dark({x: 60, y: 60}, {x: 140, y: 140}));
    expect(inCell(panelOf(walls, clear), {x: 100, y: 100})).toBe(1);
    expect(inCell(panelOf(walls, clear), {x: 130, y: 130})).toBe(1);
  });
  it('does not add a line that runs from the box edge into the box', () => {
    const walls = withLines(dark({x: 40, y: 100}, {x: 100, y: 100}));
    const panel = panelOf(walls);
    expect(inCell(panel, {x: 80, y: 100})).toBe(0);
    expect(inCell(panel, {x: 120, y: 100})).toBe(1);
  });
  it('does not add a closed square inside the box, or what it encloses', () => {
    const square = [dark({x: 80, y: 80}, {x: 104, y: 80}), dark({x: 104, y: 80}, {x: 104, y: 104}), dark({x: 104, y: 104}, {x: 80, y: 104}), dark({x: 80, y: 104}, {x: 80, y: 80})];
    const panel = panelOf(withLines(...square));
    expect(inCell(panel, {x: 80, y: 80})).toBe(0);
    expect(inCell(panel, {x: 92, y: 92})).toBe(0);
    expect(inCell(panel, {x: 60, y: 60})).toBe(1);
  });
  it('does not add ink that touches the edge of the page', () => {
    const walls = box;
    paint(walls, 5, 0, 10, 0);
    const panel = panelOf(walls);
    expect(panel.cells[0 * walls.cols + 7]).toBe(0);
  });
});

describe('thirds inside a box with an X', () => {
  it('gives 4 lines, one piece each, not 6', () => {
    const box = inkBox(10, 10, 39, 39);
    const walls = applyPageStrokes(box, [dark({x: 60, y: 60}, {x: 140, y: 140}), dark({x: 140, y: 60}, {x: 60, y: 140})]).walls;
    const panel = fillInkIslands(floodFill(walls, {col: 17, row: 25}), walls);
    const pieces = thirdsLines(regionBoundsRect(panel)).flatMap(l => cutPolyline(l.points, panel, null));
    expect(pieces).toHaveLength(4);
  });
});

/** The rectangle of the region's cells, in page pixels. */
function regionBoundsRect(g: CellGrid): Rect {
  let minC = Infinity;
  let maxC = -1;
  let minR = Infinity;
  let maxR = -1;
  for (let i = 0; i < g.cells.length; i++) {
    if (g.cells[i] === 1) {
      const c = i % g.cols;
      const r = (i - c) / g.cols;
      minC = Math.min(minC, c);
      maxC = Math.max(maxC, c);
      minR = Math.min(minR, r);
      maxR = Math.max(maxR, r);
    }
  }
  return {left: minC * CELL, top: minR * CELL, right: (maxC + 1) * CELL, bottom: (maxR + 1) * CELL};
}

describe('regions drawn as rows of rectangles', () => {
  it('a rectangle is one rectangle', () => {
    expect(regionRectangles(regionOf(10, 10, 2, 2, 5, 4))).toEqual([{left: 8, top: 8, right: 24, bottom: 20}]);
  });
  it('an L shape is two rectangles', () => {
    const g = regionOf(10, 10, 2, 2, 5, 4);
    paint(g, 2, 5, 2, 6);
    expect(regionRectangles(g)).toHaveLength(2);
  });
});

describe('unpackInkBits (the answer of the native template decoder)', () => {
  /* eslint-disable no-bitwise -- the answer holds packed bits */
  /** What TemplateDecoderModule.kt does: cell i is bit (i % 8) of byte (i / 8), counting from the lowest bit, then base64. */
  const pack = (cells: Uint8Array) => {
    const bytes = new Uint8Array(Math.ceil(cells.length / 8));
    cells.forEach((v, i) => {
      if (v) {
        bytes[i >> 3] |= 1 << (i & 7);
      }
    });
    return Buffer.from(bytes).toString('base64');
  };
  /* eslint-enable no-bitwise */
  /** Picture rows as a PNG holds them once inflated: filter byte 0 (none), then RGBA; ink where `ink(x, y)` says. */
  const rawRows = (width: number, height: number, ink: (x: number, y: number) => boolean) => {
    const stride = width * 4 + 1;
    const raw = new Uint8Array(height * stride);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        raw.set(ink(x, y) ? [0, 0, 0, 255] : [255, 255, 255, 255], y * stride + 1 + x * 4);
      }
    }
    return raw;
  };
  it('gives the same cell grid as the JavaScript decode of the same picture', () => {
    // 11 x 7 pixels with cell 4 gives 3 x 2 cells: 6 cells, so the last byte is only partly used.
    const js = inkMapFromRaw(rawRows(11, 7, (x, y) => (x === 1 && y === 2) || (x === 9 && y === 5) || (x === 10 && y === 0)), 11, 7, CELL);
    expect(Array.from(js.cells)).toEqual([1, 0, 1, 0, 0, 1]);
    expect(js.cells.some(v => v === 0) && js.cells.some(v => v === 1)).toBe(true);
    expect(unpackInkBits(pack(js.cells), js.cols, js.rows, js.cell)).toEqual(js);
  });
  it('gives the same cell grid as the JavaScript decode for a picture of several bytes of cells', () => {
    const js = inkMapFromRaw(rawRows(70, 23, (x, y) => x === 0 || y === 22 || x === y * 3), 70, 23, CELL);
    expect(unpackInkBits(pack(js.cells), js.cols, js.rows, js.cell)).toEqual(js);
  });
  it('reads a page-sized grid whose cell count is not a multiple of 8', () => {
    const cols = 481;
    const rows = 641;
    const cells = new Uint8Array(cols * rows);
    for (let i = 0; i < cells.length; i += 3) {
      cells[i] = 1;
    }
    expect(unpackInkBits(pack(cells), cols, rows, CELL).cells).toEqual(cells);
  });
  it('fails clearly when the bits are too short', () => {
    expect(() => unpackInkBits('AAAA', 100, 100, CELL)).toThrow(/fewer cells/);
  });
});

// ---- Template walls (TASK-0031): thin template lines are not panel borders -------------------------------------------

describe('templateWalls: template ink is a wall only where it is at least 4 px thick and 48 px long', () => {
  const W = 1404;
  const H = 1872;
  /** A template picture as raw rows (filter 0): paper with black rectangles x0 until x1, y0 until y1. */
  const picture = (rects: [number, number, number, number][]) => {
    const stride = W * 4 + 1;
    const raw = new Uint8Array(H * stride).fill(255);
    for (let y = 0; y < H; y++) {
      raw[y * stride] = 0;
    }
    for (const [x0, y0, x1, y1] of rects) {
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = y * stride + 1 + x * 4;
          raw[i] = raw[i + 1] = raw[i + 2] = 0;
        }
      }
    }
    return inkMapFromRaw(raw, W, H, 1);
  };
  const count = (g: CellGrid) => g.cells.reduce((n, v) => n + v, 0);

  it('the two limits are 4 and 48 px', () => {
    expect([TEMPLATE_WALL_MIN_THICKNESS_PX, TEMPLATE_WALL_MIN_LENGTH_PX]).toEqual([4, 48]);
  });

  it('a ruled page: no walls, so a tap finds an area that reaches all four edges, which this plugin calls no panel', () => {
    const rulings: [number, number, number, number][] = [];
    for (let y = 150, i = 0; y < H - 60; y += 36, i++) {
      rulings.push([0, y, W, y + 1 + (i % 2)]);
    }
    const fine = picture(rulings);
    expect(findPanel(poolCells(fine), {x: 700, y: 900}).kind).toBe('panel');
    const walls = templateWalls(fine, CELL);
    expect(count(walls)).toBe(0);
    expect(findPanel(walls, {x: 700, y: 900})).toEqual({kind: 'none', reason: 'whole-page'});
  });

  it('a grid page of 1 px lines: no walls, not even a dot where two lines cross', () => {
    const lines: [number, number, number, number][] = [];
    for (let v = 20; v < H; v += 40) {
      lines.push([0, v, W, v + 1]);
      if (v < W) {
        lines.push([v, 0, v + 1, H]);
      }
    }
    expect(count(templateWalls(picture(lines), CELL))).toBe(0);
  });

  it('a panel template with borders 8 and 9 px thick keeps every wall cell and its panels', () => {
    const fine = picture([
      [100, 100, 108, 1773],
      [1296, 100, 1304, 1773],
      [100, 100, 1304, 108],
      [100, 1764, 1304, 1773],
      [100, 900, 1304, 909],
    ]);
    const walls = templateWalls(fine, CELL);
    expect(Array.from(walls.cells)).toEqual(Array.from(poolCells(fine).cells));
    expect(findPanel(walls, {x: 700, y: 500}).kind).toBe('panel');
  });
});

/** Every ink pixel in 4 px cells, as the template read gave the walls before TASK-0031. */
function poolCells(fine: CellGrid): CellGrid {
  return templateWalls(fine, CELL, 1, 1);
}
