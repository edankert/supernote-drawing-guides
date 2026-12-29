/**
 * The vanishing points worked out from the guides on the page (TASK-0165). The guides are the plugin's own `guideLines`,
 * rounded to whole pixels as they go on the page. How far off the points may be is written as the change that makes to
 * the corrected oval: how far, in pixels, its outline lies from the outline that the true view gives.
 * It stays under half a pixel. The one larger limit is for two points far off the page, where the pixel rounding of the
 * guides weighs more.
 */
import {curvedGuides, guideLines, paintGuides, type GuideOptions} from '../src/guides';
import {correctedOvals, type Ellipse} from '../src/roughOval';
import {MAX_COMPARISONS, guideView, type GuideElement, type GuideView} from '../src/vanishingPoints';
import type {Point, Rect} from '../src/perspective';

const PAGE: Rect = {left: 0, top: 0, right: 1920, bottom: 2560};
type View = Extract<GuideView, {kind: 'ok'}>;
const p = (x: number, y: number) => ({x, y});

/** The guides of the points on the page, as the elements a read of the page gives. */
const drawn = (points: Point[], rect: Rect = PAGE, options: GuideOptions = {}, count = 24, drawingId = 'aaaaaa', first = 0): GuideElement[] =>
  paintGuides(guideLines(points, rect, count, {verticals: true, ...options}), 0, 0).map(({segment, part}, i) => ({drawingId, part, points: [segment.a, segment.b], order: first + i}));
const moved = (elements: GuideElement[], by: Point) => elements.map(el => ({...el, points: el.points.map(q => ({x: q.x + by.x, y: q.y + by.y}))}));

const found = (elements: GuideElement[], around: Point): View => {
  const view = guideView(elements, around);
  expect(view.kind).toBe('ok');
  return view as View;
};

/** The furthest a corrected oval of `view` lies from that of `truth`, over the sides both offer, for ovals at these places. */
function change(view: View, truth: View, ovals: Ellipse[]): number {
  let worst = 0;
  let compared = 0;
  for (const e of ovals) {
    const wanted = correctedOvals(e, truth);
    const got = correctedOvals(e, view);
    expect(got.map(c => c.side).sort()).toEqual(wanted.map(c => c.side).sort());
    for (const {side, oval} of wanted) {
      const mine = got.find(c => c.side === side)!.oval;
      compared++;
      // Each way round, so an oval that is too large counts as much as one that is too small.
      for (const [from, to] of [[oval.points, mine.points], [mine.points, oval.points]]) {
        for (const q of from) {
          worst = Math.max(worst, Math.min(...to.slice(1).map((b, i) => toPiece(q, to[i], b))));
        }
      }
    }
  }
  expect(compared).toBeGreaterThan(0);
  return worst;
}
/** How far a point is from a straight piece. */
function toPiece(q: Point, a: Point, b: Point): number {
  const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  const t = len2 ? Math.max(0, Math.min(1, ((q.x - a.x) * (b.x - a.x) + (q.y - a.y) * (b.y - a.y)) / len2)) : 0;
  return Math.hypot(q.x - a.x - t * (b.x - a.x), q.y - a.y - t * (b.y - a.y));
}

/** Rough ovals in different places of a rectangle: a little over a quarter of its width across, half as high and tilted. */
const ovalsIn = (r: Rect): Ellipse[] => {
  const [w, h] = [r.right - r.left, r.bottom - r.top];
  return [
    [0.25, 0.7],
    [0.7, 0.8],
    [0.3, 0.2],
  ].map(([x, y]) => ({centre: {x: r.left + x * w, y: r.top + y * h}, a: 0.14 * w, b: 0.07 * w, angle: 0.3}));
};
const truth = (level: Point[], vertical: Point | null = null, horizon = 0): View => ({kind: 'ok', level, vertical, horizon, drawingId: 'aaaaaa'});
const slope = (a: Point, b: Point) => Math.atan((b.y - a.y) / (b.x - a.x));

const CASES: [string, Point[], View, number][] = [
  ['one point', [p(960, 900)], truth([p(960, 900)]), 0.5],
  ['two points', [p(100, 900), p(1800, 900)], truth([p(100, 900), p(1800, 900)]), 0.5],
  ['one point and one above', [p(900, 1500), p(1000, -2500)], truth([p(900, 1500)], p(1000, -2500)), 0.5],
  ['two points and one below', [p(-300, 800), p(2300, 800), p(960, 6000)], truth([p(-300, 800), p(2300, 800)], p(960, 6000)), 0.5],
  ['points far off the page', [p(-6000, 1100), p(9000, 1100)], truth([p(-6000, 1100), p(9000, 1100)]), 1.5],
  ['one point far off the page', [p(7000, 1100)], truth([p(7000, 1100)]), 0.5],
  ['a leaning horizon', [p(-200, 700), p(2100, 1000)], truth([p(-200, 700), p(2100, 1000)], null, slope(p(-200, 700), p(2100, 1000))), 0.5],
];

