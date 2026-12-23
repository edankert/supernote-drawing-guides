import {
  cornerNearest,
  spiralEnd,
  CORNERS,
  GOLDEN_HIGH,
  GOLDEN_LOW,
  PHI,
  SPIRAL_DIRECTIONS,
  SPIRAL_SQUARES,
  goldenLines,
  guideLines,
  spiralLines,
  squaresLines,
  thirdsLines,
  withoutDuplicates,
  armatureLines,
  centreLines,
  gridLines,
  gridParts,
  guidePoints,
  joinGuides,
  severalGuidesLines,
  trianglesLines,
  GRID_DEFAULT,
  POINT_GUIDES,
  TRIANGLE_FLIPS,
  type GuideId,
  type GuideLine,
} from '../../src/composition/guides';
// spiralEnd and cornerNearest are imported below for the cross tests.
import {SPIRAL_DEFAULT, SPIRAL_LOOK_DEFAULT, SPIRAL_SIZES, largestOnCross, showOf, spiralEye, spiralFrame, spiralLookFor, type SpiralChoice, type SpiralLook} from '../../src/composition/guides';
import type {Point, Rect} from '../../src/geometry';

const portrait: Rect = {left: 100, top: 200, right: 700, bottom: 1200}; // 600 x 1000
const landscape: Rect = {left: 100, top: 200, right: 1100, bottom: 800}; // 1000 x 600
const square: Rect = {left: 50, top: 60, right: 650, bottom: 660}; // 600 x 600
const FRAMES: [string, Rect][] = [
  ['portrait', portrait],
  ['landscape', landscape],
  ['square', square],
];

const close = (a: number, b: number) => Math.abs(a - b) < 1e-6;
/** True when the line runs between the two points, whichever way round. */
function hasLine(lines: GuideLine[], a: [number, number], b: [number, number]): boolean {
  return lines.some(l => {
    const [p, q] = l.points;
    const fwd = close(p.x, a[0]) && close(p.y, a[1]) && close(q.x, b[0]) && close(q.y, b[1]);
    const back = close(p.x, b[0]) && close(p.y, b[1]) && close(q.x, a[0]) && close(q.y, a[1]);
    return l.points.length === 2 && (fwd || back);
  });
}

describe('rule of thirds', () => {
  it.each(FRAMES)('has 4 lines in a %s frame', (_n, r) => {
    const lines = thirdsLines(r);
    expect(lines).toHaveLength(4);
    expect(lines.every(l => l.part === 'thirds' && l.points.length === 2)).toBe(true);
  });

  it('puts the lines at a third and two thirds, edge to edge', () => {
    const lines = thirdsLines(portrait);
    expect(hasLine(lines, [300, 200], [300, 1200])).toBe(true);
    expect(hasLine(lines, [500, 200], [500, 1200])).toBe(true);
    expect(hasLine(lines, [100, 200 + 1000 / 3], [700, 200 + 1000 / 3])).toBe(true);
    expect(hasLine(lines, [100, 200 + 2000 / 3], [700, 200 + 2000 / 3])).toBe(true);
  });

  it('puts the lines at a third and two thirds in a landscape frame', () => {
    const lines = thirdsLines(landscape);
    expect(hasLine(lines, [100 + 1000 / 3, 200], [100 + 1000 / 3, 800])).toBe(true);
    expect(hasLine(lines, [100 + 2000 / 3, 200], [100 + 2000 / 3, 800])).toBe(true);
    expect(hasLine(lines, [100, 400], [1100, 400])).toBe(true);
    expect(hasLine(lines, [100, 600], [1100, 600])).toBe(true);
  });
});

describe('golden section', () => {
  it.each(FRAMES)('has 4 lines in a %s frame', (_n, r) => {
    const lines = goldenLines(r);
    expect(lines).toHaveLength(4);
    expect(lines.every(l => l.part === 'golden')).toBe(true);
  });

  it('puts the lines at 0.382 and 0.618 of each side', () => {
    const lines = goldenLines(landscape);
    const x1 = 100 + GOLDEN_LOW * 1000;
    const x2 = 100 + GOLDEN_HIGH * 1000;
    const y1 = 200 + GOLDEN_LOW * 600;
    const y2 = 200 + GOLDEN_HIGH * 600;
    expect(hasLine(lines, [x1, 200], [x1, 800])).toBe(true);
    expect(hasLine(lines, [x2, 200], [x2, 800])).toBe(true);
    expect(hasLine(lines, [100, y1], [1100, y1])).toBe(true);
    expect(hasLine(lines, [100, y2], [1100, y2])).toBe(true);
    expect(x1).toBeCloseTo(482, 6);
    expect(x2).toBeCloseTo(718, 6);
  });
});

