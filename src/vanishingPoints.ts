/**
 * The vanishing points of the straight guides on the page, worked out from the guide lines themselves (FEAT-0024,
 * "Option 2"). The guides do not store their points, and a drawing may have been moved, so nothing else is used.
 * Pure maths; nothing here imports sn-plugin-lib. Coordinates are page pixels: origin top-left, x to the right, y down.
 */
import {isVerticalPoint} from './guides';
import type {Point, Rect} from './perspective';

/** One guide line as the page holds it: a pen stroke or a straight line element with this plugin's tag. */
export type GuideElement = {
  drawingId: string;
  part: string;
  points: Point[];
  /** The place in the list from getElements, which is the order the Supernote paints in. */
  order: number;
};

/**
 * The view a drawing was made for: the one or two points on the horizon (left one first), the point above or below when
 * there is one, and the lean of the horizon in radians. Or why the drawing gives none: no guides at all, curved guides,
 * no point found, three or more points on the horizon, only a point above or below, or more than one of those.
 */
export type GuideView =
  | {kind: 'ok'; level: Point[]; vertical: Point | null; horizon: number; drawingId: string}
  | {kind: 'noGuides' | 'curved' | 'noPoints' | 'manyLevel' | 'onlyVertical' | 'manyVertical'};

/** A line: its middle, its unit direction and its length. */
type Line = {mid: Point; dir: Point; length: number};

/**
 * A line runs to a point when its ends are within this many pixels of the straight line from its middle to the point.
 * Rounding to whole pixels moves an end by up to 0.71 pixel, so two ends by up to 1.4.
 */
const RUNS_TO_PX = 2;
/** The looser limit while a point is still a first guess from two lines. */
const GUESS_PX = 3;
/** A point takes at least this many lines: any two lines cross somewhere. */
const MIN_LINES = 3;
/** Two pieces within this many pixels of one straight line are one guide, cut by a panel's edge or drawn twice. */
const SAME_LINE_PX = 1.5;
/**
 * The bounds of the work, which the Supernote does many times slower than a Mac. Of each kind of guide the MAX_PIECES longest
 * pieces are read and joined into at most MAX_LINES lines; a first guess of a point comes from two of GUESS_LINES lines
 * and is counted over at most COUNT_LINES. What is guessed from and counted over is spread evenly over the directions, so
 * every point keeps its share. At most MAX_POINTS points are looked for: more than three are refused anyway. The horizon
 * is one line, so its pieces are joined into at most MAX_HORIZONS. The floor grid and the upright lines only give a
 * direction, so they are not joined at all.
 */
const MAX_PIECES = 1500;
const MAX_LINES = 400;
const GUESS_LINES = 32;
const COUNT_LINES = 120;
const MAX_POINTS = 4;
const MAX_HORIZONS = 8;
/**
 * The most times a line is compared with a line or a point to find the points of one drawing: 1,200,000 to join the pieces,
 * 24,000 for the horizon and 250,000 to find the points, whatever is on the page.
 */
export const MAX_COMPARISONS = 1600000;
let comparisons = 0;
/** However far along, a piece this many pixels from a line is another line. */
const SAME_PIECE_MOST_PX = 6;
/** A point is on the horizon line when that line passes it within this share of its distance from the drawing's middle. */
const ON_HORIZON = 0.02;

function lineOf(a: Point, b: Point): Line | null {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  return length >= 1 ? {mid: {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2}, dir: {x: (b.x - a.x) / length, y: (b.y - a.y) / length}, length} : null;
}

/** How far `p` is from the line, made longer without end. */
const offLine = (l: Line, p: Point) => {
  comparisons++;
  return Math.abs(l.dir.x * (p.y - l.mid.y) - l.dir.y * (p.x - l.mid.x));
};

/**
 * How far the line's ends are from the straight line that runs from its middle to `p`. For a point within the line's own
 * reach, as a line through the point from both sides has it, that is how far the point lies from the line.
 */
function miss(l: Line, p: Point): number {
  const away = Math.hypot(p.x - l.mid.x, p.y - l.mid.y);
  return offLine(l, p) * (away > l.length / 2 ? l.length / 2 / away : 1);
}

const endsOf = (l: Line) => [-1, 1].map(s => ({x: l.mid.x + (s * l.dir.x * l.length) / 2, y: l.mid.y + (s * l.dir.y * l.length) / 2}));

/** The one line through pieces that lie along one straight line: least squares of their ends, from the first to the last. */
function through(pieces: Line[]): Line {
  const ends = pieces.flatMap(l => endsOf(l).map(p => ({...p, weight: l.length})));
  const total = ends.reduce((s, p) => s + p.weight, 0);
  const mid = {x: ends.reduce((s, p) => s + p.weight * p.x, 0) / total, y: ends.reduce((s, p) => s + p.weight * p.y, 0) / total};
  const lean = directionOf(ends.map(p => {
    const length = Math.hypot(p.x - mid.x, p.y - mid.y);
    // Weighted by the square of its distance from the middle, as least squares weighs an end.
    return {mid, dir: length > 0 ? {x: (p.x - mid.x) / length, y: (p.y - mid.y) / length} : {x: 1, y: 0}, length: p.weight * length * length};
  }));
  const dir = {x: Math.cos(lean), y: Math.sin(lean)};
  const along = ends.map(p => (p.x - mid.x) * dir.x + (p.y - mid.y) * dir.y);
  const [low, high] = [Math.min(...along), Math.max(...along)];
  return {mid: {x: mid.x + (dir.x * (low + high)) / 2, y: mid.y + (dir.y * (low + high)) / 2}, dir, length: high - low};
}