describe('the points come back from the guides', () => {
  it.each(CASES)('for %s', (_name, points, wanted, px) => {
    const view = found(drawn(points), p(900, 1200));
    expect(view.level).toHaveLength(wanted.level.length);
    expect(view.vertical === null).toBe(wanted.vertical === null);
    expect(change(view, wanted, ovalsIn(PAGE))).toBeLessThan(px);
  });

  const small: Rect = {left: 600, top: 1000, right: 1000, bottom: 1300};
  it.each([
    ['one point in it', [p(800, 1100)], truth([p(800, 1100)]), 0.5],
    ['two points outside it', [p(100, 1150), p(1800, 1150)], truth([p(100, 1150), p(1800, 1150)]), 0.5],
    ['points far from it', [p(-3000, 1150), p(4000, 1150)], truth([p(-3000, 1150), p(4000, 1150)]), 0.5],
  ])('for guides cut to a small panel, with %s', (_name, points, wanted, px) => {
    const view = found(drawn(points, small), p(800, 1150));
    expect(change(view, wanted, ovalsIn(small))).toBeLessThan(px);
  });

  it('for a whole drawing that was moved', () => {
    const by = p(137, -211);
    const [a, b] = [p(100, 900), p(1800, 900)];
    const view = found(moved(drawn([a, b]), by), p(900, 1200));
    expect(change(view, truth([p(a.x + by.x, a.y + by.y), p(b.x + by.x, b.y + by.y)]), ovalsIn(PAGE))).toBeLessThan(0.5);
  });

  it('for guides cut in pieces, as at the edge of a panel that is not square', () => {
    const [a, b] = [p(100, 900), p(1800, 900)];
    const pieces = drawn([a, b]).flatMap((el, i) => {
      const at = (t: number) => ({x: Math.round(el.points[0].x + t * (el.points[1].x - el.points[0].x)), y: Math.round(el.points[0].y + t * (el.points[1].y - el.points[0].y))});
      return [
        {...el, points: [at(0), at(0.4)], order: 2 * i},
        {...el, points: [at(0.5), at(1)], order: 2 * i + 1},
      ];
    });
    expect(change(found(pieces, p(900, 1200)), truth([a, b]), ovalsIn(PAGE))).toBeLessThan(0.5);
  });

  it.each([8, 96])('with %i lines', count => {
    const [a, b] = [p(100, 900), p(1800, 900)];
    expect(change(found(drawn([a, b], PAGE, {}, count), p(900, 1200)), truth([a, b]), ovalsIn(PAGE))).toBeLessThan(0.5);
  });

  it('with a floor grid and without upright lines', () => {
    const a = p(960, 900);
    expect(change(found(drawn([a], PAGE, {floorGrid: true, verticals: false}), p(900, 1200)), truth([a]), ovalsIn(PAGE))).toBeLessThan(0.5);
  });
});

describe('the lean of the horizon with one point', () => {
  const tilt = 0.12;
  // The point stands far to the side and above a panel, so its horizon passes over the panel: no horizon line is drawn.
  const panel: Rect = {left: 900, top: 1200, right: 1900, bottom: 2300};
  const point = p(-900, 700);
  const lean = (elements: GuideElement[]) => found(elements, p(1400, 1700)).horizon;

  it('comes from the horizon line', () => {
    const elements = drawn([p(1400, 1700)], panel, {tilt, floorGrid: false}).map(el => (el.part === 'vertical' ? {...el, points: [p(1000, 1300), p(1000, 2200)]} : el));
    expect(lean(elements)).toBeCloseTo(tilt, 2);
  });

  it('then from the floor grid', () => {
    const elements = drawn([point], panel, {tilt, floorGrid: true, verticals: false});
    expect(elements.some(el => el.part === 'horizon')).toBe(false);
    expect(elements.some(el => el.part === 'grid')).toBe(true);
    expect(lean(elements)).toBeCloseTo(tilt, 2);
  });

  it('then from the upright lines', () => {
    const elements = drawn([point], panel, {tilt});
    expect(elements.some(el => el.part === 'horizon' || el.part === 'grid')).toBe(false);
    expect(lean(elements)).toBeCloseTo(tilt, 2);
  });

  it('and is level without any of them', () => {
    expect(lean(drawn([point], panel, {tilt, verticals: false}))).toBe(0);
  });
});

