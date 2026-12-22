/**
 * The panel search was made faster (TASK-0010). These tests keep a copy of the search as it was before, and check that the
 * new one gives the same cells, the same bounds and the same rectangles on page-sized grids.
 */
import {findPanel, type PanelFind} from '../../src/panels';
import {CELL, cellIn, cellOf, fillInkIslands, floodFill, nearestEmptyCell, regionBounds, regionRectangles, touchesAllEdges, type CellGrid} from '../../src/pixels';
import type {Point, Rect} from '../../src/geometry';

// ---- The search as it was before the change ------------------------------------------------------------------------------

function oldFloodFill(grid: CellGrid, start: {col: number; row: number}): CellGrid {
  const region = new Uint8Array(grid.cells.length);
  const begin = start.row * grid.cols + start.col;
  if (grid.cells[begin] !== 0) {
    return {...grid, cells: region};
  }
  const stack = new Int32Array(grid.cells.length);
  let top = 0;
  stack[top++] = begin;
  region[begin] = 1;
  while (top > 0) {
    const at = stack[--top];
    const c = at % grid.cols;
    const r = (at - c) / grid.cols;
    for (const n of [c > 0 ? at - 1 : -1, c < grid.cols - 1 ? at + 1 : -1, r > 0 ? at - grid.cols : -1, r < grid.rows - 1 ? at + grid.cols : -1]) {
      if (n >= 0 && grid.cells[n] === 0 && region[n] === 0) {
        region[n] = 1;
        stack[top++] = n;
      }
    }
  }
  return {...grid, cells: region};
}

function oldRegionBounds(region: CellGrid): Rect | null {
  let minC = Infinity;
  let maxC = -1;
  let minR = Infinity;
  let maxR = -1;
  for (let i = 0; i < region.cells.length; i++) {
    if (region.cells[i] === 1) {
      const c = i % region.cols;
      const r = (i - c) / region.cols;
      minC = Math.min(minC, c);
      maxC = Math.max(maxC, c);
      minR = Math.min(minR, r);
      maxR = Math.max(maxR, r);
    }
  }
  if (maxC < 0) {
    return null;
  }
  return {left: minC * region.cell, top: minR * region.cell, right: (maxC + 1) * region.cell, bottom: (maxR + 1) * region.cell};
}

function oldFillInkIslands(region: CellGrid, walls: CellGrid, wedge: number = 4): CellGrid {
  const {cols, rows} = region;
  const total = cols * rows;
  const cells = new Uint8Array(region.cells);
  const seen = new Uint8Array(total);
  const stack = new Int32Array(total);
  for (let start = 0; start < total; start++) {
    if (region.cells[start] === 1 || seen[start] === 1) {
      continue;
    }
    let top = 0;
    stack[top++] = start;
    seen[start] = 1;
    const members: number[] = [];
    let empty = 0;
    let edge = false;
    while (top > 0) {
      const at = stack[--top];
      members.push(at);
      const c = at % cols;
      const r = (at - c) / cols;
      if (walls.cells[at] === 0) {
        empty++;
      }
      if (c === 0 || r === 0 || c === cols - 1 || r === rows - 1) {
        edge = true;
      }
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const cc = c + dc;
          const rr = r + dr;
          if ((dr === 0 && dc === 0) || cc < 0 || rr < 0 || cc >= cols || rr >= rows) {
            continue;
          }
          const n = rr * cols + cc;
          if (region.cells[n] === 1 || seen[n] === 1) {
            continue;
          }
          seen[n] = 1;
          stack[top++] = n;
        }
      }
    }
    if (!edge && empty <= wedge) {
      for (const m of members) {
        cells[m] = 1;
      }
    }
  }
  return {...region, cells};
}

