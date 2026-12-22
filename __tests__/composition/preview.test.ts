/** The preview on the settings screen and the quicker cut: the same lines as the draw, in screen units. */
import {SPIRAL_DEFAULT, guideLines, type Corner, type GuideId, type GuideLine, type GuideSettings, type SpiralChoice} from '../../src/composition/guides';
import type {Point, Rect} from '../../src/geometry';
import {cutPolyline, regionBounds, regionRectangles, type CellGrid} from '../../src/pixels';
import React from 'react';
import {Image, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {Preview} from '../../src/composition/Preview';
import {
  PREVIEW_MIN_GAP,
  PREVIEW_MIN_THICKNESS,
  PREVIEW_TOLERANCE,
  cutGuideLines,
  cutLine,
  GUIDE_PREVIEW_HEIGHT,
  defaultPanelSettings,
  guidePanelOf,
  panelPreview,
  panelsGuideLines,
  plainPanelPreview,
  previewFrame,
  previewLines,
  previewScale,
  previewThickness,
  rectsInFrame,
  segmentBox,
  type GuidePanel,
} from '../../src/composition/plan';

const PAGE = {width: 1920, height: 2560};
const CELL = 4;
const COLS = PAGE.width / CELL;
const ROWS = PAGE.height / CELL;

/** A panel's cells on the page: 1 where `inside` says so, for the centre of each cell. */
function region(inside: (x: number, y: number) => boolean): CellGrid {
  const cells = new Uint8Array(COLS * ROWS);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      cells[r * COLS + c] = inside(c * CELL + 2, r * CELL + 2) ? 1 : 0;
    }
  }
  return {cols: COLS, rows: ROWS, cell: CELL, cells};
}
const box = (l: number, t: number, r: number, b: number) => region((x, y) => x >= l && x < r && y >= t && y < b);
/** A rectangle panel, one whose right side slants, one with a wall across its middle that has a gap, and an L shape. */
const REGIONS: CellGrid[] = [
  box(40, 40, 1880, 840),
  region((x, y) => x >= 100 && y >= 900 && y < 1700 && x < 1200 + (y - 900) / 2),
  region((x, y) => x >= 200 && x < 1000 && y >= 1000 && y < 2400 && !(y >= 1600 && y < 1620 && x < 800)),
  region((x, y) => x >= 0 && y >= 1800 && y < 2560 && (x < 600 || y >= 2300)),
];