/** At most `count` of the lines, evenly spaced in the order of their directions. */
function spread(lines: Line[], count: number): Line[] {
  if (lines.length <= count) {
    return lines;
  }
  const byDirection = [...lines].sort((p, q) => Math.atan(p.dir.y / p.dir.x) - Math.atan(q.dir.y / q.dir.x));
  return Array.from({length: count}, (_, i) => byDirection[Math.floor((i * lines.length) / count)]);
}

const piecesOf = (elements: GuideElement[]) => elements.flatMap(l => lineOf(l.points[0], l.points[1]) ?? []);

/**
 * The straight lines the elements lie along: the pieces of a guide cut by a panel's edge become one line, so they count
 * once and make no point by themselves.
 */
function linesOf(elements: GuideElement[], most = MAX_LINES): Line[] {
  const pieces = piecesOf(elements).sort((p, q) => q.length - p.length).slice(0, MAX_PIECES);
  const joined: {pieces: Line[]; line: Line}[] = [];
  for (const piece of pieces) {
    const ends = endsOf(piece);
    // Rounding tips a short line, so further along it its own pieces may lie a little further from it.
    const same = joined.find(({line}) =>
      ends.every(end => offLine(line, end) <= Math.min(SAME_PIECE_MOST_PX, SAME_LINE_PX + Math.hypot(end.x - line.mid.x, end.y - line.mid.y) / line.length)),
    );
    if (same) {
      same.pieces.push(piece);
      same.line = through(same.pieces);
    } else if (joined.length < most) {
      joined.push({pieces: [piece], line: piece});
    }
  }
  return joined.map(({line}) => line);
}

function meet(p: Line, q: Line): Point | null {
  const den = p.dir.x * q.dir.y - p.dir.y * q.dir.x;
  if (Math.abs(den) < 1e-9) {
    return null;
  }
  const t = ((q.mid.x - p.mid.x) * q.dir.y - (q.mid.y - p.mid.y) * q.dir.x) / den;
  return {x: p.mid.x + t * p.dir.x, y: p.mid.y + t * p.dir.y};
}

/**
 * The point that misses the lines least, starting from `guess`: least squares of `miss`, found again a few times because
 * the weight of a line depends on how far away the point is.
 */
function fitPoint(lines: Line[], guess: Point): Point {
  let p = guess;
  for (let round = 0; round < 6; round++) {
    let [sxx, sxy, syy, bx, by] = [0, 0, 0, 0, 0];
    for (const l of lines) {
      const weight = (l.length / Math.max(l.length, Math.hypot(p.x - l.mid.x, p.y - l.mid.y))) ** 2;
      const [nx, ny] = [-l.dir.y, l.dir.x];
      // Measured from the present guess, so that a point far off the page loses no accuracy.
      const c = nx * (l.mid.x - p.x) + ny * (l.mid.y - p.y);
      sxx += weight * nx * nx;
      sxy += weight * nx * ny;
      syy += weight * ny * ny;
      bx += weight * c * nx;
      by += weight * c * ny;
    }
    const det = sxx * syy - sxy * sxy;
    if (!(det > 0)) {
      break;
    }
    p = {x: p.x + (syy * bx - sxy * by) / det, y: p.y + (sxx * by - sxy * bx) / det};
  }
  return p;
}

/** The points the lines run to: the one with the most lines first, then the next among the lines left over. */
function pointsOf(lines: Line[]): Point[] {
  const points: Point[] = [];
  let left = lines;
  while (left.length >= MIN_LINES && points.length < MAX_POINTS) {
    let best: {at: Point; count: number; off: number} | null = null;
    const [guessing, counting] = [spread(left, GUESS_LINES), spread(left, COUNT_LINES)];
    for (let i = 0; i < guessing.length; i++) {
      for (let j = i + 1; j < guessing.length; j++) {
        const at = meet(guessing[i], guessing[j]);
        if (!at) {
          continue;
        }
        let [count, off] = [0, 0];
        for (const l of counting) {
          const m = miss(l, at);
          if (m <= GUESS_PX) {
            count++;
            off += m;
          }
        }
        if (!best || count > best.count || (count === best.count && off < best.off)) {
          best = {at, count, off};
        }
      }
    }
    if (!best || best.count < MIN_LINES) {
      break;
    }
    const near = (p: Point, px: number) => left.filter(l => miss(l, p) <= px);
    let at = fitPoint(near(best.at, GUESS_PX), best.at);
    at = fitPoint(near(at, RUNS_TO_PX), at);
    const taken = new Set(near(at, RUNS_TO_PX));
    if (taken.size < MIN_LINES) {
      break;
    }
    points.push(at);
    left = left.filter(l => !taken.has(l));
  }
  // A point found early may have taken lines of a later one. Every line now counts only for the point it misses least.
  for (let round = 0; round < 3; round++) {
    const own = points.map((): Line[] => []);
    for (const l of lines) {
      const misses = points.map(p => miss(l, p));
      const least = Math.min(...misses);
      if (least <= RUNS_TO_PX) {
        own[misses.indexOf(least)].push(l);
      }
    }
    points.forEach((p, i) => (points[i] = own[i].length >= 2 ? fitPoint(own[i], p) : p));
  }
  return points;
}

