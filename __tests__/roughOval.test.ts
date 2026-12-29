/** The ellipse through a rough oval, and the oval put right for each side of a view (TASK-0165). */
import {MAX_ROUGHNESS, correctedOvals, fitEllipse, storedEllipse, type Ellipse} from '../src/roughOval';
import {ovalIn} from '../src/ovals';
import type {Point} from '../src/perspective';
import type {GuideView} from '../src/vanishingPoints';

const E: Ellipse = {centre: {x: 700, y: 900}, a: 300, b: 140, angle: 0.4};
const on = (e: Ellipse, t: number, wobble = 0): Point => {
  const r = 1 + wobble * Math.sin(7 * t);
  const [u, v] = [e.a * r * Math.cos(t), e.b * r * Math.sin(t)];
  return {x: Math.round(e.centre.x + u * Math.cos(e.angle) - v * Math.sin(e.angle)), y: Math.round(e.centre.y + u * Math.sin(e.angle) + v * Math.cos(e.angle))};
};
const stroke = (from: number, to: number, e = E, wobble = 0.02, n = 90) => Array.from({length: n + 1}, (_, i) => on(e, from + ((to - from) * i) / n, wobble));
const TURN = 2 * Math.PI;
const near = (found: Ellipse | null, wanted: Ellipse, px: number) => {
  expect(found).not.toBeNull();
  // Compared by the outline, so which radius comes first does not matter.
  const outline = (e: Ellipse) => Array.from({length: 720}, (_, i) => on({...e}, (TURN * i) / 720));
  const theirs = outline(found!);
  for (const p of outline(wanted).filter((_, i) => i % 12 === 0)) {
    expect(Math.min(...theirs.map(q => Math.hypot(p.x - q.x, p.y - q.y)))).toBeLessThan(px);
  }
};

describe('fitEllipse', () => {
  it.each([
    ['one stroke', [stroke(0, TURN)]],
    ['several strokes', [stroke(0, 2), stroke(1.9, 4.2), stroke(4.1, TURN)]],
    ['one that does not quite close', [stroke(0.5, TURN - 0.5)]],
    ['one that goes round twice', [stroke(0, 2 * TURN, E, 0.02, 180)]],
    ['strokes drawn in either direction', [stroke(3.2, 0), stroke(3.1, TURN)]],
  ])('finds the ellipse of %s', (_name, strokes) => {
    near(fitEllipse(strokes), E, 6);
  });

  it('finds a flat oval, as a circle on the floor is', () => {
    const flat: Ellipse = {centre: {x: 700, y: 900}, a: 320, b: 40, angle: 0};
    near(fitEllipse([stroke(0, TURN, flat, 0.02)]), flat, 8);
  });

  const lineTo = (a: Point, b: Point) => Array.from({length: 41}, (_, i) => ({x: a.x + ((b.x - a.x) * i) / 40, y: a.y + ((b.y - a.y) * i) / 40}));
  const poly = (...c: Point[]) => c.slice(1).flatMap((p, i) => lineTo(c[i], p));
  const p = (x: number, y: number) => ({x, y});
  it.each([
    ['a straight line', [lineTo(p(100, 100), p(700, 420))]],
    ['a square', [poly(p(100, 100), p(500, 100), p(500, 500), p(100, 500), p(100, 100))]],
    ['a rectangle', [poly(p(100, 100), p(700, 100), p(700, 400), p(100, 400), p(100, 100))]],
    ['a letter A', [poly(p(100, 500), p(250, 100), p(400, 500)), lineTo(p(170, 330), p(330, 330))]],
    ['a letter C', [stroke(0.9, TURN - 0.9)]],
    ['a scribble', [poly(p(100, 100), p(500, 180), p(120, 260), p(520, 320), p(110, 400), p(480, 120), p(300, 480), p(100, 100))]],
    ['half an oval', [stroke(0, Math.PI)]],
    ['a dot', [[p(100, 100), p(102, 101), p(101, 103)]]],
    ['nothing', []],
  ])('refuses %s', (_name, strokes) => {
    expect(fitEllipse(strokes)).toBeNull();
  });

  it('keeps a hand-drawn oval well inside its limit', () => {
    expect(MAX_ROUGHNESS).toBe(0.07);
    expect(fitEllipse([stroke(0, TURN, E, 0.05)])).not.toBeNull();
  });
});

describe('storedEllipse', () => {
  const stored = {type: 'GEO_ellipse', ellipseCenterPoint: {x: 700, y: 900}, ellipseMajorAxisRadius: 300, ellipseMinorAxisRadius: 140, ellipseAngle: 90};

  it('gives the ellipse of a stored circle or ellipse, with its angle (taken as degrees; not known from a tablet)', () => {
    expect(storedEllipse(stored)).toEqual({centre: {x: 700, y: 900}, a: 300, b: 140, angle: Math.PI / 2});
    expect(storedEllipse({...stored, type: 'GEO_circle', ellipseMinorAxisRadius: 300, ellipseAngle: 0})).toEqual({centre: {x: 700, y: 900}, a: 300, b: 300, angle: 0});
  });

  it('gives nothing for another shape or for no size', () => {
    expect(storedEllipse({...stored, type: 'straightLine'})).toBeNull();
    expect(storedEllipse({...stored, ellipseMinorAxisRadius: 0})).toBeNull();
  });
});

