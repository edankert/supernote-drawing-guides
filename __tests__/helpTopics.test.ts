/**
 * The words and pictures of the two help pages (FEAT-0022, TASK-0135).
 * @format
 */
import {readFileSync} from 'fs';
import {join} from 'path';
import {CLEAR_BUTTON_LABEL, DRAW_BUTTON_LABEL, FIT_CHOICES, GUIDE_CHOICES, GUIDE_ROW_NAMES, GUIDES_BUTTON_LABEL, PANEL_LAYERS_ROW, selectionText} from '../src/composition/plan';
import {PERSPECTIVE_BUTTON_NAME} from '../src/buttons';
import type {HelpTopic} from '../src/HelpPage';
import {COMPOSITION_HELP, OVAL_HELP, PERSPECTIVE_HELP, type MarkedLine} from '../src/helpTopics';
import {drawnShapes, readMarks, type MarkShape, type MarksResult} from '../src/marks';
import {wallKind} from '../src/panels';
import {GUIDES_LAYER_NAME, guidesScreenState, LINES_CHOICES, OLD_GUIDES_CHOICES, PEN_SIZES, TWO_POINTS_CHOICES} from '../src/plan';

/** A picture's marks as the lasso would give them, on a page where the picture is five times as large. */
const PAGE_SCALE = 5;
function read(topic: HelpTopic, figure: number): Extract<MarksResult, {kind: 'ok'}> {
  const shapes: MarkShape[] = (topic.figures![figure].picture.lines as MarkedLine[])
    .filter(l => l.mark)
    .map(l => ({type: 'straightLine', penWidth: 400, penColor: 0, points: [l.a, l.b].map(q => ({x: q.x * PAGE_SCALE, y: q.y * PAGE_SCALE}))}));
  const result = readMarks(shapes);
  if (result.kind !== 'ok') {
    throw new Error(result.message);
  }
  return result;
}
const named = (topics: HelpTopic[], name: string) => topics.find(t => t.name === name)!;

describe('the marks in the pictures are read as the text says', () => {
  const marks = named(PERSPECTIVE_HELP, 'Marks you can use');

  it('one cross is one vanishing point, at the cross, with a level horizon', () => {
    for (const r of [read(marks, 0), read(named(PERSPECTIVE_HELP, 'Draw guides from a cross'), 0)]) {
      expect([r.points.length, r.panels, r.tilt, r.leftOut]).toEqual([1, [], undefined, 0]);
    }
    expect(read(marks, 0).points[0]).toEqual({x: 110 * PAGE_SCALE, y: 80 * PAGE_SCALE});
  });

  it('two crosses are two vanishing points', () => {
    expect([read(marks, 1).points.length, read(marks, 1).leftOut]).toEqual([2, 0]);
  });

  it('three crosses are three vanishing points, one at each cross (TASK-0145)', () => {
    const r = read(marks, 2);
    expect([r.points.length, r.panels.length, r.leftOut]).toEqual([3, 0, 0]);
    const found = r.points.map(q => [Math.round(q.x / PAGE_SCALE), Math.round(q.y / PAGE_SCALE)]).sort((a, b) => a[0] - b[0]);
    expect(found).toEqual([[40, 45], [110, 135], [180, 45]]);
    expect(marks.figures![2].text).toBe('Three crosses: three vanishing points. A box seen from above or below can give three too.');
  });

  it('the box gives the two points its sides run to, and no frame', () => {
    const r = read(marks, 3);
    expect([r.points.length, r.panels.length, r.leftOut]).toEqual([2, 0, 0]);
    expect(r.points.map(q => Math.round(q.y / PAGE_SCALE))).toEqual([30, 30]);
  });

  it('the frame is a frame around one point, and its guides stay inside it', () => {
    const r = read(marks, 4);
    expect([r.points.length, r.panels.length]).toEqual([1, 1]);
    const [frame] = r.panels;
    const guides = marks.figures![4].picture.lines.filter(l => l.tone === 'guide');
    expect(guides.length).toBeGreaterThan(8);
    for (const q of guides.flatMap(l => [l.a, l.b])) {
      expect(q.x * PAGE_SCALE).toBeGreaterThanOrEqual(frame.left - 0.01);
      expect(q.x * PAGE_SCALE).toBeLessThanOrEqual(frame.right + 0.01);
      expect(q.y * PAGE_SCALE).toBeGreaterThanOrEqual(frame.top - 0.01);
      expect(q.y * PAGE_SCALE).toBeLessThanOrEqual(frame.bottom + 0.01);
    }
  });
});

