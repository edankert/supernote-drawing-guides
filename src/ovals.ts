/**
 * The oval a circle makes on a side seen in perspective (FEAT-0024, "The oval"): the circle inside a flat square, carried
 * onto a shape with four corners on the page. Pure maths; nothing here imports sn-plugin-lib.
 * Coordinates are page pixels: origin top-left, x to the right, y down.
 */
import {curveSteps} from './guides';
import type {ShapeSide} from './marks';
import type {Point} from './perspective';

export type Oval = {
  /** The oval as straight pieces; the first and the last point are the same. */
  points: Point[];
  /** Where the oval touches each side of the shape, going round it. */
  touching: [Point, Point, Point, Point];
  /** Where the centre of the circle lands: where the diagonals cross. Not the middle of the oval on the page. */
  centre: Point;
  /** The two lines through the centre, each from one touching point to the opposite one. */
  centreLines: [[Point, Point], [Point, Point]];
};

/** A shape whose corner turns by less than this (the sine of the turn) has three corners on a line, so it has no oval. */
const FLAT_CORNER = 1e-6;

/** The corners going round clockwise on the page from the top-left one, or null when the shape is not convex or has no area. */
function ordered(corners: Point[]): Point[] | null {
  const turns = corners.map((b, i) => {
    const a = corners[(i + 3) % 4];
    const c = corners[(i + 1) % 4];
    const size = Math.hypot(b.x - a.x, b.y - a.y) * Math.hypot(c.x - b.x, c.y - b.y);
    return size > 0 ? ((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)) / size : 0;
  });
  // A dent or crossing sides make the corners turn both ways.
  if (!turns.every(t => t > FLAT_CORNER) && !turns.every(t => t < -FLAT_CORNER)) {
    return null;
  }
  const round = turns[0] > 0 ? corners : [...corners].reverse();
  const before = (p: Point, q: Point) => p.x + p.y - q.x - q.y || p.y - q.y || p.x - q.x;
  const first = round.reduce((best, p, i) => (before(p, round[best]) < 0 ? i : best), 0);
  return [...round.slice(first), ...round.slice(0, first)];
}

type Matrix = number[][];

/** The projective map that carries the flat square 0..1 onto the four corners, as a 3 x 3 matrix. */
function squareTo([p0, p1, p2, p3]: Point[]): Matrix {
  const sx = p0.x - p1.x + p2.x - p3.x;
  const sy = p0.y - p1.y + p2.y - p3.y;
  const dx1 = p1.x - p2.x;
  const dx2 = p3.x - p2.x;
  const dy1 = p1.y - p2.y;
  const dy2 = p3.y - p2.y;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - sy * dx2) / den;
  const h = (dx1 * sy - dy1 * sx) / den;
  return [
    [p1.x - p0.x + g * p1.x, p3.x - p0.x + h * p3.x, p0.x],
    [p1.y - p0.y + g * p1.y, p3.y - p0.y + h * p3.y, p0.y],
    [g, h, 1],
  ];
}

/** The inverse of a 3 x 3 matrix, up to a factor, which does not matter for points and curves given with a weight. */
function adjugate(m: Matrix): Matrix {
  const cofactor = (r: number, c: number) => {
    const [r1, r2] = [(r + 1) % 3, (r + 2) % 3];
    const [c1, c2] = [(c + 1) % 3, (c + 2) % 3];
    return m[r1][c1] * m[r2][c2] - m[r1][c2] * m[r2][c1];
  };
  return [0, 1, 2].map(i => [0, 1, 2].map(j => cofactor(j, i)));
}

const times = (a: Matrix, b: Matrix): Matrix => a.map(row => b[0].map((_, j) => row.reduce((sum, v, k) => sum + v * b[k][j], 0)));
const flip = (m: Matrix): Matrix => m[0].map((_, j) => m.map(row => row[j]));

/** The circle inside the flat square, (u - 1/2)² + (v - 1/2)² = 1/4, as a matrix. */
const CIRCLE: Matrix = [
  [1, 0, -0.5],
  [0, 1, -0.5],
  [-0.5, -0.5, 0.25],
];

/** The ellipse the circle lands on: its middle, the direction of one axis, and the two radii. */
function ellipseOf(map: Matrix): {middle: Point; angle: number; along: number; across: number} {
  const back = adjugate(map);
  const q = times(times(flip(back), CIRCLE), back);
  const [a, b, d, e, f, g] = [q[0][0], q[0][1], q[0][2], q[1][1], q[1][2], q[2][2]];
  const det = a * e - b * b;
  const x = (b * f - e * d) / det;
  const y = (b * d - a * f) / det;
  const level = -(g + d * x + f * y);
  const angle = Math.atan2(2 * b, a - e) / 2;
  const half = Math.hypot((a - e) / 2, b);
  return {middle: {x, y}, angle, along: Math.sqrt(level / ((a + e) / 2 + half)), across: Math.sqrt(level / ((a + e) / 2 - half))};
}

