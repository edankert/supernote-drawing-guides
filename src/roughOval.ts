/**
 * A rough oval put right (FEAT-0024, "Option 2"): the ellipse the user meant, and the circle in perspective that keeps its
 * place, width and depth on each side the view offers. Pure maths; nothing here imports sn-plugin-lib.
 * Coordinates are page pixels: origin top-left, x to the right, y down.
 */
import {landingOn, ovalAt, type Landing, type Oval} from './ovals';
import type {Point} from './perspective';
import type {GuideView} from './vanishingPoints';

/** An ellipse: its middle, the two radii, and the direction of the first radius in radians from the x axis towards y. */
export type Ellipse = {centre: Point; a: number; b: number; angle: number};

/**
 * Strokes are not oval enough when their points lie, as a root mean square, further from the closest ellipse than this
 * share of its size (the root of one radius times the other). A square or a rectangle comes to about 0.1 and a scribble to
 * more; a hand-drawn oval with a wobble of 5 pixels in 100 stays under 0.05.
 */
export const MAX_ROUGHNESS = 0.07;
/** The strokes must go round: an arc fits an ellipse exactly, so the widest part left open may not be more than this. */
export const MAX_OPEN_DEG = 100;
/** An oval thinner than this in pixels, from the middle to the side, is a stroke along a line, or a dot. */
export const MIN_RADIUS_PX = 8;
/** About how many points the fit works with, evenly spaced along the strokes, so a slowly drawn part counts no more. */
const FIT_POINTS = 240;

/** Points at even distances along every stroke. */
function evenly(strokes: Point[][]): Point[] {
  const gaps = strokes.map(s => s.slice(1).map((q, i) => Math.hypot(q.x - s[i].x, q.y - s[i].y)));
  const step = Math.max(1, gaps.flat().reduce((sum, d) => sum + d, 0) / FIT_POINTS);
  return strokes.flatMap((s, n) => {
    const out = s.slice(0, 1);
    let since = 0;
    gaps[n].forEach((d, i) => {
      let at = step - since;
      for (; at <= d; at += step) {
        out.push({x: s[i].x + ((s[i + 1].x - s[i].x) * at) / d, y: s[i].y + ((s[i + 1].y - s[i].y) * at) / d});
      }
      since = d - (at - step);
    });
    return out;
  });
}

/** Solves the square system; null when it has no single answer. */
function solve(matrix: number[][], right: number[]): number[] | null {
  const m = matrix.map((row, i) => [...row, right[i]]);
  const n = right.length;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      pivot = Math.abs(m[row][col]) > Math.abs(m[pivot][col]) ? row : pivot;
    }
    if (Math.abs(m[pivot][col]) < 1e-9) {
      return null;
    }
    [m[col], m[pivot]] = [m[pivot], m[col]];
    for (let row = 0; row < n; row++) {
      const f = row === col ? 0 : m[row][col] / m[col][col];
      m[row] = m[row].map((v, k) => v - f * m[col][k]);
    }
  }
  return m.map((row, i) => row[n] / row[i]);
}

/**
 * The ellipse closest to the points: the curve a x² + b xy + (1 - a) y² + d x + e y + f = 0 by least squares, found again
 * with each point weighted by how steep the curve's sum is there, which makes the sum count as a distance. Null when
 * that curve is no ellipse.
 */
function closest(points: Point[]): Ellipse | null {
  const middle = {x: points.reduce((s, p) => s + p.x, 0) / points.length, y: points.reduce((s, p) => s + p.y, 0) / points.length};
  const size = Math.sqrt(points.reduce((s, p) => s + (p.x - middle.x) ** 2 + (p.y - middle.y) ** 2, 0) / points.length);
  const unit = points.map(p => ({x: (p.x - middle.x) / size, y: (p.y - middle.y) / size}));
  let weights = unit.map(() => 1);
  let found: number[] | null = null;
  for (let round = 0; round < 8; round++) {
    const sums = [0, 1, 2, 3, 4].map(() => [0, 0, 0, 0, 0]);
    const right = [0, 0, 0, 0, 0];
    unit.forEach(({x, y}, i) => {
      const row = [x * x - y * y, x * y, x, y, 1];
      row.forEach((u, j) => {
        row.forEach((v, k) => (sums[j][k] += weights[i] * u * v));
        right[j] -= weights[i] * u * y * y;
      });
    });
    found = solve(sums, right);
    if (!found) {
      return null;
    }
    const [a, b, d, e] = found;
    weights = unit.map(({x, y}) => 1 / Math.max(0.05, (2 * a * x + b * y + d) ** 2 + (b * x + 2 * (1 - a) * y + e) ** 2));
  }
  const [a, twiceB, d, e, f] = found!;
  const fitted = conicEllipse(a, twiceB / 2, 1 - a, d / 2, e / 2, f);
  return fitted && {...fitted, centre: {x: middle.x + size * fitted.centre.x, y: middle.y + size * fitted.centre.y}, a: size * fitted.a, b: size * fitted.b};
}

