/**
 * The title bar, the status band and the tick boxes of the guides and fan screens (TASK-0131), on the real screens with the
 * device module replaced, so a test can hold a read or a draw open.
 */
import React from 'react';
import {Dimensions, Pressable, Text, View, StyleSheet} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';

let mockPress: (e: {id: number}) => void;
jest.mock('sn-plugin-lib', () => ({
  PluginManager: {
    registerButtonListener: (l: {onButtonPress: (e: {id: number}) => void}) => {
      mockPress = l.onButtonPress;
      return {remove: () => {}};
    },
  },
}));

const mockDevice = {
  closes: 0,
  draws: 0,
  pageReads: 0,
  lasso: [] as unknown[],
  progress: null as ((...a: unknown[]) => void) | null,
  /** The reads and draws held until a test lets them go, by name. */
  held: new Set<string>(),
  gates: {} as Record<string, () => void>,
  drawError: null as Error | null,
  /** Layers of the note besides Main Layer and the background. */
  extraLayers: [] as {layerId: number; name: string}[],
};
const mockHold = async <T,>(name: string, result: T): Promise<T> => {
  if (mockDevice.held.has(name)) {
    await new Promise<void>(resolve => (mockDevice.gates[name] = resolve));
  }
  return result;
};
jest.mock('../src/supernote', () => ({
  PEN_COLOR: jest.requireActual('../src/supernote').PEN_COLOR,
  closeScreen: () => mockDevice.closes++,
  setProgressListener: (l: ((...a: unknown[]) => void) | null) => {
    mockDevice.progress = l;
  },
  timedNow: (_l: string, run: () => unknown) => run(),
  whileAwake: (_ms: number, run: () => unknown) => run(),
  readCurrentPage: () => {
    mockDevice.pageReads++;
    return mockHold('page', {filePath: '/a.note', page: 0, size: {width: 1920, height: 2560}});
  },
  readLayers: async () => ({
    layers: [
      {layerId: 0, name: 'Main Layer'},
      ...mockDevice.extraLayers,
      {layerId: -1, name: 'Background Layer'},
    ],
    recognition: false,
  }),
  readLassoShapes: async () => mockDevice.lasso,
  prepareTemplateRegion: () => mockHold('panel', {target: null, notes: []}),
  drawSegments: async () => {
    mockDevice.draws++;
    await mockHold('draw', null);
    if (mockDevice.drawError) {
      throw mockDevice.drawError;
    }
    return {requested: 1, inserted: 1, failed: 0, note: '', reloaded: true, undo: 'works', leftOnLayer: false, old: 'nothing', removed: 0};
  },
}));

import App from '../App';
import {BUTTON_DRAW, BUTTON_GUIDES} from '../src/buttons';
import {PERSPECTIVE_HELP} from '../src/helpTopics';
import {faults, measure, type HostNode} from '../test-support/measure';
import {barFaults, moreBelow} from '../test-support/moreBelow';
import {layOut, lists, scrollPage} from '../test-support/place';
import {parallelLines, xMark} from '../test-support/shapes';

let tree: TestRenderer.ReactTestRenderer;
const settle = async () => {
  for (let i = 0; i < 10; i++) {
    await act(async () => {
      await new Promise<void>(resolve => setTimeout(resolve, 0));
    });
  }
};
const open = async (id: number, held: string[] = []) => {
  mockDevice.held = new Set(held);
  act(() => {
    tree = TestRenderer.create(<App />);
  });
  act(() => mockPress({id}));
  await settle();
};
const release = async (name: string) => {
  mockDevice.held.delete(name);
  act(() => mockDevice.gates[name]());
  await settle();
};
const step = async (label: string) => {
  act(() => mockDevice.progress!('draw', label, 0.5, 4));
  await settle();
};