/**
 * How the flat square lands on the page: the matrix that carries it there, in a measure whose 0,0 is at `middle` on the
 * page and whose 1 is `size` pixels.
 */
export type Landing = {map: Matrix; middle: Point; size: number};

/**
 * How the flat square lands on a shape with these four corners, given in order round it, from any one and in either
 * direction. Null for a shape with a dent, with sides that cross, or with no area.
 */
export function landingOn(corners: Point[]): Landing | null {
  const round = corners.length === 4 ? ordered(corners) : null;
  if (!round) {
    return null;
  }
  // The sums are done with the shape moved to the middle and made about 1 wide, where they lose no accuracy.
  const middle = {x: round.reduce((s, p) => s + p.x, 0) / 4, y: round.reduce((s, p) => s + p.y, 0) / 4};
  const size = Math.max(...round.map(p => Math.hypot(p.x - middle.x, p.y - middle.y)));
  return {map: squareTo(round.map(p => ({x: (p.x - middle.x) / size, y: (p.y - middle.y) / size}))), middle, size};
}

/** The oval of the circle in the flat square, where `landing` carries it. Null when its sums give no numbers. */
export function ovalAt({map, middle, size}: Landing): Oval | null {
  const page = (p: Point): Point => ({x: middle.x + size * p.x, y: middle.y + size * p.y});
  const lands = (u: number, v: number): Point => {
    const [x, y, w] = map.map(([a, b, c]) => a * u + b * v + c);
    return page({x: x / w, y: y / w});
  };
  const ellipse = ellipseOf(map);
  // Even angles of the ellipse itself: even steps round the flat square would crowd the points at the far side. An ellipse
  // is a squashed circle, so the count for a circle of its longer radius is enough.
  const steps = Math.max(8, curveSteps(size * Math.max(ellipse.along, ellipse.across), 2 * Math.PI));
  const cos = Math.cos(ellipse.angle);
  const sin = Math.sin(ellipse.angle);
  const points = Array.from({length: steps}, (_, i) => {
    const t = (2 * Math.PI * i) / steps;
    const u = ellipse.along * Math.cos(t);
    const v = ellipse.across * Math.sin(t);
    return page({x: ellipse.middle.x + u * cos - v * sin, y: ellipse.middle.y + u * sin + v * cos});
  });
  points.push(points[0]);
  const touching: Oval['touching'] = [lands(0.5, 0), lands(1, 0.5), lands(0.5, 1), lands(0, 0.5)];
  const centre = lands(0.5, 0.5);
  if (![...points, ...touching, centre].every(p => Number.isFinite(p.x) && Number.isFinite(p.y))) {
    return null;
  }
  return {
    points,
    touching,
    centre,
    centreLines: [
      [touching[0], touching[2]],
      [touching[1], touching[3]],
    ],
  };
}

/** The oval inside a shape with these four corners (see `landingOn`), or null when the shape has none. */
export function ovalIn(corners: Point[]): Oval | null {
  const landing = landingOn(corners);
  return landing && ovalAt(landing);
}

/** Two ovals are apart on a shared edge when their touching points are further apart than this share of its length, */
const APART_SHARE = 0.05;
/** and at least this many page pixels apart. */
const APART_PX = 10;

/** Where the oval of the shape with these corners touches its side from corner `side` to the next. */
function touchingOn(oval: Oval, corners: Point[], side: number): Point {
  const a = corners[side];
  const b = corners[(side + 1) % 4];
  const off = (p: Point) => Math.abs((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x));
  return oval.touching.reduce((best, p) => (off(p) < off(best) ? p : best));
}

/**
 * Whether two ovals that meet on an edge touch it at different points (TASK-0174). In correct perspective the two sides of
 * a shared edge put that point at the same place, so a gap says the drawn lines are not in correct perspective.
 */
export function ovalsApart(shapes: Point[][], shared: [ShapeSide, ShapeSide][]): boolean {
  return shared.some(pair => {
    const met = pair.map(({shape, side}) => {
      const corners = shapes[shape];
      const oval = ovalIn(corners);
      const next = corners[(side + 1) % 4];
      return oval ? {at: touchingOn(oval, corners, side), length: Math.hypot(next.x - corners[side].x, next.y - corners[side].y)} : null;
    });
    const [p, q] = met;
    if (!p || !q) {
      return false;
    }
    const gap = Math.hypot(p.at.x - q.at.x, p.at.y - q.at.y);
    return gap >= APART_PX && gap > APART_SHARE * ((p.length + q.length) / 2);
  });
}
