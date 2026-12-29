/**
 * What is read for the oval screen (TASK-0165), against the stand-in SDK: the lasso's marks and the points of its pen
 * strokes, and the plugin's guides on the page. What the Supernote itself gives is checked on the tablet (TST-0024).
 */
// The stand-in comes first: a copy of the repo under .claude/worktrees holds its own, and the first one loaded is used.
import {BACKGROUND, MAIN, lineElement, sdk, type NoteElement} from '../../test-support/sdk';
import {readCurrentPage, readOvalSources} from '../../src/supernote';
import {writeTag} from '../../src/tag';

beforeEach(() => sdk.reset());

const points = [{x: 100, y: 100}, {x: 300, y: 140}, {x: 200, y: 260}];
const stroke = (userData?: string, penColor = 0, pts = points): NoteElement =>
  ({layerNum: 0, type: 0, thickness: 300, userData, uuid: 'u' + Math.random(), stroke: {penColor, points: pts}}) as unknown as NoteElement;
const tag = (part: string, id = 'abcdef') => writeTag({drawingId: id, part});
const tagged = (el: NoteElement, userData: string) => ({...el, userData}) as NoteElement;
const guideStroke = (part: string, pts = [{x: 0, y: 0}, {x: 500, y: 500}]) => stroke(tag(part), 0, pts);
const lasso = (shapes: unknown[], elements: unknown[] | null) => {
  sdk.setLasso(shapes);
  sdk.setLassoElements(elements);
};
const names = () => sdk.calls.map(c => c.name);
const read = async () => readOvalSources(await readCurrentPage());
const straight = {type: 'straightLine', points: [points[0], points[1]], penColor: 0, penWidth: 300};
const circle = {type: 'GEO_circle', ellipseCenterPoint: {x: 500, y: 500}, ellipseMajorAxisRadius: 40, ellipseMinorAxisRadius: 40, ellipseAngle: 0, penColor: 0, penWidth: 300};

describe('one read of the lasso', () => {
  it('gives the points of the pen strokes, read before the elements are released', async () => {
    sdk.setNote({layers: [MAIN, BACKGROUND]});
    lasso([], [stroke(), stroke(undefined, 157, [points[2], points[0]])]);
    const found = await read();
    expect(found.strokes).toEqual([points, [points[2], points[0]]]);
    expect(names().filter(n => n === 'getLassoElements')).toHaveLength(1);
    expect(names().lastIndexOf('getRange')).toBeLessThan(names().indexOf('recycleElement'));
  });

  it.each([
    ['a guide stroke of this plugin', stroke(tag('guide'))],
    ['a composition guide', stroke('cg1|abcdef|spiral')],
    ['a white stroke', stroke(undefined, 254)],
  ])('leaves out %s', async (_name, other) => {
    sdk.setNote({layers: [MAIN, BACKGROUND]});
    lasso([], [other, stroke()]);
    expect((await read()).strokes).toEqual([points]);
  });

  it('leaves out guide lines of the plugin that are straight lines, as in a PDF', async () => {
    sdk.setNote({layers: [MAIN, BACKGROUND]});
    const guide = tagged(lineElement(0, [points[0], points[1]]), tag('guide'));
    lasso([{...straight, penWidth: 100}], [guide, stroke()]);
    const found = await read();
    expect(found.shapes).toEqual([]);
    expect(found.strokes).toEqual([points]);
    expect(found.guides).not.toBeNull();
  });
});

describe('the read of the page', () => {
  const page = () => {
    sdk.setNote({layers: [MAIN, BACKGROUND]});
    sdk.note.elements.push(
      guideStroke('guide'),
      tagged(lineElement(0, [{x: 0, y: 9}, {x: 900, y: 9}]), tag('horizon')),
      guideStroke('oval'),
      stroke(),
      stroke('fg1|abcdef|ball'),
    );
  };

  it('gives the guide lines of both kinds with their place in the list, and saves only after the lasso is read', async () => {
    page();
    lasso([], [stroke()]);
    const found = await read();
    expect(found.guides).toEqual([
      {drawingId: 'abcdef', part: 'guide', points: [{x: 0, y: 0}, {x: 500, y: 500}], order: 0},
      {drawingId: 'abcdef', part: 'horizon', points: [{x: 0, y: 9}, {x: 900, y: 9}], order: 1},
    ]);
    expect(names().indexOf('saveCurrentNote')).toBeGreaterThan(names().indexOf('getLassoElements'));
    expect(names().indexOf('getElements')).toBeGreaterThan(names().indexOf('saveCurrentNote'));
    // The page's elements are freed too: its two guide strokes and three others carry an id.
    expect(sdk.callsTo('recycleElement').length).toBeGreaterThanOrEqual(5);
  });

  it('is made for pen strokes with a straight line caught beside them', async () => {
    page();
    lasso([straight], [stroke()]);
    const found = await read();
    expect(found.strokes).toEqual([points]);
    expect(found.guides).toHaveLength(2);
  });

  it('is made for a stored circle alone', async () => {
    page();
    lasso([circle], []);
    const found = await read();
    expect(found.shapes).toEqual([circle]);
    expect(found.guides).toHaveLength(2);
  });

  it.each([
    ['a drawn shape in the lasso', [{type: 'GEO_polygon', points: [points[0], points[1], {x: 300, y: 300}, points[2]], penColor: 0, penWidth: 300}], [stroke()]],
    ['straight lines alone', [straight], []],
    ['an empty lasso', [], []],
  ])('is not made with %s, and the note is not saved', async (_name, shapes, elements) => {
    page();
    lasso(shapes, elements);
    expect((await read()).guides).toBeNull();
    expect(names()).not.toContain('getElements');
    expect(names()).not.toContain('saveCurrentNote');
  });

  it('is an error when the page cannot be read', async () => {
    page();
    lasso([], [stroke()]);
    sdk.fail('PluginFileAPI', 'getElements', 1, 'no');
    await expect(read()).rejects.toThrow('getElements failed');
  });
});
