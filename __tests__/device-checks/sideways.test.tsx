/**
 * A landscape note (TASK-0175). The stand-in measures a sticker as the tablet does: as if the page were upright, so on a
 * wide page the selection box ends at the short side. Every test reads where the lines lie on the note afterwards.
 */
import {MAIN, BACKGROUND, installFileFetch, sdk, type NoteElement, type NoteSetup, type Pt} from '../../test-support/sdk';
import {boxFor} from '../../src/plan';
import {drawSegments, setProgressListener} from '../../src/supernote';
import {drawGuideLines} from '../../src/composition/supernote';
import {armatureLines, goldenLines, spiralLines, thirdsLines, type GuideLine} from '../../src/composition/guides';
import {BUTTON_OVAL} from '../../src/buttons';
import {readTag} from '../../src/tag';
import {putMarksInNote} from '../../test-support/draw';
import {line, xMark} from '../../test-support/shapes';
import type {MarkShape} from '../../src/marks';
import {forgetModules, mountScreen, unmountAll, type Screen} from '../../test-support/screen';

let restoreFetch: () => void;
beforeAll(() => {
  restoreFetch = installFileFetch();
});
afterAll(() => restoreFetch());
beforeEach(() => {
  sdk.reset();
  forgetModules();
});
afterEach(() => {
  unmountAll();
  setProgressListener(null);
});

/** The two landscape pages: the Manta's, and that of the A5X and the Nomad. */
const LANDSCAPE = [
  {width: 2560, height: 1920},
  {width: 1872, height: 1404},
];
type Element = NoteElement & {userData?: string; stroke?: {points: Pt[]}; geometry?: {points: Pt[]} | null};
const plain = (v: unknown): Element[] => JSON.parse(JSON.stringify(v)) as Element[];
const pointsOf = (e: Element): Pt[] => e.stroke?.points ?? e.geometry!.points;
/** The plugin's own guides on the note, not the marks the user drew. */
const drawn = () => plain(sdk.note.elements).filter(e => typeof e.userData === 'string' && /^(pg1|cg)/.test(e.userData));
/** A note with these shapes drawn on it and lassoed. */
function note(shapes: MarkShape[], setup: NoteSetup): void {
  sdk.setNote({layers: [{...MAIN, isCurrentLayer: true}, BACKGROUND], ...setup});
  putMarksInNote(shapes);
  sdk.setLasso(shapes);
}

/** Draws composition lines onto the open layer, so nothing waits for the note to load: this half's waits do not move the stand-in's clock. */
const composition = (lines: GuideLine[], size: {width: number; height: number}) =>
  drawGuideLines(lines, {filePath: sdk.note.filePath, page: 0, size}, {style: {penColor: 201, penWidth: 100}, layer: {kind: 'existing', layerId: 0}, oldGuides: 'keep', targets: []});

/** The furthest any point of a drawn line lies from the same point of the expected lines. */
function worst(expected: Pt[][], got: Pt[][]): number {
  expect(got.length).toBe(expected.length);
  let far = 0;
  got.forEach((points, i) => {
    // A pen stroke leaves out a point equal to the one before it, so the ends and every point are compared by nearness.
    for (const p of points) {
      far = Math.max(far, Math.min(...expected[i].map(q => Math.hypot(p.x - q.x, p.y - q.y))));
    }
    for (const q of expected[i]) {
      far = Math.max(far, Math.min(...points.map(p => Math.hypot(p.x - q.x, p.y - q.y))));
    }
  });
  return far;
}

/**
 * The truth to hold a sticker against: the same draw with the sticker refused, which writes the guides into the note's
 * file by their page points.
 */
async function byTheFile(shapes: MarkShape[], setup: NoteSetup, run: () => Promise<Pt[][]>): Promise<Pt[][]> {
  note(shapes, setup);
  sdk.fail('PluginCommAPI', 'convertElement2Sticker', 1, 'refused');
  const expected = await run();
  expect(sdk.callsTo('insertElements')).toHaveLength(1);
  sdk.reset();
  note(shapes, setup);
  return expected;
}

/** Opens the screen of a button and draws; gives the points of the guides now on the note. */
async function drawScreen(press: (s: Screen) => Promise<void>, label = 'Draw'): Promise<Pt[][]> {
  unmountAll();
  forgetModules();
  const screen = await mountScreen();
  await press(screen);
  await screen.press(label);
  await screen.waitForDrawEnd();
  return drawn().map(pointsOf);
}

const marksFor = (size: {width: number; height: number}) => [...xMark(size.width * 0.25, size.height * 0.45), ...xMark(size.width * 0.8, size.height * 0.45)];

const SCREENS: [string, (s: Screen) => Promise<void>, string][] = [
  ['perspective by lasso', s => s.pressLasso(), 'Draw'],
  ['the fan', s => s.pressFan(), 'Draw Fan'],
];