describe('squares from each end, with diagonals', () => {
  it('has 9 lines in a portrait frame', () => {
    const lines = squaresLines(portrait);
    expect(lines).toHaveLength(9);
    expect(lines.every(l => l.part === 'squares' && l.points.length === 2)).toBe(true);
  });

  it('puts the portrait lines where the design says', () => {
    const lines = squaresLines(portrait); // squares of 600: top 200-800, bottom 600-1200, overlapping
    // inner edge of each square, across the frame
    expect(hasLine(lines, [100, 800], [700, 800])).toBe(true);
    expect(hasLine(lines, [100, 600], [700, 600])).toBe(true);
    // both diagonals of each square
    expect(hasLine(lines, [100, 200], [700, 800])).toBe(true);
    expect(hasLine(lines, [700, 200], [100, 800])).toBe(true);
    expect(hasLine(lines, [100, 600], [700, 1200])).toBe(true);
    expect(hasLine(lines, [700, 600], [100, 1200])).toBe(true);
    // a line across through each square's centre
    expect(hasLine(lines, [100, 500], [700, 500])).toBe(true);
    expect(hasLine(lines, [100, 900], [700, 900])).toBe(true);
    // the vertical centre line
    expect(hasLine(lines, [400, 200], [400, 1200])).toBe(true);
  });

  it('keeps one inner edge when the two squares just meet, in a frame twice as tall as wide', () => {
    const lines = squaresLines({left: 0, top: 0, right: 600, bottom: 1200});
    expect(lines).toHaveLength(8);
    expect(hasLine(lines, [0, 600], [600, 600])).toBe(true);
  });

  it('has 9 lines turned on their side in a landscape frame', () => {
    const lines = squaresLines(landscape); // squares of 600: left 100-700, right 500-1100, overlapping
    expect(lines).toHaveLength(9);
    expect(hasLine(lines, [700, 200], [700, 800])).toBe(true); // the inner edges
    expect(hasLine(lines, [500, 200], [500, 800])).toBe(true);
    expect(hasLine(lines, [100, 200], [700, 800])).toBe(true); // the diagonals
    expect(hasLine(lines, [100, 800], [700, 200])).toBe(true);
    expect(hasLine(lines, [500, 200], [1100, 800])).toBe(true);
    expect(hasLine(lines, [500, 800], [1100, 200])).toBe(true);
    expect(hasLine(lines, [400, 200], [400, 800])).toBe(true); // through each centre
    expect(hasLine(lines, [800, 200], [800, 800])).toBe(true);
    expect(hasLine(lines, [100, 500], [1100, 500])).toBe(true); // the horizontal centre line
  });

  it('drops the repeated lines in a square frame', () => {
    const lines = squaresLines(square);
    // inner edges (2, on the frame's top and bottom), 2 diagonals, the centre line across and the one down
    expect(lines).toHaveLength(6);
    expect(hasLine(lines, [50, 60], [650, 660])).toBe(true);
    expect(hasLine(lines, [650, 60], [50, 660])).toBe(true);
    expect(hasLine(lines, [50, 360], [650, 360])).toBe(true);
    expect(hasLine(lines, [350, 60], [350, 660])).toBe(true);
  });

  it('keeps one of two lines that run between the same points', () => {
    const a: GuideLine = {part: 'squares', points: [{x: 0, y: 0}, {x: 10, y: 10}]};
    const b: GuideLine = {part: 'squares', points: [{x: 10, y: 10}, {x: 0, y: 0}]};
    expect(withoutDuplicates([a, b, a])).toHaveLength(1);
  });
});

/**
 * Where each square's quarter circle ends in the curve, and the centre of that circle. The line that cuts a square off
 * has one end where the quarter circle ends and the other at the circle's centre.
 */
function joints(lines: GuideLine[]): {end: number; centre: Point}[] {
  const curve = lines[0].points;
  return lines
    .filter(l => l.part === 'boxes')
    .slice(0, SPIRAL_SQUARES)
    .map(l => {
      for (const [on, centre] of [l.points, [l.points[1], l.points[0]]]) {
        const end = curve.findIndex(p => close(p.x, on.x) && close(p.y, on.y));
        if (end >= 0) {
          return {end, centre};
        }
      }
      throw new Error('a divider does not touch the curve');
    });
}