const words = (n: TestRenderer.ReactTestInstance) => n.findAllByType(Text).map(t => [t.props.children].flat().join(''));
const onScreen = (text: string) => words(tree.root).filter(t => t === text).length;
const byTestId = (id: string) => tree.root.findAll(n => n.type === View && n.props.testID === id);
/** The band's words, without the "?" of the help, which is a mark and not a message. */
const band = () => byTestId('status-band')[0].findAllByType(Text).filter(t => t.props.testID !== 'help-mark').map(t => [t.props.children].flat().join(''));
const bandHeight = () => StyleSheet.flatten(byTestId('status-band')[0].props.style).minHeight;
const title = () => words(tree.root)[0];
const pressables = () => tree.root.findAllByType(Pressable);
const byLabel = (label: string) => pressables().find(p => p.props.accessibilityLabel === label);
const off = (label: string) => byLabel(label)!.props.disabled === true;
const press = async (label: string) => {
  act(() => {
    (byLabel(label) ?? pressables().find(p => words(p).includes(label)))!.props.onPress();
  });
  await settle();
};
/** Waits out the moment the full bar stands after a draw, before the screen closes. */
const afterDraw = () =>
  act(async () => {
    await new Promise<void>(resolve => setTimeout(resolve, 800));
  });
const bar = /^[■□]{20}$/;
const PARALLEL = 'Two of the lines you selected run parallel';

beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  Object.assign(mockDevice, {closes: 0, draws: 0, pageReads: 0, lasso: xMark(960, 1000), drawError: null, gates: {}, extraLayers: []});
});
afterEach(() => {
  act(() => tree.unmount());
  jest.restoreAllMocks();
});

describe('the status band of the guides screen', () => {
  it('holds in turn the reading, the panel search with the squares, what was found, the draw with the squares and, after a failure, the full bar, each once, at one height', async () => {
    await open(BUTTON_GUIDES, ['page', 'panel']);
    expect(band()).toEqual(['Reading the selection…']);
    expect(onScreen('Reading the selection…')).toBe(1);
    expect(bandHeight()).toBe(73);

    await release('page');
    expect(band()[0]).toBe('Finding the panel');
    expect(band()[1]).toMatch(bar);
    expect(onScreen('Finding the panel')).toBe(1);
    expect(onScreen('Found 1 vanishing point.')).toBe(0);
    expect(bandHeight()).toBe(73);

    await release('panel');
    expect(band()).toEqual(['Found 1 vanishing point.']);
    expect(onScreen('Found 1 vanishing point.')).toBe(1);
    expect(bandHeight()).toBe(73);

    mockDevice.held.add('draw');
    mockDevice.drawError = new Error('The Supernote refused the guides, so nothing was drawn.');
    await press('Draw');
    await step('Drawing 24 guides');
    expect(band()[0]).toBe('Drawing 24 guides');
    expect(band()[1]).toMatch(bar);
    expect(onScreen('Drawing 24 guides')).toBe(1);
    expect(bandHeight()).toBe(73);

    // The draw throws: the bar stands full for a moment, then the screen closes, and the log has why (TASK-0149).
    await release('draw');
    expect(band()[1]).toBe('■'.repeat(20));
    expect(bandHeight()).toBe(73);
    expect(mockDevice.closes).toBe(0);
    await afterDraw();
    expect(mockDevice.closes).toBe(1);
    expect(console.log).toHaveBeenCalledWith('PGLOG draw: failed: The Supernote refused the guides, so nothing was drawn.');
  });

  it('holds the reason why "Draw" is grey', async () => {
    mockDevice.lasso = parallelLines();
    await open(BUTTON_GUIDES);
    expect(band()).toHaveLength(1);
    expect(band()[0]).toContain(PARALLEL);
    expect(words(tree.root).filter(t => t.includes(PARALLEL))).toHaveLength(1);
    expect(off('Draw')).toBe(true);
    expect(bandHeight()).toBe(73);
  });
});

