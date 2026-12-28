/**
 * Perspective and composition guides share the layer "Guides" (TASK-0121). Redrawing the perspective guides keeps every
 * composition line (tag "cg"), and neither kind is taken for marks, panel borders or crosses. The composition side of the
 * same rule is in __tests__/composition/draw.test.ts.
 *
 * "Fails without the change" marks a test of a new rule; the others pin behaviour that was already right.
 */
// The stand-in SDK comes first, so the plugin's code below loads against it.
import {MAIN, BACKGROUND, installFileFetch, lineElement, sdk, type Pt} from '../../test-support/sdk';
import {UNDO_WARNING, lassoMarks, pageStrokeKind} from '../../src/plan';
import {wallKind, wallsAndCrosses, type ReadElement} from '../../src/panels';
import {REMOVED_UNDO_WARNING, drawLosesUndo as compositionLosesUndo, writeTag as writeCompositionTag} from '../../src/composition/plan';
import {drawGuideLines, readPageElements, removeGuides} from '../../src/composition/supernote';
import {writeTag} from '../../src/tag';
import {BUTTON_PICK_PANEL} from '../../src/buttons';
import {MAX_STROKES_BESIDE, lassoTakes} from '../../src/elementPoints';
import {readStrokesBeside} from '../../src/penStrokes';
import {noteNumbers, putMarksInNote} from '../../test-support/draw';
import {xMark} from '../../test-support/shapes';
import {forgetModules, mountScreen, unmountAll} from '../../test-support/screen';

const GUIDES_ID = 1;
const GUIDES = {name: 'Guides', layerId: GUIDES_ID, isVisible: true};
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

