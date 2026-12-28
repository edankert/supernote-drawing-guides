/**
 * One view, two screens (TASK-0120): `App.tsx` holds the only button listener and shows the screen of the button pressed. Both
 * device modules are replaced, so a test can hold a read or a draw open and switch away while it runs.
 */
import React from 'react';
import {Pressable, Text, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';

type Listener = (e: {id: number}) => void;
const mockListeners: Listener[] = [];
/** A press that came before the plugin listened: the SDK hands it to a listener while it is added. */
let mockEarlyPress: number | null = null;
jest.mock('sn-plugin-lib', () => ({
  PluginManager: {
    registerButtonListener: (l: {onButtonPress: Listener}) => {
      mockListeners.push(l.onButtonPress);
      if (mockEarlyPress !== null) {
        l.onButtonPress({id: mockEarlyPress});
      }
      return {remove: () => mockListeners.splice(mockListeners.indexOf(l.onButtonPress), 1)};
    },
  },
}));

/** Every device call of both halves, by name, and the calls held open until a test lets them go. */
const mockCalls: string[] = [];
const mockGates: Record<string, (() => void)[]> = {};
const mockHeld = new Set<string>();
const mockCall = async <T,>(name: string, result: T): Promise<T> => {
  mockCalls.push(name);
  if (mockHeld.has(name)) {
    await new Promise<void>(resolve => (mockGates[name] ??= []).push(resolve));
  }
  return result;
};
const mockPage = {filePath: '/a.note', page: 0, size: {width: 1920, height: 2560}};
const mockLayers = [
  {layerId: 0, name: 'Main Layer'},
  {layerId: -1, name: 'Background Layer'},
];
jest.mock('../src/supernote', () => ({
  PEN_COLOR: jest.requireActual('../src/supernote').PEN_COLOR,
  closeScreen: () => mockCalls.push('p:close'),
  setProgressListener: () => {},
  timedNow: (_l: string, run: () => unknown) => run(),
  whileAwake: (_ms: number, run: () => unknown) => run(),
  readCurrentPage: () => mockCall('p:page', mockPage),
  readLayers: () => mockCall('p:layers', {layers: mockLayers, recognition: false}),
  readLassoShapes: () => mockCall('p:lasso', []),
  drawSegments: () => mockCall('p:draw', {requested: 1, inserted: 1, failed: 0, note: '', reloaded: true, undo: 'works', leftOnLayer: false, old: 'nothing', removed: 0}),
}));
jest.mock('../src/composition/supernote', () => ({
  closeScreen: () => mockCalls.push('c:close'),
  setProgressListener: () => {},
  timed: (_l: string, run: () => unknown) => run(),
  whileAwake: (_ms: number, run: () => unknown) => run(),
  readCurrentPage: () => mockCall('c:page', mockPage),
  readLassoBox: () => mockCall('c:lasso', null),
  readLayers: () => mockCall('c:layers', mockLayers),
  makePagePicture: () => mockCall('c:picture', null),
  readPageElements: () => mockCall('c:elements', []),
  readTemplateMap: (page: {size: {width: number; height: number}}) =>
    mockCall('c:template', {map: jest.requireActual('../src/pixels').emptyGrid(page.size), note: null}),
}));

import App from '../App';
import {BUTTON_COMPOSITION, BUTTON_DRAW, BUTTON_GUIDES, BUTTON_PICK_PANEL} from '../src/buttons';
import {SCREEN_TITLE} from '../src/composition/plan';

let tree: TestRenderer.ReactTestRenderer;
const settle = async () => {
  for (let i = 0; i < 10; i++) {
    await act(async () => {
      await new Promise<void>(resolve => setTimeout(resolve, 0));
    });
  }
};
const mount = async () => {
  act(() => {
    tree = TestRenderer.create(<App />);
  });
  await settle();
};
const press = async (id: number) => {
  act(() => mockListeners.forEach(l => l({id})));
  await settle();
};
const release = async (name: string) => {
  mockHeld.delete(name);
  act(() => (mockGates[name] ?? []).splice(0).forEach(go => go()));
  await settle();
};
const words = (node: TestRenderer.ReactTestInstance) => node.findAllByType(Text).map(t => [t.props.children].flat().join(''));
const texts = () => words(tree.root);
const title = () => texts()[0];
const count = (name: string) => mockCalls.filter(c => c === name).length;
const button = (label: string) => tree.root.findAllByType(Pressable).find(p => p.props.accessibilityLabel === label || words(p).join('') === label)!;
const tap = async (label: string) => {
  await act(async () => {
    button(label).props.onPress();
  });
  await settle();
};
const chosen = (label: string) => JSON.stringify(button(label).props.style).includes('"backgroundColor":"#000000"');
/** Lets a draw that closes the plugin wait out its last moment. */
const drawEnds = () =>
  act(async () => {
    await new Promise<void>(resolve => setTimeout(resolve, 900));
  });

beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  mockListeners.length = 0;
  mockCalls.length = 0;
  mockHeld.clear();
  Object.keys(mockGates).forEach(k => delete mockGates[k]);
  mockEarlyPress = null;
});
afterEach(() => {
  act(() => tree.unmount());
  jest.restoreAllMocks();
});