describe('the status band of the fan screen', () => {
  it('holds in turn the reading, what was found, the draw with the squares and, after a failure, the full bar, each once, at one height', async () => {
    await open(BUTTON_DRAW, ['page']);
    expect(band()).toEqual(['Reading the current page…']);
    expect(onScreen('Reading the current page…')).toBe(1);
    expect(off('Draw Fan')).toBe(true);
    expect(bandHeight()).toBe(73);

    await release('page');
    expect(band()).toEqual(['Page 1: 1920 × 2560 px']);
    expect(onScreen('Page 1: 1920 × 2560 px')).toBe(1);
    expect(bandHeight()).toBe(73);

    mockDevice.held.add('draw');
    mockDevice.drawError = new Error('The Supernote refused the guides, so nothing was drawn.');
    await press('Draw Fan');
    await step('Drawing 24 guides');
    expect(band()[0]).toBe('Drawing 24 guides');
    expect(band()[1]).toMatch(bar);
    expect(bandHeight()).toBe(73);

    // The draw throws: the bar stands full for a moment, then the screen closes, and the log has why (TASK-0149).
    await release('draw');
    expect(band()[1]).toBe('■'.repeat(20));
    expect(bandHeight()).toBe(73);
    expect(mockDevice.closes).toBe(0);
    await afterDraw();
    expect(mockDevice.closes).toBe(1);
    expect(console.log).toHaveBeenCalledWith('PGLOG draw: failed: The Supernote refused the guides, so nothing was drawn.');
  });
});

describe.each([
  ['guides', BUTTON_GUIDES, 'Draw', 'Perspective Guides'],
  ['fan', BUTTON_DRAW, 'Draw Fan', 'One-Point Perspective'],
])('the title bar of the %s screen', (_name, id, draw, heading) => {
  it('has "Cancel" and the word that draws; "Cancel" closes the plugin and nothing is drawn', async () => {
    await open(id);
    expect(title()).toBe(heading);
    expect([off('Cancel'), off(draw)]).toEqual([false, false]);
    await press('Cancel');
    expect([mockDevice.closes, mockDevice.draws]).toEqual([1, 0]);
  });

  it('"Cancel" works while the page is read', async () => {
    await open(id, ['page']);
    expect([off('Cancel'), off(draw)]).toEqual([false, true]);
    await press('Cancel');
    expect(mockDevice.closes).toBe(1);
  });

  it('says "Drawing…" during a draw, with neither word taking a tap, and closes after a draw that failed (TASK-0149)', async () => {
    await open(id);
    mockDevice.held.add('draw');
    mockDevice.drawError = new Error('Nothing was drawn.');
    await press(draw);
    expect(title()).toBe('Drawing…');
    expect([off('Cancel'), off(draw)]).toEqual([true, true]);
    await release('draw');
    await afterDraw();
    expect(mockDevice.closes).toBe(1);
    // "Cancel" is the only word at the left, in this opening and in the next.
    expect([title(), byLabel('Close')]).toEqual([heading, undefined]);
    act(() => mockPress({id}));
    await settle();
    expect(byLabel('Cancel')).toBeDefined();
    expect(byLabel('Close')).toBeUndefined();
  });

  it('a draw that fails after the screen was opened again does not close the newer screen (TASK-0149)', async () => {
    await open(id);
    mockDevice.held.add('draw');
    mockDevice.drawError = new Error('Nothing was drawn.');
    await press(draw);
    act(() => mockPress({id}));
    await settle();
    await release('draw');
    await afterDraw();
    expect(mockDevice.closes).toBe(0);
    expect(title()).toBe(heading);
    expect(console.log).toHaveBeenCalledWith('PGLOG draw: failed: Nothing was drawn.');
  });
});

describe('the pages behind the rows of the guides screen', () => {
  it.each(['Layer', 'Panel edges'])('the page behind "%s" has ‹ and neither "Cancel" nor "Draw", and no band', async row => {
    await open(BUTTON_GUIDES);
    await press(row);
    expect(byLabel('Back')).toBeDefined();
    expect([byLabel('Cancel'), byLabel('Draw')]).toEqual([undefined, undefined]);
    expect(byTestId('status-band')).toHaveLength(0);
  });

  it('"Panel Edges" has an empty box on an unticked row and a black one with ✓ on a ticked row', async () => {
    await open(BUTTON_GUIDES);
    await press('Panel edges');
    expect(title()).toBe('Panel Edges');
    const boxOf = (name: string) => pressables().find(p => words(p)[0] === name)!.findAll(n => n.type === View && n.props.testID === 'tick-box')[0];
    const look = (name: string) => [words(boxOf(name)), StyleSheet.flatten(boxOf(name).props.style).backgroundColor];
    expect(look('Main Layer')).toEqual([['✓'], '#000000']);
    await press('Main Layer');
    expect(look('Main Layer')).toEqual([[], '#ffffff']);
  });
});