describe('golden spiral', () => {
  const choices = CORNERS.flatMap(corner => SPIRAL_DIRECTIONS.map(direction => ({corner, direction})));
  const curveOf = (r: Rect, c: (typeof choices)[number]) => spiralLines(r, c)[0].points;

  it('has 4 corners and 2 directions', () => {
    expect(choices).toHaveLength(8);
  });

  it.each(FRAMES)('has one curve and %s squares in a frame', (_n, r) => {
    const lines = spiralLines(r);
    expect(lines.filter(l => l.part === 'spiral')).toHaveLength(1);
    expect(lines.filter(l => l.part === 'boxes')).toHaveLength(SPIRAL_SQUARES);
    const ends = joints(lines).map(j => j.end);
    expect(ends).toHaveLength(SPIRAL_SQUARES);
    // Each square's quarter circle has fewer points than the one before, and the curve ends with the last.
    const counts = ends.map((e, k) => e - (ends[k - 1] ?? 0));
    counts.slice(1).forEach((n, k) => expect(n).toBeLessThan(counts[k]));
    expect(ends[SPIRAL_SQUARES - 1]).toBe(lines[0].points.length - 1);
    // Within a quarter of the 193 points it had at 24 a square: the preview draws one view for each piece.
    expect(lines[0].points.length).toBeGreaterThanOrEqual(193 * 0.75);
    expect(lines[0].points.length).toBeLessThanOrEqual(193 * 1.25);
  });

  it.each(FRAMES)('gives 8 different orientations in a %s frame', (_n, r) => {
    const keys = choices.map(c => JSON.stringify(curveOf(r, c).map(p => [Math.round(p.x), Math.round(p.y)])));
    expect(new Set(keys).size).toBe(8);
  });

  it.each(FRAMES)('starts in the chosen corner of a %s frame', (_n, r) => {
    for (const c of choices) {
      const p = curveOf(r, c)[0];
      expect(close(p.x, c.corner.endsWith('Left') ? r.left : r.right)).toBe(true);
      expect(close(p.y, c.corner.startsWith('top') ? r.top : r.bottom)).toBe(true);
    }
  });

  it.each(FRAMES)('stays inside a %s frame, curve and squares', (_n, r) => {
    for (const c of choices) {
      for (const line of spiralLines(r, c)) {
        for (const p of line.points) {
          expect(p.x).toBeGreaterThanOrEqual(r.left - 1e-6);
          expect(p.x).toBeLessThanOrEqual(r.right + 1e-6);
          expect(p.y).toBeGreaterThanOrEqual(r.top - 1e-6);
          expect(p.y).toBeLessThanOrEqual(r.bottom + 1e-6);
        }
      }
    }
  });

  // A small panel and a full page each way; the stretched spiral is where a quarter circle is largest.
  const SIZES: [string, Rect][] = [
    ...FRAMES,
    ['small', {left: 0, top: 0, right: 200, bottom: 300}],
    ['full page', {left: 0, top: 0, right: 1920, bottom: 2560}],
    ['full page on its side', {left: 0, top: 0, right: 2560, bottom: 1920}],
  ];

  it.each(SIZES)('is within 0.25 px of its quarter circles from corner to corner in a %s frame', (_n, r) => {
    for (const c of choices) {
      const lines = spiralLines(r, c);
      const curve = lines[0].points;
      let start = 0;
      for (const {end, centre} of joints(lines)) {
        // The quarter circle, stretched or not, from the point at `start` to the one at `end` around `centre`.
        const [p, q] = [curve[start], curve[end]];
        const pieces = curve.slice(start, end + 1);
        for (let i = 0; i <= 1000; i++) {
          const t = ((Math.PI / 2) * i) / 1000;
          const on = {
            x: centre.x + (p.x - centre.x) * Math.cos(t) + (q.x - centre.x) * Math.sin(t),
            y: centre.y + (p.y - centre.y) * Math.cos(t) + (q.y - centre.y) * Math.sin(t),
          };
          let near = Infinity;
          for (let k = 0; k + 1 < pieces.length; k++) {
            const [a, b] = [pieces[k], pieces[k + 1]];
            const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
            const s = Math.max(0, Math.min(1, ((on.x - a.x) * (b.x - a.x) + (on.y - a.y) * (b.y - a.y)) / len2));
            near = Math.min(near, Math.hypot(on.x - a.x - s * (b.x - a.x), on.y - a.y - s * (b.y - a.y)));
          }
          expect(near).toBeLessThanOrEqual(0.25);
        }
        start = end;
      }
    }
  });

  it('meets itself at each square: the first quarter circle ends on the top edge', () => {
    const lines = spiralLines(landscape, {corner: 'bottomLeft', direction: 'long'});
    // The first square is cut off the left end, the long side; its quarter circle ends on the top edge.
    const joint = lines[0].points[joints(lines)[0].end];
    expect(joint.x).toBeCloseTo(100 + 1000 / PHI, 6); // the square is 1 / PHI of the width once stretched
    expect(joint.y).toBeCloseTo(200, 6);
  });

  it('cuts the first square off the long side by default: a wide frame, from the left end', () => {
    const lines = spiralLines(landscape, {corner: 'bottomLeft', direction: 'long'});
    const first = lines.filter(l => l.part === 'boxes')[0].points;
    const share = (first[0].x - landscape.left) / (landscape.right - landscape.left);
    expect(share).toBeCloseTo(1 / PHI, 9);
    expect(first[0].x).toBeCloseTo(first[1].x, 9); // a vertical divider
  });

  it('cuts the first square off the long side in a tall frame: from the top or bottom end', () => {
    const lines = spiralLines(portrait, {corner: 'bottomLeft', direction: 'long'});
    const first = lines.filter(l => l.part === 'boxes')[0].points;
    expect(first[0].y).toBeCloseTo(first[1].y, 9); // a horizontal divider
    const share = (portrait.bottom - first[0].y) / (portrait.bottom - portrait.top);
    expect(share).toBeCloseTo(1 / PHI, 9);
  });

  it('cuts the first square off the short side with the other direction', () => {
    const lines = spiralLines(landscape, {corner: 'bottomLeft', direction: 'short'});
    const first = lines.filter(l => l.part === 'boxes')[0].points;
    expect(first[0].y).toBeCloseTo(first[1].y, 9); // a horizontal divider in a wide frame
  });
});

describe('guideLines', () => {
  it('picks the guide', () => {
    expect(guideLines('thirds', portrait)).toHaveLength(4);
    expect(guideLines('golden', portrait)).toHaveLength(4);
    expect(guideLines('squares', portrait)).toHaveLength(9);
    expect(guideLines('spiral', portrait)).toHaveLength(1 + SPIRAL_SQUARES);
  });
});

describe('the corner that ends the spiral nearest a point', () => {
  const frame = {left: 40, top: 40, right: 340, bottom: 240};
  it('each corner, with a direction, ends the spiral in a different place', () => {
    for (const direction of SPIRAL_DIRECTIONS) {
      const ends = CORNERS.map(corner => spiralEnd(frame, {corner, direction}));
      for (let i = 0; i < ends.length; i++) {
        for (let j = i + 1; j < ends.length; j++) {
          expect(Math.hypot(ends[i].x - ends[j].x, ends[i].y - ends[j].y)).toBeGreaterThan(1);
        }
      }
    }
  });
  it('the corner whose spiral ends at a point is the one chosen for that point', () => {
    for (const direction of SPIRAL_DIRECTIONS) {
      for (const corner of CORNERS) {
        const end = spiralEnd(frame, {corner, direction});
        expect(cornerNearest(frame, direction, end)).toBe(corner);
      }
    }
  });
});