describe.each(LANDSCAPE)('a landscape page of $width x $height', size => {
  it.each(SCREENS)('%s lands where it belongs', async (_name, press, label) => {
    const marks = label === 'Draw Fan' ? [] : marksFor(size);
    const expected = await byTheFile(marks, {size}, () => drawScreen(press, label));
    const got = await drawScreen(press, label);
    expect(sdk.callsTo('insertSticker')).toHaveLength(1);
    expect(sdk.callsTo('insertElements')).toHaveLength(0);
    expect(worst(expected, got)).toBeLessThanOrEqual(1);
  });

  it('ovals land where they belong', async () => {
    const c: [number, number][] = [[0.5, 0.95], [0.95, 0.95], [0.85, 0.7], [0.6, 0.7]];
    const at = c.map(([x, y]) => [Math.round(x * size.width), Math.round(y * size.height)]);
    const shapes = at.map(([x, y], i) => line(x, y, at[(i + 1) % 4][0], at[(i + 1) % 4][1]));
    const expected = await byTheFile(shapes, {size}, () => drawScreen(s => s.pressToolbar(BUTTON_OVAL)));
    const got = await drawScreen(s => s.pressToolbar(BUTTON_OVAL));
    expect(worst(expected, got)).toBeLessThanOrEqual(1);
  });

  // The composition screen needs a picture of the page to select anything, so its guides for the whole page go to the
  // draw call directly.
  it.each(['thirds', 'golden', 'armature', 'spiral'] as const)('composition guide %s over the whole page lands where it belongs', async name => {
    const rect = {left: 0, top: 0, right: size.width, bottom: size.height};
    const lines = {thirds: thirdsLines, golden: goldenLines, armature: armatureLines, spiral: spiralLines}[name](rect);
    note([], {size});
    await composition(lines, size);
    expect(sdk.callsTo('insertSticker')).toHaveLength(1);
    expect(worst(lines.map(x => x.points), drawn().map(pointsOf))).toBeLessThanOrEqual(1);
  });

  // Lines of a frame: in the right part of the page, across the short side's line, and across the whole page.
  const measured = size.height;
  const FRAMES: [string, number, number][] = [
    ['wholly right of the measured width', measured + 40, size.width - 20],
    ['across the measured width', measured - 200, size.width - 20],
    ['from edge to edge', 0, size.width - 1],
    ['narrow, on the left', 100, 700],
  ];
  const framed = (l: number, r: number): [Pt, Pt][] => [
    [{x: l, y: 100}, {x: r, y: 100}],
    [{x: l, y: 700}, {x: r, y: 700}],
    [{x: r, y: 100}, {x: l, y: 700}],
  ];

  it.each(FRAMES)('perspective lines %s', async (_name, l, r) => {
    note([], {size});
    const lines = framed(l, r);
    await drawSegments(lines, {filePath: sdk.note.filePath, page: 0, size}, null, undefined, undefined, {parts: lines.map(() => 'guide')});
    expect(sdk.callsTo('insertSticker')).toHaveLength(1);
    expect(worst(lines, drawn().map(pointsOf))).toBeLessThanOrEqual(1);
  });

  it.each(FRAMES)('composition lines %s', async (_name, l, r) => {
    note([], {size});
    const lines = framed(l, r).map(points => ({points, part: 'thirds' as const}));
    await composition(lines, size);
    expect(sdk.callsTo('insertSticker')).toHaveLength(1);
    expect(worst(lines.map(x => x.points), drawn().map(pointsOf))).toBeLessThanOrEqual(1);
  });

  // The sticker's elements were moved to the left edge; the ways without a sticker must not use them.
  it.each([
    ['through the file', 'convertElement2Sticker', false, 'insertElements'],
    ['on a recognition note', 'insertSticker', true, 'insertPageElements'],
  ])('lines right of the measured width land where they belong %s, when the sticker is refused', async (_name, refused, recognition, way) => {
    note([], {size});
    if (recognition) {
      sdk.fail('PluginFileAPI', 'getLayers', 804, 'real-time recognition note');
    }
    sdk.fail('PluginCommAPI', refused, 1, 'refused');
    const lines = framed(measured + 40, size.width - 20);
    await drawSegments(lines, {filePath: sdk.note.filePath, page: 0, size}, null, undefined, undefined, {parts: lines.map(() => 'guide')});
    expect(sdk.callsTo(way)).toHaveLength(1);
    expect(worst(lines, drawn().map(pointsOf))).toBeLessThanOrEqual(1);
  });

  it('"Old guides: Replace" removes the old guides and the new ones keep their tags', async () => {
    const marks = marksFor(size);
    note(marks, {size});
    await drawScreen(s => s.pressLasso());
    const old = drawn().map(e => e.numInPage);
    const tags = drawn().map(e => readTag(e.userData)!.part);
    const got = await drawScreen(s => s.pressLasso());
    const now = drawn();
    expect(now.map(e => e.numInPage).filter(n => old.includes(n))).toEqual([]);
    expect(now.map(e => readTag(e.userData)!.part)).toEqual(tags);
    expect(got).toHaveLength(old.length);
  });
});

/** An upright page takes the box's middle to the lines' middle, as before. */
it('leaves the sum of an upright page as it was', () => {
  expect(boxFor({left: 0, top: 0, right: 1920, bottom: 2560}, {left: -5, top: -6, right: 1925, bottom: 2566})).toEqual({left: -5, top: -6, right: 1925, bottom: 2566});
});