describe('the rows with ›', () => {
  /** For each ›: the style of the row that holds it with its value, the value's and its own. */
  const arrows = () =>
    tree.root
      .findAllByType(Text)
      .filter(t => t.props.children === '›')
      .map(arrow => {
        let row = arrow.parent!;
        while (row.type !== View) {
          row = row.parent!;
        }
        const [value] = row.findAllByType(Text);
        return [row.props.style, value.props.style, arrow.props.style].map(s => StyleSheet.flatten(s));
      });

  it.each([
    ['guides', BUTTON_GUIDES, 2],
    ['fan', BUTTON_DRAW, 1],
  ])('on the %s screen share one layout, without wrap, where the value gives way to a long name and › stays', async (_name, id, count) => {
    // The fan screen has its "Layer" row only when the page has no room for a new layer.
    mockDevice.extraLayers = [1, 2, 3].map(layerId => ({layerId, name: 'Layer ' + layerId}));
    await open(id);
    const found = arrows();
    expect(found).toHaveLength(count);
    for (const [row, value, arrow] of found) {
      expect(row).toEqual({flexDirection: 'row', alignItems: 'center', gap: 14, maxWidth: '100%'});
      expect(value.flexShrink).toBe(1);
      expect(arrow.flexShrink).toBeUndefined();
      expect(arrow).toEqual(found[0][2]);
    }
  });
});

describe('the "?" on the guides and fan screens (TASK-0135)', () => {
  const helpPage = () => byTestId('help-page');
  /** Every word of the screen and every style, which shows what is chosen. */
  const look = () => JSON.stringify([words(tree.root), tree.root.findAllByType(View).map(v => StyleSheet.flatten(v.props.style))]);

  it.each([
    ['guides', BUTTON_GUIDES, 'Perspective Guides'],
    ['fan', BUTTON_DRAW, 'One-Point Perspective'],
  ])('the %s screen opens "Perspective Help", and ‹ goes back with every choice kept', async (_name, id, screen) => {
    await open(id);
    await press('Light grey');
    const unchanged = look();
    await press('More lines');
    expect(look()).not.toBe(unchanged);
    const before = look();
    const reads = mockDevice.pageReads;
    await press('Help');
    expect(title()).toBe('Perspective Help');
    expect(helpPage()).toHaveLength(1);
    const topics = byTestId('help-topic').map(words);
    expect(topics[0]).toEqual(expect.arrayContaining(['Draw guides from a cross', PERSPECTIVE_HELP[0].steps![0]]));
    expect(topics[topics.length - 1]).toEqual(expect.arrayContaining(['Change or remove guides', PERSPECTIVE_HELP[PERSPECTIVE_HELP.length - 1].steps![0]]));
    expect([byTestId('status-band'), byLabel('Draw'), byLabel('Help')]).toEqual([[], undefined, undefined]);
    await press('Back');
    expect(title()).toBe(screen);
    expect(look()).toBe(before);
    expect([mockDevice.pageReads, mockDevice.draws, mockDevice.closes]).toEqual([reads, 0, 0]);
  });

  it('opened while the selection is read, the read goes on once and ‹ shows what it found', async () => {
    await open(BUTTON_GUIDES, ['page']);
    await press('Help');
    await release('page');
    expect(title()).toBe('Perspective Help');
    await press('Back');
    expect(band()).toEqual(['Found 1 vanishing point.']);
    expect(mockDevice.pageReads).toBe(1);
  });

  it('is gone while the progress squares show, in the panel search and in a draw, and on "Layer"', async () => {
    await open(BUTTON_GUIDES, ['panel', 'draw']);
    expect(band()[1]).toMatch(bar);
    expect(byLabel('Help')).toBeUndefined();
    await release('panel');
    expect(byLabel('Help')).toBeDefined();
    await press('Draw');
    expect(byLabel('Help')).toBeUndefined();
    await step('Drawing 24 guides');
    expect(byLabel('Help')).toBeUndefined();
    await release('draw');
  });
});