describe('fish-eye and 4-point guides (TASK-0145)', () => {
  const topic = named(PERSPECTIVE_HELP, 'Fish-eye and 4-point guides');
  const panel = {left: 2, top: 2, right: 298, bottom: 198};
  const guides = (figure: number) => topic.figures![figure].picture.lines.filter(l => l.tone === 'guide');
  /** How many guide pieces start or end at this point of a picture. */
  const meeting = (figure: number, x: number, y: number) => guides(figure).flatMap(l => [l.a, l.b]).filter(q => Math.hypot(q.x - x, q.y - y) <= 1).length;
  const points = (figure: number) => read(topic, figure).points.map(q => ({x: q.x / PAGE_SCALE, y: q.y / PAGE_SCALE}));

  it('comes right after "Marks you can use"', () => {
    const names = PERSPECTIVE_HELP.map(t => t.name);
    expect(names.indexOf(topic.name)).toBe(names.indexOf('Marks you can use') + 1);
  });

  it('one cross is read as one point, the screen draws curves for it, and the picture shows lines from the cross and bent ones', () => {
    expect(points(0)).toEqual([{x: 150, y: 100}]);
    expect(guidesScreenState(points(0), panel, 'curved')).toMatchObject({canDraw: true, showTwoPoints: false});
    expect(meeting(0, 150, 100)).toBeGreaterThan(8);
    // A bent line: a slanted piece that does not point at the cross, which no straight guide of one point has.
    const offCross = (l: MarkedLine) => Math.abs((l.b.x - l.a.x) * (100 - l.a.y) - (l.b.y - l.a.y) * (150 - l.a.x)) / Math.hypot(l.b.x - l.a.x, l.b.y - l.a.y);
    expect(guides(0).filter(l => Math.abs(l.a.x - l.b.x) > 2 && Math.abs(l.a.y - l.b.y) > 2 && offCross(l) > 20).length).toBeGreaterThan(8);
  });

  it('two crosses at one height get the row "Type", and the picture of "4-point" shows curves through them and through two more points', () => {
    expect(points(1)).toEqual([{x: 54, y: 100}, {x: 246, y: 100}]);
    expect(guidesScreenState(points(1), panel, 'curved', 'ends')).toMatchObject({canDraw: true, showTwoPoints: true});
    // The two crosses, and the points above and below the middle, half their distance away.
    for (const [x, y] of [[54, 100], [246, 100], [150, 4], [150, 196]]) {
      expect(meeting(1, x, y)).toBeGreaterThanOrEqual(4);
    }
  });
});

describe('the two ways to an oval (TASK-0167)', () => {
  const square = named(PERSPECTIVE_HELP, 'An oval in a drawn square');
  const rough = named(PERSPECTIVE_HELP, 'An oval from a rough one');
  const said = (topic: HelpTopic) => topic.steps!.join(' ');

  it('the drawn square is read as one square with one vanishing point, and the picture has its oval', () => {
    const r = read(square, 0);
    expect([r.points.length, r.panels, r.leftOut]).toEqual([1, [], 0]);
    const lines = (square.figures![0].picture.lines as MarkedLine[]).filter(l => l.mark).map(l => ({type: 'straightLine', penWidth: 400, penColor: 0, points: [l.a, l.b].map(q => ({x: q.x * PAGE_SCALE, y: q.y * PAGE_SCALE}))}));
    expect(drawnShapes(lines)).toHaveLength(1);
    expect(square.figures![0].picture.lines.filter(l => l.tone === 'guide').length).toBeGreaterThan(12);
  });

  it('says that the four lines stand for a square, and what a longer tile gives', () => {
    expect(said(square)).toContain('The four lines must stand for a square. A longer tile gives a stretched circle.');
  });

  it('says that a rough oval needs guides on the page, and that the lasso takes the whole stroke only', () => {
    expect(said(rough)).toContain('Draw the guides first.');
    expect(said(rough)).toContain('freehand pen stroke');
    expect(said(rough)).toContain('all of it inside the lasso');
  });

  it('starts both from the lasso button "Oval", and says nothing of "Replace" or a tile of "Floor grid"', () => {
    for (const topic of [square, rough]) {
      expect(said(topic)).toMatch(/tap "Oval" in the lasso menu/i);
      expect(said(topic)).not.toContain('Replace');
      expect(said(topic)).not.toContain('Perspective"');
      expect(said(topic)).not.toContain('Floor grid');
      expect(topic.steps!.length).toBeLessThanOrEqual(5);
      expect(topic.steps!.every(s => s.split(/\s+/).length <= 20)).toBe(true);
    }
  });

  it('says when a level rectangle gets no oval, and how an oval is taken away', () => {
    expect(said(square)).toContain('a level rectangle is the panel border and gets no oval');
    expect(said(rough)).toContain('undo right after the draw');
  });

  it('the oval screen shows these two first, and every other topic after them', () => {
    expect(OVAL_HELP.slice(0, 2)).toEqual([rough, square]);
    expect(OVAL_HELP.slice(2)).toEqual(PERSPECTIVE_HELP.filter(t => t !== rough && t !== square));
  });
});