describe('correctedOvals', () => {
  type View = Extract<GuideView, {kind: 'ok'}>;
  const view = (level: Point[], more: Partial<View> = {}): View => ({kind: 'ok', level, vertical: null, horizon: 0, drawingId: 'abcdef', ...more});
  const one = view([{x: 960, y: 700}]);
  const two = view([{x: -900, y: 700}, {x: 2800, y: 700}]);
  const lineAcross = (p: Point, q: Point, x: number) => ({x, y: p.y + ((q.y - p.y) * (x - p.x)) / (q.x - p.x)});

  // Each case: a view, a side, and four corners of a true square seen in perspective on that side.
  const cross = (a: Point, b: Point, c: Point, d: Point): Point => {
    const den = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x);
    const t = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / den;
    return {x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y)};
  };
  const p = (x: number, y: number) => ({x, y});
  /** A shape with two sides running to V and two level or upright ones. */
  const floorOne = (V: Point) => {
    const [a, b] = [p(300, 1800), p(800, 1800)];
    const d = lineAcross(a, V, a.x + (V.x - a.x) * 0.3);
    return [a, b, cross(b, V, d, p(d.x + 1, d.y)), d];
  };
  const wallOne = (V: Point) => {
    const [a, d] = [p(300, 900), p(300, 1500)];
    const b = lineAcross(a, V, 500);
    return [a, b, cross(d, V, b, p(b.x, b.y + 1)), d];
  };
  const floorTwo = ([L, R]: Point[]) => {
    const front = p(960, 1900);
    const left = lineAcross(front, L, 700);
    const right = lineAcross(front, R, 1250);
    return [front, left, cross(left, R, right, L), right];
  };
  const wallLeft = (L: Point) => {
    const [a, d] = [p(900, 900), p(900, 1500)];
    const b = lineAcross(a, L, 600);
    return [a, b, cross(d, L, b, p(b.x, b.y + 1)), d];
  };

  it.each([
    ['floor', one, floorOne(one.level[0])],
    ['wall', one, wallOne(one.level[0])],
    ['floor', two, floorTwo(two.level)],
    ['wallLeft', two, wallLeft(two.level[0])],
    ['wallRight', two, wallLeft(two.level[1])],
  ])('gives back a true circle in perspective unchanged: %s of case %#', (side, v, corners) => {
    const truth = ovalIn(corners)!;
    const e = fitEllipse([truth.points])!;
    const found = correctedOvals(e, v).find(c => c.side === side)!;
    let worst = 0;
    for (const q of found.oval.points) {
      worst = Math.max(worst, Math.min(...truth.points.map(w => Math.hypot(w.x - q.x, w.y - q.y))));
    }
    expect(worst).toBeLessThan(0.5);
    found.oval.touching.forEach(t => expect(Math.min(...truth.touching.map(w => Math.hypot(w.x - t.x, w.y - t.y)))).toBeLessThan(2));
    expect(correctedOvals(e, v)[0].side).toBe(side);
  });

  const at = (x: number, y: number, a = 100, b = 100): Ellipse => ({centre: {x, y}, a, b, angle: 0});
  const sides = (e: Ellipse, v: View) => correctedOvals(e, v).map(c => c.side).sort();

  it('offers every side to an oval clear of all of them', () => {
    expect(sides(at(500, 1500), one)).toEqual(['floor', 'wall']);
    expect(sides(at(500, 1500), two)).toEqual(['floor', 'wallLeft', 'wallRight']);
  });

  it.each([
    ['the floor when it reaches the horizon', at(400, 760), one, ['wall']],
    ['the floor when it touches it', at(400, 800), one, ['wall']],
    ['the wall when it reaches the upright line through the point', at(1000, 1500), one, ['floor']],
    ['both when the point is inside it', at(960, 700), one, []],
    ['the wall to the left when it reaches that point\'s upright line', at(-850, 1500), two, ['floor', 'wallRight']],
    ['the wall to the right likewise', at(2750, 1500), two, ['floor', 'wallLeft']],
  ])('does not offer %s', (_name, e, v, wanted) => {
    expect(sides(e, v)).toEqual(wanted);
  });
});