describe('no page opens while a draw runs (TASK-0142)', () => {
  it.each([
    ['guides', BUTTON_GUIDES, 'Draw', ['Panel edges', 'Layer']],
    ['fan', BUTTON_DRAW, 'Draw Fan', ['Layer']],
  ])('on the %s screen the rows with › and "?" open nothing, so "Drawing…" and the band stay', async (_name, id, draw, rows) => {
    // The fan screen has its "Layer" row only when the page has no room for a new layer.
    mockDevice.extraLayers = [1, 2, 3].map(layerId => ({layerId, name: 'Layer ' + layerId}));
    await open(id);
    mockDevice.held.add('draw');
    await press(draw);
    for (const row of rows) {
      await press(row);
      expect([row, title()]).toEqual([row, 'Drawing…']);
      expect(byLabel('Back')).toBeUndefined();
      expect(byTestId('status-band')).toHaveLength(1);
    }
    expect(byLabel('Help')).toBeUndefined();
    await release('draw');
  });
});

describe('every page of the perspective half, upright (TASK-0169) and sideways (TASK-0176)', () => {
  let usual: ReturnType<typeof Dimensions.get>;
  beforeAll(() => {
    usual = Dimensions.get('window');
  });
  afterEach(() => act(() => Dimensions.set({window: usual, screen: usual})));
  const windowOf = (width: number, height: number) => {
    const win = {width, height, scale: 1, fontScale: 1};
    act(() => Dimensions.set({window: win, screen: win}));
  };
  const check = (page: string, width: number, height: number) => {
    const seen = measure(tree.toJSON() as unknown as HostNode, width, height);
    expect([page, faults(seen, width, height), barFaults(moreBelow(tree.root, seen))]).toEqual([page, [], []]);
  };

  // A part of a page with no list can be squeezed when the window is low, so the draw's own screen is measured too.
  it.each([[1365, 1024], [1325, 994], [998, 749]])('at %i x %i the screen shown while a draw runs fits', async (width, height) => {
    windowOf(width, height);
    for (const [id, draw] of [[BUTTON_GUIDES, 'Draw'], [BUTTON_DRAW, 'Draw Fan']] as const) {
      await open(id);
      mockDevice.held.add('draw');
      await press(draw);
      check('drawing', width, height);
      await release('draw');
      act(() => tree.unmount());
    }
  });

  it.each([[1365, 1024], [1325, 994], [998, 749]])('keeps the choices when the tablet is turned to %i x %i with the guides screen open', async (width, height) => {
    windowOf(height, width);
    await open(BUTTON_GUIDES);
    const chosen = () => tree.root.findAll(n => typeof n.type !== 'string' && n.type === Text).map(n => [n.props.children].flat().join(''));
    await press('Black');
    const style = () => StyleSheet.flatten(byLabel('Black')!.props.style).borderColor;
    const before = [style(), chosen()];
    windowOf(width, height);
    await settle();
    expect([style(), chosen()]).toEqual(before);
    check('guides after a turn', width, height);
  });

  it.each([[749, 998], [994, 1325], [1024, 1365], [1365, 1024], [1325, 994], [998, 749]])('at %i x %i the guides screen, "Panel edges", "Layer" and the help fit, with every row whole or reached by scrolling', async (width, height) => {
    windowOf(width, height);
    mockDevice.extraLayers = [{layerId: 1, name: 'A layer with a long name that does not fit beside the words of its row'}];
    await open(BUTTON_GUIDES);
    check('guides', width, height);
    for (const row of ['Panel edges', 'Layer']) {
      await press(row);
      check(row, width, height);
      await press('Back');
    }
    await press('Help');
    check('help', width, height);
  });

  it.each([[749, 998], [994, 1325], [1024, 1365], [1365, 1024], [1325, 994], [998, 749]])('at %i x %i the guides screen fits with the long reason why "Draw" is grey', async (width, height) => {
    windowOf(width, height);
    mockDevice.lasso = parallelLines();
    await open(BUTTON_GUIDES);
    check('guides with a warning', width, height);
  });

  it.each([[749, 998], [994, 1325], [1024, 1365], [1365, 1024], [1325, 994], [998, 749]])('at %i x %i the fan screen, its "Layer" page and the help fit', async (width, height) => {
    windowOf(width, height);
    mockDevice.extraLayers = [1, 2, 3].map(layerId => ({layerId, name: 'Layer ' + layerId}));
    await open(BUTTON_DRAW);
    check('fan', width, height);
    await press('Layer');
    check('Layer', width, height);
    await press('Back');
    await press('Help');
    check('help', width, height);
  });
});