/** The ellipse of the curve a x² + 2b xy + c y² + 2d x + 2e y + f = 0, or null when that curve is no ellipse. */
function conicEllipse(a: number, b: number, c: number, d: number, e: number, f: number): Ellipse | null {
  const det = a * c - b * b;
  if (!(det > 0)) {
    return null;
  }
  const x = (b * e - c * d) / det;
  const y = (b * d - a * e) / det;
  const level = -(f + d * x + e * y);
  // Turned over when the whole sum is, so that a + c is positive.
  const sign = a + c > 0 ? 1 : -1;
  const half = Math.hypot((a - c) / 2, b);
  const [low, high] = [(sign * (a + c)) / 2 - half, (sign * (a + c)) / 2 + half];
  if (!(sign * level > 0 && low > 0)) {
    return null;
  }
  // The angle of the axis with the larger number in the sum, which is the shorter radius.
  const angle = Math.atan2(2 * sign * b, sign * (a - c)) / 2;
  return {centre: {x, y}, a: Math.sqrt((sign * level) / high), b: Math.sqrt((sign * level) / low), angle};
}

/** The point in the ellipse's own measure, where the ellipse is the circle of radius 1 round the middle. */
function toCircle(e: Ellipse, x: number, y: number, w: number): [number, number] {
  const [dx, dy] = [x - w * e.centre.x, y - w * e.centre.y];
  const [cos, sin] = [Math.cos(e.angle), Math.sin(e.angle)];
  return [(dx * cos + dy * sin) / e.a, (dy * cos - dx * sin) / e.b];
}

function fromCircle(e: Ellipse, u: number, v: number): Point {
  const [cos, sin] = [Math.cos(e.angle), Math.sin(e.angle)];
  return {x: e.centre.x + e.a * u * cos - e.b * v * sin, y: e.centre.y + e.a * u * sin + e.b * v * cos};
}

/** The ellipse the user meant by these pen strokes, all together; null when they are not oval enough. */
export function fitEllipse(strokes: Point[][]): Ellipse | null {
  const points = evenly(strokes.filter(s => s.length > 0));
  const e = points.length >= 8 ? closest(points) : null;
  if (!e || !(Math.min(e.a, e.b) >= MIN_RADIUS_PX)) {
    return null;
  }
  const turns: number[] = [];
  let off = 0;
  for (const p of points) {
    const [u, v] = toCircle(e, p.x, p.y, 1);
    const r = Math.hypot(u, v);
    turns.push(Math.atan2(v, u));
    // The distance along the ray from the middle, shortened to the distance square to the curve.
    const steep = Math.hypot(u / e.a, v / e.b);
    off += steep > 0 ? Math.min(((r - 1) * r) / steep, Math.min(e.a, e.b)) ** 2 : Math.min(e.a, e.b) ** 2;
  }
  turns.sort((a, b) => a - b);
  const open = Math.max(turns[0] + 2 * Math.PI - turns[turns.length - 1], ...turns.slice(1).map((t, i) => t - turns[i]));
  const rough = Math.sqrt(off / points.length) / Math.sqrt(e.a * e.b);
  return rough <= MAX_ROUGHNESS && open <= (MAX_OPEN_DEG * Math.PI) / 180 ? e : null;
}

/**
 * The angle of a stored circle or ellipse, as `ellipseAngle` gives it, in radians from the x axis towards y. NOT KNOWN:
 * neither the unit of `ellipseAngle` nor which way round it counts has been seen on a Supernote (TST-0024 looks at it).
 * It is taken to be degrees, clockwise on the page. This is the one place to change.
 */
export function storedAngleRadians(ellipseAngle: number): number {
  return (ellipseAngle * Math.PI) / 180;
}

