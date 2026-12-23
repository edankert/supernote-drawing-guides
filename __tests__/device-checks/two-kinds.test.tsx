/**
 * Perspective and composition guides share the layer "Guides" (TASK-0121). Redrawing the perspective guides keeps every
 * composition line (tag "cg"), and neither kind is taken for marks, panel borders or crosses. The composition side of the
 * same rule is in __tests__/composition/draw.test.ts.
 *
 * "Fails without the change" marks a test of a new rule; the others pin behaviour that was already right.
 */
// The stand-in SDK comes first, so the plugin's code below loads against it.
import {MAIN, BACKGROUND, installFileFetch, lineElement, sdk, type Pt} from '../../test-support/sdk';
import {lassoMarks, pageStrokeKind} from '../../src/plan';
import {wallKind, wallsAndCrosses, type ReadElement} from '../../src/panels';
import {writeTag as writeCompositionTag} from '../../src/composition/plan';
import {drawGuideLines, removeGuides} from '../../src/composition/supernote';
import {writeTag} from '../../src/tag';
import {noteNumbers, putMarksInNote} from '../../test-support/draw';
import {xMark} from '../../test-support/shapes';
import {forgetModules, mountScreen, unmountAll} from '../../test-support/screen';

const GUIDES_ID = 1;
const xOnly = xMark(960, 1000);
const at = (x: number, y: number): Pt => ({x, y});
const CG = writeCompositionTag('k3x9a2', 'thirds');
const PG = writeTag({drawingId: 'k3x9a2', part: 'guide'});

installFileFetch();
beforeEach(() => {
  sdk.reset();
  forgetModules();
});
afterEach(unmountAll);

/** A straight line put on the guides layer: in the guide pen unless another pen is given. */
const put = (userData: string | undefined, points: Pt[] = [at(100, 2000), at(600, 2000)], pen = {penColor: 201, penWidth: 100}): number =>
  sdk.addElement({...lineElement(GUIDES_ID, points, pen), ...(userData ? {userData} : {})}).numInPage as number;
/** A pen stroke put on the guides layer, as a composition draw makes it. */
const putStroke = (userData: string, points: Pt[] = [at(100, 2000), at(600, 2000)], pen = {penColor: 201, penWidth: 100}): number =>
  sdk.addElement({layerNum: GUIDES_ID, type: 0, thickness: pen.penWidth, geometry: null, userData, stroke: {penColor: pen.penColor, points}}).numInPage as number;
const onGuides = () => sdk.note.elements.filter(e => e.layerNum === GUIDES_ID);
const pgNumbers = () => onGuides().filter(e => String(e.userData).startsWith('pg1|')).map(e => e.numInPage as number);
const calls = (from: number) => sdk.calls.slice(from).map(c => c.name);

async function logOf(run: () => Promise<void>): Promise<string[]> {
  const log = jest.spyOn(console, 'log').mockImplementation(() => {});
  try {
    await run();
    return log.mock.calls.map(c => String(c[0]));
  } finally {
    log.mockRestore();
  }
}

/** A first draw on the guides screen, then whatever `between` puts on the note. */
async function firstDraw(between: () => void): Promise<number[]> {
  sdk.setNote({layers: [MAIN, BACKGROUND]});
  putMarksInNote(xOnly);
  sdk.setLasso(xOnly);
  const screen = await mountScreen();
  await screen.pressLasso();
  await screen.press('Draw');
  await screen.waitForDrawEnd();
  const old = pgNumbers();
  between();
  unmountAll();
  return old;
}

/** A second draw, "Draw fan" (`fan`) or Draw on the guides screen; returns where its calls start and its log. */
async function secondDraw(fan: boolean, before: () => void = () => {}): Promise<{from: number; said: string}> {
  sdk.setLasso(fan ? [] : xOnly);
  let from = 0;
  const log = await logOf(async () => {
    const screen = await mountScreen();
    if (fan) {
      await screen.pressFan();
    } else {
      await screen.pressLasso();
    }
    before();
    from = sdk.calls.length;
    await screen.press(fan ? 'Draw Fan' : 'Draw');
    await screen.waitForDrawEnd();
  });
  return {from, said: log.join('\n')};
}

