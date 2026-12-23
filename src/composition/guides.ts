/**
 * The composition guides, as pure functions of a rectangle. Each gives lines as lists of points: two points for a
 * straight line, many for a curve. No Supernote APIs here, so it can be unit-tested. Coordinates are page pixels.
 */
import type {Point, Rect} from '../geometry';
import {curveSteps} from '../guides';

export type GuideId = 'thirds' | 'golden' | 'spiral' | 'squares' | 'centre' | 'triangles' | 'armature' | 'grid';
/** What a line is part of; it goes into the line's tag, so it is one plain word. */
export type GuidePart =
  | 'thirds'
  | 'golden'
  | 'spiral'
  | 'boxes'
  | 'squares'
  | 'centre'
  | 'triangles'
  | 'armature'
  | 'grid';
export type GuideLine = {part: GuidePart; points: Point[]};

/** The golden ratio, 1.618…. */
export const PHI = (1 + Math.sqrt(5)) / 2;
/** The golden section divides a side at these shares of its length. */
export const GOLDEN_LOW = 0.382;
export const GOLDEN_HIGH = 0.618;

/** The x at a share of the rectangle's width, and the y at a share of its height. */
const across = (r: Rect, t: number): number => r.left + t * (r.right - r.left);
const down = (r: Rect, t: number): number => r.top + t * (r.bottom - r.top);

/** The lines that cut a rectangle at the given shares of its width and of its height: two across, two down. */
function crossLines(rect: Rect, shares: [number, number], part: GuidePart): GuideLine[] {
  const lines: GuideLine[] = [];
  for (const t of shares) {
    const x = across(rect, t);
    lines.push({part, points: [{x, y: rect.top}, {x, y: rect.bottom}]});
  }
  for (const t of shares) {
    const y = down(rect, t);
    lines.push({part, points: [{x: rect.left, y}, {x: rect.right, y}]});
  }
  return lines;
}

/** Rule of thirds: 4 lines, at a third and two thirds of the width and of the height. */
export function thirdsLines(rect: Rect): GuideLine[] {
  return crossLines(rect, [1 / 3, 2 / 3], 'thirds');
}

/** Golden section: 4 lines, at 0.382 and 0.618 of the width and of the height. */
export function goldenLines(rect: Rect): GuideLine[] {
  return crossLines(rect, [GOLDEN_LOW, GOLDEN_HIGH], 'golden');
}

// ---- The golden spiral ---------------------------------------------------------------------------------------------

/** The corner of the frame where the curve starts. */
export type Corner = 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';
export const CORNERS: Corner[] = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];
/**
 * Which side the first square is cut off. 'long': the golden rectangle is turned the way the frame is, so the first
 * square is cut off an end of the frame's long side, and this is the usual golden spiral. 'short': the golden rectangle
 * is turned the other way and stretched to fill the frame, so the first square is cut off an end of the short side.
 */
export type SpiralDirection = 'long' | 'short';
export const SPIRAL_DIRECTIONS: SpiralDirection[] = ['long', 'short'];
/**
 * Where the spiral starts and which way it turns. With `eye` set, the spiral is placed on that point instead of filling
 * the panel: its eye, the point the spiral winds in to, lies on `eye`. It is then a true shape, as large as fits in the
 * panel with its eye there, times `size` (1 when not set).
 */
export type SpiralChoice = {corner: Corner; direction: SpiralDirection; eye?: Point; size?: number};
export const SPIRAL_DEFAULT: SpiralChoice = {corner: 'bottomLeft', direction: 'long'};

/** 'fill': the spiral is stretched to fill the panel. 'true': the golden rectangle keeps its 1.618, as large as fits, centred. */
export type SpiralShape = 'fill' | 'true';
/**
 * How the spiral is drawn besides its corner and direction: the lines that cut the squares off, on or off, and the shape.
 * `curve` off leaves out the curve; it is on when not set.
 */
export type SpiralLook = {squares: boolean; shape: SpiralShape; curve?: boolean};
export const SPIRAL_LOOK_DEFAULT: SpiralLook = {squares: true, shape: 'fill'};

/** What the spiral draws: the curve and its squares, the curve alone, or the squares alone. */
export type SpiralDraw = 'both' | 'spiral' | 'squares';
export const SPIRAL_DRAWS: SpiralDraw[] = ['both', 'spiral', 'squares'];
export const SPIRAL_DRAW_DEFAULT: SpiralDraw = 'both';