function oldRegionRectangles(region: CellGrid): Rect[] {
  const out: Rect[] = [];
  let active = new Map<string, number>();
  for (let r = 0; r <= region.rows; r++) {
    const next = new Map<string, number>();
    if (r < region.rows) {
      const base = r * region.cols;
      let c = 0;
      while (c < region.cols) {
        if (region.cells[base + c] !== 1) {
          c++;
          continue;
        }
        const c0 = c;
        while (c < region.cols && region.cells[base + c] === 1) {
          c++;
        }
        const key = c0 + ':' + (c - 1);
        next.set(key, active.get(key) ?? r);
      }
    }
    for (const [key, top] of active) {
      if (!next.has(key)) {
        const [c0, c1] = key.split(':').map(Number);
        out.push({left: c0 * region.cell, top: top * region.cell, right: (c1 + 1) * region.cell, bottom: r * region.cell});
      }
    }
    active = next;
  }
  return out;
}

/** The old `findPanel`, without its store of panels found before. */
function oldFindPanel(walls: CellGrid, p: Point): PanelFind {
  const start = cellOf(walls, p);
  if (!start) {
    return {kind: 'none', reason: 'off-page'};
  }
  const open = nearestEmptyCell(walls, start);
  if (!open) {
    return {kind: 'none', reason: 'no-empty'};
  }
  const flooded = oldFloodFill(walls, open);
  if (touchesAllEdges(flooded)) {
    return {kind: 'none', reason: 'whole-page'};
  }
  const region = oldFillInkIslands(flooded, walls);
  const bounds = oldRegionBounds(region);
  if (!bounds) {
    return {kind: 'none', reason: 'no-empty'};
  }
  return {kind: 'panel', region, bounds, rects: oldRegionRectangles(region)};
}

// ---- Pages ---------------------------------------------------------------------------------------------------------------

/** A page of the device's size: 1920 x 2560 px, so 480 x 640 cells. */
const COLS = 480;
const ROWS = 640;
const blank = (): CellGrid => ({cols: COLS, rows: ROWS, cell: CELL, cells: new Uint8Array(COLS * ROWS)});
const paint = (g: CellGrid, c0: number, r0: number, c1: number, r1: number) => {
  for (let r = r0; r <= r1; r++) {
    g.cells.fill(1, r * g.cols + c0, r * g.cols + c1 + 1);
  }
};
/** The border of a box, 2 cells thick. */
const frame = (g: CellGrid, c0: number, r0: number, c1: number, r1: number) => {
  paint(g, c0, r0, c1, r0 + 1);
  paint(g, c0, r1 - 1, c1, r1);
  paint(g, c0, r0, c0 + 1, r1);
  paint(g, c1 - 1, r0, c1, r1);
};
/** A comic page: a wide panel on top, two side by side in the middle, a wide one at the bottom. */
function comicPage(): CellGrid {
  const g = blank();
  frame(g, 10, 10, 469, 209);
  frame(g, 10, 220, 229, 419);
  frame(g, 240, 220, 469, 419);
  frame(g, 10, 430, 469, 629);
  return g;
}
/** The comic page with ink in the top panel: X marks and a lone line (filled in), a closed box (kept out), and a line from the border. */
function islandsPage(): CellGrid {
  const g = comicPage();
  for (let k = 0; k < 10; k++) {
    const c = 30 + k * 40;
    for (let i = 0; i < 12; i++) {
      g.cells[(60 + i) * COLS + c + i] = 1;
      g.cells[(71 - i) * COLS + c + i] = 1;
    }
  }
  paint(g, 250, 100, 250, 180);
  frame(g, 100, 120, 140, 160);
  paint(g, 300, 12, 301, 80);
  // Two strokes that cross at a shallow angle and cut off a thin wedge of empty cells.
  for (let i = 0; i < 40; i++) {
    g.cells[(150 + Math.floor(i / 4)) * COLS + 350 + i] = 1;
    g.cells[(150 + Math.floor(i / 8)) * COLS + 350 + i] = 1;
  }
  return g;
}
/** A page whose top panel is an L: the top wide panel and the left middle one, joined. */
function lShapePage(): CellGrid {
  const g = comicPage();
  for (let r = 208; r <= 221; r++) {
    g.cells.fill(0, r * COLS + 12, r * COLS + 228);
  }
  paint(g, 10, 208, 11, 221);
  paint(g, 228, 208, 229, 221);
  return g;
}