// ---- The four guides of FEAT-0004 ----------------------------------------------------------------------------------

/** Every point of every line lies inside the rectangle, edges included. */
function staysInside(lines: GuideLine[], r: Rect) {
  for (const line of lines) {
    for (const p of line.points) {
      expect(p.x).toBeGreaterThanOrEqual(r.left - 1e-6);
      expect(p.x).toBeLessThanOrEqual(r.right + 1e-6);
      expect(p.y).toBeGreaterThanOrEqual(r.top - 1e-6);
      expect(p.y).toBeLessThanOrEqual(r.bottom + 1e-6);
    }
  }
}

describe('centre and diagonals', () => {
  it.each(FRAMES)('has 4 lines inside a %s frame', (_n, r) => {
    const lines = centreLines(r);
    expect(lines).toHaveLength(4);
    expect(lines.every(l => l.part === 'centre' && l.points.length === 2)).toBe(true);
    staysInside(lines, r);
  });

  it('runs across and down through the middle, and corner to corner', () => {
    const lines = centreLines(portrait);
    expect(hasLine(lines, [100, 700], [700, 700])).toBe(true);
    expect(hasLine(lines, [400, 200], [400, 1200])).toBe(true);
    expect(hasLine(lines, [100, 200], [700, 1200])).toBe(true);
    expect(hasLine(lines, [100, 1200], [700, 200])).toBe(true);
  });
});

describe('golden triangles', () => {
  /** The cosine of the angle between two lines: 0 for a right angle. */
  const cosine = (a: GuideLine, b: GuideLine) => {
    const [p, q] = a.points;
    const [s, t] = b.points;
    const ux = q.x - p.x;
    const uy = q.y - p.y;
    const vx = t.x - s.x;
    const vy = t.y - s.y;
    return (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy));
  };

  it.each(FRAMES)('has 3 lines one way, 3 the other way and 6 for both, inside a %s frame', (_n, r) => {
    expect(trianglesLines(r, 'oneWay')).toHaveLength(3);
    expect(trianglesLines(r, 'otherWay')).toHaveLength(3);
    expect(trianglesLines(r, 'both')).toHaveLength(6);
    for (const flip of TRIANGLE_FLIPS) {
      const lines = trianglesLines(r, flip);
      expect(lines.every(l => l.part === 'triangles' && l.points.length === 2)).toBe(true);
      staysInside(lines, r);
    }
  });

  it.each(FRAMES)('meets the diagonal at a right angle, ending on it, in a %s frame', (_n, r) => {
    for (const flip of ['oneWay', 'otherWay'] as const) {
      const [diagonal, ...others] = trianglesLines(r, flip);
      for (const line of others) {
        expect(Math.abs(cosine(diagonal, line))).toBeLessThan(1e-9);
        // the end of the line lies on the diagonal
        const [a, b] = diagonal.points;
        const e = line.points[1];
        const cross = (b.x - a.x) * (e.y - a.y) - (b.y - a.y) * (e.x - a.x);
        expect(Math.abs(cross) / Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(1e-6);
      }
    }
  });

  it('one way runs the diagonal from top left to bottom right, from the other two corners', () => {
    const lines = trianglesLines(landscape, 'oneWay');
    expect(hasLine(lines, [100, 200], [1100, 800])).toBe(true);
    expect(lines[1].points[0]).toEqual({x: 1100, y: 200});
    expect(lines[2].points[0]).toEqual({x: 100, y: 800});
  });

  it('the other way runs the diagonal from bottom left to top right, from the other two corners', () => {
    const lines = trianglesLines(landscape, 'otherWay');
    expect(hasLine(lines, [100, 800], [1100, 200])).toBe(true);
    expect(lines[1].points[0]).toEqual({x: 100, y: 200});
    expect(lines[2].points[0]).toEqual({x: 1100, y: 800});
  });

  it('both gives the lines of the two ways', () => {
    expect(trianglesLines(portrait, 'both')).toEqual([...trianglesLines(portrait, 'oneWay'), ...trianglesLines(portrait, 'otherWay')]);
  });
});

describe('armature', () => {
  it.each(FRAMES)('has 14 different lines inside a %s frame', (_n, r) => {
    const lines = armatureLines(r);
    expect(lines).toHaveLength(14);
    expect(lines.every(l => l.part === 'armature' && l.points.length === 2)).toBe(true);
    expect(withoutDuplicates(lines)).toHaveLength(14);
    staysInside(lines, r);
  });

  it('has the diagonals, the corners to the far middles, and the middles joined', () => {
    const lines = armatureLines(portrait); // 100-700 by 200-1200, middle 400, 700
    // the 2 diagonals
    expect(hasLine(lines, [100, 200], [700, 1200])).toBe(true);
    expect(hasLine(lines, [100, 1200], [700, 200])).toBe(true);
    // each corner to the middles of the two sides it does not touch
    expect(hasLine(lines, [100, 200], [700, 700])).toBe(true);
    expect(hasLine(lines, [100, 200], [400, 1200])).toBe(true);
    expect(hasLine(lines, [700, 200], [100, 700])).toBe(true);
    expect(hasLine(lines, [700, 200], [400, 1200])).toBe(true);
    expect(hasLine(lines, [100, 1200], [400, 200])).toBe(true);
    expect(hasLine(lines, [100, 1200], [700, 700])).toBe(true);
    expect(hasLine(lines, [700, 1200], [400, 200])).toBe(true);
    expect(hasLine(lines, [700, 1200], [100, 700])).toBe(true);
    // the middles of neighbouring sides joined
    expect(hasLine(lines, [400, 200], [700, 700])).toBe(true);
    expect(hasLine(lines, [700, 700], [400, 1200])).toBe(true);
    expect(hasLine(lines, [400, 1200], [100, 700])).toBe(true);
    expect(hasLine(lines, [100, 700], [400, 200])).toBe(true);
  });
});