/** The look of a spiral that draws `draw` in this shape. */
export function spiralLookFor(draw: SpiralDraw, shape: SpiralShape): SpiralLook {
  return {squares: draw !== 'spiral', shape, curve: draw !== 'squares'};
}
/** How large the spiral on the cross is, as a share of the largest that fits: Full, Three quarters or Half. */
export const SPIRAL_SIZES = [1, 0.75, 0.5];

/** How many squares the spiral is built from. */
export const SPIRAL_SQUARES = 8;
/**
 * The largest radius a quarter circle of the spiral can have on the page: the long side of a full page, 1920 x 2560.
 * The first quarter has it when the spiral is stretched to fill a full page with its first square cut off the short side.
 * Each next quarter's radius is at most the one before divided by PHI.
 */
const LARGEST_SPIRAL_RADIUS = 2560;

type UnitSpiral = {curve: Point[]; dividers: [Point, Point][]; eye: Point};

/**
 * The spiral in a golden rectangle that is wide, laid in the unit square: x runs 0 to 1 over the long side and y 0 to 1
 * over the short side. The first square is cut off the left end, and the curve starts at the bottom left corner and
 * winds clockwise, as seen on the page. Each square is cut off the next side in turn (left, top, right, bottom) and holds a
 * quarter circle from the corner where the last one ended, so the curve is continuous from square to square. The
 * dividers are the lines that cut the squares off.
 *
 * The quarter circles get 57, 45, 35, 28, 22, 17, 14 and 11 straight pieces: enough for each one at the largest it can
 * be on the page (`curveSteps`). A stretched quarter circle is off by no more than a circle of its longer radius.
 */
function unitSpiral(): UnitSpiral {
  let x0 = 0;
  let y0 = 0;
  let x1 = PHI;
  let y1 = 1;
  const curve: Point[] = [];
  const dividers: [Point, Point][] = [];
  const norm = (p: Point): Point => ({x: p.x / PHI, y: p.y});
  const arc = (c: Point, from: Point, to: Point, steps: number) => {
    const r = Math.hypot(from.x - c.x, from.y - c.y);
    const a0 = Math.atan2(from.y - c.y, from.x - c.x);
    let sweep = Math.atan2(to.y - c.y, to.x - c.x) - a0;
    while (sweep > Math.PI) {
      sweep -= 2 * Math.PI;
    }
    while (sweep <= -Math.PI) {
      sweep += 2 * Math.PI;
    }
    if (curve.length === 0) {
      curve.push(norm(from));
    }
    for (let i = 1; i < steps; i++) {
      const a = a0 + (sweep * i) / steps;
      curve.push(norm({x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a)}));
    }
    curve.push(norm(to));
  };
  for (let k = 0; k < SPIRAL_SQUARES; k++) {
    const steps = curveSteps(LARGEST_SPIRAL_RADIUS / PHI ** k, Math.PI / 2);
    switch (k % 4) {
      case 0: {
        const s = y1 - y0;
        arc({x: x0 + s, y: y1}, {x: x0, y: y1}, {x: x0 + s, y: y0}, steps);
        dividers.push([norm({x: x0 + s, y: y0}), norm({x: x0 + s, y: y1})]);
        x0 += s;
        break;
      }
      case 1: {
        const s = x1 - x0;
        arc({x: x0, y: y0 + s}, {x: x0, y: y0}, {x: x1, y: y0 + s}, steps);
        dividers.push([norm({x: x0, y: y0 + s}), norm({x: x1, y: y0 + s})]);
        y0 += s;
        break;
      }
      case 2: {
        const s = y1 - y0;
        arc({x: x1 - s, y: y0}, {x: x1, y: y0}, {x: x1 - s, y: y1}, steps);
        dividers.push([norm({x: x1 - s, y: y0}), norm({x: x1 - s, y: y1})]);
        x1 -= s;
        break;
      }
      default: {
        const s = x1 - x0;
        arc({x: x1, y: y1 - s}, {x: x1, y: y1}, {x: x0, y: y1 - s}, steps);
        dividers.push([norm({x: x0, y: y1 - s}), norm({x: x1, y: y1 - s})]);
        y1 -= s;
      }
    }
  }
  return {curve, dividers, eye: unitEye()};
}

/**
 * The eye of the unit spiral: the point the spiral winds in to, if its squares went on for ever. It is not the end of
 * the last quarter circle, which stops after SPIRAL_SQUARES squares. One step of the spiral (from one square to the next)
 * turns it a quarter and makes it 1.618 times smaller, and the eye is the one point that step leaves in its place. The
 * step is worked out from the first three corners the curve passes, (0, 1), (1, 0) and (1.618, 0.618), with points as
 * complex numbers: z goes to a z + b, and the eye is b / (1 - a). It is not found by cutting squares off over and over,
 * because each cut subtracts two numbers that are nearly equal, and the error grows 1.618 times with each cut.
 */