describe('the warning that undo will not bring the old guides back, and the draw after it (TASK-0156)', () => {
  const between = [at(900, 960), at(1020, 1040)];
  const only = (run: () => unknown) => () => {
    run();
  };
  /** The user's line: black and wide, nowhere near the guide pen, lying among the old guides. */
  const userLine = () => put(undefined, between, {penColor: 0, penWidth: 300});

  /**
   * The guides screen after a lasso, with its template unticked: the stand-in gives no template picture, and the page read
   * then lists the page's elements from the Main Layer's tick alone.
   */
  async function readScreen() {
    sdk.setLasso(xOnly);
    const screen = await mountScreen();
    await screen.pressLasso();
    await screen.press('Panel edges');
    await screen.press('Background Layer');
    await screen.press('Back');
    return screen;
  }

  /**
   * A first draw, `change` on the note, then the guides screen is opened and `choose` is tapped. Returns whether the band
   * shows the warning, the band's screen, and whether the Draw that follows then took guides out through the note's file.
   */
  async function warnedThenDrawn(change: () => void, choose: (screen: Awaited<ReturnType<typeof mountScreen>>) => Promise<void> = async () => {}) {
    await firstDraw(change);
    const screen = await readScreen();
    await choose(screen);
    const warned = screen.has(UNDO_WARNING);
    const sign = screen.hasPart(UNDO_WARNING);
    const from = sdk.calls.length;
    await logOf(async () => {
      await screen.press('Draw');
      await screen.waitForDrawEnd();
    });
    return {warned, sign, throughFile: calls(from).includes('deleteElements') && calls(from).includes('reloadFile')};
  }

  it.each([
    ['composition lines lie among the old guides (both kinds in one panel, ISS-0015)', only(() => put(CG, between))],
    ['a composition pen stroke lies among the old guides', only(() => putStroke(CG, between))],
    ["the user's own straight line lies among the old guides", only(() => userLine())],
    ["the user's own pen stroke lies among the old guides", only(() => putStroke('', between, {penColor: 0, penWidth: 300}))],
    ['an old guide has no tag', only(() => put(undefined, between))],
  ])('warns when %s, and the draw takes the old guides out through the file', async (_case, change) => {
    expect(await warnedThenDrawn(change)).toMatchObject({warned: true, throughFile: true});
  });

  it.each([
    ['nothing else lies among the old guides', () => {}],
    ['a composition line lies on another layer', only(() => sdk.addElement({...lineElement(0, between), userData: CG}))],
    ["a composition pen stroke crosses the lasso's rectangle, partly outside it", only(() => putStroke(CG, [at(900, 1000), at(2500, 1000)]))],
    ['there is no old guide on the page', () => sdk.note.elements.splice(0, sdk.note.elements.length, ...sdk.note.elements.filter(e => !String(e.userData).startsWith('pg1|')))],
  ])('does not warn when %s, and the draw goes no other way than the lasso', async (_case, change) => {
    expect(await warnedThenDrawn(change)).toMatchObject({warned: false, throughFile: false});
  });

  it('reads the other strokes of the guides layer only, and Draw does not read them again', async () => {
    await firstDraw(() => {
      putStroke(CG, between);
      sdk.addElement({layerNum: 0, type: 0, thickness: 300, geometry: null, userData: '', stroke: {penColor: 0, points: between}});
    });
    const log = await logOf(async () => {
      await readScreen();
    });
    expect(log.filter(line => line.includes('other strokes'))).toEqual([expect.stringMatching(/points of 1 other strokes/)]);
  });

  it('does not warn when the points of the stroke cannot be read, though the draw goes through the file', async () => {
    const got = await warnedThenDrawn(() => {
      putStroke(CG, between);
      // The page read reads this plugin's own strokes first; only the read after it fails.
      sdk.fail('ElementDataAccessor', 'size', 1, 'busy', Infinity, pgNumbers().length);
    }, async () => sdk.clearFailures());
    expect(got).toMatchObject({warned: false, throughFile: true});
  });

  it('does not warn with "Old guides: Keep", and the warning is gone as soon as Keep is chosen', async () => {
    const got = await warnedThenDrawn(userLine, async screen => {
      expect(screen.has(UNDO_WARNING)).toBe(true);
      await screen.press('Keep', 'Old guides');
    });
    expect(got).toMatchObject({warned: false, throughFile: false});
  });

  it('does not warn when the page was not read (nothing ticked under "Panel edges"), though the draw goes through the file', async () => {
    const got = await warnedThenDrawn(userLine, async screen => {
      await screen.press('Panel edges');
      await screen.press('Main Layer');
      await screen.press('Back');
    });
    expect(got).toMatchObject({warned: false, throughFile: true});
  });

  it('is the only line of the band: what was found gives way to it', async () => {
    await firstDraw(userLine);
    const screen = await readScreen();
    expect(screen.has(UNDO_WARNING)).toBe(true);
    const found = 'Found 1 vanishing point.';
    await screen.press('Keep', 'Old guides');
    const hint = screen.texts().filter(line => line.startsWith(found));
    expect(hint.length).toBeGreaterThan(0);
    await screen.press('Replace', 'Old guides');
    for (const line of hint) {
      expect(screen.has(line)).toBe(false);
    }
  });

  it('is not on the fan screen, which reads no page: a fan over a fan keeps undo', async () => {
    await firstDraw(() => {});
    sdk.setLasso([]);
    const screen = await mountScreen();
    await screen.pressFan();
    await screen.press('Draw Fan');
    await screen.waitForDrawEnd();
    const again = await mountScreen();
    await again.pressFan();
    expect(again.hasPart(UNDO_WARNING)).toBe(false);
  });
});

describe('the same prediction for the composition half (TASK-0156)', () => {
  const only = (run: () => unknown) => () => {
    run();
  };
  const PANEL = {left: 0, top: 0, right: 1920, bottom: 2560};
  const PAGE = {filePath: '/sdcard/NOTE/Note/test.note', page: 0, size: {width: 1920, height: 2560}};
  const targets = [{rect: PANEL, region: null}];
  const LINES = [{part: 'thirds' as const, points: [at(100, 1000), at(900, 1000)]}, {part: 'thirds' as const, points: [at(100, 1400), at(900, 1400)]}];
  const draw = () => drawGuideLines(LINES, PAGE, {layer: {kind: 'existing', layerId: GUIDES_ID}, targets, oldGuides: 'replace', style: {penColor: 201, penWidth: 200}});

  it.each([
    ['only the old composition guides are there', () => {}, false],
    ["the user's line lies among them", only(() => put(undefined, [at(400, 1200), at(500, 1200)], {penColor: 0, penWidth: 300})), true],
    ['a perspective line lies among them (both kinds in one panel)', only(() => put(PG, [at(400, 1200), at(500, 1200)])), true],
    ['a perspective line lies far from them', only(() => put(PG, [at(100, 2500), at(200, 2540)])), false],
  ])('when %s, the answer agrees with the draw', async (_case, change, loses) => {
    sdk.setNote({layers: [MAIN, GUIDES, BACKGROUND]});
    await logOf(async () => {
      await draw();
      change();
      const listed = await readPageElements(PAGE);
      expect(compositionLosesUndo(listed.map(r => r.el as never), GUIDES_ID, targets, PAGE.size)).toBe(loses);
      const from = sdk.calls.length;
      await draw();
      expect(calls(from).includes('deleteElements')).toBe(loses);
    });
  }, 20000);
});