describe('grid', () => {
  it.each(FRAMES)('has (Across - 1) lines down and (Down - 1) across, for 2 to 12, inside a %s frame', (_n, r) => {
    for (let across = 2; across <= 12; across++) {
      for (let down = 2; down <= 12; down++) {
        const lines = gridLines(r, {across, down});
        const verticals = lines.filter(l => l.points[0].x === l.points[1].x);
        const horizontals = lines.filter(l => l.points[0].y === l.points[1].y);
        expect(verticals).toHaveLength(across - 1);
        expect(horizontals).toHaveLength(down - 1);
        expect(lines).toHaveLength(across - 1 + down - 1);
        expect(lines.every(l => l.part === 'grid')).toBe(true);
        staysInside(lines, r);
      }
    }
  });

  it('cuts the sides into equal parts, edge to edge', () => {
    const lines = gridLines(landscape, {across: 4, down: 3}); // 1000 x 600
    expect(hasLine(lines, [350, 200], [350, 800])).toBe(true);
    expect(hasLine(lines, [600, 200], [600, 800])).toBe(true);
    expect(hasLine(lines, [850, 200], [850, 800])).toBe(true);
    expect(hasLine(lines, [100, 400], [1100, 400])).toBe(true);
    expect(hasLine(lines, [100, 600], [1100, 600])).toBe(true);
  });

  it('holds Across and Down to 2 to 12', () => {
    expect(gridLines(portrait, {across: 1, down: 0})).toHaveLength(2);
    expect(gridLines(portrait, {across: -5, down: 13})).toHaveLength(1 + 11);
    expect(gridLines(portrait, {across: 40, down: 40})).toHaveLength(22);
    expect(gridParts(2.4)).toBe(2);
    expect(gridParts(Number.NaN)).toBe(4);
  });

  it('is 4 by 4 by default', () => {
    expect(GRID_DEFAULT).toEqual({across: 4, down: 4});
    expect(gridLines(portrait)).toHaveLength(6);
  });
});

describe('guideLines picks the new guides', () => {
  it('with their settings', () => {
    expect(guideLines('centre', portrait)).toHaveLength(4);
    expect(guideLines('armature', portrait)).toHaveLength(14);
    expect(guideLines('triangles', portrait)).toHaveLength(3);
    expect(guideLines('triangles', portrait, undefined, {triangles: 'both'})).toHaveLength(6);
    expect(guideLines('grid', portrait)).toHaveLength(6);
    expect(guideLines('grid', portrait, undefined, {grid: {across: 3, down: 5}})).toHaveLength(2 + 4);
  });
});

describe('points where the lines of a guide cross', () => {
  const inside = (r: Rect) => (p: {x: number; y: number}) => p.x > r.left && p.x < r.right && p.y > r.top && p.y < r.bottom;
  const different = (pts: {x: number; y: number}[]) => {
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        expect(Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y)).toBeGreaterThanOrEqual(1);
      }
    }
  };

  it('belong to thirds, golden section, grid and golden triangles only', () => {
    expect([...POINT_GUIDES].sort()).toEqual(['golden', 'grid', 'thirds', 'triangles']);
    for (const g of ['spiral', 'squares', 'centre', 'armature'] as GuideId[]) {
      expect(guidePoints(g, portrait)).toEqual([]);
    }
  });

  it.each(FRAMES)('are 4 for thirds and 4 for golden section in a %s frame', (_n, r) => {
    for (const g of ['thirds', 'golden'] as GuideId[]) {
      const pts = guidePoints(g, r);
      expect(pts).toHaveLength(4);
      expect(pts.every(inside(r))).toBe(true);
      different(pts);
    }
  });

  it('sit where the thirds cross', () => {
    const pts = guidePoints('thirds', landscape).map(p => [Math.round(p.x * 1000) / 1000, Math.round(p.y * 1000) / 1000]);
    const a = Math.round((100 + 1000 / 3) * 1000) / 1000;
    const b = Math.round((100 + 2000 / 3) * 1000) / 1000;
    expect(pts).toEqual(expect.arrayContaining([[a, 400], [a, 600], [b, 400], [b, 600]]));
  });

  it.each(FRAMES)('are (Across - 1) x (Down - 1) for the grid in a %s frame', (_n, r) => {
    for (let across = 2; across <= 12; across++) {
      for (let down = 2; down <= 12; down++) {
        const pts = guidePoints('grid', r, {grid: {across, down}});
        expect(pts).toHaveLength((across - 1) * (down - 1));
        expect(pts.every(inside(r))).toBe(true);
      }
    }
  });

  it.each([
    ['portrait', portrait],
    ['landscape', landscape],
  ] as [string, Rect][])('are 2 for golden triangles one way or the other in a %s frame: where the lines meet the diagonal', (_n, r) => {
    for (const flip of ['oneWay', 'otherWay'] as const) {
      const pts = guidePoints('triangles', r, {triangles: flip});
      expect(pts).toHaveLength(2);
      expect(pts.every(inside(r))).toBe(true);
      const ends = trianglesLines(r, flip)
        .slice(1)
        .map(l => l.points[1]);
      for (const end of ends) {
        expect(pts.some(p => Math.hypot(p.x - end.x, p.y - end.y) < 1e-6)).toBe(true);
      }
    }
  });

  it('is 1 for golden triangles one way in a square frame: both lines meet the diagonal in the middle', () => {
    const pts = guidePoints('triangles', square, {triangles: 'oneWay'});
    expect(pts).toHaveLength(1);
    expect(pts[0].x).toBeCloseTo(350, 6);
    expect(pts[0].y).toBeCloseTo(360, 6);
  });

  it.each(FRAMES)('are each counted once for golden triangles both ways in a %s frame', (_n, r) => {
    const pts = guidePoints('triangles', r, {triangles: 'both'});
    expect(pts.length).toBeGreaterThanOrEqual(1);
    expect(pts.every(inside(r))).toBe(true);
    different(pts);
    // the points of each way are among them
    for (const flip of ['oneWay', 'otherWay'] as const) {
      for (const p of guidePoints('triangles', r, {triangles: flip})) {
        expect(pts.some(q => Math.hypot(p.x - q.x, p.y - q.y) < 1)).toBe(true);
      }
    }
  });

  it('give no point on the edge of the frame', () => {
    // the lines of the grid end on the edge; those ends are not crossings inside the frame
    const pts = guidePoints('grid', portrait, {grid: {across: 2, down: 2}});
    expect(pts).toHaveLength(1);
    expect(pts[0]).toEqual({x: 400, y: 700});
  });
});