function unitEye(): Point {
  type C = {re: number; im: number};
  const sub = (p: C, q: C): C => ({re: p.re - q.re, im: p.im - q.im});
  const mul = (p: C, q: C): C => ({re: p.re * q.re - p.im * q.im, im: p.re * q.im + p.im * q.re});
  const div = (p: C, q: C): C => {
    const n = q.re * q.re + q.im * q.im;
    return {re: (p.re * q.re + p.im * q.im) / n, im: (p.im * q.re - p.re * q.im) / n};
  };
  const c0 = {re: 0, im: 1};
  const c1 = {re: 1, im: 0};
  const c2 = {re: PHI, im: PHI - 1};
  const a = div(sub(c2, c1), sub(c1, c0));
  const b = sub(c1, mul(a, c0));
  const eye = div(b, sub({re: 1, im: 0}, a));
  return {x: eye.re / PHI, y: eye.im};
}

const UNIT = unitSpiral();

/**
 * How the unit spiral is laid in its frame: `turn` puts it on its side (x and y swap), then `flipX` and `flipY` mirror it.
 * The golden rectangle is turned the way the panel is (wide or tall; a square panel counts as wide) for the long-side
 * direction, and the other way for the short-side direction.
 */
type Orientation = {turn: boolean; flipX: boolean; flipY: boolean};

function orientation(rect: Rect, choice: SpiralChoice): Orientation {
  const wide = rect.right - rect.left >= rect.bottom - rect.top;
  // The unit spiral is built wide. It is turned on its side for a tall panel, and for the short-side direction of either.
  const turn = wide ? choice.direction === 'short' : choice.direction === 'long';
  const start = UNIT.curve[0];
  const first = turn ? {x: start.y, y: start.x} : start;
  const wantRight = choice.corner === 'topRight' || choice.corner === 'bottomRight';
  const wantBottom = choice.corner === 'bottomLeft' || choice.corner === 'bottomRight';
  return {turn, flipX: (first.x > 0.5) !== wantRight, flipY: (first.y > 0.5) !== wantBottom};
}

/** A point of the unit spiral as shares of its frame's width and height: turned and mirrored. */
function inFrame(o: Orientation, p: Point): Point {
  const q = o.turn ? {x: p.y, y: p.x} : p;
  return {x: o.flipX ? 1 - q.x : q.x, y: o.flipY ? 1 - q.y : q.y};
}

/** The width and height of the golden rectangle at scale 1: 1.618 by 1 when wide, 1 by 1.618 when turned. */
const goldenSides = (turn: boolean) => (turn ? {w: 1, h: PHI} : {w: PHI, h: 1});

/**
 * The rectangle with each side moved back inside the panel. A side worked out to touch the panel's edge can land a
 * rounding error outside it, such as y 39.99999999999999 for an edge at 40, and the cut to the panel's cells would then
 * break the curve in two there. The move is far less than a pixel.
 */
function keptInside(f: Rect, rect: Rect): Rect {
  return {left: Math.max(f.left, rect.left), top: Math.max(f.top, rect.top), right: Math.min(f.right, rect.right), bottom: Math.min(f.bottom, rect.bottom)};
}

/** The largest golden rectangle, turned as `turn` says, that fits in the panel, centred in it. */
function trueFrame(rect: Rect, turn: boolean): Rect {
  const {w, h} = goldenSides(turn);
  const s = Math.min((rect.right - rect.left) / w, (rect.bottom - rect.top) / h);
  const cx = (rect.left + rect.right) / 2;
  const cy = (rect.top + rect.bottom) / 2;
  return keptInside({left: cx - (s * w) / 2, top: cy - (s * h) / 2, right: cx + (s * w) / 2, bottom: cy + (s * h) / 2}, rect);
}

/**
 * The scale of the largest golden rectangle, laid as `o` says, whose eye lies on `eye` and which fits in the panel. It
 * is worked out from where the eye sits in the unit spiral, with no spiral built. 0 when the eye is not inside the panel.
 */
function largestScale(rect: Rect, o: Orientation, eye: Point): number {
  const e = inFrame(o, UNIT.eye);
  const {w, h} = goldenSides(o.turn);
  const s = Math.min(
    (eye.x - rect.left) / (e.x * w),
    (rect.right - eye.x) / ((1 - e.x) * w),
    (eye.y - rect.top) / (e.y * h),
    (rect.bottom - eye.y) / ((1 - e.y) * h),
  );
  return Number.isFinite(s) && s > 0 ? s : 0;
}

