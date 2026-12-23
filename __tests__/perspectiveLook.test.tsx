/**
 * The title bar, the status band and the tick boxes of the guides and fan screens (TASK-0131), on the real screens with the
 * device module replaced, so a test can hold a read or a draw open.
 */
import React from 'react';
import {Pressable, Text, View, StyleSheet} from 'react-native';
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
  lasso: [] as unknown[],
  progress: null as ((...a: unknown[]) => void) | null,
  /** The reads and draws held until a test lets them go, by name. */
  held: new Set<string>(),
  gates: {} as Record<string, () => void>,
  drawError: null as Error | null,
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
  readCurrentPage: () => mockHold('page', {filePath: '/a.note', page: 0, size: {width: 1920, height: 2560}}),
  readLayers: async () => ({
    layers: [
      {layerId: 0, name: 'Main Layer'},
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
const band = () => words(byTestId('status-band')[0]);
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
const bar = /^[■□]{20}$/;
const PARALLEL = 'Two of the lines you selected run parallel';

beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  Object.assign(mockDevice, {closes: 0, draws: 0, lasso: xMark(960, 1000), drawError: null, gates: {}});
});
afterEach(() => {
  act(() => tree.unmount());
  jest.restoreAllMocks();
});

describe('the status band of the guides screen', () => {
  it('holds in turn the reading, the panel search with the squares, what was found, the draw with the squares and what went wrong, each once, at one height', async () => {
    await open(BUTTON_GUIDES, ['page', 'panel']);
    expect(band()).toEqual(['Reading the selection…']);
    expect(onScreen('Reading the selection…')).toBe(1);
    expect(bandHeight()).toBe(68);

    await release('page');
    expect(band()[0]).toBe('Finding the panel');
    expect(band()[1]).toMatch(bar);
    expect(onScreen('Finding the panel')).toBe(1);
    expect(onScreen('Found 1 vanishing point.')).toBe(0);
    expect(bandHeight()).toBe(68);

    await release('panel');
    expect(band()).toEqual(['Found 1 vanishing point.']);
    expect(onScreen('Found 1 vanishing point.')).toBe(1);
    expect(bandHeight()).toBe(68);

    mockDevice.held.add('draw');
    mockDevice.drawError = new Error('The Supernote refused the guides, so nothing was drawn.');
    await press('Draw');
    await step('Drawing 24 guides');
    expect(band()[0]).toBe('Drawing 24 guides');
    expect(band()[1]).toMatch(bar);
    expect(onScreen('Drawing 24 guides')).toBe(1);
    expect(bandHeight()).toBe(68);

    await release('draw');
    expect(band()).toEqual(['The Supernote refused the guides, so nothing was drawn.']);
    expect(onScreen('The Supernote refused the guides, so nothing was drawn.')).toBe(1);
    expect(bandHeight()).toBe(68);
  });

  it('holds the reason why "Draw" is grey', async () => {
    mockDevice.lasso = parallelLines();
    await open(BUTTON_GUIDES);
    expect(band()).toHaveLength(1);
    expect(band()[0]).toContain(PARALLEL);
    expect(words(tree.root).filter(t => t.includes(PARALLEL))).toHaveLength(1);
    expect(off('Draw')).toBe(true);
    expect(bandHeight()).toBe(68);
  });
});

describe('the status band of the fan screen', () => {
  it('holds in turn the reading, what was found, the draw with the squares and what went wrong, each once, at one height', async () => {
    await open(BUTTON_DRAW, ['page']);
    expect(band()).toEqual(['Reading the current page…']);
    expect(onScreen('Reading the current page…')).toBe(1);
    expect(off('Draw Fan')).toBe(true);
    expect(bandHeight()).toBe(68);

    await release('page');
    expect(band()).toEqual(['Page 1: 1920 × 2560 px']);
    expect(onScreen('Page 1: 1920 × 2560 px')).toBe(1);
    expect(bandHeight()).toBe(68);

    mockDevice.held.add('draw');
    mockDevice.drawError = new Error('The Supernote refused the guides, so nothing was drawn.');
    await press('Draw Fan');
    await step('Drawing 24 guides');
    expect(band()[0]).toBe('Drawing 24 guides');
    expect(band()[1]).toMatch(bar);
    expect(bandHeight()).toBe(68);

    await release('draw');
    expect(band()).toEqual(['The Supernote refused the guides, so nothing was drawn.']);
    expect(onScreen('The Supernote refused the guides, so nothing was drawn.')).toBe(1);
    expect(bandHeight()).toBe(68);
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

  it('says "Drawing…" during a draw, with neither word taking a tap, and offers "Close" after a draw that kept the screen open', async () => {
    await open(id);
    mockDevice.held.add('draw');
    mockDevice.drawError = new Error('Nothing was drawn.');
    await press(draw);
    expect(title()).toBe('Drawing…');
    expect([off('Cancel'), off(draw)]).toEqual([true, true]);
    await release('draw');
    expect(title()).toBe(heading);
    expect(byLabel('Cancel')).toBeUndefined();
    expect(off('Close')).toBe(false);
    await press('Close');
    expect(mockDevice.closes).toBe(1);
    // The next opening starts with "Cancel" again.
    act(() => mockPress({id}));
    await settle();
    expect(byLabel('Cancel')).toBeDefined();
    expect(byLabel('Close')).toBeUndefined();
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