/** A fixed series of numbers in 0 to 1, so the test is the same each run. */
function series(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

describe('cutLine', () => {
  it('gives exactly what cutPolyline gives, for straight lines, lines along the edges and curves', () => {
    const next = series(7);
    const at = (r: CellGrid): Point[] => {
      const b = regionBounds(r) as Rect;
      return [
        {x: b.left, y: b.top},
        {x: b.right, y: b.top},
        {x: b.right, y: b.bottom},
        {x: b.left, y: b.bottom},
        {x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2},
      ];
    };
    for (const r of REGIONS) {
      const b = regionBounds(r) as Rect;
      const lines: Point[][] = [];
      const corners = at(r);
      for (const a of corners) {
        for (const c of corners) {
          if (a !== c) {
            lines.push([a, c]);
          }
        }
      }
      for (let k = 0; k < 300; k++) {
        const p = () => ({x: b.left - 50 + next() * (b.right - b.left + 100), y: b.top - 50 + next() * (b.bottom - b.top + 100)});
        lines.push([p(), p()]);
        // Whole pixels and lines straight across or down, as most guides are.
        const q = p();
        lines.push([{x: Math.round(q.x), y: b.top}, {x: Math.round(q.x), y: b.bottom}], [{x: b.left, y: Math.round(q.y)}, {x: b.right, y: Math.round(q.y)}]);
        lines.push([p(), p(), p(), p()]);
      }
      const rect = {left: b.left, top: b.top, right: b.right, bottom: b.bottom};
      for (const corner of ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'] as Corner[]) {
        for (const g of ['spiral', 'armature', 'triangles', 'squares'] as GuideId[]) {
          lines.push(...guideLines(g, rect, {corner, direction: 'long'}, {triangles: 'both'}).map(l => l.points));
        }
      }
      for (const line of lines) {
        expect(cutLine(line, r)).toEqual(cutPolyline(line, r, null));
      }
    }
  });

  it('cutGuideLines keeps the part of each piece', () => {
    const lines: GuideLine[] = [{part: 'grid', points: [{x: 0, y: 1000}, {x: 1920, y: 1000}]}];
    const cut = cutGuideLines(lines, REGIONS[2]);
    expect(cut.length).toBeGreaterThan(0);
    expect(cut.every(l => l.part === 'grid')).toBe(true);
  });
});

/** The screen points of a line's points in a frame. */
const onScreen = (points: Point[], frame: Rect, scale: number) => points.map(p => ({x: (p.x - frame.left) * scale, y: (p.y - frame.top) * scale}));

/**
 * Checks that the preview's pieces of each panel join the draw's points of each of its lines, from the first to the last,
 * each piece from one of the line's points to a later one.
 */
function expectSameLines(bare: Omit<GuidePanel, 'settings'>[], settings: GuideSettings) {
  const panels: GuidePanel[] = bare.map(p => ({...p, settings}));
  const perPanel = panels.map(p => panelsGuideLines([p]));
  // The preview works the lines out per panel; together they are what the draw puts down.
  expect(perPanel.flat()).toEqual(panelsGuideLines(panels));
  panels.forEach((p, i) => {
    const frame = previewFrame(p.bounds, PAGE);
    const scale = previewScale(frame, {width: 900, height: 560});
    const segments = previewLines(perPanel[i], frame, scale);
    perPanel[i].forEach((line, index) => {
      const own = segments.filter(s => s.line === index);
      const pts = onScreen(line.points, frame, scale);
      expect(own.length).toBeGreaterThan(0);
      expect(own[0].a).toEqual(pts[0]);
      expect(own[own.length - 1].b).toEqual(pts[pts.length - 1]);
      let from = 0;
      for (let k = 0; k < own.length; k++) {
        if (k > 0) {
          expect(own[k].a).toEqual(own[k - 1].b);
        }
        const to = pts.findIndex((q, n) => n > from && q.x === own[k].b.x && q.y === own[k].b.y);
        expect(to).toBeGreaterThan(from);
        from = to;
      }
    });
  });
}

describe('the preview shows the lines the draw puts down', () => {
  const cut = (r: CellGrid): Omit<GuidePanel, 'settings'> => ({bounds: regionBounds(r) as Rect, region: r, spiral: SPIRAL_DEFAULT});
  const panels: Omit<GuidePanel, 'settings'>[] = [cut(REGIONS[0]), cut(REGIONS[1])];
  const whole: Omit<GuidePanel, 'settings'> = {bounds: {left: 0, top: 0, right: PAGE.width, bottom: PAGE.height}, region: null, spiral: SPIRAL_DEFAULT};
  const all: GuideId[] = ['thirds', 'golden', 'spiral', 'squares', 'centre', 'triangles', 'armature', 'grid'];

  it.each(all)('%s, as lines and as points, in two cut panels and on the whole page', guide => {
    for (const show of ['lines', 'points'] as const) {
      const settings: GuideSettings = {guides: [guide], options: {triangles: 'both', grid: {across: 12, down: 12}}, show};
      expectSameLines(panels, settings);
      expectSameLines([whole], settings);
    }
  });

  it('all guides ticked at once', () => {
    expectSameLines(panels, {guides: all, options: {grid: {across: 5, down: 3}, squares: 'start'}, show: 'points'});
  });

  it('every setting of the spiral: corner, direction, squares, shape, and on the cross at each size', () => {
    const spirals: SpiralChoice[] = [];
    for (const corner of ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'] as Corner[]) {
      for (const direction of ['long', 'short'] as const) {
        spirals.push({corner, direction});
        for (const size of [1, 0.75, 0.5]) {
          spirals.push({corner, direction, eye: {x: 600, y: 500}, size});
        }
      }
    }
    for (const spiral of spirals) {
      for (const squares of [true, false]) {
        for (const shape of ['fill', 'true'] as const) {
          expectSameLines([{...panels[0], spiral}], {guides: ['spiral'], options: {spiral: {squares, shape}}, show: 'lines'});
        }
      }
    }
  });

  it('leaves out the points a straight piece passes closely, and points closer than two screen units, so a curve needs far fewer views', () => {
    const lines = panelsGuideLines([{...panels[0], settings: {guides: ['spiral'], options: {spiral: {squares: false, shape: 'fill'}}, show: 'lines'}}]);
    const curve = lines[0];
    const frame = previewFrame(panels[0].bounds, PAGE);
    const scale = previewScale(frame, {width: 900, height: 560});
    const segments = previewLines([curve], frame, scale);
    expect(curve.points.length).toBeGreaterThan(100);
    expect(segments.length).toBeLessThan(curve.points.length / 2);
    // Every piece but the last is at least the gap long, and passes the points it leaves out within the tolerance.
    const pts = curve.points.map(p => ({x: (p.x - frame.left) * scale, y: (p.y - frame.top) * scale}));
    for (const s of segments.slice(0, -1)) {
      expect(Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y)).toBeGreaterThanOrEqual(PREVIEW_MIN_GAP);
    }
    let from = 0;
    for (const s of segments) {
      const to = pts.findIndex((q, n) => n > from && q.x === s.b.x && q.y === s.b.y);
      for (let i = from + 1; i < to; i++) {
        const t = Math.max(0, Math.min(1, ((pts[i].x - s.a.x) * (s.b.x - s.a.x) + (pts[i].y - s.a.y) * (s.b.y - s.a.y)) / ((s.b.x - s.a.x) ** 2 + (s.b.y - s.a.y) ** 2)));
        const off = Math.hypot(pts[i].x - s.a.x - t * (s.b.x - s.a.x), pts[i].y - s.a.y - t * (s.b.y - s.a.y));
        expect(off <= PREVIEW_TOLERANCE || Math.hypot(pts[i].x - s.a.x, pts[i].y - s.a.y) < PREVIEW_MIN_GAP).toBe(true);
      }
      from = to;
    }
  });
});