/**
 * The rectangle the spiral fills, in page pixels. With an eye: the golden rectangle whose eye lies on it, as large as
 * fits times the size (a centred true shape when the eye is not inside the panel). Otherwise the panel itself for Fill
 * panel, or the largest golden rectangle centred in it for True shape.
 */
function frameFor(rect: Rect, o: Orientation, choice: SpiralChoice, look: SpiralLook): Rect {
  if (choice.eye) {
    const s = largestScale(rect, o, choice.eye) * (choice.size ?? 1);
    if (s > 0) {
      const e = inFrame(o, UNIT.eye);
      const {w, h} = goldenSides(o.turn);
      const left = choice.eye.x - e.x * s * w;
      const top = choice.eye.y - e.y * s * h;
      return keptInside({left, top, right: left + s * w, bottom: top + s * h}, rect);
    }
    return trueFrame(rect, o.turn);
  }
  return look.shape === 'true' ? trueFrame(rect, o.turn) : rect;
}

/** The rectangle the spiral fills in a panel, in page pixels (see `frameFor`). */
export function spiralFrame(rect: Rect, choice: SpiralChoice = SPIRAL_DEFAULT, look: SpiralLook = SPIRAL_LOOK_DEFAULT): Rect {
  return frameFor(rect, orientation(rect, choice), choice, look);
}

/** The function that puts a point of the unit spiral in its place on the page. */
function spiralPlacer(rect: Rect, choice: SpiralChoice, look: SpiralLook): (p: Point) => Point {
  const o = orientation(rect, choice);
  const frame = frameFor(rect, o, choice, look);
  return p => {
    const q = inFrame(o, p);
    return {x: across(frame, q.x), y: down(frame, q.y)};
  };
}

/**
 * The spiral and its squares for one corner and direction. With Fill panel it is stretched to fill the rectangle; with
 * True shape, or an eye in `choice`, it keeps the golden rectangle's 1.618 (see `spiralFrame`). The golden rectangle is
 * turned the way the rectangle is (wide or tall; a square counts as wide) for the long-side direction. The 4 corners and 2
 * directions give 8 orientations, all different. Returns the curve as one line, unless `look.curve` is off; then, unless
 * `look.squares` is off, one line for each square that is cut off and the sides of the golden rectangle that are not on
 * the panel's edge.
 */
export function spiralLines(rect: Rect, choice: SpiralChoice = SPIRAL_DEFAULT, look: SpiralLook = SPIRAL_LOOK_DEFAULT): GuideLine[] {
  const place = spiralPlacer(rect, choice, look);
  const curve: GuideLine[] = look.curve === false ? [] : [{part: 'spiral', points: UNIT.curve.map(place)}];
  if (!look.squares) {
    return curve;
  }
  const squares = UNIT.dividers.map((d): GuideLine => ({part: 'boxes', points: [place(d[0]), place(d[1])]}));
  return [...curve, ...squares, ...frameSides(spiralFrame(rect, choice, look), rect)];
}

/**
 * The sides of the spiral's golden rectangle that do not lie on the panel's edge, so the squares are closed where the
 * panel's own edge does not close them. Fill panel gives none: there the rectangle is the panel.
 */
function frameSides(frame: Rect, rect: Rect): GuideLine[] {
  const off = (a: number, b: number): boolean => Math.abs(a - b) >= SAME_PIXELS;
  const side = (x0: number, y0: number, x1: number, y1: number): GuideLine => ({part: 'boxes', points: [{x: x0, y: y0}, {x: x1, y: y1}]});
  return [
    ...(off(frame.left, rect.left) ? [side(frame.left, frame.top, frame.left, frame.bottom)] : []),
    ...(off(frame.right, rect.right) ? [side(frame.right, frame.top, frame.right, frame.bottom)] : []),
    ...(off(frame.top, rect.top) ? [side(frame.left, frame.top, frame.right, frame.top)] : []),
    ...(off(frame.bottom, rect.bottom) ? [side(frame.left, frame.bottom, frame.right, frame.bottom)] : []),
  ];
}

// ---- Squares from each end ------------------------------------------------------------------------------------------

/**
 * Which ends of the frame get a square. 'both': the top and the bottom one (left and right in a landscape frame).
 * 'start': only the top one, or the left one. 'end': only the bottom one, or the right one.
 */
