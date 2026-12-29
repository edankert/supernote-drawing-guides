/**
 * A slanted border of a page template is a wall (TASK-0138). Each test paints a template picture as a PNG holds it once
 * inflated, with grey (smoothed) edges, reads it as the template read does and looks at the walls.
 */
import type {Point} from '../src/geometry';
import {CELL, TEMPLATE_SLANT_MIN_LENGTH_PX, floodFill, inkMapFromRaw, templateWallPixels, templateWalls, type CellGrid} from '../src/pixels';

const SIZE = {width: 1200, height: 1200};
type Line = [Point, Point, number];
const P = (x: number, y: number): Point => ({x, y});

/** RGBA rows of white paper with each line painted in black, `width` px wide, grey where a pixel is partly covered. */
function picture(lines: Line[]): Uint8Array {
  const stride = SIZE.width * 4 + 1;
  const raw = new Uint8Array(SIZE.height * stride).fill(255);
  for (let y = 0; y < SIZE.height; y++) {
    raw[y * stride] = 0;
  }
  for (const [a, b, width] of lines) {
    const half = width / 2;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy || 1;
    for (let y = Math.max(0, Math.floor(Math.min(a.y, b.y) - half - 1)); y <= Math.min(SIZE.height - 1, Math.max(a.y, b.y) + half + 1); y++) {
      // Only the columns near the line on this row.
      const middle = dy === 0 ? 0 : a.x + (dx * (y + 0.5 - a.y)) / dy;
      const reach = dy === 0 ? SIZE.width : ((half + 1) * Math.sqrt(len2)) / Math.abs(dy) + 1;
      const from = Math.max(0, Math.floor(Math.max(Math.min(a.x, b.x) - half - 1, middle - reach)));
      for (let x = from; x <= Math.min(SIZE.width - 1, Math.max(a.x, b.x) + half + 1, middle + reach); x++) {
        const t = Math.max(0, Math.min(1, ((x + 0.5 - a.x) * dx + (y + 0.5 - a.y) * dy) / len2));
        const cover = Math.max(0, Math.min(1, half + 0.5 - Math.hypot(x + 0.5 - a.x - t * dx, y + 0.5 - a.y - t * dy)));
        if (cover > 0) {
          const i = y * stride + 1 + x * 4;
          raw[i] = raw[i + 1] = raw[i + 2] = Math.min(raw[i], Math.round(255 * (1 - cover)));
        }
      }
    }
  }
  return raw;
}

const fineOf = (lines: Line[]): CellGrid => inkMapFromRaw(picture(lines), SIZE.width, SIZE.height, 1);
const wallsOf = (lines: Line[]): CellGrid => templateWalls(fineOf(lines), CELL);
const count = (g: CellGrid) => g.cells.reduce((n, v) => n + v, 0);
const wallAt = (g: CellGrid, p: Point) => g.cells[Math.floor(p.y / CELL) * g.cols + Math.floor(p.x / CELL)] === 1;
const sides = (corners: Point[], width: number): Line[] => corners.map((p, i) => [p, corners[(i + 1) % corners.length], width]);
const regionAt = (walls: CellGrid, p: Point) => floodFill(walls, {col: Math.floor(p.x / CELL), row: Math.floor(p.y / CELL)});

/** The share of sample points along the middle of a line that are walls. */
function covered(walls: CellGrid, a: Point, b: Point): number {
  let hit = 0;
  for (let i = 0; i <= 80; i++) {
    const t = 0.05 + (0.9 * i) / 80;
    hit += wallAt(walls, P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) ? 1 : 0;
  }
  return hit / 81;
}

/** A line of `length` px through the middle of the page, `degrees` off level. */
function slant(degrees: number, width: number, length = 700): Line {
  const t = (degrees * Math.PI) / 180;
  const half = {x: (length / 2) * Math.cos(t), y: (length / 2) * Math.sin(t)};
  return [P(600 - half.x, 600 - half.y), P(600 + half.x, 600 + half.y), width];
}