describe('the strokes beside the old guides: how many are read, and what a tap on Draw does to the read (TASK-0156)', () => {
  const between = [at(900, 960), at(1020, 1040)];
  const userStrokes = (count: number) => () => {
    for (let i = 0; i < count; i++) {
      putStroke('', between, {penColor: 0, penWidth: 300});
    }
  };
  /** The calls that ask a stroke how many points it has; the screen's read asks its own guides first. */
  const asked = () => sdk.callsTo('size').length;

  async function guidesScreen() {
    sdk.setLasso(xOnly);
    const screen = await mountScreen();
    await screen.pressLasso();
    await screen.press('Panel edges');
    await screen.press('Background Layer');
    await screen.press('Back');
    return screen;
  }

  it.each([
    [MAX_STROKES_BESIDE, MAX_STROKES_BESIDE, true],
    [MAX_STROKES_BESIDE + 1, 0, false],
  ])('with %i strokes beside the guides, %i are read and the warning shows: %s', async (count, read, warns) => {
    const old = await firstDraw(() => {
      userStrokes(count)();
      // A straight line among the guides says nothing either when the strokes are too many to read.
      put(undefined, between);
    });
    const log = await logOf(async () => {
      const screen = await guidesScreen();
      expect(screen.has(UNDO_WARNING)).toBe(warns);
    });
    const lines = log.filter(line => line.includes('other strokes'));
    expect(lines).toEqual(read > 0 ? [expect.stringContaining('points of ' + read + ' other strokes')] : []);
    expect(old.length).toBeGreaterThan(0);
  }, 30000);

  it('says nothing while Draw is grey because no guide line fits the panel', async () => {
    await firstDraw(() => {
      put(undefined, between);
    });
    // The plan as `planGuides` gives it when no line is left in the panel: the sentence, with the rest unchanged.
    sdk.setLasso(xOnly);
    await logOf(async () => {
      const screen = await mountScreen();
      // Required after the screen is loaded, so it is the module the screen uses.
      const plan = require('../../src/plan');
      const real = plan.planGuides;
      const none = jest.spyOn(plan, 'planGuides').mockImplementation((...args: unknown[]) => ({...real(...args), refusal: 'No guide line fits inside the panel.'}));
      try {
        await screen.pressLasso();
        await screen.press('Panel edges');
        await screen.press('Background Layer');
        await screen.press('Back');
        expect(screen.hasPart('No guide line fits')).toBe(true);
        expect(screen.hasPart('Undo will not')).toBe(false);
      } finally {
        none.mockRestore();
      }
    });
  }, 30000);

  it('a tap on Draw while they are read: the draw does not wait, and only the batch asked for already is read', async () => {
    const old = await firstDraw(userStrokes(100));
    let release = () => {};
    // The screen's read asks the old guides' strokes first, and those are answered; the next answers are held back.
    release = sdk.hold('ElementDataAccessor', 'size', old.length);
    const log = await logOf(async () => {
      const screen = await guidesScreen();
      const before = asked();
      expect(before).toBe(old.length + 20);
      await screen.press('Draw');
      await screen.waitForDrawEnd();
      expect(calls(0)).toContain('closePluginView');
      expect(old.some(n => noteNumbers().includes(n))).toBe(false);
      const drawn = asked();
      release();
      await screen.settle();
      expect(asked()).toBe(drawn);
      expect(drawn).toBe(before);
    });
    expect(log.filter(line => line.includes('other strokes'))).toEqual([expect.stringContaining('points of 20 other strokes')]);
  }, 30000);
});