/** The direction the lines share, from -90 to 90 degrees in radians: doubling the angle makes both ways of a line one. */
function directionOf(lines: Line[]): number {
  let [c, s] = [0, 0];
  for (const l of lines) {
    c += l.length * (l.dir.x * l.dir.x - l.dir.y * l.dir.y);
    s += l.length * 2 * l.dir.x * l.dir.y;
  }
  return Math.atan2(s, c) / 2;
}

function boundsOf(points: Point[]): Rect {
  const xs = points.map(p => p.x);
  const ys = points.map(p => p.y);
  return {left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys)};
}

export function guideView(elements: GuideElement[], around: Point, work?: {comparisons: number}): GuideView {
  comparisons = 0;
  const view = viewOf(elements, around);
  if (work) {
    work.comparisons = comparisons;
  }
  return view;
}

/**
 * The view of the drawing that counts for something at `around`: of the drawings whose lines lie around that place, else
 * of all of them, the one painted last. Ovals are no guide lines, so a drawing of only ovals does not count.
 */
function viewOf(elements: GuideElement[], around: Point): GuideView {
  const drawings = new Map<string, GuideElement[]>();
  for (const el of elements) {
    if (el.part !== 'oval' && el.points.length >= 2) {
      const lines = drawings.get(el.drawingId);
      if (lines) {
        lines.push(el);
      } else {
        drawings.set(el.drawingId, [el]);
      }
    }
  }
  const all = [...drawings.values()].map(lines => ({lines, bounds: boundsOf(lines.flatMap(l => l.points)), last: Math.max(...lines.map(l => l.order))}));
  const holding = all.filter(({bounds: b}) => around.x >= b.left && around.x <= b.right && around.y >= b.top && around.y <= b.bottom);
  const chosen = (holding.length > 0 ? holding : all).sort((a, b) => b.last - a.last)[0];
  if (!chosen) {
    return {kind: 'noGuides'};
  }
  // Every curved drawing has an arc, and an arc has more than two points.
  if (chosen.lines.some(l => l.points.length > 2)) {
    return {kind: 'curved'};
  }
  const ofPart = (part: string) => chosen.lines.filter(l => l.part === part);
  const horizons = linesOf(ofPart('horizon'), MAX_HORIZONS);
  const fans = linesOf(ofPart('guide'));
  const points = pointsOf(fans);
  const {bounds} = chosen;
  const middle = {x: (bounds.left + bounds.right) / 2, y: (bounds.top + bounds.bottom) / 2};
  const isLevel = (p: Point) =>
    horizons.length > 0
      ? horizons.some(h => offLine(h, p) <= ON_HORIZON * Math.hypot(p.x - middle.x, p.y - middle.y))
      : !isVerticalPoint(bounds, p);
  // The horizon runs through the point too, which steadies a point whose own lines are nearly parallel.
  const level = points
    .filter(isLevel)
    .map(p => {
      const runs = (q: Point) => fans.filter(l => miss(l, q) <= RUNS_TO_PX && points.every(o => o === q || miss(l, q) <= miss(l, o)));
      return fitPoint([...runs(p), ...horizons.filter(h => miss(h, p) <= RUNS_TO_PX)], p);
    })
    .sort((p, q) => p.x - q.x);
  const vertical = points.filter(p => !isLevel(p));
  if (points.length === 0) {
    return {kind: 'noPoints'};
  }
  if (level.length > 2) {
    return {kind: 'manyLevel'};
  }
  if (level.length === 0) {
    return {kind: 'onlyVertical'};
  }
  if (vertical.length > 1) {
    return {kind: 'manyVertical'};
  }
  // With one point the lean is read from what shows it: the horizon, the floor grid's lines, or the upright lines.
  const grid = piecesOf(ofPart('grid'));
  const uprights = piecesOf(ofPart('vertical'));
  const lean =
    level.length === 2
      ? Math.atan((level[1].y - level[0].y) / (level[1].x - level[0].x))
      : horizons.length > 0
        ? directionOf(horizons)
        : grid.length > 0
          ? directionOf(grid)
          : uprights.length > 0
            ? directionOf(uprights.map(l => ({...l, dir: {x: -l.dir.y, y: l.dir.x}})))
            : 0;
  return {kind: 'ok', level, vertical: vertical[0] ?? null, horizon: lean, drawingId: chosen.lines[0].drawingId};
}
