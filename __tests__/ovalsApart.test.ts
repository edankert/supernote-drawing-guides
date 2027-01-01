/**
 * When the oval screen says that drawn lines are not in correct perspective (TASK-0174).
 */
import {drawnFigures, type MarkShape} from '../src/marks';
import {ovalsApart} from '../src/ovals';
import type {Point} from '../src/perspective';

const P = (x: number, y: number): Point => ({x, y});
/** The lines of these shapes of corners, each drawn once however many shapes use it. */
function drawing(...shapes: Point[][]): MarkShape[] {
  const lines = new Map<string, MarkShape>();
  for (const s of shapes) {
    s.forEach((a, i) => {
      const b = s[(i + 1) % s.length];
      lines.set([a, b].map(q => q.x + ',' + q.y).sort().join(' '), {type: 'straightLine', points: [a, b], penWidth: 300, penColor: 0});
    });
  }
  return [...lines.values()];
}
const off = (...shapes: Point[][]) => {
  const figures = drawnFigures(drawing(...shapes));
  return {off: ovalsApart(figures.shapes, figures.shared), shapes: figures.shapes.length, shared: figures.shared.length};
};

/** The corners of a cube turned and tipped, as a camera sees it; corner i has bit 1 right, 2 down, 4 back. */
function cube(yaw: number, pitch: number): Point[] {
  return Array.from({length: 8}, (_, i) => {
    const [x, y, z] = [1, 2, 4].map(bit => (Math.floor(i / bit) % 2 === 1 ? 1 : -1));
    const [x1, z1] = [x * Math.cos(yaw) - z * Math.sin(yaw), x * Math.sin(yaw) + z * Math.cos(yaw)];
    const [y2, z2] = [y * Math.cos(pitch) - z1 * Math.sin(pitch), y * Math.sin(pitch) + z1 * Math.cos(pitch)];
    return P(960 + (1800 * (x1 + 0.8)) / (z2 + 9), 1100 + (1800 * (y2 + 0.9)) / (z2 + 9));
  });
}
const SIDES = [
  [0, 1, 3, 2],
  [0, 4, 6, 2],
  [0, 1, 5, 4],
  [4, 5, 7, 6],
  [1, 5, 7, 3],
  [2, 3, 7, 6],
];
const sidesOf = (c: Point[], count: number) => SIDES.slice(0, count).map(s => s.map(i => c[i]));

// The owner's box, read off a screenshot of a 1920 x 2560 page.
const TOP = P(924.4, 626.4);
const BOTTOM = P(925.2, 1090);
const LEFT = [TOP, P(660.8, 775.6), P(608, 1001.2), BOTTOM];
const RIGHT = [TOP, P(1167.6, 782), P(1156, 968.4), BOTTOM];

describe('ovalsApart', () => {
  it("is true for the owner's box", () => {
    expect(off(LEFT, RIGHT)).toEqual({off: true, shapes: 2, shared: 1});
  });

  it("is true for the owner's box on a page of 1404 x 1872 pixels", () => {
    const small = (s: Point[]) => s.map(q => P(q.x * 0.73, q.y * 0.73));
    expect(off(small(LEFT), small(RIGHT)).off).toBe(true);
  });

  /** Views that show the front, a side and the top, none of them narrow. */
  const VIEWS = [[0.6, 0.5], [0.8, 0.5], [0.785, 0.5]];

  it.each([2, 3, 6])('is false for an exact box with %i sides drawn', count => {
    for (const [yaw, pitch] of VIEWS) {
      expect(off(...sidesOf(cube(yaw, pitch), count))).toMatchObject({off: false, shapes: count});
    }
  });

  // A narrow side, seen at a sharp angle, can bring the message up at 4 pixels: these views have none.
  it.each([2, 3, 6])('is false for that box with %i sides when its corners are up to 4 pixels off', count => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const [yaw, pitch] of VIEWS) {
      for (let n = 0; n < 300; n++) {
        const c = cube(yaw, pitch).map(q => {
          const to = random() * 2 * Math.PI;
          return P(q.x + 4 * Math.cos(to), q.y + 4 * Math.sin(to));
        });
        expect(off(...sidesOf(c, count))).toMatchObject({off: false, shapes: count});
      }
    }
  });

  it('is true for a box with three sides in view when one shared edge is off', () => {
    const c = cube(0.6, 0.5);
    const [front, side, top] = sidesOf(c, 3);
    // The outer corner of one side pulled far out: only the edge it shares with the front is off by it.
    const bent = side.map(q => (q === c[6] ? P(q.x - 90, q.y - 60) : q));
    const figures = drawnFigures(drawing(front, bent, top));
    expect(figures.shared).toHaveLength(3);
    const each = figures.shared.map(pair => ovalsApart(figures.shapes, [pair]));
    expect(each.filter(Boolean).length).toBeGreaterThanOrEqual(1);
    expect(each.filter(v => !v).length).toBeGreaterThanOrEqual(1);
    expect(ovalsApart(figures.shapes, figures.shared)).toBe(true);
  });

  it('is false for a single tile, two separate tiles and two exact tiles side by side', () => {
    const tile = (x: number) => [P(x, 1900), P(x + 400, 1900), P(x + 320, 1700), P(x + 80, 1700)];
    expect(off(tile(100))).toEqual({off: false, shapes: 1, shared: 0});
    expect(off(tile(100), tile(900))).toEqual({off: false, shapes: 2, shared: 0});
    const floor = (x: number, y: number) => P(960 + ((x - 1) * 400) / (1 + 0.35 * y), 400 + 1500 / (1 + 0.35 * y));
    const beside = (i: number) => [floor(i, 0), floor(i + 1, 0), floor(i + 1, 1), floor(i, 1)];
    expect(off(beside(0), beside(1))).toEqual({off: false, shapes: 2, shared: 1});
  });

  it('is false for a gap under 10 pixels on a short edge, though it is over 5% of the edge', () => {
    // The shared edge is the last side of both shapes, from the bottom corner to the top one.
    const gapAt = (scale: number) => ovalsApart([LEFT, RIGHT].map(s => s.map(q => P(q.x * scale, q.y * scale))), [[{shape: 0, side: 3}, {shape: 1, side: 3}]]);
    // The owner's box has a gap of 60 pixels, so 9 pixels at 0.15 and 12 at 0.2.
    expect(gapAt(0.15)).toBe(false);
    expect(gapAt(0.2)).toBe(true);
  });
});
