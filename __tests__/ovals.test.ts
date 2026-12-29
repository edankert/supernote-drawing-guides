import {ovalIn, type Oval} from '../src/ovals';
import {CURVE_WITHIN_PX} from '../src/guides';
import type {Point} from '../src/perspective';

const p = (x: number, y: number): Point => ({x, y});
/** Shapes with four corners, in loop order, by how many of their two pairs of sides run together. */
const SHAPES: [string, Point[]][] = [
  ['one vanishing point', [p(500, 1900), p(1500, 1900), p(1250, 1400), p(750, 1400)]],
  ['two vanishing points', [p(960, 2100), p(1550, 1700), p(1000, 1450), p(400, 1750)]],
  ['three vanishing points', [p(500, 600), p(1300, 850), p(1150, 1800), p(650, 1500)]],
  ['two points, a small shape', [p(100, 130), p(122, 119), p(108, 108), p(88, 118)]],
];

/** Where (u, v) of the flat square 0..1 lands on the shape: the projective map, solved here from the four corners. */
function onShape(c: Point[]): (u: number, v: number) => Point {
  const flat = [p(0, 0), p(1, 0), p(1, 1), p(0, 1)];
  const rows: number[][] = [];
  flat.forEach(({x: u, y: v}, i) => {
    rows.push([u, v, 1, 0, 0, 0, -u * c[i].x, -v * c[i].x, c[i].x]);
    rows.push([0, 0, 0, u, v, 1, -u * c[i].y, -v * c[i].y, c[i].y]);
  });
  for (let k = 0; k < 8; k++) {
    let best = k;
    for (let i = k + 1; i < 8; i++) {
      best = Math.abs(rows[i][k]) > Math.abs(rows[best][k]) ? i : best;
    }
    [rows[k], rows[best]] = [rows[best], rows[k]];
    for (let i = 0; i < 8; i++) {
      if (i !== k) {
        const f = rows[i][k] / rows[k][k];
        rows[i] = rows[i].map((n, j) => n - f * rows[k][j]);
      }
    }
  }
  const [a, b, cc, d, e, f, g, h] = rows.map((r, i) => r[8] / r[i]);
  return (u, v) => p((a * u + b * v + cc) / (g * u + h * v + 1), (d * u + e * v + f) / (g * u + h * v + 1));
}

const toSegment = (q: Point, a: Point, b: Point) => {
  const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1;
  const t = Math.max(0, Math.min(1, ((q.x - a.x) * (b.x - a.x) + (q.y - a.y) * (b.y - a.y)) / len2));
  return Math.hypot(q.x - a.x - t * (b.x - a.x), q.y - a.y - t * (b.y - a.y));
};
/** The distance from a point to the line through a and b, positive on one side. */
const beside = (q: Point, a: Point, b: Point) => ((b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x)) / Math.hypot(b.x - a.x, b.y - a.y);
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const near = (a: Point, b: Point) => expect(distance(a, b)).toBeLessThan(1e-6);
const oval = (corners: Point[]) => ovalIn(corners) as Oval;
/** The middle of each side of the flat square, in the order of the shape's sides, and the point of the square's circle there. */
const MIDDLES: [number, number][] = [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]];