describe('several guides at once', () => {
  it.each(FRAMES)('keeps every line of golden section and centre and diagonals once in a %s frame', (_n, r) => {
    const lines = severalGuidesLines(['golden', 'centre'], r);
    expect(lines).toHaveLength(8);
    for (const l of [...goldenLines(r), ...centreLines(r)]) {
      const [a, b] = l.points;
      expect(lines.filter(k => hasLine([k], [a.x, a.y], [b.x, b.y]))).toHaveLength(1);
    }
  });

  it('draws a line two guides share once: armature and centre share the diagonals', () => {
    const lines = severalGuidesLines(['armature', 'centre'], portrait);
    expect(lines).toHaveLength(14 + 4 - 2);
    expect(lines.filter(l => hasLine([l], [100, 200], [700, 1200]))).toHaveLength(1);
  });

  it('draws a line two guides share once: thirds and a 3 by 3 grid are the same lines', () => {
    expect(severalGuidesLines(['thirds', 'grid'], landscape, undefined, {grid: {across: 3, down: 3}})).toHaveLength(4);
  });

  it('counts lines whose ends are less than 1 px apart, either way round, as one', () => {
    const a: GuideLine = {part: 'grid', points: [{x: 0, y: 0}, {x: 100, y: 0}]};
    const near: GuideLine = {part: 'thirds', points: [{x: 100.6, y: 0.5}, {x: 0.4, y: -0.5}]};
    const far: GuideLine = {part: 'thirds', points: [{x: 0, y: 1}, {x: 100, y: 1}]};
    expect(joinGuides([[a], [near]])).toEqual([a]);
    expect(joinGuides([[a], [far]])).toEqual([a, far]);
  });

  it('keeps the guides in order and a single guide as it is', () => {
    expect(severalGuidesLines(['thirds'], portrait)).toEqual(thirdsLines(portrait));
    const lines = severalGuidesLines(['spiral', 'thirds'], portrait);
    expect(lines).toEqual([...spiralLines(portrait), ...thirdsLines(portrait)]);
  });
});

// ---- The spiral's squares, its true shape and the spiral on the cross (TASK-0014) -------------------------------------

/** A panel like the user's: about 1658 by 555 px. */
const strip: Rect = {left: 168, top: 1299, right: 1826, bottom: 1854};
const SPIRAL_WAYS: SpiralChoice[] = CORNERS.flatMap(corner => SPIRAL_DIRECTIONS.map(direction => ({corner, direction})));
const TRUE_SHAPE: SpiralLook = {squares: true, shape: 'true'};
const w = (r: Rect) => r.right - r.left;
const h = (r: Rect) => r.bottom - r.top;
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
/** The smallest box around every point of the lines. */
function boxOf(lines: GuideLine[]): Rect {
  const pts = lines.flatMap(l => l.points);
  return {left: Math.min(...pts.map(p => p.x)), top: Math.min(...pts.map(p => p.y)), right: Math.max(...pts.map(p => p.x)), bottom: Math.max(...pts.map(p => p.y))};
}
function expectInside(f: Rect, r: Rect) {
  expect(f.left).toBeGreaterThanOrEqual(r.left - 1e-6);
  expect(f.top).toBeGreaterThanOrEqual(r.top - 1e-6);
  expect(f.right).toBeLessThanOrEqual(r.right + 1e-6);
  expect(f.bottom).toBeLessThanOrEqual(r.bottom + 1e-6);
}
const PANELS: [string, Rect][] = [...FRAMES, ['wide strip', strip]];