describe('the size stays about as drawn', () => {
  type View = Extract<GuideView, {kind: 'ok'}>;
  const p = (x: number, y: number) => ({x, y});
  const view = (level: Point[], vertical: Point | null = null): View => ({kind: 'ok', level, vertical, horizon: 0, drawingId: 'abcdef'});
  const VIEWS: [string, View][] = [
    ['one point', view([p(960, 700)])],
    ['one point, one below', view([p(960, 700)], p(960, 7000))],
    ['two points', view([p(-900, 700), p(2800, 700)])],
    ['two points, one below', view([p(-900, 700), p(2800, 700)], p(960, 7000))],
  ];
  const XS = [150, 960, 1770];
  // 760 and 660 are next to the horizon; 300 is on the ceiling.
  const YS = [300, 660, 850, 1800, 2400];
  // The longest radius of an ellipse is half the widest it is anywhere.
  const longest = (points: Point[]) => Math.max(...points.map(a => Math.max(...points.map(b => Math.hypot(a.x - b.x, a.y - b.y))))) / 2;
  const dist = (from: Point[], to: Point[]) => Math.max(...from.map(q => Math.min(...to.map(w => Math.hypot(q.x - w.x, q.y - w.y)))));
  const outline = (e: Ellipse) => Array.from({length: 240}, (_, i) => on(e, (TURN * i) / 240));
  const dense = (points: Point[]) => points.slice(1).flatMap((b, i) => [0, 0.25, 0.5, 0.75].map(t => p(points[i].x + t * (b.x - points[i].x), points[i].y + t * (b.y - points[i].y))));

  /** A rough oval as a person might draw it for a circle on this side: a circle in perspective, then 15% and 10 degrees off. */
  const meet = (a: Point, da: Point, b: Point, db: Point): Point => {
    const t = ((b.x - a.x) * db.y - (b.y - a.y) * db.x) / (da.x * db.y - da.y * db.x);
    return p(a.x + t * da.x, a.y + t * da.y);
  };
  const towards = (from: Point, to: Point | null, otherwise: Point): Point => {
    const d = to ? p(to.x - from.x, to.y - from.y) : otherwise;
    return p(d.x / Math.hypot(d.x, d.y), d.y / Math.hypot(d.x, d.y));
  };
  function plausible(v: View, side: string, at: Point, size: number): Point[] | null {
    const [first, second] = v.level;
    const upright = v.vertical;
    const one = side === 'wallRight' ? second : first;
    const other = side === 'floor' ? second ?? null : upright;
    const otherwise = side === 'floor' ? p(1, 0) : p(0, 1);
    const d1 = towards(at, one, otherwise);
    const d2 = towards(at, other, otherwise);
    const b = p(at.x + size * d1.x, at.y + size * d1.y);
    const d = p(at.x + size * d2.x, at.y + size * d2.y);
    const c = meet(b, towards(b, other, otherwise), d, towards(d, one, otherwise));
    const oval = ovalIn([at, b, c, d]);
    return oval ? oval.points : null;
  }

  it('drops a side whose closest oval is far wider or narrower than the rough one', () => {
    for (const [, v] of VIEWS) {
      for (const x of XS) {
        for (const y of YS) {
          for (const angle of [0, 0.8, 1.57, 2.4]) {
            const e: Ellipse = {centre: p(x, y), a: 120, b: 45, angle};
            const found = correctedOvals(e, v);
            for (const {oval} of found) {
              const size = longest(oval.points) / Math.max(e.a, e.b);
              expect(size).toBeGreaterThan(0.66);
              expect(size).toBeLessThan(1.51);
            }
          }
        }
      }
    }
  });

  it('keeps the side an oval was drawn for, all over the page', () => {
    const table: Record<string, {drawn: number; kept: number; none: number; smallest: number; largest: number; far: number; share: number}> = {};
    for (const [name, v] of VIEWS) {
      const sides = v.level.length === 2 ? ['floor', 'wallLeft', 'wallRight'] : ['floor', 'wall'];
      for (const side of sides) {
        const row = (table[name + ', ' + side] = {drawn: 0, kept: 0, none: 0, smallest: 9, largest: 0, far: 0, share: 0});
        for (const x of XS) {
          for (const y of YS) {
            const truth = plausible(v, side, p(x, y), 200);
            const e0 = truth && fitEllipse([truth]);
            if (!e0 || Math.max(e0.a, e0.b) > 600) {
              continue;
            }
            for (const [wide, high, turn] of [[1.15, 0.85, 0.17], [0.85, 1.15, -0.17], [1, 1, 0]]) {
              const e: Ellipse = {centre: e0.centre, a: e0.a * wide, b: e0.b * high, angle: e0.angle + turn};
              const found = correctedOvals(e, v);
              // An oval that reaches the line where its side disappears is rightly not offered.
              const line = side === 'floor' ? 700 : (side === 'wallRight' ? v.level[1] : v.level[0]).x;
              const reaches = outline(e).map(q => Math.sign((side === 'floor' ? q.y : q.x) - line));
              if (new Set(reaches).size > 1) {
                continue;
              }
              row.drawn++;
              row.none += found.length === 0 ? 1 : 0;
              const mine = found.find(c => c.side === side);
              if (!mine) {
                continue;
              }
              row.kept++;
              const size = longest(mine.oval.points) / Math.max(e.a, e.b);
              row.smallest = Math.min(row.smallest, size);
              row.largest = Math.max(row.largest, size);
              const [rough, result] = [outline(e), dense(mine.oval.points)];
              const off = Math.max(dist(rough, result), dist(result, rough));
              row.far = Math.max(row.far, off);
              row.share = Math.max(row.share, off / Math.max(e.a, e.b));
            }
          }
        }
      }
    }
    for (const row of Object.values(table)) {
      expect(row.kept).toBe(row.drawn);
    }
  });
});