describe('ovalIn', () => {
  it('gives a circle in a square seen straight on, with its centre in the middle', () => {
    const o = oval([p(100, 100), p(500, 100), p(500, 500), p(100, 500)]);
    near(o.centre, p(300, 300));
    for (const q of o.points) {
      expect(distance(q, p(300, 300))).toBeCloseTo(200, 6);
    }
  });

  it.each(SHAPES)('for a shape with %s, touches every side once, stays inside and runs along the side there', (_name, corners) => {
    const o = oval(corners);
    const map = onShape(corners);
    const inward = Math.sign(beside(corners[2], corners[0], corners[1]));
    corners.forEach((a, i) => {
      const b = corners[(i + 1) % 4];
      const touch = map(...MIDDLES[i]);
      const found = o.touching.find(t => distance(t, touch) < 1e-6)!;
      expect(found).toBeDefined();
      expect(Math.abs(beside(found, a, b))).toBeLessThan(1e-6);
      for (const q of o.points) {
        expect(beside(q, a, b) * inward).toBeGreaterThan(-1e-6);
      }
      // The straight piece of the oval nearest to the touching point lies along the side.
      let k = 0;
      o.points.slice(1).forEach((q, j) => (k = toSegment(found, o.points[j], q) < toSegment(found, o.points[k], o.points[k + 1]) ? j : k));
      const [u, v] = [o.points[k], o.points[k + 1]];
      const bend = Math.abs(beside(v, u, p(u.x + b.x - a.x, u.y + b.y - a.y)));
      // A piece that is off by CURVE_WITHIN_PX turns this far from the side over its own length at most.
      expect(bend).toBeLessThan(4.04 * CURVE_WITHIN_PX);
      expect(Math.min(...o.points.map(q => beside(q, a, b) * inward))).toBeLessThan(CURVE_WITHIN_PX);
    });
  });

  it('puts the centre of the circle where the diagonals cross, which is not the middle of the oval', () => {
    const corners = SHAPES[0][1];
    const o = oval(corners);
    expect(Math.abs(beside(o.centre, corners[0], corners[2]))).toBeLessThan(1e-6);
    expect(Math.abs(beside(o.centre, corners[1], corners[3]))).toBeLessThan(1e-6);
    near(o.centre, onShape(corners)(0.5, 0.5));
    const ys = o.points.map(q => q.y);
    expect(Math.abs((Math.min(...ys) + Math.max(...ys)) / 2 - o.centre.y)).toBeGreaterThan(10);
  });

  it.each(SHAPES)('for a shape with %s, runs each centre line through the centre from a touching point to the opposite one', (_name, corners) => {
    const o = oval(corners);
    expect(o.centreLines).toEqual([
      [o.touching[0], o.touching[2]],
      [o.touching[1], o.touching[3]],
    ]);
    for (const [a, b] of o.centreLines) {
      expect(toSegment(o.centre, a, b)).toBeLessThan(1e-6);
    }
  });

  it.each(SHAPES)('gives the same oval for a shape with %s from any start and in either direction', (_name, corners) => {
    const all = [0, 1, 2, 3].flatMap(k => {
      const turned = [...corners.slice(k), ...corners.slice(0, k)];
      return [turned, [...turned].reverse()];
    });
    for (const order of all) {
      expect(oval(order)).toEqual(oval(corners));
    }
  });

  it.each([
    ['small', SHAPES[3][1]],
    ['page-wide', [p(20, 2500), p(1900, 2450), p(1300, 300), p(500, 350)]],
    ['ordinary', SHAPES[2][1]],
  ])('keeps the straight pieces of a %s oval within CURVE_WITHIN_PX of the true one, and closes it', (_name, corners) => {
    const o = oval(corners);
    expect(o.points[0]).toEqual(o.points[o.points.length - 1]);
    const map = onShape(corners);
    let worst = 0;
    for (let i = 0; i < 1000; i++) {
      const t = (2 * Math.PI * i) / 1000;
      const q = map(0.5 + 0.5 * Math.cos(t), 0.5 + 0.5 * Math.sin(t));
      worst = Math.max(worst, Math.min(...o.points.slice(1).map((b, j) => toSegment(q, o.points[j], b))));
    }
    expect(worst).toBeLessThanOrEqual(CURVE_WITHIN_PX + 1e-6);
    // Not many more points than that takes.
    expect(o.points.length).toBeLessThan(400);
  });

  it.each([
    ['a dent', [p(0, 0), p(400, 0), p(100, 100), p(0, 400)]],
    ['sides that cross', [p(0, 0), p(400, 400), p(400, 0), p(0, 400)]],
    ['no area, all on one line', [p(0, 0), p(100, 100), p(200, 200), p(300, 300)]],
    ['no area, one point', [p(5, 5), p(5, 5), p(5, 5), p(5, 5)]],
    ['three corners on one line', [p(0, 0), p(200, 0), p(400, 0), p(200, 300)]],
    ['two corners in one place', [p(0, 0), p(0, 0), p(400, 0), p(200, 300)]],
  ])('gives no oval for a shape with %s', (_name, corners) => {
    expect(ovalIn(corners)).toBeNull();
  });
});
