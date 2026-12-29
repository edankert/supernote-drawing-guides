/**
 * Which of two crossing strokes is on top (TASK-0162): the one later in the list that getElements returns, whatever its
 * `numInPage` says. After a lasso move the two can disagree. Both halves read a page through the SDK stand-in.
 * @format
 */
import {findPanel, wallsAndCrosses} from '../src/panels';
import {readPageElements} from '../src/composition/supernote';
import {prepareTemplateRegion} from '../src/supernote';
import {BACKGROUND, MAIN, lineElement, sdk, type NoteElement, type Pt} from '../test-support/sdk';

const PAGE = {filePath: '/a.note', page: 0, size: {width: 1920, height: 2560}};
const at = (x: number, y: number): Pt => ({x, y});
const pen = (penColor: number, penWidth: number) => ({penColor, penWidth, penType: 10});
const dark = (a: Pt, b: Pt, numInPage: number): NoteElement => ({...lineElement(MAIN.layerId, [a, b], pen(0, 800)), numInPage});
/** A wide white freehand stroke down the divider, stopping short of the box so it opens no hole in it. */
const white = (numInPage: number): NoteElement => ({
  layerNum: MAIN.layerId,
  numInPage,
  type: 0,
  thickness: 4000,
  geometry: null,
  stroke: {penColor: 254, points: Array.from({length: 101}, (_, i) => at(960, 400 + i * 14))},
});
const box = [
  dark(at(200, 300), at(1700, 300), 1),
  dark(at(1700, 300), at(1700, 1900), 2),
  dark(at(1700, 1900), at(200, 1900), 3),
  dark(at(200, 1900), at(200, 300), 4),
];
const divider = (numInPage: number) => dark(at(960, 300), at(960, 1900), numInPage);
const CENTRE = at(500, 1000);

/** The right edge of the panel around CENTRE, in each half. */
const HALVES: [string, () => Promise<number>][] = [
  [
    'perspective',
    async () => {
      const found = await prepareTemplateRegion(PAGE, CENTRE, [], {template: false, layers: [{layerId: MAIN.layerId, name: MAIN.name}]});
      return found.target!.bounds.right;
    },
  ],
  [
    'composition',
    async () => {
      const elements = await readPageElements(PAGE);
      const ids = new Set([MAIN.layerId]);
      const {walls} = wallsAndCrosses(null, PAGE.size, elements, ids, null, new Map(), ids);
      const found = findPanel(walls, CENTRE);
      if (found.kind === 'none') {
        throw new Error('no panel: ' + found.reason);
      }
      return found.bounds.right;
    },
  ],
];

beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  sdk.reset();
});
afterEach(() => jest.restoreAllMocks());

describe.each(HALVES)('the painting order of the %s half is the order of the list', (_, rightEdge) => {
  it('keeps a dark line that stands later in the list than the white over it, though its numInPage is lower', async () => {
    sdk.setNote({layers: [MAIN, BACKGROUND], elements: [...box, white(9), divider(5)]});
    expect(await rightEdge()).toBeLessThan(1000);
  });

  it('removes a dark line that stands earlier in the list than the white over it, though its numInPage is higher', async () => {
    sdk.setNote({layers: [MAIN, BACKGROUND], elements: [...box, divider(9), white(5)]});
    expect(await rightEdge()).toBeGreaterThan(1600);
  });
});