describe('a slanted border of a template', () => {
  it.each([13, 20, 30, 37, 45, 52, 60, 70, 77])('is a wall %i degrees off level, rising or falling, 6 and 10 px thick', degrees => {
    for (const d of [degrees, 180 - degrees]) {
      for (const width of [6, 10]) {
        const line = slant(d, width);
        expect([d, width, covered(wallsOf([line]), line[0], line[1])]).toEqual([d, width, 1]);
      }
    }
  });

  it('is a wall when it is only as long as the shortest slanted border, and 5 px thick', () => {
    for (const d of [14, 31, 46, 59]) {
      const line = slant(d, 5, TEMPLATE_SLANT_MIN_LENGTH_PX + 40);
      expect([d, covered(wallsOf([line]), line[0], line[1])]).toEqual([d, 1]);
    }
  });

  it('closes a panel with one slanted side, and keeps the two sides of a slanted gap apart', () => {
    const left = [P(100, 100), P(600, 100), P(350, 1100), P(100, 1100)];
    const right = [P(660, 100), P(1100, 100), P(1100, 1100), P(410, 1100)];
    const walls = wallsOf([...sides(left, 8), ...sides(right, 8)]);
    const a = regionAt(walls, P(200, 600));
    const b = regionAt(walls, P(900, 600));
    const gap = regionAt(walls, P(505, 600));
    expect([a.cells[0], b.cells[0], gap.cells[0]]).toEqual([0, 0, 1]);
    expect(a.cells[Math.floor(600 / CELL) * a.cols + 900 / CELL]).toBe(0);
    expect(covered(walls, left[1], left[2])).toBe(1);
    expect(covered(walls, right[3], right[0])).toBe(1);
  });
});

describe('what stays no wall', () => {
  const lines = (step: number, make: (at: number) => Line, from = 0, to = 1200) => {
    const out: Line[] = [];
    for (let at = from; at < to; at += step) {
      out.push(make(at));
    }
    return out;
  };
  const rows = lines(64, y => [P(0, y), P(1200, y), 2], 100);
  const cols = lines(64, x => [P(x, 0), P(x, 1200), 2], 100);
  const rising = (width: number) => lines(90, x => [P(x, 1200), P(x + 1200, 0), width], -1100);
  const falling = (width: number) => lines(90, x => [P(x, 0), P(x + 1200, 1200), width], -1100);
  const dots: Line[] = [];
  for (let y = 100; y < 1100; y += 24) {
    for (let x = 100; x < 1100; x += 24) {
      dots.push([P(x, y), P(x + 1, y), 6]);
    }
  }

  it.each([
    ['a ruled page', rows],
    ['a grid page', [...rows, ...cols]],
    ['a diagonal grid of 2 px', [...rising(2), ...falling(2)]],
    ['a diagonal grid of 3 px', [...rising(3), ...falling(3)]],
    ['a dotted page', dots],
    ['short thick slanted strokes, as of writing', lines(60, x => [P(x, 300), P(x + 60, 390), 10], 100, 1000)],
    ['a thick circle 400 px across', Array.from({length: 90}, (_x, i): Line => {
      const at = (k: number) => P(600 + 200 * Math.cos((k * Math.PI) / 45), 600 + 200 * Math.sin((k * Math.PI) / 45));
      return [at(i), at(i + 1), 10];
    })],
  ])('%s: no more walls than the level and upright ink gives', (name, drawn) => {
    const fine = fineOf(drawn);
    const walls = templateWalls(fine, CELL);
    if (name.startsWith('a thick circle')) {
      // Its top, bottom and sides are level and upright ink, as before; nothing closes it.
      expect(regionAt(walls, P(600, 600)).cells[0]).toBe(1);
    } else {
      expect(count(walls)).toBe(0);
    }
  });

  it('a page of level and upright borders reads as before, pixel for pixel', () => {
    const frame = sides([P(100, 100), P(1100, 100), P(1100, 1100), P(100, 1100)], 8);
    const fine = fineOf(frame);
    const kept = templateWallPixels(fine);
    let lost = 0;
    let ink = 0;
    for (let i = 0; i < fine.cells.length; i++) {
      ink += fine.cells[i];
      lost += fine.cells[i] - kept.cells[i];
    }
    expect([ink > 30000, lost]).toEqual([true, 0]);
  });
});