describe('which drawing counts', () => {
  const [left, right] = [{left: 0, top: 0, right: 900, bottom: 2560}, {left: 1000, top: 0, right: 1920, bottom: 2560}];
  const a = drawn([p(400, 900)], left, {}, 24, 'aaaaaa', 0);
  const b = drawn([p(1500, 900)], right, {}, 24, 'bbbbbb', 1000);

  it('is the one whose lines lie around the oval, also when another was painted later', () => {
    expect(found([...a, ...b], p(300, 1500)).drawingId).toBe('aaaaaa');
    expect(found([...a, ...b], p(1500, 1500)).drawingId).toBe('bbbbbb');
  });

  it('is the one painted last when several do, or none', () => {
    const c = drawn([p(500, 1000)], left, {}, 24, 'cccccc', 2000);
    expect(found([...c, ...a, ...b], p(300, 1500)).drawingId).toBe('cccccc');
    expect(found([...a, ...c], p(300, 1500)).drawingId).toBe('cccccc');
    expect(found([...a, ...b], p(950, 1500)).drawingId).toBe('bbbbbb');
  });

  it('leaves ovals out, and a drawing of only ovals is none', () => {
    const oval: GuideElement = {drawingId: 'zzzzzz', part: 'oval', points: [p(1, 1), p(1900, 40), p(1000, 2500)], order: 9999};
    expect(found([...a, oval, {...oval, drawingId: 'aaaaaa'}], p(300, 1500)).drawingId).toBe('aaaaaa');
    expect(guideView([oval], p(300, 1500))).toEqual({kind: 'noGuides'});
    expect(guideView([], p(300, 1500))).toEqual({kind: 'noGuides'});
  });
});

describe('drawings that give no view', () => {
  const around = p(900, 1200);

  it('curved guides', () => {
    const curves = curvedGuides([p(960, 900)], PAGE, 24)!;
    const elements = [...curves.horizons, ...curves.others].map((points, order) => ({drawingId: 'aaaaaa', part: 'guide', points, order}));
    expect(guideView(elements, around)).toEqual({kind: 'curved'});
  });

  it.each([
    ['three points on the horizon', [p(200, 900), p(900, 900), p(1700, 900)], 'manyLevel'],
    ['only a point above', [p(960, -2000)], 'onlyVertical'],
    ['only a point below', [p(960, 5000)], 'onlyVertical'],
    ['a point above and one below', [p(960, 1200), p(900, -2000), p(960, 5000)], 'manyVertical'],
  ])('%s', (_name, points, kind) => {
    expect(guideView(drawn(points), around)).toEqual({kind});
  });

  it('lines that run to no point', () => {
    const elements = [0, 1, 2].map(i => ({drawingId: 'aaaaaa', part: 'guide', points: [p(100, 100 + 200 * i), p(900, 100 + 200 * i)], order: i}));
    expect(guideView(elements, around)).toEqual({kind: 'noPoints'});
  });
});

describe('the work of finding the points', () => {
  /** Every guide cut into `n` pieces with small gaps, as by the edges of a panel with many notches. */
  const cut = (elements: GuideElement[], n: number) =>
    elements.flatMap(el => {
      const at = (t: number) => ({x: Math.round(el.points[0].x + t * (el.points[1].x - el.points[0].x)), y: Math.round(el.points[0].y + t * (el.points[1].y - el.points[0].y))});
      return Array.from({length: n}, (_, i) => ({...el, points: [at(i / n), at((i + 0.8) / n)]}));
    }).map((el, order) => ({...el, order}));
  const [a, b] = [p(100, 900), p(1800, 900)];

  it('has a fixed limit', () => {
    expect(MAX_COMPARISONS).toBeLessThanOrEqual(1600000);
  });

  it.each([
    [1, 96],
    [6, 96],
    [20, 96],
    [6, 24],
  ])('stays under it with every guide in %i pieces and %i lines, two points', (n, count) => {
    const work = {comparisons: 0};
    const elements = cut(drawn([a, b], PAGE, {floorGrid: true}, count), n);
    const view = guideView(elements, p(900, 1200), work);
    expect(view.kind).toBe('ok');
    expect(work.comparisons).toBeGreaterThan(0);
    expect(work.comparisons).toBeLessThanOrEqual(MAX_COMPARISONS);
    expect(change(view as View, truth([a, b]), ovalsIn(PAGE))).toBeLessThan(0.5);
  });

  it('stays under it for lines that lie every way, as no guides would', () => {
    let seed = 1;
    const next = (to: number) => (seed = (seed * 48271) % 2147483647) % to;
    const elements = ['guide', 'horizon', 'grid', 'vertical'].flatMap((part, k) =>
      Array.from({length: 2000}, (_, i) => ({drawingId: 'aaaaaa', part, points: [p(next(1920), next(2560)), p(next(1920), next(2560))], order: 2000 * k + i})),
    );
    const work = {comparisons: 0};
    guideView(elements, p(900, 1200), work);
    expect(work.comparisons).toBeGreaterThan(0);
    expect(work.comparisons).toBeLessThanOrEqual(MAX_COMPARISONS);
  });

  it('stays under it for points far off the page, in pieces', () => {
    const far = [p(-6000, 1100), p(9000, 1100)];
    const work = {comparisons: 0};
    const view = guideView(cut(drawn(far, PAGE, {}, 96), 6), p(900, 1200), work);
    expect(work.comparisons).toBeLessThanOrEqual(MAX_COMPARISONS);
    expect(change(view as View, truth(far), ovalsIn(PAGE))).toBeLessThan(3);
  });
});