describe('placing the preview', () => {
  it('the frame is the panel and a margin, inside the page', () => {
    expect(previewFrame({left: 5, top: 100, right: 1915, bottom: 2550}, PAGE)).toEqual({left: 0, top: 84, right: 1920, bottom: 2560});
  });

  it('the scale fits the frame to the width, or to the height when the panel is tall', () => {
    expect(previewScale({left: 0, top: 0, right: 1800, bottom: 600}, {width: 900, height: 560})).toBeCloseTo(0.5);
    expect(previewScale({left: 0, top: 0, right: 600, bottom: 2240}, {width: 900, height: 560})).toBeCloseTo(0.25);
    expect(previewScale({left: 0, top: 0, right: 0, bottom: 100}, {width: 900, height: 560})).toBe(0);
  });

  it('a thin line stays visible: never thinner than two screen units', () => {
    expect(previewThickness(100, 0.4)).toBe(PREVIEW_MIN_THICKNESS);
    expect(previewThickness(2304, 0.5)).toBeCloseTo(12);
  });

  it('a piece becomes a box centred on it, turned by its angle', () => {
    const b = segmentBox({line: 0, a: {x: 0, y: 0}, b: {x: 0, y: 100}}, 2);
    expect(b.width).toBe(102);
    expect(b.height).toBe(2);
    expect(b.left + b.width / 2).toBe(0);
    expect(b.top + b.height / 2).toBe(50);
    expect(b.angle).toBeCloseTo(Math.PI / 2);
  });

  it('only the panel lines that overlap the frame are drawn without a picture', () => {
    const rects = [
      {left: 0, top: 0, right: 10, bottom: 10},
      {left: 500, top: 500, right: 510, bottom: 900},
    ];
    expect(rectsInFrame(rects, {left: 400, top: 400, right: 800, bottom: 800})).toEqual([rects[1]]);
  });
});

describe('the preview at the top of the guide page', () => {
  it("shows this one panel's draw lines, in a frame around the panel, fitted to the box", () => {
    const r = REGIONS[1];
    const bounds = regionBounds(r) as Rect;
    for (const guides of [['thirds'], ['spiral', 'grid'], ['armature', 'triangles', 'golden']] as GuideId[][]) {
      const s = {...defaultPanelSettings(), guides};
      s.show.thirds = 'points';
      const panel = guidePanelOf({bounds, region: r}, s, [], null);
      const fit = {width: 900, height: GUIDE_PREVIEW_HEIGHT};
      const shown = panelPreview(panel, PAGE, fit);
      expect(shown.lines).toEqual(panelsGuideLines([panel]));
      expect(shown.frame).toEqual(previewFrame(bounds, PAGE));
      expect(shown.scale).toBe(previewScale(shown.frame, fit));
      expect((shown.frame.right - shown.frame.left) * shown.scale).toBeLessThanOrEqual(900 + 1e-9);
      expect((shown.frame.bottom - shown.frame.top) * shown.scale).toBeLessThanOrEqual(GUIDE_PREVIEW_HEIGHT + 1e-9);
      expect(shown.segments).toEqual(previewLines(shown.lines, shown.frame, shown.scale));
    }
  });
});

describe('the preview of several selected panels (TASK-0024)', () => {
  it('the plain preview of several panels has no page picture and the first panel\'s shape', () => {
    const r = REGIONS[1];
    const bounds = regionBounds(r) as Rect;
    const panel = guidePanelOf({bounds, region: r}, {...defaultPanelSettings(), guides: ['thirds', 'centre']}, [], null);
    const fit = {width: 900, height: GUIDE_PREVIEW_HEIGHT};
    const rects = regionRectangles(r);
    const plain = plainPanelPreview(panel, rects, PAGE, fit);
    // The same frame, scale and lines as the preview of that one panel, and the panel's own rectangles as its shape.
    const one = panelPreview(panel, PAGE, fit);
    expect({frame: plain.frame, scale: plain.scale, lines: plain.lines, segments: plain.segments}).toEqual(one);
    expect(plain.shape).toEqual(rectsInFrame(rects, plain.frame));
    expect(plain.shape.length).toBeGreaterThan(1);
    // Drawn with a picture of the page at hand, the plain panel still shows none: only the shape and the lines.
    let tree: TestRenderer.ReactTestRenderer | undefined;
    act(() => {
      tree = TestRenderer.create(
        React.createElement(Preview, {
          page: PAGE,
          pictureUri: 'file:///page.png',
          colour: '#000000',
          panels: [{frame: plain.frame, scale: plain.scale, segments: plain.segments, thickness: 2, outlines: [], shape: plain.shape}],
        }),
      );
    });
    const root = tree!.root;
    expect(root.findAllByType(Image)).toHaveLength(0);
    const shapes = root.findAll(n => n.type === View && n.props.testID === 'preview-shape');
    expect(shapes).toHaveLength(plain.shape.length);
    expect(root.findAll(n => n.type === View && n.props.testID === 'preview-line')).toHaveLength(plain.segments.length);
    act(() => tree!.unmount());
  });
});