export type SquaresEnds = 'both' | 'start' | 'end';
export const SQUARES_ENDS: SquaresEnds[] = ['both', 'start', 'end'];
export const SQUARES_ENDS_DEFAULT: SquaresEnds = 'both';

/**
 * Squares from each end, with diagonals. For a portrait frame a square the width of the frame is laid in from the top,
 * and another from the bottom. The lines are: the inner edge of each square (2), both diagonals of each square (4), a
 * line across through each square's centre (2), and the frame's vertical centre line (1): 9 lines. A landscape frame is
 * the same turned on its side. A line that comes out twice (in a square frame, or a frame twice as tall as it is wide)
 * is kept once. With `ends` on one end, only that square's lines are drawn (4), and the centre line still runs the
 * whole length of the frame: 5 lines.
 */
export function squaresLines(rect: Rect, ends: SquaresEnds = SQUARES_ENDS_DEFAULT): GuideLine[] {
  const w = rect.right - rect.left;
  const h = rect.bottom - rect.top;
  const portrait = h >= w;
  const short = Math.min(w, h);
  const long = Math.max(w, h);
  // Local space: a runs across the short side, b along the long side. Portrait is the page as it is; landscape is on its side.
  const at = (a: number, b: number): Point => (portrait ? {x: rect.left + a, y: rect.top + b} : {x: rect.left + b, y: rect.top + a});
  const line = (a0: number, b0: number, a1: number, b1: number): GuideLine => ({part: 'squares', points: [at(a0, b0), at(a1, b1)]});
  const which = ends === 'start' ? [0] : ends === 'end' ? [1] : [0, 1];
  const squares = which.map(i => (i === 0 ? {inner: short, span: [0, short]} : {inner: long - short, span: [long - short, long]}));
  const lines: GuideLine[] = [];
  for (const sq of squares) {
    lines.push(line(0, sq.inner, short, sq.inner));
  }
  for (const {span: [b0, b1]} of squares) {
    lines.push(line(0, b0, short, b1), line(short, b0, 0, b1));
  }
  for (const {span: [b0, b1]} of squares) {
    lines.push(line(0, (b0 + b1) / 2, short, (b0 + b1) / 2));
  }
  lines.push(line(short / 2, 0, short / 2, long));
  return withoutDuplicates(lines);
}

/** The lines with any repeat left out: the same two end points, whichever way round. */
export function withoutDuplicates(lines: GuideLine[]): GuideLine[] {
  const seen = new Set<string>();
  const out: GuideLine[] = [];
  for (const l of lines) {
    const keys = l.points.map(p => Math.round(p.x * 100) + ',' + Math.round(p.y * 100));
    const key = keys.length === 2 ? [...keys].sort().join('|') : keys.join('|');
    if (!seen.has(key)) {
      seen.add(key);
      out.push(l);
    }
  }
  return out;
}

// ---- Centre and diagonals, golden triangles, armature and grid --------------------------------------------------------

/** The four corners and the middle of a rectangle. */
function cornersOf(r: Rect) {
  return {
    topLeft: {x: r.left, y: r.top},
    topRight: {x: r.right, y: r.top},
    bottomLeft: {x: r.left, y: r.bottom},
    bottomRight: {x: r.right, y: r.bottom},
    middle: {x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2},
  };
}

/** Centre and diagonals: 4 lines, one across and one down through the middle, and the two diagonals. */
export function centreLines(rect: Rect): GuideLine[] {
  const c = cornersOf(rect);
  const part: GuidePart = 'centre';
  return [
    {part, points: [{x: rect.left, y: c.middle.y}, {x: rect.right, y: c.middle.y}]},
    {part, points: [{x: c.middle.x, y: rect.top}, {x: c.middle.x, y: rect.bottom}]},
    {part, points: [c.topLeft, c.bottomRight]},
    {part, points: [c.bottomLeft, c.topRight]},
  ];
}

/**
 * Which way the golden triangles lie. 'oneWay': the diagonal runs from the top left corner to the bottom right one.
 * 'otherWay': it runs from the bottom left corner to the top right one. 'both': the lines of the two ways together.
 */
export type TriangleFlip = 'oneWay' | 'otherWay' | 'both';
export const TRIANGLE_FLIPS: TriangleFlip[] = ['oneWay', 'otherWay', 'both'];
export const TRIANGLE_DEFAULT: TriangleFlip = 'oneWay';

/** The point on the line through a and b that is nearest p: where a line from p meets it at a right angle. */
function foot(p: Point, a: Point, b: Point): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy);
  return {x: a.x + t * dx, y: a.y + t * dy};
}

