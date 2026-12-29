/**
 * How an oval and its centre lines are cut before they are drawn (`cutOval`; TASK-0164, TASK-0171): to the page or to a
 * panel's cells, in one piece where the panel cuts the oval once.
 */
import {drawnShapes} from '../src/marks';
import {ovalIn} from '../src/ovals';
import {cutOval} from '../src/plan';
import type {CellGrid} from '../src/pixels';
import type {Point, Rect} from '../src/perspective';
import {boxCorner, line} from '../test-support/shapes';

const PAGE = {left: 0, top: 0, right: 1920, bottom: 2560};
const sides = (c: [number, number][]) => c.map(([x, y], i) => line(x, y, ...c[(i + 1) % c.length]));
const TILE: [number, number][] = [[500, 1900], [1500, 1900], [1250, 1400], [750, 1400]];
const ovalsOf = (shapes: ReturnType<typeof sides>, page: Rect = PAGE, region: CellGrid | null = null) =>
  drawnShapes(shapes).flatMap(face => cutOval(ovalIn(face)!, [page], region));
const length = (l: Point[]) => l.slice(1).reduce((s, q, i) => s + Math.hypot(q.x - l[i].x, q.y - l[i].y), 0);
const closed = (l: Point[]) => l[0].x === l[l.length - 1].x && l[0].y === l[l.length - 1].y;
const inside = (lines: Point[][], r: Rect) => lines.flat().every(q => q.x >= r.left && q.x <= r.right && q.y >= r.top && q.y <= r.bottom);
/** The cells inside `r`, of 4 pixels each, as a page read gives a panel. */
const panel = (r: Rect): CellGrid => {
  const cols = PAGE.right / 4;
  const rows = PAGE.bottom / 4;
  const cells = Uint8Array.from({length: cols * rows}, (_, i) => {
    const [x, y] = [(i % cols) * 4, Math.floor(i / cols) * 4];
    return x >= r.left && x < r.right && y >= r.top && y < r.bottom ? 1 : 0;
  });
  return {cols, rows, cell: 4, cells};
};

describe('cutOval', () => {
  it.each([
    ['a tile', sides(TILE), 1],
    ['a box as you see it', boxCorner(), 3],
  ])('gives one oval and two centre lines for each side of %s', (_name, shapes, n) => {
    const ovals = ovalsOf(shapes);
    expect(ovals.filter(closed)).toHaveLength(n);
    expect(ovals.filter(l => l.length === 2)).toHaveLength(2 * n);
    expect(ovals).toHaveLength(3 * n);
  });

  it('cuts to a panel, leaving one open piece with no break where the points start', () => {
    const bounds = {left: 200, top: 200, right: 1000, bottom: 2400};
    const ovals = ovalsOf(sides(TILE), PAGE, panel(bounds));
    expect(inside(ovals, bounds)).toBe(true);
    const curve = ovals.filter(l => l.length > 2);
    expect(curve).toHaveLength(1);
    expect(closed(curve[0])).toBe(false);
  });

  // The oval's points start at one end of one of its axes; a panel edge through any place cuts it into one piece.
  it.each([700, 800, 1000, 1200, 1400])('keeps a cut oval in one piece for a panel edge at x %i', right => {
    const ovals = ovalsOf(sides(TILE), PAGE, panel({left: 0, top: 0, right, bottom: 2560}));
    expect(ovals.filter(l => l.length > 2).length).toBeLessThanOrEqual(1);
  });

  it('keeps every part of an oval that a panel cuts twice', () => {
    const whole = ovalsOf(sides(TILE)).filter(closed)[0];
    const band = ovalsOf(sides(TILE), PAGE, panel({left: 0, top: 1500, right: 1920, bottom: 1700})).filter(l => l.length > 2);
    expect(band).toHaveLength(2);
    expect(Math.min(...band.flat().map(q => q.x))).toBeLessThan(Math.min(...whole.map(q => q.x)) + 40);
  });

  it('lays them in the drawn shapes of a page of 1404 x 1872 pixels, with nothing outside the page', () => {
    const page = {left: 0, top: 0, right: 1404, bottom: 1872};
    const shapes = boxCorner(700, 950, 0.7);
    const faces = drawnShapes(shapes);
    const ovals = ovalsOf(shapes, page);
    expect(inside(ovals, page)).toBe(true);
    const curves = ovals.filter(l => l.length > 2);
    expect(curves).toHaveLength(3);
    faces.forEach((face, i) => {
      const wanted = ovalIn(face)!.points;
      expect(Math.abs(length(curves[i]) - length(wanted))).toBeLessThan(0.02 * length(wanted));
    });
  });
});