describe('"Draw fan" with composition guides on its layer (fails without the change)', () => {
  it('removes the perspective guides only: composition lines, other tags and the user\'s strokes stay, and the layer is not cleared', async () => {
    let kept: number[] = [];
    let untaggedGuide = 0;
    const old = await firstDraw(() => {
      kept = [putStroke(CG), put(CG, [at(100, 100), at(900, 100)], {penColor: 0, penWidth: 400}), putStroke(CG, [at(100, 100), at(900, 100)], {penColor: 0, penWidth: 400}), put('fg1|k3x9a2|ball'), put(undefined, [at(100, 2100), at(600, 2100)], {penColor: 0, penWidth: 300})];
      untaggedGuide = put(undefined);
    });
    const {from} = await secondDraw(true);
    expect(calls(from)).not.toContain('clearLayerElements');
    expect(noteNumbers()).toEqual(expect.arrayContaining(kept));
    for (const n of [...old, untaggedGuide]) {
      expect(noteNumbers()).not.toContain(n);
    }
    // The lasso held composition lines, so nothing was deleted with it.
    expect(sdk.lassoDeletions).toHaveLength(0);
    expect(pgNumbers().length).toBeGreaterThan(0);
  });

  it('with composition lines only, removes nothing', async () => {
    let kept = 0;
    await firstDraw(() => {
      sdk.note.elements = sdk.note.elements.filter(e => e.layerNum !== GUIDES_ID);
      kept = putStroke(CG);
    });
    const {from} = await secondDraw(true);
    expect(calls(from)).not.toContain('clearLayerElements');
    expect(calls(from)).not.toContain('deleteElements');
    expect(calls(from)).not.toContain('lassoElements');
    expect(noteNumbers()).toContain(kept);
  });

  it('when the file refuses the deletion, keeps everything and still draws', async () => {
    let kept = 0;
    const old = await firstDraw(() => {
      kept = putStroke(CG);
    });
    const {from} = await secondDraw(true, () => sdk.fail('PluginFileAPI', 'deleteElements', 1, 'refused'));
    expect(calls(from)).not.toContain('clearLayerElements');
    expect(noteNumbers()).toEqual(expect.arrayContaining([...old, kept]));
    expect(calls(from)).toContain('insertSticker');
  });

  it('when the lines on the layer cannot be read, does not empty the layer and still draws', async () => {
    const old = await firstDraw(() => {});
    const {from, said} = await secondDraw(true, () => sdk.fail('PluginFileAPI', 'getElements', 1, 'cannot read'));
    expect(calls(from)).not.toContain('clearLayerElements');
    expect(calls(from)).not.toContain('deleteElements');
    expect(sdk.lassoDeletions).toHaveLength(0);
    expect(noteNumbers()).toEqual(expect.arrayContaining(old));
    expect(calls(from)).toContain('insertSticker');
    expect(pgNumbers().length).toBeGreaterThan(old.length);
    expect(said).toContain('PGERR getElements failed');
  });
});

describe('Replace on the guides screen keeps composition lines (already right)', () => {
  it('through the note\'s file, when a composition line lies among the old guides', async () => {
    let kept = 0;
    const old = await firstDraw(() => {
      kept = putStroke(CG);
    });
    const {from} = await secondDraw(false);
    expect(calls(from)).toContain('deleteElements');
    expect(sdk.lassoDeletions).toHaveLength(0);
    expect(noteNumbers()).toContain(kept);
    for (const n of old) {
      expect(noteNumbers()).not.toContain(n);
    }
  });

  it('through the lasso, when the composition line is on another layer', async () => {
    let kept = 0;
    const old = await firstDraw(() => {
      kept = sdk.addElement({...lineElement(0, [at(100, 2000), at(600, 2000)]), userData: CG}).numInPage as number;
    });
    await secondDraw(false);
    expect(sdk.lassoDeletions.length).toBeGreaterThan(0);
    expect(noteNumbers()).toContain(kept);
    for (const n of old) {
      expect(noteNumbers()).not.toContain(n);
    }
  });
});

