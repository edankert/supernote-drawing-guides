/**
 * The tablet held the other way than the page is (TASK-0180). The stand-in then places a sticker at short side / long side
 * of the page, lines, pen width and box alike, as the Manta did with a landscape note and the tablet upright. Every test
 * reads where the lines lie on the note afterwards, how long they are and how wide.
 */
import {MAIN, BACKGROUND, installFileFetch, sdk, type NoteElement, type NoteSetup, type Pt} from '../../test-support/sdk';
import {boxFor} from '../../src/plan';
import {drawSegments, setProgressListener} from '../../src/supernote';
import {drawGuideLines} from '../../src/composition/supernote';
import {armatureLines, goldenLines, spiralLines, thirdsLines, type GuideLine} from '../../src/composition/guides';
import {BUTTON_OVAL} from '../../src/buttons';
import {putMarksInNote} from '../../test-support/draw';
import {line, xMark} from '../../test-support/shapes';
import type {MarkShape} from '../../src/marks';
import {forgetModules, mountScreen, unmountAll, type Screen} from '../../test-support/screen';

type Size = {width: number; height: number};
type Held = 'upright' | 'sideways';
type Element = NoteElement & {userData?: string; thickness?: number; stroke?: {points: Pt[]}; geometry?: {points: Pt[]; penWidth?: number} | null};
/** A guide on the note: its points and its pen width. */
type Drawn = {points: Pt[]; pen: number};

let restoreFetch: () => void;
let logged: string[] = [];
beforeAll(() => {
  restoreFetch = installFileFetch();
});
afterAll(() => restoreFetch());
beforeEach(() => {
  sdk.reset();
  forgetModules();
  logged = [];
  jest.spyOn(console, 'log').mockImplementation((...a: unknown[]) => void logged.push(a.join(' ')));
});
afterEach(() => {
  unmountAll();
  setProgressListener(null);
  jest.restoreAllMocks();
});

const PAGES: Size[] = [
  {width: 2560, height: 1920},
  {width: 1872, height: 1404},
  {width: 1920, height: 2560},
  {width: 1404, height: 1872},
];
const HELD: Held[] = ['upright', 'sideways'];
const CASES = PAGES.flatMap(size => HELD.map(held => ({size, held, page: size.width + ' x ' + size.height})));

const plain = (v: unknown): Element[] => JSON.parse(JSON.stringify(v)) as Element[];
const drawn = (): Drawn[] =>
  plain(sdk.note.elements)
    .filter(e => typeof e.userData === 'string' && /^(pg1|cg)/.test(e.userData))
    .map(e => ({points: e.stroke?.points ?? e.geometry!.points, pen: (e.stroke ? e.thickness : e.geometry!.penWidth)!}));

function note(shapes: MarkShape[], setup: NoteSetup): void {
  sdk.setNote({layers: [{...MAIN, isCurrentLayer: true}, BACKGROUND], ...setup});
  putMarksInNote(shapes);
  sdk.setLasso(shapes);
}

const far = (a: Pt[], b: Pt[]) => Math.max(...a.map(p => Math.min(...b.map(q => Math.hypot(p.x - q.x, p.y - q.y)))));
const length = (points: Pt[]) => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0);

/** Every line within 2 pixels of its place, at its full length and pen width. */
function expectInPlace(expected: Drawn[], got: Drawn[]): void {
  expect(got).toHaveLength(expected.length);
  got.forEach((g, i) => {
    const e = expected[i];
    expect(far(g.points, e.points)).toBeLessThanOrEqual(2);
    expect(far(e.points, g.points)).toBeLessThanOrEqual(2);
    // Points are cut to whole pixels in a stroke, so a long curve may gain or lose a little.
    expect(Math.abs(length(g.points) - length(e.points))).toBeLessThanOrEqual(Math.max(4, length(e.points) * 0.005));
    expect(Math.abs(g.pen - e.pen) / e.pen).toBeLessThanOrEqual(0.02);
  });
}

/** Draws with a refused sticker, which writes the guides into the note's file by their page points: the truth. */
async function byTheFile(shapes: MarkShape[], setup: NoteSetup, run: () => Promise<Drawn[]>): Promise<Drawn[]> {
  note(shapes, setup);
  sdk.fail('PluginCommAPI', 'convertElement2Sticker', 1, 'refused');
  const expected = await run();
  expect(sdk.callsTo('insertElements')).toHaveLength(1);
  sdk.reset();
  note(shapes, setup);
  return expected;
}