/** A shape of the lasso that is a stored circle or ellipse, as its ellipse; null for any other shape. */
export function storedEllipse(shape: {type: string; ellipseCenterPoint?: Point | null; ellipseMajorAxisRadius?: number; ellipseMinorAxisRadius?: number; ellipseAngle?: number}): Ellipse | null {
  const {ellipseCenterPoint: centre, ellipseMajorAxisRadius: a = 0, ellipseMinorAxisRadius: b = 0} = shape;
  if ((shape.type !== 'GEO_circle' && shape.type !== 'GEO_ellipse') || !centre || !(a > 0 && b > 0)) {
    return null;
  }
  return {centre, a, b, angle: storedAngleRadians(shape.ellipseAngle ?? 0)};
}

/** A point of the page, or with w = 0 a direction: what the lines of one direction of a side run to. */
type Toward = [number, number, number];

export type Side = 'floor' | 'wall' | 'wallLeft' | 'wallRight';

/** The sides of a view, each with its two directions: "floor" covers a ceiling too. */
function sidesOf(view: Extract<GuideView, {kind: 'ok'}>): {side: Side; toward: [Toward, Toward]}[] {
  const along: Toward = [Math.cos(view.horizon), Math.sin(view.horizon), 0];
  const up: Toward = view.vertical ? [view.vertical.x, view.vertical.y, 1] : [-along[1], along[0], 0];
  const [first, second] = view.level.map((p): Toward => [p.x, p.y, 1]);
  return second
    ? [
        {side: 'floor', toward: [first, second]},
        {side: 'wallLeft', toward: [first, up]},
        {side: 'wallRight', toward: [second, up]},
      ]
    : [
        {side: 'floor', toward: [first, along]},
        {side: 'wall', toward: [first, up]},
      ];
}

/**
 * True when the line where the side disappears, through its two directions, touches or crosses the ellipse. In the
 * ellipse's own measure that line passes within 1 of the middle.
 */
function disappears(e: Ellipse, [p, q]: [Toward, Toward]): boolean {
  const [a, b] = [p, q].map(([x, y, w]) => [...toCircle(e, x, y, w), w]);
  const line = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  return Math.abs(line[2]) <= Math.hypot(line[0], line[1]);
}

/** The two lines from `toward` that touch the ellipse, each as the direction n of its touching point: n · p = 1. */
function tangents(e: Ellipse, [x, y, w]: Toward): [number, number][] {
  const [u, v] = toCircle(e, x, y, w);
  const at = Math.atan2(v, u);
  const spread = Math.acos(w / Math.hypot(u, v));
  return [at - spread, at + spread].map(t => [Math.cos(t), Math.sin(t)]);
}

/** The corners of the shape in perspective that the two directions' touching lines make round the ellipse. */
function shapeRound(e: Ellipse, [p, q]: [Toward, Toward]): Point[] {
  const [one, two] = [tangents(e, p), tangents(e, q)];
  return [
    [one[0], two[0]],
    [one[0], two[1]],
    [one[1], two[1]],
    [one[1], two[0]],
  ].map(([m, n]) => {
    const det = m[0] * n[1] - m[1] * n[0];
    return fromCircle(e, (n[1] - m[1]) / det, (m[0] - n[0]) / det);
  });
}

/** How far the point is from the ellipse, negative inside it. */
function distanceTo(e: Ellipse, x: number, y: number): number {
  const [cos, sin] = [Math.cos(e.angle), Math.sin(e.angle)];
  const [dx, dy] = [x - e.centre.x, y - e.centre.y];
  const [px, py] = [Math.abs(dx * cos + dy * sin), Math.abs(dy * cos - dx * sin)];
  // The nearest point, found in three steps from the circle of curvature at the present guess (the first quarter is enough).
  let [tx, ty] = [Math.SQRT1_2, Math.SQRT1_2];
  for (let step = 0; step < 3; step++) {
    const [ex, ey] = [((e.a * e.a - e.b * e.b) * tx ** 3) / e.a, ((e.b * e.b - e.a * e.a) * ty ** 3) / e.b];
    const reach = Math.sqrt(((e.a * tx - ex) ** 2 + (e.b * ty - ey) ** 2) / ((px - ex) ** 2 + (py - ey) ** 2 || 1));
    tx = Math.min(1, Math.max(0, ((px - ex) * reach + ex) / e.a));
    ty = Math.min(1, Math.max(0, ((py - ey) * reach + ey) / e.b));
    const length = Math.sqrt(tx * tx + ty * ty) || 1;
    [tx, ty] = [tx / length, ty / length];
  }
  const far = Math.sqrt((px - e.a * tx) ** 2 + (py - e.b * ty) ** 2);
  return (px / e.a) ** 2 + (py / e.b) ** 2 < 1 ? -far : far;
}