describe('the sizes of the look on the guides screen (TASK-0142)', () => {
  const style = (node: TestRenderer.ReactTestInstance) => StyleSheet.flatten(node.props.style);
  const rowOf = (name: string) => pressables().find(p => words(p)[0] === name)!;

  it('has a colour frame of 4, and a button that can\'t be used at 0.4', async () => {
    mockDevice.extraLayers = [1, 2, 3].map(layerId => ({layerId, name: 'Layer ' + layerId}));
    await open(BUTTON_GUIDES);
    expect(style(byLabel('Black')!).borderWidth).toBe(4);
    await press('Layer');
    expect(rowOf('+ New layer').props.disabled).toBe(true);
    expect(style(rowOf('+ New layer')).opacity).toBe(0.4);
  });

  it.each(['Panel edges', 'Layer'])('has dotted lines between the rows of the page behind "%s"', async row => {
    await open(BUTTON_GUIDES);
    await press(row);
    expect(style(rowOf('Main Layer')).borderStyle).toBe('dotted');
  });

  it('opens the "Line width" list with corners of 5 and dotted lines between its rows', async () => {
    await open(BUTTON_GUIDES);
    // The box waits for the screen to say where it is, which the test renderer never does, so the tap is awaited to its end.
    await act(async () => {
      await byLabel('Line width')!.props.onPress();
    });
    const list = tree.root.findAll(n => n.props.testID === 'dropDown-list' && typeof n.type !== 'string')[0];
    expect(style(list).borderRadius).toBe(5);
    expect(style(list.findAllByType(Pressable)[0]).borderStyle).toBe('dotted');
  });
});

describe('going back to the guides and fan screens finds them where they were left (TASK-0179)', () => {
  const LAYERS = [1, 2, 3].map(layerId => ({layerId, name: 'Layer ' + layerId}));

  it.each([
    ['guides', BUTTON_GUIDES, ['Layer', 'Panel edges', 'Help']],
    ['fan', BUTTON_DRAW, ['Layer', 'Help']],
  ])('the %s screen, from each page it opens', async (_name, id, rows) => {
    mockDevice.extraLayers = LAYERS;
    await open(id);
    let y = 100;
    for (const row of rows) {
      y += 50;
      scrollPage(tree.root, y);
      await press(row);
      // The page behind the row is a new list at its top.
      expect(layOut(tree.root)).toEqual([]);
      await press('Back');
      expect([row, layOut(tree.root)]).toEqual([row, [y]]);
    }
  });

  it.each([
    ['guides', BUTTON_GUIDES],
    ['fan', BUTTON_DRAW],
  ])('a new opening of the %s screen starts at the top', async (_name, id) => {
    mockDevice.extraLayers = LAYERS;
    await open(id);
    scrollPage(tree.root, 300);
    const before = lists(tree.root)[0].instance;
    act(() => mockPress({id}));
    await settle();
    expect(lists(tree.root)[0].instance).not.toBe(before);
    expect(layOut(tree.root)).toEqual([]);
    await press('Help');
    await press('Back');
    expect(layOut(tree.root)).toEqual([]);
  });
});