async function drawScreen(press: (s: Screen) => Promise<void>, label = 'Draw'): Promise<Drawn[]> {
  unmountAll();
  forgetModules();
  const screen = await mountScreen();
  await press(screen);
  await screen.press(label);
  await screen.waitForDrawEnd();
  return drawn();
}

const marksFor = (size: Size) => [...xMark(size.width * 0.25, size.height * 0.45), ...xMark(size.width * 0.8, size.height * 0.45)];

const composition = (lines: GuideLine[], size: Size, penWidth = 100) =>
  drawGuideLines(lines, {filePath: sdk.note.filePath, page: 0, size}, {style: {penColor: 201, penWidth}, layer: {kind: 'existing', layerId: 0}, oldGuides: 'keep', targets: []});

const perspective = (lines: {x: number; y: number}[][], size: Size, penWidth = 100) =>
  drawSegments(lines, {filePath: sdk.note.filePath, page: 0, size}, null, {penColor: 201, penWidth}, undefined, {parts: lines.map(() => 'guide')});

const resized = () => sdk.callsTo('resizeLassoRect').map(c => c.args[0]);

describe.each(CASES)('a page of $page with the tablet held $held', ({size, held}) => {
  const {width: w, height: h} = size;

  /** Holds the tablet, draws, and says the sticker was the way it was drawn. */
  async function sticker(run: () => Promise<unknown>): Promise<Drawn[]> {
    sdk.holdTablet(held);
    await run();
    expect(sdk.callsTo('insertSticker')).toHaveLength(1);
    expect(sdk.callsTo('insertElements')).toHaveLength(0);
    return drawn();
  }

  it.each([
    ['perspective by lasso', (s: Screen) => s.pressLasso(), 'Draw'],
    ['the fan', (s: Screen) => s.pressFan(), 'Draw Fan'],
    ['ovals', (s: Screen) => s.pressToolbar(BUTTON_OVAL), 'Draw'],
  ])('%s land in place at full size', async (name, press, label) => {
    const corners = [[0.5, 0.95], [0.95, 0.95], [0.85, 0.7], [0.6, 0.7]].map(([x, y]) => [Math.round(x * w), Math.round(y * h)]);
    const marks = name === 'the fan' ? [] : name === 'ovals' ? corners.map(([x, y], i) => line(x, y, corners[(i + 1) % 4][0], corners[(i + 1) % 4][1])) : marksFor(size);
    const expected = await byTheFile(marks, {size}, () => drawScreen(press, label));
    expectInPlace(expected, await sticker(() => drawScreen(press, label)));
  });

  it.each(['thirds', 'golden', 'armature', 'spiral'] as const)('the composition guide %s lands in place at full size', async name => {
    const rect = {left: 0, top: 0, right: w, bottom: h};
    const lines = {thirds: thirdsLines, golden: goldenLines, armature: armatureLines, spiral: spiralLines}[name](rect);
    const expected = await byTheFile([], {size}, async () => (await composition(lines, size), drawn()));
    expectInPlace(expected, await sticker(() => composition(lines, size)));
  });

  const frame = (left: number, top: number, wide: number, high: number) => thirdsLines({left, top, right: left + wide, bottom: top + high});
  const at = (x: number, y: number) => ({x: Math.round(x), y: Math.round(y)});

  it.each([
    ['a small frame', () => frame(Math.round(w * 0.3), Math.round(h * 0.4), 120, 90)],
    ['a very small frame', () => frame(Math.round(w * 0.3), Math.round(h * 0.4), 40, 30)],
    ['a frame in the right part of the page', () => frame(w - 420, 200, 400, 300)],
  ])('%s lands in place at full size', async (_name, lines) => {
    const made = lines();
    const expected = await byTheFile([], {size}, async () => (await composition(made, size), drawn()));
    expectInPlace(expected, await sticker(() => composition(made, size)));
  });

  it.each([
    ['one level line', [at(w * 0.2, h * 0.5), at(w * 0.7, h * 0.5)], 100],
    ['one upright line', [at(w * 0.6, h * 0.2), at(w * 0.6, h * 0.6)], 100],
    ['one short level line', [at(w * 0.2, h * 0.5), at(w * 0.2 + 60, h * 0.5)], 100],
    ['a level line from edge to edge', [at(0, h * 0.3), at(w - 1, h * 0.3)], 100],
    ['one line with a thick pen', [at(w * 0.2, h * 0.2), at(w * 0.5, h * 0.4)], 1000],
  ])('%s lands in place at full size', async (_name, segment, pen) => {
    const expected = await byTheFile([], {size}, async () => (await perspective([segment], size, pen), drawn()));
    expectInPlace(expected, await sticker(() => perspective([segment], size, pen)));
  });
});