describe('the spiral with Squares off', () => {
  it.each(PANELS)('keeps the curve and leaves out the 8 lines that cut the squares off, in a %s panel', (_n, r) => {
    for (const c of SPIRAL_WAYS) {
      for (const shape of ['fill', 'true'] as const) {
        const on = spiralLines(r, c, {squares: true, shape});
        const off = spiralLines(r, c, {squares: false, shape});
        // Fill panel: the 8 lines. True shape: also the sides of the golden rectangle that are not on the panel's edge.
        if (shape === 'fill') {
          expect(on).toHaveLength(1 + SPIRAL_SQUARES);
        } else {
          expect(on.length).toBeGreaterThanOrEqual(1 + SPIRAL_SQUARES);
        }
        expect(off).toHaveLength(1);
        expect(off[0]).toEqual(on[0]);
        expect(off[0].part).toBe('spiral');
      }
    }
  });
  it('reaches the spiral through the guide options', () => {
    expect(guideLines('spiral', portrait, SPIRAL_DEFAULT, {spiral: {squares: false, shape: 'fill'}})).toHaveLength(1);
    expect(guideLines('spiral', portrait, SPIRAL_DEFAULT, {spiral: {squares: true, shape: 'fill'}})).toHaveLength(1 + SPIRAL_SQUARES);
  });
});

describe('the sides of the spiral\'s golden rectangle', () => {
  it('Fill panel draws none, because the panel closes the squares', () => {
    expect(spiralLines(strip, SPIRAL_DEFAULT, {squares: true, shape: 'fill'})).toHaveLength(1 + SPIRAL_SQUARES);
  });
  it('True shape in a wide strip draws the 2 upright sides that are not on the panel\'s edge', () => {
    const lines = spiralLines(strip, SPIRAL_DEFAULT, TRUE_SHAPE);
    const f = spiralFrame(strip, SPIRAL_DEFAULT, TRUE_SHAPE);
    const sides = lines.slice(1 + SPIRAL_SQUARES);
    expect(sides).toHaveLength(2);
    expect(sides.every(l => l.part === 'boxes')).toBe(true);
    expect(sides.map(l => l.points[0].x).sort((a, b) => a - b)).toEqual([f.left, f.right]);
    for (const l of sides) {
      expect(l.points.map(p => p.y)).toEqual([f.top, f.bottom]);
    }
  });
  it('a spiral on a cross in the middle of a panel draws all 4 sides, and none with Squares off', () => {
    const choice = {...SPIRAL_DEFAULT, eye: {x: 900, y: 1570}, size: 0.5};
    expect(spiralLines(strip, choice, TRUE_SHAPE)).toHaveLength(1 + SPIRAL_SQUARES + 4);
    expect(spiralLines(strip, choice, {squares: false, shape: 'true'})).toHaveLength(1);
  });
});

describe('the spiral in its true shape', () => {
  it.each(PANELS)('is a golden rectangle of 1.618, as large as fits, centred in a %s panel', (_n, r) => {
    for (const c of SPIRAL_WAYS) {
      const f = spiralFrame(r, c, TRUE_SHAPE);
      expect(Math.max(w(f), h(f)) / Math.min(w(f), h(f))).toBeCloseTo(PHI, 9);
      expect((f.left + f.right) / 2).toBeCloseTo((r.left + r.right) / 2, 6);
      expect((f.top + f.bottom) / 2).toBeCloseTo((r.top + r.bottom) / 2, 6);
      expectInside(f, r);
      // As large as fits: as wide as the panel, or as tall.
      expect(Math.min(Math.abs(w(f) - w(r)), Math.abs(h(f) - h(r)))).toBeLessThan(1e-6);
      // The curve and the squares fill that rectangle, and no more.
      const b = boxOf(spiralLines(r, c, TRUE_SHAPE));
      for (const side of ['left', 'top', 'right', 'bottom'] as const) {
        expect(b[side]).toBeCloseTo(f[side], 6);
      }
    }
  });
  it('lies the way the panel does for Long side, and across it for Short side', () => {
    const turned = (r: Rect, direction: 'long' | 'short') => {
      const f = spiralFrame(r, {corner: 'bottomLeft', direction}, TRUE_SHAPE);
      return w(f) >= h(f) ? 'wide' : 'tall';
    };
    expect([turned(strip, 'long'), turned(strip, 'short')]).toEqual(['wide', 'tall']);
    expect([turned(portrait, 'long'), turned(portrait, 'short')]).toEqual(['tall', 'wide']);
    expect([turned(square, 'long'), turned(square, 'short')]).toEqual(['wide', 'tall']);
  });
  it.each(PANELS)('Fill panel is the default and still fills a %s panel', (_n, r) => {
    expect(SPIRAL_LOOK_DEFAULT).toEqual({squares: true, shape: 'fill'});
    for (const c of SPIRAL_WAYS) {
      expect(spiralLines(r, c)).toEqual(spiralLines(r, c, {squares: true, shape: 'fill'}));
      expect(spiralFrame(r, c)).toEqual(r);
      const b = boxOf(spiralLines(r, c));
      for (const side of ['left', 'top', 'right', 'bottom'] as const) {
        expect(b[side]).toBeCloseTo(r[side], 6);
      }
    }
  });
});

describe('the eye of the spiral', () => {
  it('is the point the curve winds in to: each quarter circle ends 1.618 times nearer to it than the one before', () => {
    for (const c of SPIRAL_WAYS) {
      const lines = spiralLines(strip, c, TRUE_SHAPE);
      const curve = lines[0].points;
      const eye = spiralEye(strip, c, TRUE_SHAPE);
      const corners = [0, ...joints(lines).map(j => j.end)];
      for (let k = 1; k <= SPIRAL_SQUARES; k++) {
        expect(dist(curve[corners[k - 1]], eye) / dist(curve[corners[k]], eye)).toBeCloseTo(PHI, 6);
      }
    }
  });
  it('is not the end of the last quarter circle', () => {
    for (const c of SPIRAL_WAYS) {
      expect(dist(spiralEnd(strip, c, TRUE_SHAPE), spiralEye(strip, c, TRUE_SHAPE))).toBeGreaterThan(5);
    }
  });
});