/**
 * Golden triangles: one diagonal, and from each of the other two corners the line that meets that diagonal at a right
 * angle. 3 lines for one way, 6 for both.
 */
export function trianglesLines(rect: Rect, flip: TriangleFlip = TRIANGLE_DEFAULT): GuideLine[] {
  const c = cornersOf(rect);
  const part: GuidePart = 'triangles';
  const oneWay = (a: Point, b: Point, p: Point, q: Point): GuideLine[] => [
    {part, points: [a, b]},
    {part, points: [p, foot(p, a, b)]},
    {part, points: [q, foot(q, a, b)]},
  ];
  const first = oneWay(c.topLeft, c.bottomRight, c.topRight, c.bottomLeft);
  const second = oneWay(c.bottomLeft, c.topRight, c.topLeft, c.bottomRight);
  if (flip === 'oneWay') {
    return first;
  }
  return flip === 'otherWay' ? second : [...first, ...second];
}

/**
 * Armature: 14 lines. The 2 diagonals; from each corner, a line to the middle of each of the two sides it does not touch
 * (8); and the 4 lines that join the middles of neighbouring sides.
 */
export function armatureLines(rect: Rect): GuideLine[] {
  const c = cornersOf(rect);
  const part: GuidePart = 'armature';
  const top = {x: c.middle.x, y: rect.top};
  const bottom = {x: c.middle.x, y: rect.bottom};
  const left = {x: rect.left, y: c.middle.y};
  const right = {x: rect.right, y: c.middle.y};
  const pairs: [Point, Point][] = [
    [c.topLeft, c.bottomRight],
    [c.bottomLeft, c.topRight],
    [c.topLeft, right],
    [c.topLeft, bottom],
    [c.topRight, left],
    [c.topRight, bottom],
    [c.bottomLeft, top],
    [c.bottomLeft, right],
    [c.bottomRight, top],
    [c.bottomRight, left],
    [top, right],
    [right, bottom],
    [bottom, left],
    [left, top],
  ];
  return pairs.map(([a, b]) => ({part, points: [a, b]}));
}

/** How many equal parts the grid has across the rectangle and down it. */
export type GridSize = {across: number; down: number};
export const GRID_MIN = 2;
export const GRID_MAX = 12;
export const GRID_DEFAULT: GridSize = {across: 4, down: 4};

/** A number of parts held to 2 to 12 and made whole; a value that is not a number gives the default, 4. */
export function gridParts(n: number): number {
  if (!Number.isFinite(n)) {
    return GRID_DEFAULT.across;
  }
  return Math.min(GRID_MAX, Math.max(GRID_MIN, Math.round(n)));
}

/** Grid: (across − 1) lines down and (down − 1) lines across, at equal parts. Both counts are held to 2 to 12. */
export function gridLines(rect: Rect, size: GridSize = GRID_DEFAULT): GuideLine[] {
  const nx = gridParts(size.across);
  const ny = gridParts(size.down);
  const part: GuidePart = 'grid';
  const lines: GuideLine[] = [];
  for (let i = 1; i < nx; i++) {
    const x = across(rect, i / nx);
    lines.push({part, points: [{x, y: rect.top}, {x, y: rect.bottom}]});
  }
  for (let j = 1; j < ny; j++) {
    const y = down(rect, j / ny);
    lines.push({part, points: [{x: rect.left, y}, {x: rect.right, y}]});
  }
  return lines;
}

/** The settings of the guides that have them, besides the spiral's corner and direction, which each panel has its own of. */
export type GuideOptions = {triangles?: TriangleFlip; grid?: GridSize; squares?: SquaresEnds; spiral?: SpiralLook};

/**
 * The lines of one guide for a rectangle. `spiral` matters only for the spiral; `options` gives the way of the golden
 * triangles, the size of the grid, the ends of the squares and the spiral's squares and shape.
 */
export function guideLines(
  guide: GuideId,
  rect: Rect,
  spiral: SpiralChoice = SPIRAL_DEFAULT,
  options: GuideOptions = {},
): GuideLine[] {
  switch (guide) {
    case 'thirds':
      return thirdsLines(rect);
    case 'golden':
      return goldenLines(rect);
    case 'spiral':
      return spiralLines(rect, spiral, options.spiral);
    case 'squares':
      return squaresLines(rect, options.squares);
    case 'centre':
      return centreLines(rect);
    case 'triangles':
      return trianglesLines(rect, options.triangles);
    case 'armature':
      return armatureLines(rect);
    case 'grid':
      return gridLines(rect, options.grid);
  }
}