const OPENS: [string, number, string, string][] = [
  ['Perspective, toolbar', BUTTON_DRAW, 'One-Point Perspective', 'p:page'],
  ['Perspective, lasso menu', BUTTON_GUIDES, 'Perspective Guides', 'p:lasso'],
  ['Composition, toolbar', BUTTON_PICK_PANEL, SCREEN_TITLE, 'c:page'],
  ['Composition, lasso menu', BUTTON_COMPOSITION, SCREEN_TITLE, 'c:page'],
];

describe('each button opens its own page', () => {
  it.each(OPENS)('"%s" (%i) opens "%s", also as the first press after a press before it was listened for', async (_name, id, heading, read) => {
    mockEarlyPress = id;
    await mount();
    expect(title()).toBe(heading);
    expect(count(read)).toBe(1);
    expect(mockListeners).toHaveLength(1);
  });

  it.each(OPENS)('"%s" (%i) pressed after the plugin started opens "%s", and a second press reads the page again', async (_name, id, heading, read) => {
    await mount();
    await press(id);
    expect(title()).toBe(heading);
    expect(count(read)).toBe(1);
    await press(id);
    expect(title()).toBe(heading);
    expect(count(read)).toBe(2);
  });

  it('goes from any button to any other and opens that page afresh', async () => {
    await mount();
    for (const [, from] of OPENS) {
      for (const [, id, heading, read] of OPENS) {
        await press(from);
        const before = count(read);
        await press(id);
        expect([from, id, title(), count(read)]).toEqual([from, id, heading, before + 1]);
      }
    }
    expect(mockListeners).toHaveLength(1);
  });

  it('an unknown number opens nothing and reads nothing', async () => {
    await mount();
    await press(999);
    expect(mockCalls).toEqual([]);
    await press(BUTTON_PICK_PANEL);
    const shown = texts();
    const calls = [...mockCalls];
    await press(101);
    expect(texts()).toEqual(shown);
    expect(mockCalls).toEqual(calls);
  });
});

describe('the remembered choices', () => {
  it('perspective, then composition, then perspective keeps the Horizon choice', async () => {
    await mount();
    await press(BUTTON_DRAW);
    expect(chosen('Thin')).toBe(false);
    await tap('Thin');
    await press(BUTTON_PICK_PANEL);
    await press(BUTTON_DRAW);
    expect(chosen('Thin')).toBe(true);
    expect(chosen('Thick')).toBe(false);
  });

  it('composition, then perspective, then composition keeps the Old guides choice', async () => {
    await mount();
    await press(BUTTON_PICK_PANEL);
    await tap('Keep');
    await press(BUTTON_DRAW);
    await press(BUTTON_PICK_PANEL);
    expect(chosen('Keep')).toBe(true);
    expect(chosen('Replace')).toBe(false);
  });
});

describe('a screen that went away changes nothing', () => {
  it.each(['c:page', 'c:layers', 'c:picture', 'c:elements'])('a composition read held at %s ends after the switch: the fan page stays and the page is not pictured or searched', async held => {
    mockHeld.add(held);
    await mount();
    await press(BUTTON_PICK_PANEL);
    await press(BUTTON_DRAW);
    const shown = texts();
    const later = () => mockCalls.filter(c => ['c:picture', 'c:elements', 'c:template'].includes(c));
    const before = later();
    await release(held);
    expect(title()).toBe('One-Point Perspective');
    expect(texts()).toEqual(shown);
    expect(later()).toEqual(before);
  });

  it.each(['p:page', 'p:layers'])('a perspective read held at %s ends after the switch: nothing more is read', async held => {
    mockHeld.add(held);
    await mount();
    await press(BUTTON_DRAW);
    await press(BUTTON_PICK_PANEL);
    const shown = texts();
    const reads = mockCalls.filter(c => c.startsWith('p:'));
    await release(held);
    expect(texts()).toEqual(shown);
    expect(mockCalls.filter(c => c.startsWith('p:'))).toEqual(reads);
  });

  it.each([
    ['the composition page', BUTTON_PICK_PANEL],
    ['the same button again', BUTTON_DRAW],
  ])('a fan draw that ends after %s opened does not close the plugin', async (_what, next) => {
    await mount();
    await press(BUTTON_DRAW);
    mockHeld.add('p:draw');
    await tap('Draw Fan');
    expect(count('p:draw')).toBe(1);
    await press(next);
    await release('p:draw');
    await drawEnds();
    expect(count('p:close')).toBe(0);
    expect(count('c:close')).toBe(0);
    expect(tree.root.findAllByType(View).length).toBeGreaterThan(0);
  });

  it('a fan draw left on its screen still closes the plugin', async () => {
    await mount();
    await press(BUTTON_DRAW);
    await tap('Draw Fan');
    await drawEnds();
    expect(count('p:close')).toBe(1);
  });
});