/** As the Manta had it with build 2.0.4: lines over the whole page, and the box that was read back. */
it.each([
  ['a landscape note with the tablet upright', {width: 2560, height: 1920}, {left: 0, top: 0, right: 1447, bottom: 1449}, [-6, -6, 1924, 1926]],
  ['an upright note with the tablet sideways', {width: 1920, height: 2560}, {left: 236, top: 317, right: 1684, bottom: 2244}, [-5, -5, 1925, 2565]],
])('asks for the full box on %s, as measured', (_name, size, read, wanted) => {
  const box = boxFor({left: 0, top: 0, right: size.width, bottom: size.height}, read, size);
  [box.left, box.top, box.right, box.bottom].forEach((v, i) => expect(Math.abs(v - wanted[i])).toBeLessThanOrEqual(2));
  process.stdout.write('BOX ' + JSON.stringify(box) + '\n');
});

describe.each(PAGES)('a page of $width x $height with the tablet held as the page is', size => {
  const own: Held = size.width > size.height ? 'sideways' : 'upright';

  it('moves the box and never changes its size, as build 2.0.4 did', async () => {
    note([], {size});
    sdk.holdTablet(own);
    await composition(thirdsLines({left: 0, top: 0, right: size.width, bottom: size.height}), size);
    // Lines over the whole page: on an upright page the box is already in place, so nothing is asked. On a landscape page it
    // was cut at the short side (TASK-0175), so it is moved, at the size it came with: the stand-in's 16 round the lines.
    const moved = {left: -8, top: -8, right: size.height + 8, bottom: size.height + 8};
    expect(resized()).toEqual(size.width > size.height ? [moved] : []);
  });
});

describe('the question for the size of the sticker (TASK-0180)', () => {
  const size = {width: 2560, height: 1920};
  const lines = () => [[{x: 300, y: 300}, {x: 900, y: 700}]];

  it.each([
    ['perspective', () => perspective(lines(), size)],
    ['composition', () => composition(thirdsLines({left: 0, top: 0, right: 900, bottom: 600}), size)],
  ])('%s asks before the insert, and logs the answer and the box', async (_name, run) => {
    note([], {size});
    sdk.holdTablet('upright');
    await run();
    const names = sdk.calls.map(c => c.name);
    expect(names.indexOf('getStickerSize')).toBeGreaterThanOrEqual(0);
    expect(names.indexOf('getStickerSize')).toBeLessThan(names.indexOf('insertSticker'));
    expect(logged.filter(l => /sticker size: getStickerSize answered .*"width":\d+/.test(l))).toHaveLength(1);
    expect(logged.filter(l => /sticker size: box from getLassoRect \{"/.test(l))).toHaveLength(1);
  });

  it.each([
    ['refused', () => sdk.fail('PluginCommAPI', 'getStickerSize', 1, 'no')],
    ['thrown', () => sdk.failByThrowing('PluginCommAPI', 'getStickerSize', 'native error')],
    ['never answered', () => void sdk.hold('PluginCommAPI', 'getStickerSize')],
  ])('the draw is the same when it is %s', async (_name, fault) => {
    const run = async (broken: boolean) => {
      sdk.reset();
      note([], {size});
      sdk.holdTablet('upright');
      if (broken) {
        fault();
      }
      await perspective(lines(), size);
      await composition(thirdsLines({left: 0, top: 0, right: 900, bottom: 600}), size);
      return [drawn(), resized()];
    };
    expect(await run(true)).toEqual(await run(false));
  });
});