/** The point where the curve of a spiral ends, in page pixels: the end of its last quarter circle. No spiral is built. */
export function spiralEnd(rect: Rect, choice: SpiralChoice = SPIRAL_DEFAULT, look: SpiralLook = SPIRAL_LOOK_DEFAULT): Point {
  return spiralPlacer(rect, choice, look)(UNIT.curve[UNIT.curve.length - 1]);
}

/**
 * The eye of a spiral, in page pixels: the point the spiral winds in to, as if its squares went on for ever. It lies
 * inside the last square, near the end of the curve but not on it. No spiral is built.
 */
export function spiralEye(rect: Rect, choice: SpiralChoice = SPIRAL_DEFAULT, look: SpiralLook = SPIRAL_LOOK_DEFAULT): Point {
  return spiralPlacer(rect, choice, look)(UNIT.eye);
}

/**
 * The corner and direction that give the largest spiral with its eye on a point in the panel. Each of the 8 is worked
 * out from where the eye sits in the unit spiral, with no spiral built. A tie keeps `prefer`, then the order of CORNERS
 * and SPIRAL_DIRECTIONS.
 */
export function largestOnCross(rect: Rect, eye: Point, prefer: SpiralChoice = SPIRAL_DEFAULT): SpiralChoice {
  const ways: SpiralChoice[] = [{corner: prefer.corner, direction: prefer.direction}];
  for (const direction of SPIRAL_DIRECTIONS) {
    for (const corner of CORNERS) {
      ways.push({corner, direction});
    }
  }
  let best = ways[0];
  let bestScale = largestScale(rect, orientation(rect, best), eye);
  for (const way of ways.slice(1)) {
    const s = largestScale(rect, orientation(rect, way), eye);
    if (s > bestScale * (1 + 1e-9)) {
      best = way;
      bestScale = s;
    }
  }
  return best;
}

/**
 * The corner that, with this direction, makes the spiral end nearest a point. The four corners give four places where
 * the spiral ends; a tie keeps the order of CORNERS. `look` gives the shape, so a true-shape spiral is measured as drawn.
 */
export function cornerNearest(rect: Rect, direction: SpiralDirection, point: Point, look: SpiralLook = SPIRAL_LOOK_DEFAULT): Corner {
  let best: Corner = CORNERS[0];
  let bestDistance = Infinity;
  for (const corner of CORNERS) {
    const end = spiralEnd(rect, {corner, direction}, look);
    const d = Math.hypot(end.x - point.x, end.y - point.y);
    if (d < bestDistance) {
      best = corner;
      bestDistance = d;
    }
  }
  return best;
}

// ---- Points where the lines of a guide cross ----------------------------------------------------------------------

/** The guides that can be shown as points where their lines cross. */
export const POINT_GUIDES: GuideId[] = ['thirds', 'golden', 'grid', 'triangles'];

/** The point where two straight lines cross, ends included, or null when they do not cross or run side by side. */
function crossing(a: Point, b: Point, p: Point, q: Point): Point | null {
  const rx = b.x - a.x;
  const ry = b.y - a.y;
  const sx = q.x - p.x;
  const sy = q.y - p.y;
  const det = rx * sy - ry * sx;
  const scale = Math.hypot(rx, ry) * Math.hypot(sx, sy);
  if (scale === 0 || Math.abs(det) < 1e-9 * scale) {
    return null;
  }
  const t = ((p.x - a.x) * sy - (p.y - a.y) * sx) / det;
  const u = ((p.x - a.x) * ry - (p.y - a.y) * rx) / det;
  const e = 1e-9;
  if (t < -e || t > 1 + e || u < -e || u > 1 + e) {
    return null;
  }
  return {x: a.x + t * rx, y: a.y + t * ry};
}

/** How close, in page pixels, two points or two line ends are before they count as the same. */
export const SAME_PIXELS = 1;
/** How far, in page pixels, a crossing must be inside the rectangle's edge to get a point. */
const EDGE_PIXELS = 0.5;

/**
 * Every point inside the rectangle where two lines of the guide cross, counted once. A crossing on the rectangle's edge
 * gets no point. Only thirds, golden section, grid and golden triangles have points; any other guide gives none.
 */