/** How many points of each of two ellipses are measured against the other. */
const COMPARED = 24;
const AROUND = Array.from({length: COMPARED}, (_, i) => [Math.cos((2 * Math.PI * i) / COMPARED), Math.sin((2 * Math.PI * i) / COMPARED)]);

/**
 * The squares of one side, in measures where their sides are level and upright: the point (u, v) lies at
 * (u d + v f) / (1 + k u + m v) from the rough oval's middle, where d and f are the directions towards the side's two points
 * and k and m are one over their distances, 0 for a point that is a direction. Near the middle u and v are page pixels.
 * There a shape in perspective is a plain rectangle, so its oval is an ellipse with level and upright axes: the four
 * numbers [u, v, log of half the width, log of half the height] of the rectangle.
 */
function sideOf(e: Ellipse, toward: [Toward, Toward]) {
  const [[dx, dy, k], [fx, fy, m]] = toward.map(([x, y, w]) => {
    const [vx, vy] = [x - w * e.centre.x, y - w * e.centre.y];
    const length = Math.hypot(vx, vy);
    return [vx / length, vy / length, w / length];
  });
  const det = dx * fy - fx * dy;
  /** Where a place, measured from the rough oval's middle, lies in (u, v). */
  const back = (x: number, y: number) => {
    const [p, q] = [(x * fy - fx * y) / det, (dx * y - x * dy) / det];
    const w = 1 - k * p - m * q;
    return [p / w, q / w];
  };
  /** The four corners of the rectangle, or null when it reaches the line where the side disappears. */
  const corners = ([u, v, width, height]: number[]): Point[] | null => {
    const [a, b] = [Math.exp(width), Math.exp(height)];
    const four = [[u - a, v - b], [u + a, v - b], [u + a, v + b], [u - a, v + b]];
    return four.every(([p, q]) => 1 + k * p + m * q > 0)
      ? four.map(([p, q]) => ({x: e.centre.x + (p * dx + q * fx) / (1 + k * p + m * q), y: e.centre.y + (p * dy + q * fy) / (1 + k * p + m * q)}))
      : null;
  };
  /** The rectangle's oval on the page, measured from the rough oval's middle. */
  const ellipse = ([u, v, width, height]: number[]): Ellipse | null => {
    const [a, b] = [Math.exp(width), Math.exp(height)];
    if (!(1 + k * u + m * v > Math.hypot(k * a, m * b))) {
      return null;
    }
    // The rows that give u, v and the weight back from a page point, up to one common factor.
    const rows = [
      [fy, -fx, 0],
      [-dy, dx, 0],
      [m * dy - k * fy, k * fx - m * dx, det],
    ];
    // ((u - u0 w) / a)² + ((v - v0 w) / b)² - w² = 0
    const terms = [rows[0].map((n, i) => (n - u * rows[2][i]) / a), rows[1].map((n, i) => (n - v * rows[2][i]) / b), rows[2]];
    const sum = (i: number, j: number) => terms[0][i] * terms[0][j] + terms[1][i] * terms[1][j] - terms[2][i] * terms[2][j];
    return conicEllipse(sum(0, 0), sum(0, 1), sum(1, 1), sum(0, 2), sum(1, 2), sum(2, 2));
  };
  /**
   * How the flat square lands on this rectangle, for its oval. It goes by the corners where all four are on the near side of
   * the line where the side disappears. One can lie past it while the oval, inside the rectangle's sides, does not: then
   * the map above gives the landing straight, with no corner worked out (TASK-0181).
   */
  const landing = (numbers: number[]): Landing | null => {
    const four = corners(numbers);
    if (four) {
      return landingOn(four);
    }
    const [u, v, width, height] = numbers;
    const [a, b] = [Math.exp(width), Math.exp(height)];
    const size = Math.max(e.a, e.b);
    // The flat square (s, t) lies at (u - a + 2a s, v - b + 2b t) in (u, v), and from there on the page as above.
    const [left, top] = [u - a, v - b];
    const row = (along: number, across: number) => [(2 * a * along) / size, (2 * b * across) / size, (left * along + top * across) / size];
    return {map: [row(dx, fx), row(dy, fy), [2 * a * k, 2 * b * m, 1 + k * left + m * top]], middle: e.centre, size};
  };
  return {back, corners, ellipse, landing};
}