describe('the composition half leaves the perspective pen strokes alone (TASK-0126)', () => {
  const PANEL = {left: 0, top: 0, right: 1920, bottom: 2560};
  const PAGE = {filePath: '/sdcard/NOTE/Note/test.note', page: 0, size: {width: 1920, height: 2560}};
  const theirs = () => onGuides().filter(e => String(e.userData).startsWith('pg1|'));
  const ours = () => onGuides().filter(e => String(e.userData).startsWith('cg1|'));
  const targets = [{rect: PANEL, region: null}];

  it.each([
    ['the lasso', false],
    ['the file', true],
  ])('Clear and Replace take only composition strokes, by %s', async (_way, refused) => {
    await firstDraw(() => {
      putStroke(CG);
    });
    const kept = theirs().map(e => e.numInPage);
    expect(kept.length).toBeGreaterThan(0);
    expect(theirs().every(e => e.type === 0)).toBe(true);
    const log = await logOf(async () => {
      if (refused) {
        sdk.fail('PluginCommAPI', 'lassoElements', 1, 'refused');
      }
      await drawGuideLines([{part: 'thirds', points: [at(100, 1000), at(900, 1000)]}], PAGE, {layer: {kind: 'existing', layerId: GUIDES_ID}, targets, oldGuides: 'replace', style: {penColor: 201, penWidth: 200}});
      expect(ours().map(e => e.type)).toEqual([0]);
      expect(theirs().map(e => e.numInPage)).toEqual(kept);
      if (refused) {
        sdk.fail('PluginCommAPI', 'lassoElements', 1, 'refused');
      }
      await removeGuides(PAGE, {layerId: GUIDES_ID, targets});
    });
    expect(ours()).toEqual([]);
    expect(theirs().map(e => e.numInPage)).toEqual(kept);
    // The perspective strokes' points are not read: only the composition strokes, the old one and the new one at most.
    const read = log.flatMap(l => /^CGTIME read the points of (\d+) guide strokes/.exec(l)?.[1] ?? []).map(Number);
    expect(read.length).toBeGreaterThan(0);
    expect(kept.length).toBeGreaterThan(2);
    expect(Math.max(...read)).toBeLessThanOrEqual(2);
  }, 20000);
});

describe('composition lines in the lasso are not marks (fails without the change)', () => {
  const shape = (y: number) => ({type: 'straightLine' as const, points: [at(100, y), at(300, y)], penWidth: 100, penColor: 0});
  const el = (y: number, userData?: string) => ({type: 700, geometry: shape(y), userData});

  it('leaves out cg and pg lines and keeps the others, another plugin\'s tag among them', () => {
    const got = lassoMarks([shape(1), shape(2), shape(3), shape(4)], [el(1), el(2, CG), el(3, PG), el(4, 'fg1|k3x9a2|ball')]);
    expect(got.shapes).toEqual([shape(1), shape(4)]);
    expect(got.tagged).toBe(2);
  });

  it('does so without the geometries too', () => {
    expect(lassoMarks(null, [el(1), el(2, CG)]).shapes).toEqual([shape(1)]);
  });
});

describe('neither kind is a panel border or a cross (already right)', () => {
  const layers = new Set([0]);
  const wide = (userData: string) => ({layerNum: 0, userData, thickness: 2304, geometry: {type: 'straightLine', points: [at(100, 100), at(900, 100)], penColor: 0, penWidth: 2304}});

  it.each([PG, CG])('%s: a wide tagged line is no wall for either half', tag => {
    expect(pageStrokeKind(wide(tag), layers, null, [])).toBe('skip');
    expect(wallKind(wide(tag), layers, null)).toBe('skip');
    expect(pageStrokeKind(wide(''), layers, null, [])).toBe('line');
  });

  const short = (ref: number, points: Pt[], userData?: string): ReadElement => ({ref, el: {layerNum: 0, userData, geometry: {points, penColor: 0}}, points, white: false, order: ref, straight: true});
  const crosses = (userData?: string) =>
    wallsAndCrosses(null, {width: 400, height: 400}, [short(0, [at(100, 150), at(200, 150)], userData), short(1, [at(150, 100), at(150, 200)], userData)], layers, 2, new Map([[0, 0]]), layers).crosses;

  it('two short perspective lines that cross are not the cross that places the spiral', () => {
    expect(crosses(undefined)).toHaveLength(1);
    expect(crosses(PG)).toEqual([]);
  });
});