export function guidePoints(guide: GuideId, rect: Rect, options: GuideOptions = {}): Point[] {
  if (!POINT_GUIDES.includes(guide)) {
    return [];
  }
  const lines = guideLines(guide, rect, SPIRAL_DEFAULT, options).filter(l => l.points.length === 2);
  const points: Point[] = [];
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const [a, b] = lines[i].points;
      const [p, q] = lines[j].points;
      const x = crossing(a, b, p, q);
      if (
        !x ||
        x.x <= rect.left + EDGE_PIXELS ||
        x.x >= rect.right - EDGE_PIXELS ||
        x.y <= rect.top + EDGE_PIXELS ||
        x.y >= rect.bottom - EDGE_PIXELS
      ) {
        continue;
      }
      if (!points.some(o => Math.hypot(o.x - x.x, o.y - x.y) < SAME_PIXELS)) {
        points.push(x);
      }
    }
  }
  return points;
}

// ---- Several guides at once ------------------------------------------------------------------------------------------

/** True when two lines have the same number of points and each pair of points is less than 1 px apart, either way round. */
function sameLine(a: GuideLine, b: GuideLine): boolean {
  const n = a.points.length;
  if (n !== b.points.length) {
    return false;
  }
  const near = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y) < SAME_PIXELS;
  const forward = a.points.every((p, i) => near(p, b.points[i]));
  return forward || a.points.every((p, i) => near(p, b.points[n - 1 - i]));
}

/**
 * The lines of several guides as one list. A line that is already there (its ends less than 1 px from the ends of a
 * line kept before it, whichever way round) is left out, so a line that two guides share is drawn once. The first
 * guide's copy is the one kept.
 */
export function joinGuides(groups: GuideLine[][]): GuideLine[] {
  const out: GuideLine[] = [];
  for (const line of groups.flat()) {
    if (!out.some(kept => sameLine(kept, line))) {
      out.push(line);
    }
  }
  return out;
}

/** The lines of several guides for a rectangle, each shared line once. */
export function severalGuidesLines(
  guides: GuideId[],
  rect: Rect,
  spiral: SpiralChoice = SPIRAL_DEFAULT,
  options: GuideOptions = {},
): GuideLine[] {
  return joinGuides(guides.map(g => guideLines(g, rect, spiral, options)));
}

// ---- Points shown as pluses -----------------------------------------------------------------------------------------

/** How the guides that have points are shown: as their lines, or as a plus at each point where their lines cross. */
export type ShowAs = 'lines' | 'points';
export const SHOW_DEFAULT: ShowAs = 'lines';
/** How long each of the two lines of a plus is, in page pixels. */
export const PLUS_PX = 40;

/**
 * A plus at a point: one line across and one line down, each PLUS_PX long, crossing at the point. An end that would lie
 * outside the rectangle is moved in to its edge, so the plus stays inside the panel and Replace finds it later.
 */
export function plusLines(point: Point, part: GuidePart, rect: Rect): GuideLine[] {
  const half = PLUS_PX / 2;
  const inX = (x: number) => Math.min(rect.right, Math.max(rect.left, x));
  const inY = (y: number) => Math.min(rect.bottom, Math.max(rect.top, y));
  return [
    {part, points: [{x: inX(point.x - half), y: point.y}, {x: inX(point.x + half), y: point.y}]},
    {part, points: [{x: point.x, y: inY(point.y - half)}, {x: point.x, y: inY(point.y + half)}]},
  ];
}

/** How each guide that has points is shown; a guide left out is shown as lines. */
export type ShowEach = Partial<Record<GuideId, ShowAs>>;

/**
 * What decides the lines of the ticked guides, besides the spiral's corner and direction. `show` is one choice for every
 * guide that has points, or a choice for each of them.
 */
export type GuideSettings = {guides: GuideId[]; options: GuideOptions; show: ShowAs | ShowEach};

/** How one guide is shown under `show`: one choice for all, or the guide's own (lines when it has none). */
export function showOf(show: ShowAs | ShowEach, guide: GuideId): ShowAs {
  return typeof show === 'string' ? show : (show[guide] ?? SHOW_DEFAULT);
}

/**
 * The lines of the ticked guides in one rectangle, each shared line once. Thirds, golden section, grid and golden
 * triangles shown as 'points' give a plus at each point where their lines cross, and none of their lines. The other
 * guides always give their lines. Each plus line carries its guide's name as its part, so it is tagged like a line.
 */
export function shownGuideLines(rect: Rect, settings: GuideSettings, spiral: SpiralChoice = SPIRAL_DEFAULT): GuideLine[] {
  return joinGuides(
    settings.guides.map(g =>
      showOf(settings.show, g) === 'points' && POINT_GUIDES.includes(g)
        ? guidePoints(g, rect, settings.options).flatMap(p => plusLines(p, g, rect))
        : guideLines(g, rect, spiral, settings.options),
    ),
  );
}