describe('reading the strokes beside the guides when one batch cannot be read (TASK-0156)', () => {
  const stroke = (size: () => Promise<number>) => ({type: 0, layerNum: GUIDES_ID, numInPage: 0, userData: '', stroke: {points: {size, getRange: () => Promise.resolve([at(1, 1), at(2, 2)])}}});

  it('gives the number read before it, and the strokes left unread are not taken for held by the lasso', async () => {
    const good = Array.from({length: 20}, () => stroke(() => Promise.resolve(2)));
    const bad = stroke(() => Promise.reject(new Error('gone')));
    let read = -1;
    const log = await logOf(async () => {
      read = await readStrokesBeside([...good, bad], () => false, 'PGTIME');
    });
    expect(read).toBe(20);
    expect(log).toEqual(['PGTIME reading the strokes beside the guides failed: gone']);
    const rect = {left: 0, top: 0, right: 10, bottom: 10};
    expect(lassoTakes([...good, bad], GUIDES_ID, rect)).toEqual(good);
  });

});

describe('the composition screen warns before a draw that undo cannot take back, and the draw agrees (TASK-0156)', () => {
  const PAGE = {filePath: '/sdcard/NOTE/Note/test.note', page: 0, size: {width: 1920, height: 2560}};
  const LINES = [{part: 'thirds' as const, points: [at(100, 1000), at(900, 1000)]}, {part: 'thirds' as const, points: [at(100, 1400), at(900, 1400)]}];
  const among = [at(400, 1200), at(500, 1200)];

  /** A note whose "Guides" layer holds composition guides on the whole page, then whatever `change` puts there. */
  async function drawnPage(change: () => void) {
    sdk.setNote({layers: [GUIDES, MAIN, BACKGROUND]});
    await logOf(() => drawGuideLines(LINES, PAGE, {layer: {kind: 'existing', layerId: GUIDES_ID}, targets: [{rect: {left: 0, top: 0, right: 1920, bottom: 2560}, region: null}], oldGuides: 'replace', style: {penColor: 201, penWidth: 200}}).then(() => {}));
    change();
  }

  /** The composition screen from the toolbar, with no template, so the whole page can be picked. */
  async function open() {
    const screen = await mountScreen();
    await screen.pressToolbar(BUTTON_PICK_PANEL);
    await screen.wait(3000);
    await screen.press('Panel layers');
    await screen.press('Background Layer');
    await screen.press('Back');
    return screen;
  }

  /** Guides for the selected whole page: the guide page opens with a guide ticked, and Back keeps it. */
  async function setUp(screen: Awaited<ReturnType<typeof mountScreen>>) {
    await screen.press('Guides');
    await screen.press('Back');
  }

  async function drawn(screen: Awaited<ReturnType<typeof mountScreen>>): Promise<{lassoed: boolean; throughFile: boolean}> {
    const from = sdk.calls.length;
    await logOf(async () => {
      await screen.press('Draw');
      await screen.waitForDrawEnd();
    });
    const made = calls(from);
    return {lassoed: made.includes('deleteLassoElements'), throughFile: made.includes('deleteElements') && made.includes('reloadFile')};
  }

  it('warns when both kinds of guides share the panel', async () => {
    await drawnPage(() => {
      putStroke(PG, among);
    });
    const screen = await open();
    await setUp(screen);
    expect(screen.has(UNDO_WARNING)).toBe(true);
    expect(await drawn(screen)).toMatchObject({throughFile: true});
  }, 30000);

  it('does not warn with only composition guides on the layer', async () => {
    await drawnPage(() => {});
    const screen = await open();
    await setUp(screen);
    expect(screen.hasPart('Undo will not')).toBe(false);
    expect(await drawn(screen)).toEqual({lassoed: true, throughFile: false});
  }, 30000);

  it('does not warn with "Old guides: Keep", and shows the warning again with Replace', async () => {
    await drawnPage(() => {
      putStroke(PG, among);
    });
    const screen = await open();
    await setUp(screen);
    await screen.press('Keep', 'Old guides');
    expect(screen.hasPart('Undo will not')).toBe(false);
    await screen.press('Replace', 'Old guides');
    expect(screen.has(UNDO_WARNING)).toBe(true);
    await screen.press('Keep', 'Old guides');
    expect(await drawn(screen)).toEqual({lassoed: false, throughFile: false});
  }, 30000);

  it('warns for a circle of the user\'s drawn by hand between the old guides, and the draw goes through the file', async () => {
    // A closed pen stroke, not tagged, inside the lines.
    const circle = Array.from({length: 25}, (_, i) => at(Math.round(450 + 80 * Math.cos((i * Math.PI) / 12)), Math.round(1200 + 80 * Math.sin((i * Math.PI) / 12))));
    await drawnPage(() => {
      putStroke('', circle, {penColor: 0, penWidth: 300});
    });
    const screen = await open();
    await setUp(screen);
    expect(screen.has(UNDO_WARNING)).toBe(true);
    expect(await drawn(screen)).toMatchObject({throughFile: true});
  }, 30000);

  it('a tap on Draw while the strokes beside the guides are read: no further batch is asked for, also after the draw has ended', async () => {
    await drawnPage(() => {
      for (let i = 0; i < 100; i++) {
        putStroke('', among, {penColor: 0, penWidth: 300});
      }
    });
    const from = sdk.callsTo('size').length;
    const asked = () => sdk.callsTo('size').length - from;
    // The page read asks the composition guides' own strokes first, and those are answered; the next answers are held back.
    const release = sdk.hold('ElementDataAccessor', 'size', LINES.length);
    await logOf(async () => {
      const screen = await open();
      await setUp(screen);
      expect(asked()).toBeGreaterThanOrEqual(LINES.length + 20);
      // What the draw asks is answered; the batches held before stay held.
      sdk.hold('ElementDataAccessor', 'size', Number.MAX_SAFE_INTEGER);
      await screen.press('Draw');
      await screen.waitForDrawEnd();
      expect(calls(0)).toContain('closePluginView');
      const afterDraw = asked();
      release();
      await screen.settle();
      expect(asked()).toBe(afterDraw);
    });
  }, 30000);

  it.each([
    [MAX_STROKES_BESIDE, MAX_STROKES_BESIDE, true],
    [MAX_STROKES_BESIDE + 1, 0, false],
  ])('with %i strokes beside the guides, %i are read and the warning shows: %s', async (count, read, warns) => {
    await drawnPage(() => {
      for (let i = 0; i < count; i++) {
        putStroke('', among, {penColor: 0, penWidth: 300});
      }
      // A straight line among the guides says nothing either when the strokes are too many to read.
      put(undefined, among);
    });
    const log = await logOf(async () => {
      const screen = await open();
      await setUp(screen);
      expect(screen.has(UNDO_WARNING)).toBe(warns);
    });
    const lines = log.filter(line => line.includes('other strokes'));
    expect(lines).toEqual(read > 0 ? [expect.stringContaining('points of ' + read + ' other strokes')] : []);
  }, 30000);

  it('reads the strokes again when the screen is opened after a draw', async () => {
    await drawnPage(() => {
      putStroke(PG, among);
    });
    const screen = await open();
    await setUp(screen);
    await drawn(screen);
    await screen.pressToolbar(BUTTON_PICK_PANEL);
    await screen.wait(3000);
    await screen.press('Panel layers');
    await screen.press('Background Layer');
    await screen.press('Back');
    await setUp(screen);
    expect(screen.has(UNDO_WARNING)).toBe(true);
  }, 30000);

  it('speaks of the removed guides for a cleared panel', async () => {
    await drawnPage(() => {
      putStroke('', among, {penColor: 0, penWidth: 300});
    });
    const screen = await open();
    expect(screen.hasPart('Undo will not')).toBe(false);
    await screen.press('Clear');
    expect(screen.has(REMOVED_UNDO_WARNING)).toBe(true);
    expect(await drawn(screen)).toMatchObject({throughFile: true});
  }, 30000);
});