/** True when two cell arrays hold the same values (much quicker than `toEqual` on 300,000 cells). */
const sameBytes = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((v, i) => v === b[i]);
const same = (a: PanelFind, b: PanelFind) => {
  expect(a.kind).toBe(b.kind);
  if (a.kind === 'panel' && b.kind === 'panel') {
    expect(a.bounds).toEqual(b.bounds);
    expect(a.rects).toEqual(b.rects);
    expect(sameBytes(a.region.cells, b.region.cells)).toBe(true);
  } else {
    expect(a).toEqual(b);
  }
};

describe('the faster panel search gives the same answers as before', () => {
  const cases: [string, () => CellGrid, Point, PanelFind['kind']][] = [
    ['an empty panel', comicPage, {x: 400, y: 1200}, 'panel'],
    ['the empty bottom panel', comicPage, {x: 900, y: 2100}, 'panel'],
    ['a panel with ink islands', islandsPage, {x: 800, y: 600}, 'panel'],
    ['a tap on an ink island', islandsPage, {x: 1000, y: 500}, 'panel'],
    ['a panel that is not a rectangle', lShapePage, {x: 400, y: 1200}, 'panel'],
    ['a tap outside every panel', comicPage, {x: 8, y: 1000}, 'none'],
    ['a tap off the page', comicPage, {x: -4, y: 1000}, 'none'],
  ];
  it.each(cases)('%s', (_name, make, p, kind) => {
    const fresh = findPanel(make(), p);
    expect(fresh.kind).toBe(kind);
    same(fresh, oldFindPanel(make(), p));
  });

  it('the ink islands are filled in, and the closed box and the line from the border are not', () => {
    const f = findPanel(islandsPage(), {x: 800, y: 600});
    if (f.kind !== 'panel') {
      throw new Error('no panel');
    }
    expect(cellIn(f.region, {x: 30 * CELL + 20, y: 60 * CELL + 20})).toBe(true);
    expect(cellIn(f.region, {x: 250 * CELL, y: 140 * CELL})).toBe(true);
    expect(cellIn(f.region, {x: 120 * CELL, y: 140 * CELL})).toBe(false);
    expect(cellIn(f.region, {x: 300 * CELL, y: 40 * CELL})).toBe(false);
  });

  it('the L-shaped panel is more than one rectangle', () => {
    const f = findPanel(lShapePage(), {x: 400, y: 1200});
    expect(f.kind === 'panel' && f.rects.length).toBeGreaterThan(1);
  });

  it('each step gives the same answer on many made-up grids', () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let k = 0; k < 60; k++) {
      const cols = 10 + Math.floor(rnd() * 60);
      const rows = 10 + Math.floor(rnd() * 60);
      const g: CellGrid = {cols, rows, cell: CELL, cells: new Uint8Array(cols * rows)};
      for (let i = 0; i < g.cells.length; i++) {
        g.cells[i] = rnd() < (k % 2 === 0 ? 0.3 : 0.05) ? 1 : 0;
      }
      for (let b = 0; b < 3; b++) {
        const c0 = Math.floor(rnd() * cols);
        const r0 = Math.floor(rnd() * rows);
        frame(g, c0, r0, Math.min(cols - 1, c0 + 4 + Math.floor(rnd() * cols)), Math.min(rows - 1, r0 + 4 + Math.floor(rnd() * rows)));
      }
      for (let t = 0; t < 5; t++) {
        const start = {col: Math.floor(rnd() * cols), row: Math.floor(rnd() * rows)};
        const flooded = floodFill(g, start);
        expect(sameBytes(flooded.cells, oldFloodFill(g, start).cells)).toBe(true);
        expect(regionBounds(flooded)).toEqual(oldRegionBounds(flooded));
        const filled = fillInkIslands(flooded, g);
        expect(sameBytes(filled.cells, oldFillInkIslands(flooded, g).cells)).toBe(true);
        expect(regionRectangles(filled)).toEqual(oldRegionRectangles(filled));
      }
      expect(regionRectangles(g)).toEqual(oldRegionRectangles(g));
    }
  });
});