/**
 * The oval of this side closest to the rough one, measured both ways: from points of each to the other. Least squares over
 * the four numbers of the rectangle (Levenberg-Marquardt), from each of the starts, so it does not stop in a poor minimum.
 */
function closestOn(e: Ellipse, toward: [Toward, Toward]): {landing: Landing; size: number; off: number} | null {
  const side = sideOf(e, toward);
  const rough = {...e, centre: {x: 0, y: 0}};
  const points = AROUND.map(([u, v]) => fromCircle(rough, u, v));
  const misses = (numbers: number[]): number[] | null => {
    const oval = side.ellipse(numbers);
    if (!oval) {
      return null;
    }
    return [...points.map(p => distanceTo(oval, p.x, p.y)), ...AROUND.map(([u, v]) => { const p = fromCircle(oval, u, v); return distanceTo(rough, p.x, p.y); })];
  };
  const squares = (r: number[]) => r.reduce((sum, v) => sum + v * v, 0);
  /** The rectangle round some places, each measured from the rough oval's middle. */
  const round = (places: Point[]) => {
    const [us, vs] = [0, 1].map(i => places.map(p => side.back(p.x, p.y)[i]));
    return [(Math.min(...us) + Math.max(...us)) / 2, (Math.min(...vs) + Math.max(...vs)) / 2, Math.log((Math.max(...us) - Math.min(...us)) / 2), Math.log((Math.max(...vs) - Math.min(...vs)) / 2)];
  };
  const mean = Math.log(Math.sqrt(e.a * e.b));
  const touching = shapeRound(e, toward).map(p => ({x: p.x - e.centre.x, y: p.y - e.centre.y}));
  const starts = [[0, 0, mean, mean], round(points)];
  // Near the line where the side disappears the four touching lines meet far off: no place to start from.
  if (touching.every(p => Math.hypot(p.x, p.y) <= 3 * Math.max(e.a, e.b))) {
    starts.push(round(touching));
  }
  let best: {numbers: number[]; sum: number} | null = null;
  for (let numbers of starts) {
    let found = misses(numbers);
    let damping = 1e-3;
    for (let step = 0; found && step < 40 && damping < 1e6; step++) {
      const sum = squares(found);
      const moves = numbers.map((n, i) => (i < 2 ? 0.01 : 1e-4));
      const columns = numbers.map((n, i) => misses(numbers.map((v, j) => (j === i ? v + moves[i] : v)))?.map((v, k) => (v - found![k]) / moves[i]));
      if (columns.some(c => !c)) {
        break;
      }
      const matrix = columns.map((c, i) => columns.map((d, j) => c!.reduce((s, v, k) => s + v * d![k], 0) * (i === j ? 1 + damping : 1)));
      const change = solve(matrix, columns.map(c => -c!.reduce((s, v, k) => s + v * found![k], 0)));
      const next = change && numbers.map((n, i) => n + change[i]);
      const then = next && misses(next);
      if (then && squares(then) < sum) {
        numbers = next!;
        found = then;
        damping /= 10;
        if (sum - squares(then) < 1e-3 * sum) {
          break;
        }
      } else {
        damping *= 10;
      }
    }
    if (found && (!best || squares(found) < best.sum)) {
      best = {numbers, sum: squares(found)};
    }
  }
  const oval = best && side.ellipse(best.numbers);
  const landing = best && side.landing(best.numbers);
  return best && oval && landing ? {landing, size: Math.max(oval.a, oval.b) / Math.max(e.a, e.b), off: Math.sqrt(best.sum / (2 * COMPARED))} : null;
}

/** A result whose longest radius is under this share of the rough oval's, or over the next, is not what was drawn. */
export const MIN_SIZE = 2 / 3;
export const MAX_SIZE = 3 / 2;

/**
 * The oval put right for every side of the view that can hold it, the one closest to the rough oval first. A side is left
 * out when the ellipse reaches the line where the side disappears, or when even its closest oval is much larger or smaller.
 */
export function correctedOvals(e: Ellipse, view: Extract<GuideView, {kind: 'ok'}>): {side: Side; oval: Oval}[] {
  return sidesOf(view)
    .flatMap(({side, toward}) => {
      const found = disappears(e, toward) ? null : closestOn(e, toward);
      const oval = found && found.size >= MIN_SIZE && found.size <= MAX_SIZE ? ovalAt(found.landing) : null;
      return found && oval ? [{side, oval, off: found.off}] : [];
    })
    .sort((a, b) => a.off - b.off)
    .map(({side, oval}) => ({side, oval}));
}