describe('the pen sizes the help names', () => {
  const line = (units: number) => ({layerNum: 1, thickness: units, geometry: {penColor: 0, points: [{x: 0, y: 0}, {x: 500, y: 0}]}});
  const kind = (label: string) => wallKind(line(PEN_SIZES.find(s => s.label === label)!.units), new Set([1]), null);

  it('0.1 and 0.2 are never a border, and 0.3 is one', () => {
    expect(['0.1', '0.2', '0.3'].map(kind)).toEqual(['skip', 'skip', 'line']);
    const steps = [...PERSPECTIVE_HELP, ...COMPOSITION_HELP].flatMap(t => t.steps ?? []);
    expect(steps.filter(s => s.includes('pen size 0.1 or 0.2'))).toHaveLength(2);
  });
});

describe('every mark is made from straight lines (TASK-0184)', () => {
  it('"Marks you can use" says it under its figures', () => {
    expect(named(PERSPECTIVE_HELP, 'Marks you can use').steps).toEqual(['Draw every mark with straight lines.']);
  });

  it('every step that says to draw a cross or a square names straight lines', () => {
    const drawing = [...PERSPECTIVE_HELP, ...COMPOSITION_HELP].flatMap(t => t.steps ?? []).filter(step => /^Draw a (small cross|square)/.test(step));
    expect(drawing).toHaveLength(3);
    expect(drawing.filter(step => !step.includes('straight lines'))).toEqual([]);
  });

  it('the description of the plugin says it', () => {
    const config = JSON.parse(readFileSync(join(__dirname, '..', 'PluginConfig.json'), 'utf8'));
    expect(config.desc).toContain('draw crosses or a box with straight lines');
  });

  it('the README says that the marks must be straight lines', () => {
    const readme = readFileSync(join(__dirname, '..', 'README.md'), 'utf8');
    expect(readme.split('#### Marks the plugin understands')[1].split('####')[0]).toContain('must be straight lines');
  });
});

describe('removing guides in a note (TASK-0139)', () => {
  it('says to undo right after the draw until the guides are gone, and then to look which layer is open', () => {
    expect(named(PERSPECTIVE_HELP, 'Change or remove guides').steps!.slice(1, 4)).toEqual([
      "To remove them in a note, tap the Supernote's undo right after the draw.",
      'Tap until the guides are gone. The first tap may change nothing.',
      `Then look in the Layers panel which layer is open: it can be "${GUIDES_LAYER_NAME}".`,
    ]);
  });
});

describe('what a real-time recognition note does not have (TASK-0145)', () => {
  // The rows "Old guides", "Panel edges" and "Layer" are missing there, so what rests on them is said of a standard note.
  it('says "standard note" for the panel search, for "Replace" and for hiding the guides', () => {
    expect(named(PERSPECTIVE_HELP, 'Keep the guides inside a panel').steps![0]).toBe('In a standard note, the plugin looks for the panel around your marks.');
    const change = named(PERSPECTIVE_HELP, 'Change or remove guides').steps!;
    expect(change[0]).toBe('To change them, select the same marks and draw again. In a standard note, "Replace" removes the old guides.');
    expect(change[4]).toBe(`If undo does not remove them, hide the layer "${GUIDES_LAYER_NAME}" in the Layers panel of a standard note.`);
  });
});