describe('the spiral on the cross', () => {
  const crosses: Point[] = [
    {x: 500, y: 1500},
    {x: 1700, y: 1800},
    {x: 997, y: 1576},
    {x: 200, y: 1320},
  ];
  it('has its eye on the cross, within 1 px, for each corner, direction and size', () => {
    for (const c of SPIRAL_WAYS) {
      for (const at of crosses) {
        for (const size of SPIRAL_SIZES) {
          const choice = {...c, eye: at, size};
          expect(dist(spiralEye(strip, choice), at)).toBeLessThan(1);
          const f = spiralFrame(strip, choice);
          // A true shape, whatever the Shape row says, inside the panel.
          expect(Math.max(w(f), h(f)) / Math.min(w(f), h(f))).toBeCloseTo(PHI, 9);
          expectInside(f, strip);
        }
      }
    }
  });
  it('is as large as fits at Full, and three quarters and half as large at the other sizes', () => {
    expect(SPIRAL_SIZES).toEqual([1, 0.75, 0.5]);
    for (const c of SPIRAL_WAYS) {
      for (const at of crosses) {
        const full = spiralFrame(strip, {...c, eye: at, size: 1});
        const gap = Math.min(full.left - strip.left, strip.right - full.right, full.top - strip.top, strip.bottom - full.bottom);
        expect(gap).toBeCloseTo(0, 6);
        expect(w(spiralFrame(strip, {...c, eye: at, size: 0.75})) / w(full)).toBeCloseTo(0.75, 9);
        expect(w(spiralFrame(strip, {...c, eye: at, size: 0.5})) / w(full)).toBeCloseTo(0.5, 9);
        expect(w(spiralFrame(strip, {...c, eye: at})) / w(full)).toBeCloseTo(1, 9);
      }
    }
  });
  it('winds in to the cross: the curve ends inside the last square, near the eye', () => {
    for (const c of SPIRAL_WAYS) {
      const choice = {...c, eye: crosses[0], size: 1};
      const f = spiralFrame(strip, choice);
      const lastSquare = Math.min(w(f), h(f)) / PHI ** (SPIRAL_SQUARES - 1);
      const curve = spiralLines(strip, choice)[0].points;
      expect(dist(curve[curve.length - 1], crosses[0])).toBeLessThan(lastSquare);
    }
  });
  it('gives the largest of the 8 ways when asked', () => {
    const area = (choice: SpiralChoice) => {
      const f = spiralFrame(strip, choice);
      return w(f) * h(f);
    };
    for (const at of crosses) {
      const best = largestOnCross(strip, at, SPIRAL_DEFAULT);
      for (const c of SPIRAL_WAYS) {
        expect(area({...best, eye: at})).toBeGreaterThanOrEqual(area({...c, eye: at}) - 1e-6);
      }
    }
    // Near the top left corner of the wide panel, the usual way (bottom left, long side) is not the largest.
    const at = crosses[3];
    expect(area({...largestOnCross(strip, at, SPIRAL_DEFAULT), eye: at})).toBeGreaterThan(area({...SPIRAL_DEFAULT, eye: at}) * 1.5);
  });
  it('keeps the way it is given when several ways are as large', () => {
    // In the middle of a square panel all 8 ways are as large.
    const centre = {x: 350, y: 360};
    for (const c of SPIRAL_WAYS) {
      expect(largestOnCross(square, centre, c)).toEqual(c);
    }
  });
  it('falls back to the centred true shape when the eye is not inside the panel', () => {
    const outside = {...SPIRAL_DEFAULT, eye: {x: 0, y: 0}, size: 1};
    expect(spiralFrame(strip, outside)).toEqual(spiralFrame(strip, SPIRAL_DEFAULT, TRUE_SHAPE));
  });
});

describe("the spiral's Draw: Spiral and squares, Spiral only, Squares only", () => {
  it('maps each Draw choice to a look', () => {
    expect(spiralLookFor('both', 'fill')).toEqual({squares: true, shape: 'fill', curve: true});
    expect(spiralLookFor('spiral', 'true')).toEqual({squares: false, shape: 'true', curve: true});
    expect(spiralLookFor('squares', 'fill')).toEqual({squares: true, shape: 'fill', curve: false});
  });
  it('Squares only is Spiral and squares without its curve, in every shape', () => {
    for (const shape of ['fill', 'true'] as const) {
      const both = spiralLines(strip, SPIRAL_DEFAULT, spiralLookFor('both', shape));
      const squares = spiralLines(strip, SPIRAL_DEFAULT, spiralLookFor('squares', shape));
      expect(both[0].part).toBe('spiral');
      expect(squares).toEqual(both.slice(1));
    }
  });
  it('a look with no curve and no squares draws nothing', () => {
    expect(spiralLines(strip, SPIRAL_DEFAULT, {squares: false, shape: 'fill', curve: false})).toEqual([]);
  });
});

describe('Show for each guide', () => {
  it('reads one choice for all guides, or each guide its own, lines when it has none', () => {
    expect(showOf('points', 'grid')).toBe('points');
    expect(showOf({thirds: 'points'}, 'thirds')).toBe('points');
    expect(showOf({thirds: 'points'}, 'grid')).toBe('lines');
  });
});