describe('the words of the help', () => {
  const topics = [...PERSPECTIVE_HELP, ...COMPOSITION_HELP];
  const steps = topics.flatMap(t => t.steps ?? []);
  const sentences = [...steps, ...topics.flatMap(t => [t.name, ...(t.figures ?? []).flatMap(f => (f.text ? [f.text] : []))])];

  it('every step has at most 20 words, and a topic at most five steps', () => {
    expect(steps.filter(s => s.split(/\s+/).length > 20)).toEqual([]);
    expect(Math.max(...topics.map(t => (t.steps ?? []).length))).toBeLessThanOrEqual(5);
  });

  it('every word in quotes is a word of the screens', () => {
    const source = (path: string) => readFileSync(join(__dirname, '..', path), 'utf8');
    // The words the code holds as constants, and those it writes out, each found where it is written.
    const constants = [
      DRAW_BUTTON_LABEL,
      GUIDES_BUTTON_LABEL,
      CLEAR_BUTTON_LABEL,
      PANEL_LAYERS_ROW,
      GUIDE_ROW_NAMES.fit,
      FIT_CHOICES.find(c => c.value === 'onCross')!.label,
      GUIDE_CHOICES.find(g => g.value === 'spiral')!.label,
      OLD_GUIDES_CHOICES[0].label,
      GUIDES_LAYER_NAME,
      LINES_CHOICES[0].label,
      LINES_CHOICES[1].label,
      TWO_POINTS_CHOICES[1].label,
      selectionText(1, true),
      PERSPECTIVE_BUTTON_NAME,
    ];
    const written: [string, string][] = [
      ['Draw Fan', 'src/PerspectiveScreen.tsx'],
      ['Floor grid', 'src/PerspectiveScreen.tsx'],
      ['Vertical lines', 'src/PerspectiveScreen.tsx'],
      ['Spokes', 'src/PerspectiveScreen.tsx'],
      ['Bend', 'src/PerspectiveScreen.tsx'],
      ['Panel edges', 'src/PerspectiveScreen.tsx'],
      ['Lines', 'src/PerspectiveScreen.tsx'],
      ['Type', 'src/PerspectiveScreen.tsx'],
      ['Old guides', 'src/PerspectiveScreen.tsx'],
      ['Lies on', 'src/OvalScreen.tsx'],
      ['Oval Guides', 'src/OvalScreen.tsx'],
      ['Oval', 'src/buttons.ts'],
    ];
    for (const [word, path] of written) {
      // A word of the screens is written as a string in the code, or as the text of an attribute such as name="Lies on".
      expect(source(path)).toMatch(new RegExp(`['"]${word}['"]`));
    }
    // "⋯" is the Supernote's own mark for the rest of the lasso menu.
    const known = [...constants, ...written.map(w => w[0]), '⋯'];
    const quoted = sentences.flatMap(s => [...s.matchAll(/"([^"]+)"/g)].map(m => m[1]));
    expect(quoted.length).toBeGreaterThan(10);
    expect(quoted.filter(q => !known.includes(q))).toEqual([]);
  });

  it('says nothing of a shape tool', () => {
    expect(sentences.filter(s => /shape tool/i.test(s))).toEqual([]);
  });

  it('the pictures are worked out once and stay a modest number of views on a page', () => {
    const views = (page: HelpTopic[]) =>
      page.flatMap(t => t.figures ?? []).reduce((n, f) => n + f.picture.lines.length + (f.picture.lines.filter(l => l.tone === 'lasso').length) * 6, 0);
    expect(views(PERSPECTIVE_HELP)).toBeLessThan(400);
    expect(views(COMPOSITION_HELP)).toBeLessThan(400);
    for (const f of topics.flatMap(t => t.figures ?? [])) {
      for (const q of f.picture.lines.flatMap(l => [l.a, l.b])) {
        expect([q.x >= -1 && q.x <= f.picture.width + 1, q.y >= -1 && q.y <= f.picture.height + 1]).toEqual([true, true]);
      }
    }
  });
});
