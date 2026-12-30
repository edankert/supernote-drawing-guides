/** Drives the real screens with a stand-in for the device: no Supernote is needed. */
import React from 'react';
import {Dimensions, PixelRatio, Image, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';

let mockPress: ((e: {id: number}) => void) | null = null;
jest.mock('sn-plugin-lib', () => ({
  PluginManager: {
    registerButtonListener: (l: {onButtonPress: (e: {id: number}) => void}) => {
      mockPress = l.onButtonPress;
      return {remove: () => {}};
    },
  },
}));
const mockDevice = {
  lasso: null as null | {left: number; top: number; right: number; bottom: number},
  picture: 'file:///page.png' as string | null,
  elements: [] as unknown[],
  templateReads: 0,
  elementReads: 0,
  draws: [] as {lines: {points?: unknown[]}[]; opts: {targets: {rect: unknown; region: unknown}[]; oldGuides: string; style: {penColor: number; penWidth: number}}}[],
  /** What the stand-in draw reports, besides the counts of lines: by default every line went in and undo works. */
  report: {failed: 0} as Record<string, unknown> & {failed: number},
  /** True when the page has a layer "Guides" (3), which the Layer row then picks. */
  guidesLayer: false,
  pictureReads: 0,
  /** Each Clear that asked the device to take guides off the note, and the numbers of the lines it took. */
  clears: [] as {layerId: number; targets: {rect: unknown; region: unknown}[]}[],
  removed: [] as number[],
  /** While set, the stand-in removal waits for it. */
  clearGate: null as Promise<void> | null,
  /** What the stand-in removal reports instead of taking the lines; an Error is thrown. */
  clearOutcome: null as null | Error | Record<string, unknown>,
  /** The screen's listener for the steps of a draw or a Clear. */
  progress: null as ((...a: unknown[]) => void) | null,
  /** While set, the stand-in draw waits for it. */
  drawGate: null as Promise<void> | null,
  /** While set, the stand-in draw throws it. */
  drawError: null as Error | null,
  /** While set, the stand-in read of the page's lines waits for it, or throws it. */
  readGate: null as Promise<void> | null,
  /** The template's walls, or null for a template with no ink. */
  template: null as unknown,
  templateGate: null as Promise<void> | null,
  /** Why the template could not be read, or null when it can. */
  templateError: null as string | null,
  readError: null as Error | null,
  closes: 0,
};
/** A draw in which every line went in, the note was reloaded and the Supernote's undo works. */
const FULL_REPORT = {failed: 0, totalMs: 10, layerName: 'Guides', layerId: 1, layerCreated: false, removed: 0, old: 'nothing', reloaded: true, undo: 'works', leftOnLayer: false};
jest.mock('../../src/composition/supernote', () => {
  const {emptyGrid} = jest.requireActual('../../src/pixels');
  return {
    closeScreen: jest.fn(),
    setProgressListener: jest.fn((l: ((...a: unknown[]) => void) | null) => {
      mockDevice.progress = l;
    }),
    timed: (_l: string, run: () => unknown) => run(),
    whileAwake: (_ms: number, run: () => unknown) => run(),
    readCurrentPage: async () => ({filePath: '/a.note', page: 0, size: {width: 1920, height: 2560}}),
    readLassoBox: async () => mockDevice.lasso,
    readLayers: async () => [
      ...(mockDevice.guidesLayer ? [{layerId: 3, name: 'Guides'}] : []),
      {layerId: 2, name: 'Panels'},
      {layerId: 1, name: 'Sketch'},
      {layerId: 0, name: 'Main Layer'},
      {layerId: -1, name: 'Background Layer'},
    ],
    readPageElements: async () => {
      mockDevice.elementReads++;
      if (mockDevice.readGate) {
        await mockDevice.readGate;
      }
      if (mockDevice.readError) {
        throw mockDevice.readError;
      }
      return mockDevice.elements;
    },
    readTemplateMap: async (page: {size: unknown}) => {
      mockDevice.templateReads++;
      if (mockDevice.templateGate) {
        await mockDevice.templateGate;
      }
      if (mockDevice.templateError) {
        return {map: null, note: mockDevice.templateError, timings: null};
      }
      return {map: mockDevice.template ?? emptyGrid(page.size), note: null, timings: null};
    },
    makePagePicture: async () => {
      mockDevice.pictureReads++;
      return mockDevice.picture;
    },
    /** Takes the tagged lines on the layer in the targets off the stand-in page, chosen as the real one chooses them. */
    removeGuides: async (_page: unknown, opts: {layerId: number; targets: {rect: unknown; region: unknown}[]}) => {
      mockDevice.clears.push(opts);
      mockDevice.progress?.('remove', 'Removing the old guides', undefined, 3);
      if (mockDevice.clearGate) {
        await mockDevice.clearGate;
      }
      const outcome = mockDevice.clearOutcome;
      if (outcome instanceof Error) {
        throw outcome;
      }
      if (outcome) {
        return outcome;
      }
      const {oldGuideGroups} = jest.requireActual('../../src/composition/plan');
      const els = mockDevice.elements as {el: {numInPage?: number}}[];
      const nums: number[] = oldGuideGroups(
        els.map(r => r.el),
        opts.layerId,
        opts.targets,
        null,
      ).flatMap((g: {nums: number[]}) => g.nums);
      mockDevice.removed.push(...nums);
      mockDevice.elements = els.filter(r => !nums.includes(r.el.numInPage as number));
      return {removed: nums.length, failed: false, undo: 'works', reloaded: true, leftOnLayer: false, layerName: 'Guides'};
    },
    drawGuideLines: async (lines: unknown[], _page: unknown, opts: never) => {
      mockDevice.draws.push({lines: lines as never, opts});
      if (mockDevice.drawGate) {
        await mockDevice.drawGate;
      }
      if (mockDevice.drawError) {
        throw mockDevice.drawError;
      }
      return {...mockDevice.report, requested: lines.length, inserted: lines.length - mockDevice.report.failed};
    },
  };
});

import App from '../../App';
import {layOut as layOut2, lists, scrollPage} from '../../test-support/place';
import {BUTTON_COMPOSITION, BUTTON_DRAW, BUTTON_PICK_PANEL} from '../../src/buttons';
import {CONTROL_WIDTH} from '../../src/PanelPicker';
import {BOTTOM_ROOM, BOX_SIZE, TickBox} from '../../src/Look';
import {
  CLEAR_FAILED_MESSAGE,
  GUIDES_BUTTON_LABEL as GUIDES_ROW_BUTTON,
  CROSS_EYE_MESSAGE,
  DRAWING_MESSAGE,
  REMOVING_GUIDES_LABEL,
  CROSS_USED_MESSAGE,
  GUIDE_CHOICES,
  GUIDE_PAGE_TITLE,
  GUIDE_PREVIEW_HEIGHT,
  DEFAULT_WIDTH,
  LINE_WIDTHS,
  MAIN_PAGE_ROWS,
  PANEL_LAYERS_DESCRIPTION,
  SEVERAL_PANELS_SENTENCE,
  EMPTY_LAYER_NAME_MESSAGE,
  NO_LINES_MESSAGE,
  STROKES_UNREADABLE_MESSAGE,
  WHOLE_PAGE_MESSAGE,
  NO_PANELS_MESSAGE,
  OPEN_PAGE_MESSAGE,
  PICTURE_FAILED_MESSAGE,
  TEMPLATE_UNREADABLE_MESSAGE,
  CORNER_CHOICES,
  defaultPanelSettings,
  guidePanelOf,
  panelCorner,
  panelPreview,
  panelsGuideLines,
  type PanelSettings,
  previewLines,
  paintThickness,
  previewThickness,
  segmentBox,
  type GuidePanel,
} from '../../src/composition/plan';
import {COMPOSITION_HELP} from '../../src/helpTopics';
import {closeScreen} from '../../src/composition/supernote';
import {faults, measure, type HostNode} from '../../test-support/measure';
import {barFaults, moreBelow} from '../../test-support/moreBelow';
import type {GuideId} from '../../src/composition/guides';
import {templateWalls, type CellGrid} from '../../src/pixels';
import type {Rect} from '../../src/geometry';

/** The picture's size at the two larger windows, as it was before TASK-0169. */
const MEASURED_994 = [402, 536];
const MEASURED_1024 = [432, 576];
const line = (ref: number, layerNum: number, x0: number, y0: number, x1: number, y1: number) => {
  const points = [{x: x0, y: y0}, {x: x1, y: y1}];
  return {ref, el: {layerNum, geometry: {points, penColor: 0}}, points, white: false, order: ref, straight: true};
};
/** A box of four lines on one layer. */
const box = (ref: number, layer: number, l: number, t: number, r: number, b: number) => [
  line(ref, layer, l, t, r, t),
  line(ref + 1, layer, r, t, r, b),
  line(ref + 2, layer, r, b, l, b),
  line(ref + 3, layer, l, b, l, t),
];
const cross = (x: number, y: number, ref = 30) => [line(ref, 1, x - 40, y - 40, x + 40, y + 40), line(ref + 1, 1, x - 40, y + 40, x + 40, y - 40)];
const settle = () =>
  act(async () => {
    for (let i = 0; i < 20; i++) {
      await Promise.resolve();
    }
  });
const closed = closeScreen as jest.Mock;

describe('the screens', () => {
  let tree: TestRenderer.ReactTestRenderer;
  const texts = () => tree.root.findAllByType(Text).map(t => [t.props.children].flat().join('')).join(' | ');
  const buttonWith = (label: string) => tree.root.findAllByType(Pressable).find(p => p.findAllByType(Text).some(t => t.props.children === label));
  const pressText = async (label: string) => {
    const hit = buttonWith(label);
    if (!hit || hit.props.disabled) {
      throw new Error('no button "' + label + '" in: ' + texts());
    }
    await act(async () => {
      await hit.props.onPress();
    });
    await settle();
  };
  const byLabel = (label: string) => tree.root.findAllByType(Pressable).find(p => p.props.accessibilityLabel === label);
  const pressLabel = async (label: string) => {
    await act(async () => {
      await byLabel(label)!.props.onPress();
    });
    await settle();
  };
  const layOut = () => {
    const area = tree.root.findAllByType(View).find(v => v.props.testID === 'picture-area')!;
    act(() => area.props.onLayout({nativeEvent: {layout: {width: 960, height: 1280}}}));
  };
  /**
   * A touch that reaches the screen, with no wait for the panel search: the search waits a frame and a timer first.
   * The picture is half the page's size, so a page point is tapped at half its position. `time` is the touch's time.
   */
  const touch = (x: number, y: number, time?: number) => {
    const pic = tree.root.findAllByType(Pressable).find(p => p.props.style?.width === 960)!;
    act(() => pic.props.onPress({nativeEvent: {locationX: x / 2, locationY: y / 2, timestamp: time}}));
  };
  /** Lets a panel search that is waiting for the screen run to its end. */
  const searchDone = () =>
    act(async () => {
      await new Promise<void>(resolve => setTimeout(() => resolve(), 20));
    });
  const tap = async (x: number, y: number, time?: number) => {
    touch(x, y, time);
    await settle();
    await searchDone();
  };
  const onGuidePage = () => texts().includes(GUIDE_PAGE_TITLE) || /Guides For \d+ Panels/.test(texts());
  /** What the row under the picture says, and its two buttons, each with whether it is on. */
  const selectionRow = () => byTestId('selection-row').find(n => n.type === View)!;
  const selectedLine = () => selectionRow().findAllByType(Text)[0].props.children as string;
  const rowButtons = () => selectionRow().findAllByType(Pressable).map(p => [p.props.accessibilityLabel as string, !p.props.disabled]);
  /** Presses a button of the selection row; it must be on. */
  const pressRow = async (label: string) => {
    const hit = selectionRow().findAllByType(Pressable).find(p => p.props.accessibilityLabel === label);
    if (!hit || hit.props.disabled) {
      throw new Error('no button "' + label + '" on in: ' + JSON.stringify(rowButtons()));
    }
    await act(async () => {
      await hit.props.onPress();
    });
    await settle();
  };
  /** Taps a panel to select it, then Guides: the guide page of that panel opens. */
  const guidesFor = async (x: number, y: number, time?: number) => {
    await tap(x, y, time);
    await pressRow('Guides');
  };
  /** The guides ticked on the guide page, by name. */
  const ticked = () =>
    GUIDE_CHOICES.filter(g => {
      const row = buttonWith(g.label)!;
      return row.findByType(TickBox).props.ticked;
    }).map(g => g.label);
  /** On the guide page: ticks exactly the guides named, by pressing the rows whose tick is wrong. */
  const tickOnly = async (labels: string[]) => {
    for (const g of GUIDE_CHOICES) {
      if ((buttonWith(g.label)!.findByType(TickBox).props.ticked) !== labels.includes(g.label)) {
        await pressText(g.label);
      }
    }
  };
  /** ‹ on a page, back to the main page, which is laid out again. */
  const back = async () => {
    await pressLabel('Back');
    layOut();
  };
  /** Selects a panel, opens its guide page with Guides, ticks exactly these guides, and goes back to the main page. */
  const setUp = async (x: number, y: number, labels: string[]) => {
    await guidesFor(x, y);
    expect(onGuidePage()).toBe(true);
    await tickOnly(labels);
    await back();
  };
  const drawButton = () => buttonWith('Draw')!;
  /** The status band under the title bar. */
  const band = () => tree.root.findAll(n => n.props.testID === 'status-band' && n.type === View)[0];
  const bandText = () => band().findAllByType(Text).filter(n => n.props.testID !== 'help-mark').map(n => [n.props.children].flat().join('')).join(' ');
  const shades = () => tree.root.findAll(n => n.props.testID === 'shade' && n.type === View).length;
  const byTestId = (id: string) => tree.root.findAll(n => n.props.testID === id && typeof n.type !== 'string');
  const pictureLines = () => tree.root.findAll(n => n.props.testID === 'picture-line' && n.type === View);
  const open = async (id: number) => {
    act(() => mockPress!({id}));
    await settle();
    layOut();
    const img = tree.root.findAllByType(Image)[0];
    if (img) {
      act(() => img.props.onLoad());
    }
    await settle();
  };
  /** Lets a draw that closes the plugin wait out its last moment. */
  const drawEnds = () =>
    act(async () => {
      await new Promise<void>(resolve => setTimeout(() => resolve(), 800));
    });

  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    // The spy outlives each test; each test reads only its own log lines.
    (console.log as jest.Mock).mockClear();
    closed.mockClear();
    Object.assign(mockDevice, {
      lasso: null,
      picture: 'file:///page.png',
      templateReads: 0,
      elementReads: 0,
      draws: [],
      report: {...FULL_REPORT},
      guidesLayer: false,
      pictureReads: 0,
      clears: [],
      removed: [],
      clearGate: null,
      clearOutcome: null,
      drawError: null,
      readGate: null,
      template: null,
      templateGate: null,
      templateError: null,
      readError: null,
      drawGate: null,
    });
    // A box on Main Layer and one on "Sketch", which is not ticked at the start.
    // The third box makes the panels cover more than half of the page, so a tap between them selects nothing (TASK-0137).
    mockDevice.elements = [...box(0, 0, 200, 200, 800, 1000), ...box(10, 1, 1000, 200, 1700, 1000), ...box(20, 0, 60, 1100, 1860, 2500)];
    act(() => {
      tree = TestRenderer.create(<App />);
    });
  });
  afterEach(async () => {
    await drawEnds();
    act(() => tree.unmount());
  });

  // The first test runs first: no panel has been set up in this run yet, so the first panel starts with Rule of thirds.
  it('the first panel opens its guide page with Rule of thirds ticked; ‹ goes back with the ticks kept and the lines shown', async () => {
    await open(BUTTON_PICK_PANEL);
    await guidesFor(400, 400);
    expect(onGuidePage()).toBe(true);
    expect(ticked()).toEqual(['Rule of thirds']);
    // No ✕ and no button: only ‹ leaves the page.
    expect(byLabel('Cancel')).toBeUndefined();
    expect(byLabel('Back')).toBeDefined();
    expect(buttonWith('Draw')).toBeUndefined();
    expect(GUIDE_CHOICES.every(g => buttonWith(g.label))).toBe(true);
    // Several can be ticked.
    await tickOnly(['Rule of thirds', 'Centre and diagonals']);
    expect(ticked()).toEqual(['Rule of thirds', 'Centre and diagonals']);
    await back();
    expect(onGuidePage()).toBe(false);
    expect(pictureLines().length).toBe(8);
    expect(shades()).toBe(0);
    await guidesFor(500, 500);
    expect(ticked()).toEqual(['Rule of thirds', 'Centre and diagonals']);
    await tickOnly(['Rule of thirds']);
    await back();
  });

  it('the main page holds, from the top, the picture, Panel layers, Layer, Old guides, Line width, Line colour, the message and Draw', async () => {
    await open(BUTTON_PICK_PANEL);
    const names = ['Draw', 'Panel layers', 'Layer', 'Old guides', 'Line width', 'Line colour'];
    const shown = tree.root.findAllByType(Text).map(t => [t.props.children].flat().join('')).filter(t => names.includes(t));
    expect(shown).toEqual(names);
    // The picture comes first, under the title bar and its status band.
    const all = tree.root.findAll(n => typeof n.type !== 'string' && (n.type === Image || (n.type === Text && [n.props.children].flat().join('') === 'Panel layers')));
    expect(all[0].type).toBe(Image);
    expect(bandText()).toBe('Tap a panel to choose its guides.');
    // The settings screen, Next, the Guide row and the Line width page are gone.
    for (const gone of ['Next', 'Guide', 'Draw guide', 'Pick a panel']) {
      expect(buttonWith(gone)).toBeUndefined();
    }
    // Each of the five rows has its one line of description from the plan.
    const rows = tree.root.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'SettingRow');
    const five = rows.filter(r => ['Panel layers', 'Layer', 'Old guides', 'Line width', 'Line colour'].includes(r.props.name));
    expect(five.map(r => [r.props.name, r.props.description])).toEqual([['Panel layers', PANEL_LAYERS_DESCRIPTION], ...MAIN_PAGE_ROWS.map(r => [r.name, r.description])]);
    // Old guides is two buttons.
    expect(buttonWith('Replace')).toBeDefined();
    expect(buttonWith('Keep')).toBeDefined();
  });

  it('the main page shows a description under Panel layers, Layer, Old guides, Line width and Line colour', async () => {
    await open(BUTTON_PICK_PANEL);
    const shown = tree.root.findAllByType(Text).map(t => [t.props.children].flat().join(''));
    const pairs: [string, string][] = [['Panel layers', PANEL_LAYERS_DESCRIPTION], ...MAIN_PAGE_ROWS.map((r): [string, string] => [r.name, r.description])];
    for (const [name, description] of pairs) {
      // The description is the text right after the row's name.
      expect([name, shown[shown.indexOf(name) + 1]]).toEqual([name, description]);
    }
    // The rows of the main page keep their wide control column.
    const rows = tree.root.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'SettingRow');
    for (const row of rows) {
      const column = row.findAll(n => n.type === View && StyleSheet.flatten(n.props.style)?.alignSelf === 'center');
      expect([row.props.name, StyleSheet.flatten(column[0].props.style).width]).toEqual([row.props.name, CONTROL_WIDTH]);
    }
  });

  it("a guide's own row has a right column only as wide as the tick box", async () => {
    await open(BUTTON_PICK_PANEL);
    await guidesFor(400, 400);
    await tickOnly(GUIDE_CHOICES.map(g => g.label));
    const rows = tree.root.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'SettingRow');
    const guideRows = rows.filter(r => GUIDE_CHOICES.some(g => g.label === r.props.name));
    expect(guideRows.map(r => r.props.name)).toEqual(GUIDE_CHOICES.map(g => g.label));
    for (const row of guideRows) {
      const column = row.findAll(n => n.type === View && StyleSheet.flatten(n.props.style)?.alignSelf === 'center');
      expect(column).toHaveLength(1);
      expect([row.props.name, StyleSheet.flatten(column[0].props.style).width]).toEqual([row.props.name, BOX_SIZE]);
      expect(column[0].findAllByType(TickBox)).toHaveLength(1);
    }
    expect(BOX_SIZE).toBe(25);
    // The option rows under a ticked guide keep their 340-wide control column.
    let options = 0;
    for (const g of GUIDE_CHOICES) {
      const group = byTestId('options-' + g.value).find(n => n.type === View);
      const controls = group ? group.findAll(n => n.type === View && StyleSheet.flatten(n.props.style)?.width === 340 && StyleSheet.flatten(n.props.style)?.alignItems === 'flex-end') : [];
      const names = group ? group.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'OptionRow') : [];
      expect([g.value, controls.length]).toEqual([g.value, names.length]);
      options += controls.length;
    }
    expect(options).toBeGreaterThan(10);
    await tickOnly(['Rule of thirds']);
    await back();
  });

  it('the Layer row shows the layer and ›, and opens the layer page', async () => {
    await open(BUTTON_PICK_PANEL);
    const layerRow = buttonWith('Layer')!;
    expect(layerRow.findAllByType(Text).map(t => t.props.children)).toEqual(['Layer', MAIN_PAGE_ROWS[0].description, 'Guides', '›']);
    await pressText('Layer');
    expect(texts()).toContain('+ New layer');
    await pressText('Sketch');
    layOut();
    expect(buttonWith('Layer')!.findAllByType(Text).map(t => t.props.children)).toEqual(['Layer', MAIN_PAGE_ROWS[0].description, 'Sketch', '›']);
  });

  it('Line width is a drop-down of every pen size, Line colour has four swatches with White outlined, and a White draw uses pen colour 254', async () => {
    await open(BUTTON_PICK_PANEL);
    const control = byLabel('Line width')!;
    expect(control.findAllByType(Text).map(t => t.props.children)).toEqual(['0.1', '▾']);
    await pressLabel('Line width');
    const list = byTestId('dropDown-list')[0];
    expect(list.findAllByType(Pressable).map(p => p.props.accessibilityLabel)).toEqual(LINE_WIDTHS.map(w => w.label));
    await pressLabel('0.5');
    expect(byTestId('dropDown-list')).toHaveLength(0);
    expect(byLabel('Line width')!.findAllByType(Text)[0].props.children).toBe('0.5');
    // The swatches, close together and right-aligned; only White has an outline.
    const swatches = ['Black', 'Dark grey', 'Light grey', 'White'].map(l => byLabel(l)!);
    const outline = (p: TestRenderer.ReactTestInstance) => StyleSheet.flatten(p.findAll(n => n.props.testID === 'swatch' && typeof n.type !== 'string')[0].props.style).borderWidth ?? 0;
    expect(swatches.map(outline).map(w => w > 0)).toEqual([false, false, false, true]);
    const row = swatches[0].parent!;
    expect(StyleSheet.flatten(row.props.style).justifyContent).toBe('flex-end');
    const frame = (p: TestRenderer.ReactTestInstance) => StyleSheet.flatten(p.props.style).borderColor;
    expect(swatches.map(frame)).toEqual(['#ffffff', '#ffffff', '#000000', '#ffffff']);
    await pressLabel('White');
    expect(swatches.map(l => frame(byLabel(l.props.accessibilityLabel)!))).toEqual(['#ffffff', '#ffffff', '#ffffff', '#000000']);
    await pressText('Keep');
    await setUp(400, 400, ['Rule of thirds']);
    await pressText('Draw');
    expect(mockDevice.draws[0].opts.style).toEqual({penColor: 254, penWidth: LINE_WIDTHS.find(w => w.label === '0.5')!.units});
    expect(mockDevice.draws[0].opts.oldGuides).toBe('keep');
    // Put the rows back for the other tests: they are remembered while the plugin runs.
    await open(BUTTON_PICK_PANEL);
    await pressLabel('Line width');
    await pressLabel('0.1');
    await pressLabel('Light grey');
    await pressText('Replace');
  });

  it('the main page opens on line width 0.1, and a draw with nothing changed uses the pen width of 0.1', async () => {
    await open(BUTTON_PICK_PANEL);
    expect(byLabel('Line width')!.findAllByType(Text).map(t => t.props.children)).toEqual(['0.1', '▾']);
    await setUp(400, 400, ['Rule of thirds']);
    await pressText('Draw');
    expect(mockDevice.draws[0].opts.style.penWidth).toBe(LINE_WIDTHS.find(w => w.size === 0.1)!.units);
    expect(mockDevice.draws[0].opts.style.penWidth).toBe(192);
  });

  it('the first tap shows "Looking for the panel…", then selects the panel and opens no page; a tap outside every panel keeps its sentence', async () => {
    await open(BUTTON_PICK_PANEL);
    touch(400, 400);
    await settle();
    expect(texts()).toContain('Looking for the panel…');
    expect(onGuidePage()).toBe(false);
    await searchDone();
    expect(onGuidePage()).toBe(false);
    expect(selectedLine()).toBe('1 panel selected');
    // The box on "Sketch" is not ticked, so this tap is in no panel: today's sentence, and the selection stays.
    await tap(1300, 500);
    expect(texts()).toContain(WHOLE_PAGE_MESSAGE);
    expect(selectedLine()).toBe('1 panel selected');
    expect(onGuidePage()).toBe(false);
  });

  it('a tap made during a panel search changes no selection', async () => {
    await open(BUTTON_PICK_PANEL);
    // Each look at the clock moves it on a second, so the search seems to take seconds, as it did on the tablet.
    let clock = 1_000_000;
    const now = jest.spyOn(Date, 'now').mockImplementation(() => (clock += 1000));
    try {
      touch(400, 400, 5000);
      await settle();
      // A tap that arrives while the search waits for the screen.
      touch(1100, 1500, 5100);
      await settle();
      await searchDone();
      expect(selectedLine()).toBe('1 panel selected');
      expect(texts()).not.toContain(WHOLE_PAGE_MESSAGE);
      // A tap made during the search, which the device held back until the search ended: its time is inside the search.
      // Were it answered, it would take the panel out of the selection again.
      await tap(500, 500, 5900);
      expect(selectedLine()).toBe('1 panel selected');
      // A tap made after the search is answered: a second tap in the panel takes it out of the selection.
      await tap(500, 500, 60_000);
      expect(selectedLine()).toBe('No panel selected');
      expect(onGuidePage()).toBe(false);
    } finally {
      now.mockRestore();
    }
  });

  it('a search that still waits when the main page opens again selects nothing on the new page', async () => {
    await open(BUTTON_PICK_PANEL);
    touch(400, 400, 5000);
    act(() => mockPress!({id: BUTTON_PICK_PANEL}));
    await settle();
    await searchDone();
    layOut();
    const img = tree.root.findAllByType(Image)[0];
    if (img) {
      act(() => img.props.onLoad());
    }
    await settle();
    expect(onGuidePage()).toBe(false);
    expect(selectedLine()).toBe('No panel selected');
    expect(shades()).toBe(0);
  });

  it('a tap made while the page is read is kept and answered after the read', async () => {
    act(() => mockPress!({id: BUTTON_PICK_PANEL}));
    await settle();
    layOut();
    // The reads start once the picture is shown, so this tap comes before the walls are built.
    touch(400, 400, 100);
    await settle();
    const img = tree.root.findAllByType(Image)[0];
    if (img) {
      act(() => img.props.onLoad());
    }
    await settle();
    await searchDone();
    expect(onGuidePage()).toBe(false);
    expect(selectedLine()).toBe('1 panel selected');
  });

  it('the lasso button opens the main page with the panel under the middle of the lasso box selected, and no other page', async () => {
    mockDevice.lasso = {left: 300, top: 300, right: 340, bottom: 340};
    await open(BUTTON_COMPOSITION);
    await searchDone();
    expect(onGuidePage()).toBe(false);
    expect(selectedLine()).toBe('1 panel selected');
    expect(shades()).toBeGreaterThan(0);
    await pressRow('Guides');
    expect(texts()).toContain(GUIDE_PAGE_TITLE);
    await tickOnly(['Rule of thirds']);
    await back();
    await pressText('Draw');
    expect(mockDevice.draws[0].opts.targets).toHaveLength(1);
    expect(mockDevice.draws[0].opts.targets[0].rect).toEqual(expect.objectContaining({left: expect.any(Number)}));
    const rect = mockDevice.draws[0].opts.targets[0].rect as Rect;
    expect(rect.left).toBeLessThan(320);
    expect(rect.right).toBeGreaterThan(320);
    expect(rect.right).toBeLessThan(1000);
  });

  it('a second panel opens with the ticks of the panel set up last; each panel keeps its own', async () => {
    // A second box on Main Layer, so both panels are found with the starting ticks.
    mockDevice.elements = [...mockDevice.elements, ...box(40, 0, 1000, 200, 1700, 1000)];
    await open(BUTTON_PICK_PANEL);
    await setUp(400, 400, ['Golden section', 'Grid']);
    await guidesFor(1300, 500);
    expect(ticked()).toEqual(['Golden section', 'Grid']);
    await tickOnly(['Armature']);
    await back();
    await guidesFor(400, 400);
    expect(ticked()).toEqual(['Golden section', 'Grid']);
    await back();
    await guidesFor(1300, 500);
    expect(ticked()).toEqual(['Armature']);
    await tickOnly(['Rule of thirds']);
    await back();
  });

  it('two panels with different guides: the lines over the picture are those of panelsGuideLines, and one Draw puts both in and closes', async () => {
    mockDevice.elements = [...mockDevice.elements, ...box(40, 0, 1000, 200, 1700, 1000)];
    await open(BUTTON_PICK_PANEL);
    await setUp(400, 400, ['Rule of thirds']);
    await setUp(1300, 500, ['Grid', 'Centre and diagonals']);
    const drawn = pictureLines();
    expect(drawn.length).toBeGreaterThan(0);
    await pressText('Draw');
    expect(mockDevice.draws).toHaveLength(1);
    const {opts} = mockDevice.draws[0];
    expect(opts.targets).toHaveLength(2);
    // The same lines worked out here from the two panels and their settings, as the main page shows them at half size.
    const panelWith = (target: {rect: unknown; region: unknown}, guides: GuideId[]): GuidePanel =>
      guidePanelOf({bounds: target.rect as Rect, region: target.region as CellGrid}, {...defaultPanelSettings(), guides}, [], null);
    const lines = panelsGuideLines([panelWith(opts.targets[0], ['thirds']), panelWith(opts.targets[1], ['centre', 'grid'])]);
    expect(mockDevice.draws[0].lines).toEqual(lines);
    const segments = previewLines(lines, {left: 0, top: 0, right: 1920, bottom: 2560}, 0.5);
    const thickness = previewThickness(DEFAULT_WIDTH.units, 0.5);
    expect(drawn).toHaveLength(segments.length);
    segments.forEach((s, i) => {
      const b = segmentBox(s, thickness);
      const style = StyleSheet.flatten(drawn[i].props.style);
      expect([style.left, style.top, style.width, style.height]).toEqual([b.left, b.top, b.width, b.height]);
    });
    // Every line went in and undo works, so the plugin closes.
    await drawEnds();
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it('a panel whose guides were all unticked is left out of the draw and of Replace', async () => {
    mockDevice.elements = [...mockDevice.elements, ...box(40, 0, 1000, 200, 1700, 1000)];
    await open(BUTTON_PICK_PANEL);
    await setUp(400, 400, []);
    await setUp(1300, 500, ['Rule of thirds']);
    await pressText('Draw');
    const {opts} = mockDevice.draws[0];
    expect(opts.oldGuides).toBe('replace');
    expect(opts.targets).toHaveLength(1);
    expect((opts.targets[0].rect as Rect).left).toBeGreaterThan(900);
    expect(mockDevice.draws[0].lines).toHaveLength(4);
  });

  /** The device log lines that start with "CGTIME draw: outcome" or "CGTIME draw: failed". */
  const drawLog = () => (console.log as jest.Mock).mock.calls.map(c => String(c[0])).filter(l => /^CGTIME draw: (outcome|failed)/.test(l));

  it('after every draw the page closes with no sentence about the draw, and the log has its outcome (TASK-0030)', async () => {
    await open(BUTTON_PICK_PANEL);
    await setUp(400, 400, ['Rule of thirds']);
    await pressText('Draw');
    await drawEnds();
    expect(closed).toHaveBeenCalledTimes(1);
    expect(bandText()).toBe(DRAWING_MESSAGE);
    expect(drawLog()).toEqual(['CGTIME draw: outcome: drew 4 of 4 lines on Guides, old guides nothing, removed 0, undo works, reloaded yes, left on the guides layer no, 10 ms']);
  });

  it.each([
    ['Keep', {old: 'kept'}, 'old guides kept'],
    ['a partial draw', {failed: 1}, 'drew 3 of 4 lines'],
    ['undo refused', {undo: 'refused', reloaded: false}, 'undo refused, reloaded no'],
    ['undo blocked by strokes', {undo: 'strokes'}, 'undo strokes'],
    ['old guides not removed', {old: 'failed'}, 'old guides failed'],
    ['left on the guides layer', {leftOnLayer: true}, 'left on the guides layer yes'],
  ])('a draw with %s closes the page too, says nothing about it, and the log has the outcome', async (choice, report, logged) => {
    mockDevice.report = {...FULL_REPORT, ...report};
    await open(BUTTON_PICK_PANEL);
    if (choice === 'Keep') {
      await pressText('Keep');
    }
    await setUp(400, 400, ['Rule of thirds']);
    await pressText('Draw');
    await drawEnds();
    if (choice === 'Keep') {
      expect(mockDevice.draws[0].opts.oldGuides).toBe('keep');
      // The Old guides row goes back to Replace, which the other tests expect.
      await pressText('Replace');
    }
    expect(closed).toHaveBeenCalledTimes(1);
    expect(bandText()).toBe(DRAWING_MESSAGE);
    for (const gone of ['Done.', 'Kept the old guides', 'undo', 'did not take', 'You are on the layer', 'could not be removed']) {
      expect(texts()).not.toContain(gone);
    }
    expect(drawLog()).toHaveLength(1);
    expect(drawLog()[0]).toContain(logged);
  });

  it('a draw that throws closes the page, puts no sentence on it, and the log has the reason', async () => {
    mockDevice.drawError = new Error('The Supernote did not list the layers of this page, so nothing was drawn.');
    await open(BUTTON_PICK_PANEL);
    await setUp(400, 400, ['Rule of thirds']);
    await pressText('Draw');
    await drawEnds();
    expect(closed).toHaveBeenCalledTimes(1);
    expect(bandText()).toBe(DRAWING_MESSAGE);
    expect(texts()).not.toContain('did not list');
    expect(drawLog()).toEqual(['CGTIME draw: failed: The Supernote did not list the layers of this page, so nothing was drawn.']);
  });

  it('Draw is off, and the band says what to tap, until a panel has a guide; a panel with nothing ticked shows no lines', async () => {
    await open(BUTTON_PICK_PANEL);
    expect(drawButton().props.disabled).toBe(true);
    expect(bandText()).toBe('Tap a panel to choose its guides.');
    expect(texts()).not.toContain('No panel has a guide');
    await setUp(400, 400, []);
    expect(pictureLines()).toHaveLength(0);
    expect(shades()).toBe(0);
    expect(drawButton().props.disabled).toBe(true);
    // Clear all is off: no panel has a guide.
    expect(rowButtons()).toEqual([
      ['Guides', false],
      ['Clear All', false],
    ]);
    await guidesFor(400, 400);
    await tickOnly(['Rule of thirds']);
    await back();
    expect(drawButton().props.disabled).toBe(false);
    expect(bandText()).toBe('Draws guides in 1 panel.');
    expect(pictureLines()).toHaveLength(4);
  });

  it('Cancel on the main page closes the plugin and draws nothing; ‹ on the guide page draws nothing', async () => {
    await open(BUTTON_PICK_PANEL);
    await setUp(400, 400, ['Rule of thirds']);
    expect(mockDevice.draws).toHaveLength(0);
    await pressLabel('Cancel');
    expect(closed).toHaveBeenCalledTimes(1);
    expect(mockDevice.draws).toHaveLength(0);
  });

  it('ticking a layer finds its panels with no new read, and unticking it leaves that panel out of the draw', async () => {
    await open(BUTTON_PICK_PANEL);
    await tap(1300, 500);
    expect(onGuidePage()).toBe(false);
    expect(selectedLine()).toBe('No panel selected');
    await pressText('Panel layers');
    await pressText('Sketch');
    await back();
    await setUp(1300, 500, ['Rule of thirds']);
    await setUp(400, 400, ['Rule of thirds']);
    const both = pictureLines().length;
    expect(both).toBe(8);
    await pressText('Panel layers');
    await pressText('Sketch');
    await back();
    expect(pictureLines().length).toBe(4);
    expect(texts()).toContain('The guides of 1 panel are not drawn');
    // A warning of the band, in place of the sentence that says what Draw will do (TASK-0156).
    expect(bandText()).toBe('! The guides of 1 panel are not drawn: with these Panel layers its tap is in no panel.');
    expect([mockDevice.elementReads, mockDevice.templateReads]).toEqual([1, 1]);
  });

  it('with nothing ticked under Panel layers the whole page is selected, and a tap takes it out and back', async () => {
    await open(BUTTON_PICK_PANEL);
    // The ticks are remembered from one opening to the next, so this test puts them back at its end.
    await pressText('Panel layers');
    await pressText('Main Layer');
    await pressText('Panels');
    await pressText('Background Layer');
    await back();
    expect(texts()).toContain('Nothing is ticked, so the whole page is selected.');
    expect(selectedLine()).toBe('Whole page selected');
    await tap(1100, 1500);
    expect(selectedLine()).toBe('Nothing selected');
    await tap(1100, 1500);
    expect(selectedLine()).toBe('Whole page selected');
    await pressText('Guides');
    await tickOnly(['Rule of thirds']);
    await back();
    await pressText('Draw');
    expect(mockDevice.draws[0].opts.targets).toEqual([{rect: {left: 0, top: 0, right: 1920, bottom: 2560}, region: null}]);
    // A draw into the whole page closes the plugin too.
    await drawEnds();
    expect(closed).toHaveBeenCalledTimes(1);
    await pressText('Panel layers');
    await pressText('Main Layer');
    await pressText('Panels');
    await pressText('Background Layer');
    await back();
  });

  it('with no picture the panel lines are drawn and a tap and Guides still open the guide page', async () => {
    mockDevice.picture = null;
    await open(BUTTON_PICK_PANEL);
    expect(texts()).toContain('could not be shown');
    await guidesFor(400, 400);
    expect(onGuidePage()).toBe(true);
  });

  it('a cross sets where the spiral ends, in each panel with its own cross', async () => {
    mockDevice.elements = [...mockDevice.elements, ...cross(360, 420), ...box(40, 0, 1000, 200, 1700, 1000), ...cross(1500, 800, 60)];
    await open(BUTTON_PICK_PANEL);
    await setUp(600, 800, ['Golden spiral']);
    await setUp(1100, 300, ['Golden spiral']);
    await pressText('Draw');
    const {lines, opts} = mockDevice.draws[0];
    expect(opts.targets).toHaveLength(2);
    const ends = lines
      .map(l => (l.points as {x: number; y: number}[]) ?? [])
      .filter(p => p.length > 20)
      .map(p => p[p.length - 1]);
    expect(ends).toHaveLength(2);
    expect(ends[0].x).toBeLessThan(500);
    expect(ends[0].y).toBeLessThan(600);
    expect(ends[1].x).toBeGreaterThan(1350);
    expect(ends[1].y).toBeGreaterThan(600);
    // Put the guides back for the other tests.
    await open(BUTTON_PICK_PANEL);
    await setUp(400, 400, ['Rule of thirds']);
  });

  /** A cross of two lines as `cross` gives it, in a pen and with a tag as given. */
  const crossIn = (x: number, y: number, ref: number, pen: {penColor: number; penWidth?: number}, userData?: string) =>
    cross(x, y, ref).map(r => ({...r, el: {...r.el, userData, geometry: {...r.el.geometry, ...pen}}}));
  /** Opens the guide page of the panel at this point with the golden spiral alone ticked. */
  const spiralPage = async (x: number, y: number) => {
    await guidesFor(x, y);
    await tickOnly(['Golden spiral']);
  };

  it('two old guides with no tag that cross are no cross for the spiral, and a cross drawn by hand on the same layer still is (TASK-0143)', async () => {
    mockDevice.elements = [...mockDevice.elements, ...crossIn(360, 420, 30, {penColor: 201, penWidth: 100}), ...box(40, 0, 1000, 200, 1700, 1000), ...crossIn(1500, 800, 60, {penColor: 0, penWidth: 300})];
    await open(BUTTON_PICK_PANEL);
    await spiralPage(600, 800);
    expect(texts()).not.toContain(CROSS_USED_MESSAGE);
    expect((await openList('spiral', 'Fit')).labels).toEqual(['Fill panel', 'True shape']);
    await pressLabel('Close the list');
    await back();
    await spiralPage(1100, 300);
    expect(texts()).toContain(CROSS_USED_MESSAGE);
    // Put the guides back for the other tests.
    await back();
    await open(BUTTON_PICK_PANEL);
    await setUp(400, 400, ['Rule of thirds']);
  });

  it.each(['pg1|k3x9a2|guide', 'cg1|k3x9a2|thirds'])('two guides tagged %s that cross are no cross for the spiral', async tag => {
    mockDevice.elements = [...mockDevice.elements, ...crossIn(360, 420, 30, {penColor: 0, penWidth: 300}, tag)];
    await open(BUTTON_PICK_PANEL);
    await spiralPage(600, 800);
    expect(texts()).not.toContain(CROSS_USED_MESSAGE);
    await back();
    await open(BUTTON_PICK_PANEL);
    await setUp(400, 400, ['Rule of thirds']);
  });

  // ---- Select panels, then Guides, Clear or Clear all (TASK-0024) -------------------------------------------------------

  /** Three panels on Main Layer: A at the top left, B at the top right and C across the bottom. */
  const threePanels = () => {
    mockDevice.elements = [...mockDevice.elements, ...box(40, 0, 1000, 200, 1700, 1000), ...box(50, 0, 200, 1200, 1700, 2400)];
  };
  const previewPanel = () => byTestId('preview-panel').find(n => n.type === View)!;

  it('a tap shades the panel, opens no page and updates the selection row; a second tap takes the shade away', async () => {
    mockDevice.elements = [...mockDevice.elements, ...box(40, 0, 1000, 200, 1700, 1000)];
    await open(BUTTON_PICK_PANEL);
    expect(selectedLine()).toBe('No panel selected');
    expect(shades()).toBe(0);
    await tap(400, 400);
    expect(onGuidePage()).toBe(false);
    expect(selectedLine()).toBe('1 panel selected');
    const one = shades();
    expect(one).toBeGreaterThan(0);
    await tap(1300, 500);
    expect(selectedLine()).toBe('2 panels selected');
    expect(shades()).toBeGreaterThan(one);
    // A second tap anywhere in a selected panel takes it out of the selection.
    await tap(700, 900);
    expect(selectedLine()).toBe('1 panel selected');
    await tap(1400, 700);
    expect(selectedLine()).toBe('No panel selected');
    expect(shades()).toBe(0);
    expect(onGuidePage()).toBe(false);
  });

  it('the selection row sits directly under the picture, above Panel layers', async () => {
    await open(BUTTON_PICK_PANEL);
    const order = tree.root.findAll(
      n => typeof n.type !== 'string' && (n.type === Image || (n.type === View && n.props.testID === 'selection-row') || (n.type === Text && [n.props.children].flat().join('') === 'Panel layers')),
    );
    expect(order.map(n => (n.type === Image ? 'picture' : n.type === View ? 'selection' : 'Panel layers'))).toEqual(['picture', 'selection', 'Panel layers']);
    expect(selectedLine()).toBe('No panel selected');
    expect(rowButtons()).toEqual([
      ['Guides', false],
      ['Clear All', false],
    ]);
  });

  it('lines stay over a panel with guides whether it is selected or not', async () => {
    await open(BUTTON_PICK_PANEL);
    await setUp(400, 400, ['Rule of thirds']);
    expect(pictureLines()).toHaveLength(4);
    await tap(400, 400);
    expect(selectedLine()).toBe('1 panel selected');
    expect(pictureLines()).toHaveLength(4);
    await tap(400, 400);
    expect(selectedLine()).toBe('No panel selected');
    expect(pictureLines()).toHaveLength(4);
  });

  it('Guides with one panel opens "Guides For This Panel" with that panel cut out of the picture', async () => {
    await open(BUTTON_PICK_PANEL);
    await guidesFor(400, 400);
    expect(texts()).toContain(GUIDE_PAGE_TITLE);
    expect(previewPanel().findAllByType(Image)).toHaveLength(1);
    expect(byTestId('preview-shape')).toHaveLength(0);
    expect(texts()).not.toContain(SEVERAL_PANELS_SENTENCE);
    await tickOnly(['Rule of thirds']);
    await back();
  });

  it('Guides with three panels opens "Guides For 3 Panels" with a plain preview in the first panel\'s shape and the sentence under it', async () => {
    threePanels();
    await open(BUTTON_PICK_PANEL);
    // B first, so the preview has B's shape: about as wide as it is high, unlike A or C.
    await tap(1300, 500);
    await tap(400, 400);
    await tap(900, 1800);
    expect(selectedLine()).toBe('3 panels selected');
    await pressRow('Guides');
    expect(texts()).toContain('Guides For 3 Panels');
    expect(texts()).not.toContain(GUIDE_PAGE_TITLE);
    // No picture of the page; the panel's shape in white, and the sentence under the preview.
    expect(previewPanel().findAllByType(Image)).toHaveLength(0);
    expect(byTestId('preview-shape').length).toBeGreaterThan(0);
    expect(texts()).toContain(SEVERAL_PANELS_SENTENCE);
    // The sentence sits right under the preview, above the list of guides.
    const holder = byTestId('guide-preview').find(n => n.type === View)!;
    const under = holder.findAll(n => typeof n.type !== 'string' && (n.props.testID === 'preview' || n.props.testID === 'several-sentence'));
    expect(under.map(n => n.props.testID)).toEqual(['preview', 'several-sentence']);
    const style = StyleSheet.flatten(previewPanel().props.style);
    const ratio = style.width / style.height;
    // B with the preview's margin is about 732 by 832 page pixels; A is 632 by 832 and C 1532 by 1232.
    expect(ratio).toBeCloseTo(732 / 832, 1);
    await tickOnly(['Rule of thirds']);
    await back();
  });

  it('‹ applies the settings to every selected panel, each its own copy, clears the selection and shows their lines', async () => {
    threePanels();
    await open(BUTTON_PICK_PANEL);
    await tap(400, 400);
    await tap(1300, 500);
    await tap(900, 1800);
    await pressRow('Guides');
    await tickOnly(['Centre and diagonals']);
    await back();
    expect(selectedLine()).toBe('No panel selected');
    expect(shades()).toBe(0);
    expect(onGuidePage()).toBe(false);
    const all = pictureLines().length;
    expect(all).toBeGreaterThan(0);
    // Each panel has its own copy: B changed alone leaves A and C as they were.
    await guidesFor(1300, 500);
    expect(texts()).toContain(GUIDE_PAGE_TITLE);
    expect(ticked()).toEqual(['Centre and diagonals']);
    await tickOnly(['Rule of thirds']);
    await back();
    await guidesFor(400, 400);
    expect(ticked()).toEqual(['Centre and diagonals']);
    await back();
    await pressText('Draw');
    const {lines, opts} = mockDevice.draws[0];
    expect(opts.targets).toHaveLength(3);
    const guidesOf = (t: {rect: unknown}) => ((t.rect as Rect).left > 900 ? (['thirds'] as GuideId[]) : (['centre'] as GuideId[]));
    const expected = panelsGuideLines(opts.targets.map(t => guidePanelOf({bounds: t.rect as Rect, region: t.region as CellGrid}, panelSettings({guides: guidesOf(t)}), [], null)));
    expect(lines).toEqual(expected);
  });

  it('‹ with nothing ticked leaves the selected panels without guides', async () => {
    mockDevice.elements = [...mockDevice.elements, ...box(40, 0, 1000, 200, 1700, 1000)];
    await open(BUTTON_PICK_PANEL);
    await setUp(400, 400, ['Rule of thirds']);
    await tap(400, 400);
    await tap(1300, 500);
    await pressRow('Guides');
    await tickOnly([]);
    await back();
    expect(pictureLines()).toHaveLength(0);
    expect(drawButton().props.disabled).toBe(true);
    expect(bandText()).toBe('Tap a panel to choose its guides.');
  });

  it('Clear and Clear all are on and off as the rules say, and change no element on the note', async () => {
    mockDevice.elements = [...mockDevice.elements, ...box(40, 0, 1000, 200, 1700, 1000)];
    await open(BUTTON_PICK_PANEL);
    expect(rowButtons()).toEqual([
      ['Guides', false],
      ['Clear All', false],
    ]);
    await setUp(400, 400, ['Rule of thirds']);
    expect(rowButtons()).toEqual([
      ['Guides', false],
      ['Clear All', true],
    ]);
    // B has no guide: Clear reads Clear and is off.
    await tap(1300, 500);
    expect(rowButtons()).toEqual([
      ['Guides', true],
      ['Clear', false],
    ]);
    await tap(400, 400);
    expect(rowButtons()).toEqual([
      ['Guides', true],
      ['Clear', true],
    ]);
    await pressRow('Clear');
    expect(selectedLine()).toBe('No panel selected');
    expect(pictureLines()).toHaveLength(0);
    expect(rowButtons()).toEqual([
      ['Guides', false],
      ['Clear All', false],
    ]);
    // Clear takes away only the selected panels' guides.
    await setUp(400, 400, ['Rule of thirds']);
    await setUp(1300, 500, ['Rule of thirds']);
    expect(pictureLines()).toHaveLength(8);
    await tap(400, 400);
    await pressRow('Clear');
    expect(pictureLines()).toHaveLength(4);
    await pressRow('Clear All');
    expect(pictureLines()).toHaveLength(0);
    expect(drawButton().props.disabled).toBe(true);
    // Nothing was drawn on the note or taken from it, and the plugin is still open.
    expect(mockDevice.draws).toHaveLength(0);
    expect(closed).not.toHaveBeenCalled();
    // The panel set up last is unchanged: a panel with no guide opens with its ticks.
    await guidesFor(1300, 500);
    expect(ticked()).toEqual(['Rule of thirds']);
    await back();
  });

  it('Draw with a selection draws every panel with guides and closes', async () => {
    mockDevice.elements = [...mockDevice.elements, ...box(40, 0, 1000, 200, 1700, 1000)];
    await open(BUTTON_PICK_PANEL);
    await setUp(400, 400, ['Rule of thirds']);
    await setUp(1300, 500, ['Rule of thirds']);
    await tap(400, 400);
    expect(selectedLine()).toBe('1 panel selected');
    await pressText('Draw');
    expect(mockDevice.draws).toHaveLength(1);
    expect(mockDevice.draws[0].opts.targets).toHaveLength(2);
    await drawEnds();
    expect(closed).toHaveBeenCalledTimes(1);
  });

  // ---- Clear takes away guides already drawn on the note (TASK-0028) ----------------------------------------------------

  /** A line this plugin drew: tagged, numbered, on a layer (3 is "Guides"). */
  const drawnLine = (num: number, layerNum: number, x0: number, y0: number, x1: number, y1: number, userData = 'cg1|aaaaaa|thirds') => {
    const points = [{x: x0, y: y0}, {x: x1, y: y1}];
    return {ref: num, el: {layerNum, numInPage: num, userData, geometry: {points, penColor: 0}}, points, white: false, order: num, straight: true};
  };
  /** The thirds of a rectangle as four drawn lines, numbered from `num`. */
  const drawnThirds = (num: number, layerNum: number, l: number, t: number, r: number, b: number) => {
    const x1 = l + (r - l) / 3;
    const x2 = l + (2 * (r - l)) / 3;
    const y1 = t + (b - t) / 3;
    const y2 = t + (2 * (b - t)) / 3;
    return [drawnLine(num, layerNum, x1, t + 30, x1, b - 30), drawnLine(num + 1, layerNum, x2, t + 30, x2, b - 30), drawnLine(num + 2, layerNum, l + 30, y1, r - 30, y1), drawnLine(num + 3, layerNum, l + 30, y2, r - 30, y2)];
  };
  /** Panel A (200-800 by 200-1000) and panel B (1000-1700 by 200-1000) on Main Layer, and the layer "Guides". */
  const twoPanelsWithGuidesLayer = () => {
    mockDevice.guidesLayer = true;
    mockDevice.elements = [...mockDevice.elements, ...box(40, 0, 1000, 200, 1700, 1000)];
  };
  /** The same guides as pen strokes, as the page read gives them: no `geometry`, the points in `guidePoints`. */
  const asStrokes = (els: ReturnType<typeof drawnLine>[]) =>
    els.map(r => ({...r, straight: false, el: {...r.el, geometry: null, stroke: {penColor: 0}, guidePoints: r.points}}) as unknown as ReturnType<typeof drawnLine>);
  const inA = () => drawnThirds(500, 3, 200, 200, 800, 1000);
  const inB = () => drawnThirds(600, 3, 1000, 200, 1700, 1000);
  const numsOf = (els: {el: {numInPage: number}}[]) => els.map(r => r.el.numInPage);

  /** The white paint over the picture: one view per straight piece. */
  const paintLines = () => tree.root.findAll(n => n.props.testID === 'paint-line' && n.type === View);
  /** The view that cuts a piece of paint off: the nearest host view above it. */
  const clipOf = (v: TestRenderer.ReactTestInstance) => {
    let up = v.parent!;
    while (up.type !== View) {
      up = up.parent!;
    }
    return up;
  };
  const clipBox = (v: TestRenderer.ReactTestInstance) => StyleSheet.flatten(v.props.style) as {left: number; top: number; width: number; height: number; overflow?: string};
  /** Every piece of paint sits in a clip that hides what reaches past it; gives the clips as rectangles on the page. */
  const paintClips = (testID = 'paint-line-clip') => tree.root.findAll(n => n.props.testID === testID && n.type === View).map(clipBox);
  const onPage = (c: {left: number; top: number; width: number; height: number}) => ({left: c.left * 2, top: c.top * 2, right: (c.left + c.width) * 2, bottom: (c.top + c.height) * 2});
  /** The order in which the picture's paint, shades and new lines are laid: a later view lies on top. */
  const layering = () =>
    tree.root
      .findAll(n => n.type === View && ['paint-line', 'shade', 'picture-line'].includes(n.props.testID))
      .map(n => n.props.testID);
  /** The middle of a piece of paint, in screen units, rounded; the picture is half the page's size. */
  const middleOf = (v: TestRenderer.ReactTestInstance) => {
    const s = StyleSheet.flatten(v.props.style) as {left: number; top: number; width: number; height: number};
    // A piece of paint is placed inside the view that cuts it off.
    const c = clipBox(clipOf(v));
    return {x: Math.round(c.left + s.left + s.width / 2), y: Math.round(c.top + s.top + s.height / 2)};
  };
  const middlesOf = (els: {points: {x: number; y: number}[]}[]) => els.map(r => ({x: Math.round((r.points[0].x + r.points[1].x) / 4), y: Math.round((r.points[0].y + r.points[1].y) / 4)}));
  const drawOpts = (k: number) => mockDevice.draws[k].opts as unknown as {targets: {rect: Rect}[]; cleared: {rect: Rect}[]; oldGuides: string};

  const guideKinds = [['straight lines', (els: ReturnType<typeof drawnLine>[]) => els], ['pen strokes', asStrokes]] as const;

  it.each(guideKinds)('Clear on a panel whose guides are drawn as %s makes no device call: the selection empties, Draw turns on, and white paint covers those guides', async (_kind, as) => {
    twoPanelsWithGuidesLayer();
    mockDevice.elements = [...mockDevice.elements, ...as(inA()), ...as(inB())];
    await open(BUTTON_PICK_PANEL);
    // Nothing is set up in this opening, yet Clear all is on, and Clear on panel A. Draw is off.
    expect(rowButtons()).toEqual([
      ['Guides', false],
      ['Clear All', true],
    ]);
    expect(drawButton().props.disabled).toBe(true);
    expect(paintLines()).toHaveLength(0);
    await tap(400, 400);
    expect(rowButtons()).toEqual([
      ['Guides', true],
      ['Clear', true],
    ]);
    await pressRow('Clear');
    // No device call, no new read of the note, and the plugin stays open.
    expect(mockDevice.clears).toEqual([]);
    expect(mockDevice.draws).toEqual([]);
    expect(closed).not.toHaveBeenCalled();
    expect([mockDevice.elementReads, mockDevice.pictureReads]).toEqual([1, 1]);
    expect(selectedLine()).toBe('No panel selected');
    expect(drawButton().props.disabled).toBe(false);
    expect(bandText()).toBe('Removes the guides from 1 panel.');
    // The paint lies on exactly A's four drawn guides, in white, wider than a line of the draw.
    expect(paintLines().map(middleOf)).toEqual(middlesOf(inA()));
    expect(paintLines().every(v => StyleSheet.flatten(v.props.style).backgroundColor === '#ffffff')).toBe(true);
    expect(StyleSheet.flatten(paintLines()[0].props.style).height).toBe(paintThickness(DEFAULT_WIDTH.units, 0.5));
    expect(paintThickness(DEFAULT_WIDTH.units, 0.5)).toBeGreaterThan(previewThickness(DEFAULT_WIDTH.units, 0.5));
    expect(pictureLines()).toHaveLength(0);
    // A is cleared, so selected again Clear is off; B still holds its guides, so Clear all is on.
    await tap(400, 400);
    expect(rowButtons()[1]).toEqual(['Clear', false]);
    await tap(400, 400);
    expect(rowButtons()[1]).toEqual(['Clear All', true]);
    // With nothing ticked on its guide page, A stays cleared.
    await setUp(400, 400, []);
    expect(drawButton().props.disabled).toBe(false);
    expect(paintLines()).toHaveLength(4);
    expect(mockDevice.clears).toEqual([]);
  });

  it("Draw after that Clear asks the device to remove exactly that panel's tagged lines, draws nothing and closes", async () => {
    twoPanelsWithGuidesLayer();
    mockDevice.elements = [...mockDevice.elements, ...inA(), ...inB()];
    await open(BUTTON_PICK_PANEL);
    await tap(400, 400);
    await pressRow('Clear');
    // While the device works, the page says so with the bar and takes no tap.
    let release = () => {};
    mockDevice.clearGate = new Promise<void>(resolve => {
      release = resolve;
    });
    let pending: Promise<void> = Promise.resolve();
    act(() => {
      pending = drawButton().props.onPress();
    });
    await settle();
    expect(bandText()).toMatch(new RegExp(REMOVING_GUIDES_LABEL + ' [■□]{20}'));
    expect(texts().startsWith('Clearing… | ')).toBe(true);
    expect([byLabel('Cancel')!.props.disabled, drawButton().props.disabled]).toEqual([true, true]);
    expect(rowButtons()).toEqual([
      ['Guides', false],
      ['Clear All', false],
    ]);
    release();
    await act(async () => {
      await pending;
    });
    await settle();
    // One call, on the layer Guides, for panel A alone; it took exactly A's four tagged lines. Nothing was drawn.
    expect(mockDevice.clears).toHaveLength(1);
    expect(mockDevice.clears[0].layerId).toBe(3);
    expect(mockDevice.clears[0].targets).toHaveLength(1);
    expect((mockDevice.clears[0].targets[0].rect as Rect).right).toBeLessThan(900);
    expect(mockDevice.removed).toEqual(numsOf(inA()));
    expect(mockDevice.draws).toEqual([]);
    await drawEnds();
    expect(closed).toHaveBeenCalledTimes(1);
    expect((console.log as jest.Mock).mock.calls.map(c => String(c[0]))).toContain(
      'CGTIME draw: outcome: drew 0 lines, removed 4 old guides, undo works, reloaded yes, left on the guides layer no',
    );
  });

  it.each(['Replace', 'Keep'])("one panel cleared and another given guides: one Draw takes the first panel's guides and draws the second's (%s)", async choice => {
    twoPanelsWithGuidesLayer();
    mockDevice.elements = [...mockDevice.elements, ...inA(), ...inB()];
    await open(BUTTON_PICK_PANEL);
    await pressText(choice);
    await tap(400, 400);
    await pressRow('Clear');
    await setUp(1300, 500, ['Rule of thirds']);
    expect(paintLines()).toHaveLength(4);
    expect(pictureLines()).toHaveLength(4);
    await pressText('Draw');
    // The Old guides row goes back to Replace, which the other tests expect.
    await pressText('Replace');
    expect(mockDevice.clears).toEqual([]);
    expect(mockDevice.draws).toHaveLength(1);
    const o = drawOpts(0);
    expect(o.oldGuides).toBe(choice.toLowerCase());
    expect(o.cleared).toHaveLength(1);
    expect(o.cleared[0].rect.right).toBeLessThan(900);
    expect(o.targets).toHaveLength(1);
    expect(o.targets[0].rect.left).toBeGreaterThan(900);
    expect(mockDevice.draws[0].lines).toHaveLength(4);
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it('a cleared panel that then gets guides stays cleared, with Keep picked too', async () => {
    twoPanelsWithGuidesLayer();
    mockDevice.elements = [...mockDevice.elements, ...inA()];
    await open(BUTTON_PICK_PANEL);
    await pressText('Keep');
    await tap(400, 400);
    await pressRow('Clear');
    await setUp(400, 400, ['Rule of thirds']);
    // Its drawn guides stay painted over, under the new guides' lines.
    expect(paintLines()).toHaveLength(4);
    expect(pictureLines()).toHaveLength(4);
    await pressText('Draw');
    await pressText('Replace');
    const o = drawOpts(0);
    expect(o.oldGuides).toBe('keep');
    expect(o.cleared.map(t => t.rect.right < 900)).toEqual([true]);
    expect(o.targets.map(t => t.rect.right < 900)).toEqual([true]);
  });

  it('the guide page of one cleared panel paints its drawn guides over in white too; a panel not cleared shows them as before', async () => {
    twoPanelsWithGuidesLayer();
    mockDevice.elements = [...mockDevice.elements, ...inA(), ...inB()];
    await open(BUTTON_PICK_PANEL);
    const previewPaint = () => tree.root.findAll(n => n.props.testID === 'preview-paint' && n.type === View);
    // Before any Clear, A's guide page paints nothing.
    await guidesFor(400, 400);
    expect(previewPaint()).toHaveLength(0);
    await back();
    await tap(400, 400);
    await pressRow('Clear');
    await guidesFor(400, 400);
    expect(onGuidePage()).toBe(true);
    // A's four drawn guides are painted white, under the preview's own lines, and nothing changed on the note.
    expect(previewPaint()).toHaveLength(4);
    expect(previewPaint().every(v => StyleSheet.flatten(v.props.style).backgroundColor === '#ffffff')).toBe(true);
    const views = tree.root.findAll(n => (n.props.testID === 'preview-paint' || n.props.testID === 'preview-line') && n.type === View).map(n => n.props.testID);
    expect(views.indexOf('preview-line')).toBeGreaterThan(views.lastIndexOf('preview-paint'));
    // The preview's paint is cut off at the panel too: its clips lie inside the panel's place in the preview's frame.
    const clips = paintClips('preview-paint-clip');
    expect(clips.length).toBeGreaterThan(0);
    expect(clips.every(c => c.overflow === 'hidden')).toBe(true);
    const frame = clipBox(byTestId('preview-panel').find(n => n.type === View)!);
    expect(clips.every(c => c.left > 0 && c.top > 0 && c.left + c.width < frame.width && c.top + c.height < frame.height)).toBe(true);
    await back();
    // B is not cleared: its preview paints nothing.
    await guidesFor(1300, 500);
    expect(previewPaint()).toHaveLength(0);
    await back();
    // Two panels at once give a plain preview with no picture, so nothing is painted there.
    await tap(400, 400);
    await guidesFor(1300, 500);
    expect(previewPaint()).toHaveLength(0);
    await back();
    expect(mockDevice.clears).toEqual([]);
    expect(mockDevice.draws).toEqual([]);
  });

  it('the paint of cleared panels lies under the grey of a selection and under the new lines, and shows only inside those panels', async () => {
    twoPanelsWithGuidesLayer();
    mockDevice.elements = [...mockDevice.elements, ...inA(), ...inB()];
    await open(BUTTON_PICK_PANEL);
    await tap(400, 400);
    await pressRow('Clear');
    await setUp(1300, 500, ['Rule of thirds']);
    await tap(400, 400);
    const order = layering();
    expect(order).toEqual([...Array(4).fill('paint-line'), 'shade', ...Array(4).fill('picture-line')]);
    // Panel A is 200-800 by 200-1000: no clip reaches past it, and each clip cuts its paint off.
    for (const c of paintClips()) {
      expect(c.overflow).toBe('hidden');
      const r = onPage(c);
      expect([r.left >= 200, r.top >= 200, r.right <= 800, r.bottom <= 1000]).toEqual([true, true, true, true]);
    }
    expect(paintLines().every(v => clipBox(clipOf(v)).overflow === 'hidden')).toBe(true);
    // Both panels cleared: each panel's paint is inside its own rectangles, and holds only its own guides.
    await tap(400, 400);
    await pressRow('Clear All');
    const clips = paintClips().map(onPage);
    expect(clips).toHaveLength(2);
    expect(clips.map(r => (r.right <= 800 ? 'A' : r.left >= 1000 ? 'B' : 'outside'))).toEqual(['A', 'B']);
    expect(paintLines()).toHaveLength(8);
  });

  it('the paint of a slanted panel is cut off at each of the rectangles its grey is made of', async () => {
    mockDevice.guidesLayer = true;
    mockDevice.elements = [line(10, 0, 200, 200, 800, 400), line(11, 0, 800, 400, 800, 1000), line(12, 0, 800, 1000, 200, 800), line(13, 0, 200, 800, 200, 200), drawnLine(500, 3, 300, 250, 700, 950)];
    await open(BUTTON_PICK_PANEL);
    await tap(500, 600);
    const grey = tree.root.findAll(n => n.props.testID === 'shade' && n.type === View).map(clipBox);
    expect(grey.length).toBeGreaterThan(5);
    await pressRow('Clear');
    const clips = paintClips();
    const key = (r: {left: number; top: number; width: number; height: number}) => [r.left, r.top, r.width, r.height].map(n => n.toFixed(3)).join();
    expect(clips.length).toBeGreaterThan(5);
    expect(clips.every(c => c.overflow === 'hidden' && grey.map(key).includes(key(c)))).toBe(true);
    // Only the rectangles the guide can reach get a view, and each holds that one piece.
    expect(clips.length).toBeLessThan(grey.length);
    expect(paintLines()).toHaveLength(clips.length);
  });

  it('the grey is one even shade, and where its rectangles meet the upper one is a screen pixel longer, as is its paint', async () => {
    mockDevice.guidesLayer = true;
    mockDevice.elements = [line(10, 0, 200, 200, 800, 400), line(11, 0, 800, 400, 800, 1000), line(12, 0, 800, 1000, 200, 800), line(13, 0, 200, 800, 200, 200), drawnLine(500, 3, 300, 250, 700, 950), ...box(20, 0, 60, 1100, 1860, 2500)];
    await open(BUTTON_PICK_PANEL);
    const greys = () => tree.root.findAll(n => n.props.testID === 'shades' && n.type === View);
    // With nothing picked there is no grey view at all.
    expect(greys()).toHaveLength(0);
    await tap(500, 600);
    const [grey] = greys();
    expect(greys()).toHaveLength(1);
    expect(StyleSheet.flatten(grey.props.style).opacity).toBe(0.3);
    expect([grey.props.pointerEvents, grey.props.needsOffscreenAlphaCompositing]).toEqual(['none', true]);
    const rects = grey.findAll(n => n.props.testID === 'shade' && n.type === View);
    expect(rects.map(v => StyleSheet.flatten(v.props.style).backgroundColor)).toEqual(rects.map(() => '#000000'));
    // One screen pixel is 1 / PixelRatio.get() units.
    const pixel = 1 / PixelRatio.get();
    const boxes = rects.map(clipBox).sort((a, b) => a.top - b.top);
    const overlaps = boxes.slice(1).map((b, i) => boxes[i].top + boxes[i].height - b.top);
    expect(overlaps).toEqual(overlaps.map(() => pixel));
    // The panel's lower edge has no rectangle under it and is not moved: the grey ends where it did.
    const last = boxes[boxes.length - 1];
    expect(Number.isInteger(last.top + last.height)).toBe(true);
    await pressRow('Clear');
    const clips = paintClips().sort((a, b) => a.top - b.top);
    expect(clips.every(c => boxes.some(b => b.top === c.top && b.height === c.height))).toBe(true);
  });

  it('Cancel after Clear makes no device call that changes the note', async () => {
    twoPanelsWithGuidesLayer();
    mockDevice.elements = [...mockDevice.elements, ...inA(), ...inB()];
    await open(BUTTON_PICK_PANEL);
    await pressRow('Clear All');
    await pressLabel('Cancel');
    expect(closed).toHaveBeenCalledTimes(1);
    expect(mockDevice.clears).toEqual([]);
    expect(mockDevice.draws).toEqual([]);
    expect(mockDevice.removed).toEqual([]);
  });

  it.each(guideKinds)('Clear all marks every panel with drawn %s; Draw then takes the tagged ones on the picked layer and nothing else', async (_kind, as) => {
    twoPanelsWithGuidesLayer();
    const [untagged, otherLayer] = as([drawnLine(700, 3, 300, 300, 500, 300, ''), drawnLine(701, 0, 1100, 300, 1300, 300)]);
    mockDevice.elements = [...mockDevice.elements, ...as(inA()), ...as(inB()), untagged, otherLayer];
    await open(BUTTON_PICK_PANEL);
    await pressRow('Clear All');
    expect(mockDevice.clears).toEqual([]);
    expect(paintLines().map(middleOf)).toEqual(middlesOf([...inA(), ...inB()]));
    expect(rowButtons()).toEqual([
      ['Guides', false],
      ['Clear All', false],
    ]);
    expect(drawButton().props.disabled).toBe(false);
    await pressText('Draw');
    expect(mockDevice.clears).toHaveLength(1);
    expect(mockDevice.clears[0].targets).toHaveLength(2);
    expect([...mockDevice.removed].sort((a, b) => a - b)).toEqual([...numsOf(inA()), ...numsOf(inB())]);
    expect(mockDevice.elements).toEqual(expect.arrayContaining([untagged, otherLayer]));
    expect(mockDevice.draws).toEqual([]);
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it('when the removal at Draw fails or throws, the page still closes with no sentence, and the log has the outcome', async () => {
    twoPanelsWithGuidesLayer();
    mockDevice.elements = [...mockDevice.elements, ...inA()];
    mockDevice.clearOutcome = {removed: 0, failed: true, undo: 'refused', reloaded: true, leftOnLayer: false, layerName: 'Guides'};
    await open(BUTTON_PICK_PANEL);
    await tap(400, 400);
    await pressRow('Clear');
    await pressText('Draw');
    await drawEnds();
    expect(closed).toHaveBeenCalledTimes(1);
    expect(bandText()).toBe(REMOVING_GUIDES_LABEL);
    expect(drawLog()).toEqual(['CGTIME draw: outcome: drew 0 lines, removed 0 old guides, some could not be removed, undo refused, reloaded yes, left on the guides layer no']);
    // The note is not read again: the page closed.
    expect([mockDevice.elementReads, mockDevice.pictureReads]).toEqual([1, 1]);
    // A thrown error goes to the log too, and the page closes again.
    closed.mockClear();
    (console.log as jest.Mock).mockClear();
    mockDevice.clearOutcome = new Error(CLEAR_FAILED_MESSAGE);
    await pressText('Draw');
    await drawEnds();
    expect(closed).toHaveBeenCalledTimes(1);
    expect(bandText()).toBe(REMOVING_GUIDES_LABEL);
    expect(mockDevice.clears).toHaveLength(2);
    expect(drawLog()).toEqual(['CGTIME draw: failed: ' + CLEAR_FAILED_MESSAGE]);
  });

  it('Clear on a panel with only a set-up makes no device call', async () => {
    twoPanelsWithGuidesLayer();
    mockDevice.elements = [...mockDevice.elements, ...inB()];
    await open(BUTTON_PICK_PANEL);
    await setUp(400, 400, ['Rule of thirds']);
    await tap(400, 400);
    await pressRow('Clear');
    expect(mockDevice.clears).toEqual([]);
    expect([mockDevice.elementReads, mockDevice.pictureReads]).toEqual([1, 1]);
    expect(pictureLines()).toHaveLength(0);
  });

  it('guides on another layer than the picked one do not turn Clear on', async () => {
    twoPanelsWithGuidesLayer();
    mockDevice.elements = [...mockDevice.elements, ...drawnThirds(500, 1, 200, 200, 800, 1000)];
    await open(BUTTON_PICK_PANEL);
    expect(rowButtons()[1]).toEqual(['Clear All', false]);
    await tap(400, 400);
    expect(rowButtons()[1]).toEqual(['Clear', false]);
  });

  it('the main page fits a screen 1365 high with the picture at least 600 high (heights from the styles)', async () => {
    await open(BUTTON_PICK_PANEL);
    const flat = (n: TestRenderer.ReactTestInstance) => StyleSheet.flatten(n.props.style) ?? {};
    // A text with no lineHeight of its own takes about 1.17 times its font size on Android; rounded up.
    const lineOf = (s: {fontSize?: number; lineHeight?: number; minHeight?: number}) => Math.max(s.minHeight ?? 0, s.lineHeight ?? Math.ceil((s.fontSize ?? 14) * 1.17));
    const vertical = (s: Record<string, number>) => 2 * (s.paddingVertical ?? s.padding ?? 0) + (s.paddingTop ?? 0) + (s.paddingBottom ?? 0) + (s.borderBottomWidth ?? 0) + 2 * (s.borderWidth ?? 0);
    const title = tree.root.findAll(n => n.type === View && flat(n).height === 72 && flat(n).backgroundColor === '#000000')[0];
    const area = tree.root.findAllByType(View).find(v => v.props.onLayout && flat(v).alignItems === 'center')!;
    const sel = selectionRow();
    const selText = sel.findAllByType(Text)[0];
    const selButton = sel.findAllByType(Pressable)[0];
    const selection = vertical(flat(sel) as never) + Math.max(lineOf(flat(selText)), flat(selButton).minHeight);
    // The tallest control in a row: the colour swatch, 44 high in a frame with padding 3 and a border of 4.
    const tallestControl = 44 + 2 * 3 + 2 * 4;
    const rows = tree.root.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'SettingRow');
    expect(rows).toHaveLength(5);
    const rowHeights = rows.map(r => {
      const outer = r.findAll(n => typeof n.type !== 'string' && (n.type === View || n.type === Pressable))[0];
      const [name, description] = r.findAllByType(Text);
      const textColumn = Math.max(44, lineOf(flat(name)) + flat(description).marginTop + lineOf(flat(description)));
      return vertical(flat(outer) as never) + Math.max(textColumn, tallestControl);
    });
    // The rows are the lowest thing on the page, with room under the last one.
    expect(tree.root.findAllByType(View).filter(v => flat(v).paddingBottom === BOTTOM_ROOM)).toHaveLength(1);
    const taken = flat(title).height + flat(band()).minHeight + flat(area).marginTop + selection + rowHeights.reduce((x, y) => x + y, 0) + BOTTOM_ROOM;
    const picture = 1365 - taken;
    expect({selection, rows: rowHeights, band: flat(band()).minHeight, taken, picture}).toEqual({selection: 65, rows: [91, 91, 91, 91, 91], band: 73, taken: 705, picture: 660});
    expect(picture).toBeGreaterThanOrEqual(600);
  });

  describe('every page of the composition half, upright (TASK-0169) and sideways (TASK-0176)', () => {
    const windowOf = (width: number, height: number) => {
      const win = {width, height, scale: 1, fontScale: 1};
      act(() => Dimensions.set({window: win, screen: win}));
    };
    let usual: ReturnType<typeof Dimensions.get>;
    beforeAll(() => {
      usual = Dimensions.get('window');
    });
    afterEach(() => act(() => Dimensions.set({window: usual, screen: usual})));
    const seen = (width: number, height: number) => measure(tree.toJSON() as unknown as HostNode, width, height);
    /** Gives the picture the room `measure` works out for it, and the guide page's preview its width; answers the picture's size. */
    const fit = (width: number, height: number) => {
      const space = seen(width, height).places['picture-area'];
      const area = tree.root.findAll(n => n.type === View && n.props.testID === 'picture-area')[0];
      act(() => area.props.onLayout({nativeEvent: {layout: {width: space.width, height: space.height}}}));
      const picture = seen(width, height).places.picture;
      return [Math.round(picture.width), Math.round(picture.height)];
    };
    const check = (page: string, width: number, height: number) => {
      const now = seen(width, height);
      expect([page, faults(now, width, height), barFaults(moreBelow(tree.root, now))]).toEqual([page, [], []]);
    };

    it.each([
      [749, 998, [337, 449]],
      [994, 1325, MEASURED_994],
      [1024, 1365, MEASURED_1024],
      // Sideways (TASK-0176).
      [1365, 1024, [346, 461]],
      [1325, 994, [335, 447]],
      [998, 749, [253, 337]],
    ])('at %i x %i nothing passes a side, no control lies over another and every row is whole or reached by scrolling', async (width, height, picture) => {
      windowOf(width, height);
      await open(BUTTON_PICK_PANEL);
      expect(fit(width, height)).toEqual(picture);
      check('main', width, height);
      // The tap of the helpers counts on a picture of 960 x 1280.
      layOut();
      await tap(400, 400);
      fit(width, height);
      check('main with a panel selected', width, height);
      layOut();
      await pressRow('Guides');
      const preview = tree.root.findAll(n => n.type === View && n.props.testID === 'guide-preview')[0];
      act(() => preview.props.onLayout({nativeEvent: {layout: {width, height: 340}}}));
      check('guide page', width, height);
      for (const g of GUIDE_CHOICES) {
        await pressText(g.label);
      }
      check('guide page with every guide ticked', width, height);
      await pressLabel('Back');
      fit(width, height);
      await pressText('Layer');
      check('Layer', width, height);
      await pressText('+ New layer');
      check('new layer', width, height);
      await pressLabel('Back');
      fit(width, height);
      await pressText('Panel layers');
      check('Panel Layers', width, height);
      await pressLabel('Back');
      fit(width, height);
      await pressLabel('Help');
      check('help', width, height);
    });

    it.each([
      [1365, 1024],
      [1325, 994],
      [998, 749],
    ])('keeps the selection and the ticks when the tablet is turned to %i x %i', async (width, height) => {
      windowOf(height, width);
      await open(BUTTON_PICK_PANEL);
      fit(height, width);
      layOut();
      await tap(400, 400);
      await pressRow('Guides');
      await tickOnly(['Golden section']);
      // With the guide page open.
      windowOf(width, height);
      await settle();
      expect(ticked()).toEqual(['Golden section']);
      check('guide page after a turn', width, height);
      // And on the main page, both ways.
      await back();
      const selected = selectedLine();
      for (const [w, h] of [[height, width], [width, height]]) {
        windowOf(w, h);
        await settle();
        fit(w, h);
        expect([selectedLine(), drawButton().props.disabled]).toEqual([selected, false]);
        check('main after a turn', w, h);
      }
    });
  });

  it('the rows with › share one layout, without wrap, where the value gives way to a long name and › stays', async () => {
    await open(BUTTON_PICK_PANEL);
    const found = tree.root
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
    expect(found).toHaveLength(2);
    for (const [row, value, arrow] of found) {
      expect(row).toEqual({flexDirection: 'row', alignItems: 'center', gap: 14, maxWidth: '100%'});
      expect(value.flexShrink).toBe(1);
      expect(arrow.flexShrink).toBeUndefined();
      expect(arrow).toEqual(found[0][2]);
    }
  });

  // ---- What the status band says when there is nothing to report (TASK-0131) --------------------------------------------

  const TAP_A_PANEL = 'Tap a panel to choose its guides.';

  it('the band says what to tap on opening and after a selection, what Draw will do once guides are chosen, and a problem takes its place', async () => {
    mockDevice.elements = [...mockDevice.elements, ...box(40, 0, 1000, 200, 1700, 1000)];
    await open(BUTTON_PICK_PANEL);
    expect(bandText()).toBe(TAP_A_PANEL);
    await tap(400, 400);
    expect(bandText()).toBe('Tap "Guides" to choose its guides.');
    await tap(1300, 500);
    expect(bandText()).toBe('Tap "Guides" to choose their guides.');
    await pressRow('Guides');
    await tickOnly(['Rule of thirds']);
    await back();
    expect(bandText()).toBe('Draws guides in 2 panels.');
    // A selected panel does not change what Draw will do.
    await tap(400, 400);
    expect(bandText()).toBe('Draws guides in 2 panels.');
    await pressRow('Clear');
    expect(bandText()).toBe('Draws guides in 1 panel.');
    await pressText('Layer');
    await pressText('+ New layer');
    act(() => tree.root.findByType(TextInput).props.onChangeText(''));
    await back();
    expect(bandText()).toBe(EMPTY_LAYER_NAME_MESSAGE);
  });

  it('the band says to tap a panel also when the page has guides, then what Clear takes away, and both when both are true', async () => {
    twoPanelsWithGuidesLayer();
    mockDevice.elements = [...mockDevice.elements, ...inA(), ...inB()];
    await open(BUTTON_PICK_PANEL);
    expect(bandText()).toBe(TAP_A_PANEL);
    await tap(400, 400);
    await pressRow('Clear');
    expect(bandText()).toBe('Removes the guides from 1 panel.');
    await setUp(1300, 500, ['Rule of thirds']);
    expect(bandText()).toBe('Draws guides in 1 panel. Removes the guides from 1 panel.');
    // The cleared panel gets new guides: it counts as drawn alone.
    await setUp(400, 400, ['Rule of thirds']);
    expect(bandText()).toBe('Draws guides in 2 panels.');
  });

  // ---- The guide page: the preview at the top and each guide's rows under it (TASK-0020) ------------------------------
  // These come last: each panel set up here is copied into the next new panel, so they set every row they read.

  /** The rows under a guide on the guide page, or undefined when it shows none. */
  const group = (guide: GuideId) => tree.root.findAll(n => n.props.testID === 'options-' + guide && n.type === View)[0];
  /** The names of the rows under a guide, top to bottom. */
  const rowNames = (guide: GuideId) => {
    const g = group(guide);
    return g ? g.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'OptionRow').map(r => r.props.name as string) : [];
  };
  const rowOf = (guide: GuideId, name: string) => group(guide).findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'OptionRow' && n.props.name === name)[0];
  /** What a row's control is: a drop-down (its value and ▾), two buttons, or − and +. */
  const kindOf = (guide: GuideId, name: string) => {
    const t = rowOf(guide, name).findAllByType(Text).map(x => [x.props.children].flat().join(''));
    return t.includes('▾') ? 'dropDown' : t.includes('−') ? 'stepper' : 'buttons';
  };
  /** The value a drop-down row shows. */
  const shownValue = (guide: GuideId, name: string) => rowOf(guide, name).findAll(n => n.props.accessibilityLabel === name && n.type === Pressable)[0].findAllByType(Text)[0].props.children;
  /** The labels of a two-button row, and which one is chosen. */
  const buttons = (guide: GuideId, name: string) => rowOf(guide, name).findAllByType(Pressable).map(p => p.findAllByType(Text)[0].props.children as string);
  const chosenButton = (guide: GuideId, name: string) => rowOf(guide, name).findAllByType(Pressable).find(p => p.props.accessibilityState?.selected)!.findAllByType(Text)[0].props.children;
  const pressIn = async (guide: GuideId, name: string, label: string) => {
    const hit = rowOf(guide, name).findAllByType(Pressable).find(p => p.props.accessibilityLabel === label || p.findAllByType(Text).some(x => x.props.children === label))!;
    await act(async () => {
      await hit.props.onPress();
    });
    await settle();
  };
  /** Opens a drop-down row and gives the choices of its list, with the one ticked. */
  const openList = async (guide: GuideId, name: string) => {
    await pressIn(guide, name, name);
    const list = byTestId('dropDown-list')[0];
    const items = list.findAllByType(Pressable);
    return {labels: items.map(p => p.props.accessibilityLabel as string), ticked: items.filter(p => p.findAll(n => n.props.testID === 'dropDown-tick').length > 0).map(p => p.props.accessibilityLabel as string)};
  };
  const choose = async (guide: GuideId, name: string, label: string) => {
    await openList(guide, name);
    await pressLabel(label);
    expect(byTestId('dropDown-list')).toHaveLength(0);
  };
  /** The count a − and + row shows. */
  const countIn = (guide: GuideId, name: string) => Number(rowOf(guide, name).findAllByType(Text).find(x => /^\d+$/.test(String(x.props.children)))!.props.children);
  const previewViews = () => tree.root.findAll(n => n.props.testID === 'preview-line' && n.type === View).map(v => StyleSheet.flatten(v.props.style));
  const boxesOf = (segments: ReturnType<typeof previewLines>, scale: number) =>
    segments.map(s => {
      const b = segmentBox(s, previewThickness(DEFAULT_WIDTH.units, scale));
      return [b.left, b.top, b.width, b.height];
    });
  const panelSettings = (over: Partial<PanelSettings>): PanelSettings => ({...defaultPanelSettings(), ...over});

  it('the preview at the top shows this panel with the lines the draw puts down, and redraws after each change', async () => {
    const log = console.log as jest.Mock;
    await open(BUTTON_PICK_PANEL);
    await guidesFor(400, 400);
    await tickOnly(['Rule of thirds', 'Grid']);
    await pressIn('thirds', 'Show', 'Lines');
    await pressIn('grid', 'Show', 'Lines');
    while (rowOf('grid', 'Across').findAllByType(Pressable)[1].props.disabled !== true) {
      await pressIn('grid', 'Across', 'Across +');
    }
    await pressIn('grid', 'Across', 'Across −');
    const down = countIn('grid', 'Down');
    // The preview sits above the list of guides.
    const order = tree.root.findAll(n => n.type === View && (n.props.testID === 'guide-preview' || n.props.testID === 'options-thirds'));
    expect(order.map(n => n.props.testID)).toEqual(['guide-preview', 'options-thirds']);
    const before = previewViews().map(s => [s.left, s.top, s.width, s.height]);
    log.mockClear();
    await pressIn('thirds', 'Show', 'Points');
    const after = previewViews().map(s => [s.left, s.top, s.width, s.height]);
    expect(after).not.toEqual(before);
    expect(log.mock.calls.some(c => /^CGTIME preview: \d+ ms$/.test(String(c[0])))).toBe(true);
    await back();
    await pressText('Draw');
    const target = mockDevice.draws[0].opts.targets[0];
    const settings = panelSettings({guides: ['thirds', 'grid'], grid: {across: 11, down}, show: {thirds: 'points', golden: 'lines', grid: 'lines', triangles: 'lines'}});
    const expected = panelPreview(guidePanelOf({bounds: target.rect as Rect, region: target.region as CellGrid}, settings, [], null), {width: 1920, height: 2560}, {width: 900, height: GUIDE_PREVIEW_HEIGHT});
    // The draw put down exactly the lines the preview showed, and the preview's views are those lines' pieces.
    expect(mockDevice.draws[0].lines).toEqual(expected.lines);
    expect(after).toEqual(boxesOf(expected.segments, expected.scale));
  });

  it("a ticked guide's rows sit under it, indented with a line down the left side; an unticked guide shows none", async () => {
    await open(BUTTON_PICK_PANEL);
    await guidesFor(400, 400);
    const own: Record<GuideId, string[]> = {
      thirds: ['Show'],
      golden: ['Show'],
      spiral: ['Draw', 'Corner', 'Direction', 'Fit'],
      squares: ['Ends'],
      centre: [],
      triangles: ['Flip', 'Show'],
      armature: [],
      grid: ['Across', 'Down', 'Show'],
    };
    for (const g of GUIDE_CHOICES) {
      await tickOnly([g.label]);
      for (const other of GUIDE_CHOICES) {
        expect([other.value, rowNames(other.value)]).toEqual([other.value, other.value === g.value ? own[g.value] : []]);
      }
    }
    await tickOnly(GUIDE_CHOICES.map(g => g.label));
    for (const g of GUIDE_CHOICES) {
      expect(rowNames(g.value)).toEqual(own[g.value]);
      const options = group(g.value);
      if (own[g.value].length === 0) {
        expect(options).toBeUndefined();
        continue;
      }
      // Directly under the guide's own row, indented, with a line down its left side.
      const siblings = options.parent!.children as TestRenderer.ReactTestInstance[];
      expect(siblings[0].props.name).toBe(g.label);
      const style = StyleSheet.flatten(options.props.style);
      expect(style.marginLeft).toBeGreaterThan(28);
      expect(style.borderLeftWidth).toBeGreaterThan(0);
    }
    // Each kind of control as the design says.
    const kinds = {Draw: 'dropDown', Corner: 'dropDown', Direction: 'buttons', Fit: 'dropDown', Flip: 'dropDown', Ends: 'dropDown', Across: 'stepper', Down: 'stepper', Show: 'buttons'};
    for (const g of GUIDE_CHOICES) {
      for (const name of own[g.value]) {
        expect([g.value, name, kindOf(g.value, name)]).toEqual([g.value, name, kinds[name as keyof typeof kinds]]);
      }
    }
    // Unticking a guide takes its rows away.
    await pressText('Golden spiral');
    expect(group('spiral')).toBeUndefined();
    await tickOnly(['Rule of thirds']);
    await back();
  });

  it('the golden spiral: Draw, Corner set by a cross, Direction, Fit with On the cross only in a panel with a cross, and Size', async () => {
    mockDevice.elements = [...mockDevice.elements, ...cross(360, 420), ...box(40, 0, 1000, 200, 1700, 1000)];
    await open(BUTTON_PICK_PANEL);
    await guidesFor(600, 800);
    await tickOnly(['Golden spiral']);
    await choose('spiral', 'Draw', 'Spiral and squares');
    await choose('spiral', 'Fit', 'Fill panel');
    expect(await openList('spiral', 'Draw')).toEqual({labels: ['Spiral and squares', 'Spiral only', 'Squares only'], ticked: ['Spiral and squares']});
    await pressLabel('Squares only');
    expect(shownValue('spiral', 'Draw')).toBe('Squares only');
    // The cross in this panel sets the Corner the page opens with.
    const corner = shownValue('spiral', 'Corner');
    expect(texts()).toContain(CROSS_USED_MESSAGE);
    expect((await openList('spiral', 'Corner')).labels).toEqual(CORNER_CHOICES.map(c => c.label));
    await pressLabel('Close the list');
    expect(buttons('spiral', 'Direction')).toEqual(['Long side', 'Short side']);
    expect(await openList('spiral', 'Fit')).toEqual({labels: ['Fill panel', 'True shape', 'On the cross'], ticked: ['Fill panel']});
    await pressLabel('Close the list');
    expect(rowNames('spiral')).toEqual(['Draw', 'Corner', 'Direction', 'Fit']);
    await choose('spiral', 'Fit', 'On the cross');
    expect(rowNames('spiral')).toEqual(['Draw', 'Corner', 'Direction', 'Fit', 'Size']);
    expect(texts()).toContain(CROSS_EYE_MESSAGE);
    expect(await openList('spiral', 'Size')).toEqual({labels: ['Full', 'Three quarters', 'Half'], ticked: ['Full']});
    await pressLabel('Half');
    await choose('spiral', 'Fit', 'Fill panel');
    expect(rowNames('spiral')).toEqual(['Draw', 'Corner', 'Direction', 'Fit']);
    await back();
    await pressText('Draw');
    const first = mockDevice.draws[0].opts.targets[0];
    const nearest = panelCorner({bounds: first.rect as Rect, region: null}, ['spiral'], {corner: 'bottomLeft', direction: 'long'}, false, [{centre: {x: 360, y: 420}, refs: [30, 31]}], null);
    expect(corner).toBe(CORNER_CHOICES.find(c => c.value === nearest.corner)!.label);
    // A Corner chosen by hand stays for this panel: the cross no longer sets it.
    await open(BUTTON_PICK_PANEL);
    await guidesFor(600, 800);
    const other = CORNER_CHOICES.find(c => c.label !== corner)!.label;
    await choose('spiral', 'Corner', other);
    expect(texts()).not.toContain(CROSS_USED_MESSAGE);
    await pressIn('spiral', 'Direction', 'Short side');
    expect(chosenButton('spiral', 'Direction')).toBe('Short side');
    await back();
    await guidesFor(600, 800);
    expect(shownValue('spiral', 'Corner')).toBe(other);
    // A new panel with no cross: Fit has no On the cross, and On the cross copied from the last panel shows as True shape.
    await choose('spiral', 'Fit', 'On the cross');
    await back();
    await guidesFor(1300, 500);
    expect(shownValue('spiral', 'Fit')).toBe('True shape');
    expect(rowNames('spiral')).toEqual(['Draw', 'Corner', 'Direction', 'Fit']);
    expect((await openList('spiral', 'Fit')).labels).toEqual(['Fill panel', 'True shape']);
    await pressLabel('Close the list');
    await choose('spiral', 'Draw', 'Spiral and squares');
    await tickOnly(['Rule of thirds']);
    await back();
  });

  it('the other guides: Flip, Ends, Across and Down with − and +, and Show as Lines or Points for each guide', async () => {
    await open(BUTTON_PICK_PANEL);
    await guidesFor(400, 400);
    await tickOnly(['Rule of thirds', 'Golden section', 'Squares from each end', 'Golden triangles', 'Grid']);
    expect((await openList('triangles', 'Flip')).labels).toEqual(['One way', 'Other way', 'Both']);
    await pressLabel('Both');
    expect(shownValue('triangles', 'Flip')).toBe('Both');
    expect((await openList('squares', 'Ends')).labels).toEqual(['Both', 'Top or left', 'Bottom or right']);
    await pressLabel('Top or left');
    expect(shownValue('squares', 'Ends')).toBe('Top or left');
    for (const g of ['thirds', 'golden', 'triangles', 'grid'] as GuideId[]) {
      expect(buttons(g, 'Show')).toEqual(['Lines', 'Points']);
    }
    await pressIn('golden', 'Show', 'Points');
    expect(['thirds', 'golden', 'triangles', 'grid'].map(g => chosenButton(g as GuideId, 'Show'))).toEqual([expect.any(String), 'Points', expect.any(String), expect.any(String)]);
    await pressIn('golden', 'Show', 'Lines');
    // Across: − is off at 2, + is off at 12.
    const count = () => countIn('grid', 'Across');
    while (count() > 2) {
      await pressIn('grid', 'Across', 'Across −');
    }
    expect(rowOf('grid', 'Across').findAllByType(Pressable).map(p => !!p.props.disabled)).toEqual([true, false]);
    while (count() < 12) {
      await pressIn('grid', 'Across', 'Across +');
    }
    expect(rowOf('grid', 'Across').findAllByType(Pressable).map(p => !!p.props.disabled)).toEqual([false, true]);
    await pressIn('grid', 'Down', 'Down −');
    await tickOnly(['Rule of thirds']);
    await back();
  });

  it("a change on one panel's page changes neither another panel's settings nor its lines on the main page", async () => {
    mockDevice.elements = [...mockDevice.elements, ...box(40, 0, 1000, 200, 1700, 1000)];
    await open(BUTTON_PICK_PANEL);
    // Panel A: Rule of thirds as points.
    await guidesFor(400, 400);
    await tickOnly(['Rule of thirds']);
    await pressIn('thirds', 'Show', 'Points');
    await back();
    const aOnly = pictureLines().length;
    // Panel B opens with A's settings; it gets a 3 by 5 grid as lines instead.
    await guidesFor(1300, 500);
    expect(chosenButton('thirds', 'Show')).toBe('Points');
    await tickOnly(['Grid']);
    await pressIn('grid', 'Show', 'Lines');
    while (countIn('grid', 'Across') > 3) {
      await pressIn('grid', 'Across', 'Across −');
    }
    while (countIn('grid', 'Across') < 3) {
      await pressIn('grid', 'Across', 'Across +');
    }
    while (countIn('grid', 'Down') > 5) {
      await pressIn('grid', 'Down', 'Down −');
    }
    while (countIn('grid', 'Down') < 5) {
      await pressIn('grid', 'Down', 'Down +');
    }
    await back();
    // A's lines on the main page are as they were; B's are added.
    expect(pictureLines().length).toBeGreaterThan(aOnly);
    // Each panel kept its own settings.
    await guidesFor(400, 400);
    expect(ticked()).toEqual(['Rule of thirds']);
    expect(chosenButton('thirds', 'Show')).toBe('Points');
    await back();
    await guidesFor(1300, 500);
    expect(ticked()).toEqual(['Grid']);
    expect([countIn('grid', 'Across'), countIn('grid', 'Down'), chosenButton('grid', 'Show')]).toEqual([3, 5, 'Lines']);
    await back();
    const drawn = pictureLines().map(v => StyleSheet.flatten(v.props.style)).map(s => [s.left, s.top, s.width, s.height]);
    await pressText('Draw');
    const {lines, opts} = mockDevice.draws[0];
    expect(opts.targets).toHaveLength(2);
    const show = {thirds: 'points', golden: 'lines', grid: 'lines', triangles: 'lines'} as const;
    const a = guidePanelOf({bounds: opts.targets[0].rect as Rect, region: opts.targets[0].region as CellGrid}, panelSettings({guides: ['thirds'], show: {...show}}), [], null);
    const b = guidePanelOf({bounds: opts.targets[1].rect as Rect, region: opts.targets[1].region as CellGrid}, panelSettings({guides: ['grid'], grid: {across: 3, down: 5}, show: {...show}}), [], null);
    const expected = panelsGuideLines([a, b]);
    expect(lines).toEqual(expected);
    // Every line over the picture is one of these panels' own lines: A's pluses and B's grid.
    expect(drawn).toEqual(boxesOf(previewLines(expected, {left: 0, top: 0, right: 1920, bottom: 2560}, 0.5), 0.5));
    expect(panelsGuideLines([a]).every(l => l.part !== 'grid')).toBe(true);
    // Leave Rule of thirds as lines as the settings a new panel copies.
    await open(BUTTON_PICK_PANEL);
    await guidesFor(400, 400);
    await tickOnly(['Rule of thirds']);
    await pressIn('thirds', 'Show', 'Lines');
    await back();
  });

  it.each([
    ['the perspective toolbar button', BUTTON_DRAW],
    ['the same button again', BUTTON_PICK_PANEL],
  ])('a draw still running when %s is pressed does not close the plugin when it ends', async (_what, next) => {
    let end!: () => void;
    mockDevice.drawGate = new Promise<void>(resolve => (end = resolve));
    await open(BUTTON_PICK_PANEL);
    await setUp(400, 400, ['Rule of thirds']);
    // Not `pressText`: it waits for the draw to end.
    await act(async () => {
      buttonWith('Draw')!.props.onPress();
    });
    await settle();
    expect(mockDevice.draws).toHaveLength(1);
    act(() => mockPress!({id: next}));
    await settle();
    await act(async () => end());
    await drawEnds();
    expect(closed).not.toHaveBeenCalled();
  });

  // ---- No page opens while the device works (TASK-0142) ------------------------------------------------------------------

  /** A tap that waits for nothing, so it can be made while the device works. */
  const tapNow = async (label: string) => {
    await act(async () => {
      (byLabel(label) ?? buttonWith(label))!.props.onPress();
    });
    await settle();
  };
  /** The title is `working`, the band is there, "Cancel" takes no tap, and none of the rows nor "?" opens a page. */
  const nothingOpens = async (working: string) => {
    for (const row of ['Panel layers', 'Layer']) {
      await tapNow(row);
      expect([row, texts().split(' | ')[0]]).toEqual([row, working]);
      expect(byLabel('Back')).toBeUndefined();
      expect(band()).toBeDefined();
    }
    expect(byLabel('Help')).toBeUndefined();
    expect(byLabel('Cancel')!.props.disabled).toBe(true);
    await tapNow('Cancel');
  };

  it('while a draw runs, "Panel layers", "Layer" and "?" open no page, and "Cancel" is off (TASK-0142)', async () => {
    let end!: () => void;
    mockDevice.drawGate = new Promise<void>(resolve => (end = resolve));
    await open(BUTTON_PICK_PANEL);
    await setUp(400, 400, ['Rule of thirds']);
    await tapNow('Draw');
    await nothingOpens(DRAWING_MESSAGE);
    await act(async () => end());
    await drawEnds();
  });

  it('while a Clear runs, no row opens a page either (TASK-0142)', async () => {
    twoPanelsWithGuidesLayer();
    mockDevice.elements = [...mockDevice.elements, ...inA(), ...inB()];
    await open(BUTTON_PICK_PANEL);
    await tap(400, 400);
    await pressRow('Clear');
    let end!: () => void;
    mockDevice.clearGate = new Promise<void>(resolve => (end = resolve));
    await tapNow('Draw');
    await nothingOpens('Clearing…');
    await act(async () => end());
    await drawEnds();
  });

  it('keeps the sizes of the look: dotted lines between rows, a colour frame of 4 and 0.4 for a row button that is off (TASK-0142)', async () => {
    await open(BUTTON_PICK_PANEL);
    const style = (label: string) => StyleSheet.flatten((byLabel(label) ?? buttonWith(label))!.props.style);
    expect(style('Black').borderWidth).toBe(4);
    expect(style(GUIDES_ROW_BUTTON).opacity).toBe(0.4);
    await pressText('Panel layers');
    expect(style('Sketch').borderStyle).toBe('dotted');
  });

  // ---- The title bar, the status band and the tick boxes (TASK-0131) ---------------------------------------------------

  const height = () => StyleSheet.flatten(band().props.style).minHeight;
  const title = () => tree.root.findAllByType(Text)[0].props.children as string;
  const onScreen = (text: string) => tree.root.findAllByType(Text).filter(n => [n.props.children].flat().join('') === text).length;
  const off = (label: string) => byLabel(label)!.props.disabled === true;
  /** A step of the device, as the real module reports one. */
  const step = async (label: string) => {
    act(() => mockDevice.progress!('draw', label, 0.5, 4));
    await settle();
  };
  const gate = () => {
    let release = () => {};
    const promise = new Promise<void>(resolve => (release = resolve));
    return {promise, release: () => act(async () => release())};
  };

  it('the band holds in turn the reading step with the squares, what was found, why Draw is off and the draw with the squares, each once, at one height', async () => {
    const read = gate();
    mockDevice.readGate = read.promise;
    await open(BUTTON_PICK_PANEL);
    await step('Reading the lines');
    expect(band().findAllByType(Text).map(n => n.props.children)).toEqual(['Reading the lines', expect.stringMatching(/^[■□]{20}$/)]);
    expect(onScreen('Reading the lines')).toBe(1);
    expect(height()).toBe(73);
    await read.release();
    await settle();
    await tap(5, 5);
    expect(bandText()).toBe(WHOLE_PAGE_MESSAGE);
    expect(onScreen(WHOLE_PAGE_MESSAGE)).toBe(1);
    expect(height()).toBe(73);
    await setUp(400, 400, ['Rule of thirds']);
    await pressText('Layer');
    await pressText('+ New layer');
    act(() => tree.root.findByType(TextInput).props.onChangeText(''));
    await back();
    expect(off('Draw')).toBe(true);
    expect(bandText()).toBe(EMPTY_LAYER_NAME_MESSAGE);
    expect(onScreen(EMPTY_LAYER_NAME_MESSAGE)).toBe(1);
    expect(height()).toBe(73);
    await pressText('Layer');
    act(() => tree.root.findByType(TextInput).props.onChangeText('Guides'));
    await back();
    const draw = gate();
    mockDevice.drawGate = draw.promise;
    await act(async () => {
      drawButton().props.onPress();
    });
    await settle();
    // No "?" while the draw runs, with the squares or before them.
    expect(byLabel('Help')).toBeUndefined();
    await step('Drawing 4 guides');
    expect(byLabel('Help')).toBeUndefined();
    expect(title()).toBe(DRAWING_MESSAGE);
    expect([off('Cancel'), off('Draw')]).toEqual([true, true]);
    expect(band().findAllByType(Text).map(n => n.props.children)).toEqual(['Drawing 4 guides', expect.stringMatching(/^[■□]{20}$/)]);
    expect(onScreen('Drawing 4 guides')).toBe(1);
    expect(height()).toBe(73);
    await draw.release();
    await drawEnds();
  });

  /** Makes no guide line fit a panel whose left edge is at `right` px or less. */
  const noLinesLeftOf = (right: number) => {
    const plan = require('../../src/composition/plan');
    const real = plan.panelsGuideLines;
    return jest.spyOn(plan, 'panelsGuideLines').mockImplementation((...args: unknown[]) => ((args[0] as GuidePanel[])[0].bounds.left < right ? [] : real(...args)));
  };

  it('"Draw" is grey when no guide line fits, and the band says so before any tap (TASK-0149)', async () => {
    const none = noLinesLeftOf(Infinity);
    try {
      await open(BUTTON_PICK_PANEL);
      await setUp(400, 400, ['Rule of thirds']);
      expect([off('Draw'), bandText()]).toEqual([true, NO_LINES_MESSAGE]);
      expect(onScreen(NO_LINES_MESSAGE)).toBe(1);
      expect(height()).toBe(73);
      expect(byLabel('Cancel')).toBeDefined();
      expect([mockDevice.draws.length, closed.mock.calls.length]).toEqual([0, 0]);
    } finally {
      none.mockRestore();
    }
  });

  it('"Draw" works when one of two panels has a line (TASK-0149)', async () => {
    const some = noLinesLeftOf(900);
    try {
      twoPanelsWithGuidesLayer();
      await open(BUTTON_PICK_PANEL);
      await setUp(400, 400, ['Rule of thirds']);
      expect([off('Draw'), bandText()]).toEqual([true, NO_LINES_MESSAGE]);
      await setUp(1200, 400, ['Rule of thirds']);
      expect(off('Draw')).toBe(false);
      expect(bandText()).not.toContain(NO_LINES_MESSAGE);
      await pressLabel('Draw');
      await drawEnds();
      expect([mockDevice.draws.length, mockDevice.draws[0].lines.length, closed.mock.calls.length]).toEqual([1, 4, 1]);
    } finally {
      some.mockRestore();
    }
  });

  it('"Draw" works with only cleared panels, also beside a panel whose guides have no line (TASK-0149)', async () => {
    const some = noLinesLeftOf(Infinity);
    try {
      twoPanelsWithGuidesLayer();
      mockDevice.elements = [...mockDevice.elements, ...drawnThirds(500, 3, 200, 200, 800, 1000)];
      await open(BUTTON_PICK_PANEL);
      await tap(400, 400);
      await pressRow('Clear');
      expect(off('Draw')).toBe(false);
      await setUp(1200, 400, ['Rule of thirds']);
      expect(off('Draw')).toBe(false);
      expect(bandText()).not.toContain(NO_LINES_MESSAGE);
      await pressLabel('Draw');
      await drawEnds();
      expect([mockDevice.draws.length, mockDevice.removed, closed.mock.calls.length]).toEqual([0, [500, 501, 502, 503], 1]);
    } finally {
      some.mockRestore();
    }
  });

  it.each([
    ['the other panel has lines, so its old guides go', false, true],
    ['the other panel has no line, so only the cleared panel\'s guides go', true, false],
  ])('warns about old guides among the user\'s lines only when Draw takes them: %s (TASK-0156)', async (_, noLines, warns) => {
    const none = noLines ? noLinesLeftOf(Infinity) : null;
    try {
      twoPanelsWithGuidesLayer();
      const mine = drawnLine(900, 3, 1300, 500, 1400, 600);
      mockDevice.elements = [...mockDevice.elements, ...drawnThirds(500, 3, 200, 200, 800, 1000), ...drawnThirds(600, 3, 1000, 200, 1700, 1000), {...mine, el: {...mine.el, userData: undefined}}];
      await open(BUTTON_PICK_PANEL);
      await tap(400, 400);
      await pressRow('Clear');
      await setUp(1200, 400, ['Rule of thirds']);
      expect(off('Draw')).toBe(false);
      expect(bandText().includes('Undo will not')).toBe(warns);
    } finally {
      none?.mockRestore();
    }
  });

  it('the band says what went wrong with a read, once, at the same height', async () => {
    mockDevice.readError = new Error('no lines');
    await open(BUTTON_PICK_PANEL);
    expect(bandText()).toContain(STROKES_UNREADABLE_MESSAGE);
    expect(tree.root.findAllByType(Text).filter(n => String(n.props.children).includes(STROKES_UNREADABLE_MESSAGE))).toHaveLength(1);
    expect(height()).toBe(73);
  });

  it('Cancel works while the page is read, and nothing is drawn', async () => {
    const read = gate();
    mockDevice.readGate = read.promise;
    await open(BUTTON_PICK_PANEL);
    expect([off('Cancel'), off('Draw')]).toEqual([false, true]);
    await pressLabel('Cancel');
    expect(closed).toHaveBeenCalledTimes(1);
    expect(mockDevice.draws).toHaveLength(0);
    await read.release();
  });

  // ---- A page without panels is selected whole (TASK-0137) ---------------------------------------------------------------

  /** A template picture with these dark pixel rectangles, as the walls the device reader makes of it. */
  const templateOf = (rects: [number, number, number, number][]) => {
    const fine = {cols: 1920, rows: 2560, cell: 1, cells: new Uint8Array(1920 * 2560)};
    for (const [x, y, w, h] of rects) {
      for (let r = y; r < y + h; r++) {
        fine.cells.fill(1, r * 1920 + x, r * 1920 + x + w);
      }
    }
    return templateWalls(fine);
  };
  const ruled = () => templateOf(Array.from({length: 20}, (_, i) => [0, 200 + i * 110, 1920, 2]));
  const dotted = () => templateOf(Array.from({length: 40 * 30}, (_, i) => [(i % 30) * 64 + 20, Math.floor(i / 30) * 64 + 20, 6, 6]));
  const tickRow = async (name: string) => {
    await pressText('Panel layers');
    await pressText(name);
    await back();
  };

  it.each([
    ['a blank page', () => null, () => []],
    ['a ruled page', ruled, () => []],
    ['a dotted page', dotted, () => []],
    ['a page with a small closed box only', () => null, () => box(0, 0, 200, 200, 280, 280)],
  ])('%s opens selected whole, and Guides and Draw put guides on the whole page', async (_name, template, elements) => {
    mockDevice.template = template();
    mockDevice.elements = elements();
    await open(BUTTON_PICK_PANEL);
    expect(selectedLine()).toBe('Whole page selected');
    expect(bandText()).toBe(NO_PANELS_MESSAGE);
    await pressText('Guides');
    expect(title()).toBe('Guides For The Whole Page');
    await tickOnly(['Rule of thirds']);
    await back();
    expect(selectedLine()).toBe('Nothing selected');
    expect(bandText()).toBe('Draws guides on the whole page.');
    await pressText('Draw');
    expect(mockDevice.draws[0].opts.targets).toEqual([{rect: {left: 0, top: 0, right: 1920, bottom: 2560}, region: null}]);
  });

  it('a page with panels opens with nothing selected, and a tap between them selects nothing and says why', async () => {
    await open(BUTTON_PICK_PANEL);
    expect(selectedLine()).toBe('No panel selected');
    await tap(1890, 2540);
    expect([selectedLine(), bandText()]).toEqual(['No panel selected', WHOLE_PAGE_MESSAGE]);
  });

  it('a tap takes the whole page out, and a new build with the same answer leaves it out', async () => {
    mockDevice.elements = [];
    await open(BUTTON_PICK_PANEL);
    await tap(100, 100);
    expect(selectedLine()).toBe('Nothing selected');
    await tickRow('Sketch');
    expect([selectedLine(), bandText()]).toEqual(['Nothing selected', 'Tap the page to choose its guides.']);
    await tickRow('Sketch');
  });

  it('a lasso box leaves the whole page selected', async () => {
    mockDevice.elements = [];
    mockDevice.lasso = {left: 300, top: 300, right: 500, bottom: 500};
    await open(BUTTON_COMPOSITION);
    expect(selectedLine()).toBe('Whole page selected');
  });

  it('a tap that waited for the page leaves the whole page selected', async () => {
    mockDevice.elements = [];
    let release = () => {};
    mockDevice.readGate = new Promise<void>(resolve => (release = resolve));
    await open(BUTTON_PICK_PANEL);
    await tap(100, 100);
    await act(async () => release());
    await settle();
    expect(selectedLine()).toBe('Whole page selected');
  });

  it('nothing is selected before the template is read, and a template with a panel leaves it so', async () => {
    mockDevice.elements = [];
    mockDevice.template = templateOf([[100, 200, 1700, 8], [100, 2400, 1708, 8], [100, 200, 8, 2200], [1800, 200, 8, 2200]]);
    let release = () => {};
    mockDevice.templateGate = new Promise<void>(resolve => (release = resolve));
    await open(BUTTON_PICK_PANEL);
    expect(selectedLine()).toBe('No panel selected');
    await act(async () => release());
    await settle();
    expect(selectedLine()).toBe('No panel selected');
    expect((console.log as jest.Mock).mock.calls.flat().filter(l => String(l).includes('panel search:'))).toEqual([expect.stringMatching(/1 panels, open area \d+ % of the page/)]);
  });

  it('ticking a layer that brings panels takes the whole page out, and selects no panel in the middle of the page', async () => {
    // The box holds most of the page and is on "Sketch", which is not ticked at the start.
    mockDevice.elements = middleBox();
    await open(BUTTON_PICK_PANEL);
    expect(selectedLine()).toBe('Whole page selected');
    await tickRow('Sketch');
    expect([selectedLine(), bandText()]).toEqual(['No panel selected', 'Tap a panel to choose its guides.']);
    await tickRow('Sketch');
    expect([selectedLine(), bandText()]).toEqual(['Whole page selected', NO_PANELS_MESSAGE]);
  });

  /** A box over most of the page, so no whole page is left beside it, on "Sketch", which is not ticked at the start. */
  const middleBox = () => box(0, 1, 100, 300, 1820, 2460);
  const drawOff = () => drawButton().props.disabled === true;

  it('guides set on the whole page stay with it: a panel that comes over the middle of the page has none', async () => {
    mockDevice.elements = middleBox();
    await open(BUTTON_PICK_PANEL);
    await pressText('Guides');
    await tickOnly(['Rule of thirds']);
    await back();
    expect([pictureLines().length, drawOff()]).toEqual([4, false]);
    await tickRow('Sketch');
    expect([selectedLine(), pictureLines().length, drawOff()]).toEqual(['No panel selected', 0, true]);
    await tickRow('Sketch');
  });

  it('a Clear of the whole page does not clear the guides of a panel that comes over the middle of the page', async () => {
    mockDevice.guidesLayer = true;
    mockDevice.elements = [...middleBox(), ...drawnThirds(500, 3, 600, 900, 1300, 1700)];
    await open(BUTTON_PICK_PANEL);
    await pressLabel('Clear');
    expect(drawOff()).toBe(false);
    expect(paintLines().length).toBeGreaterThan(0);
    await tickRow('Sketch');
    expect([paintLines().length, drawOff()]).toEqual([0, true]);
    await tickRow('Sketch');
  });

  it('the whole page starts with no guides set: a panel\'s guides do not show over it', async () => {
    await open(BUTTON_PICK_PANEL);
    await setUp(400, 400, ['Centre and diagonals']);
    await tickRow('Main Layer');
    expect([selectedLine(), pictureLines().length, drawOff()]).toEqual(['Whole page selected', 0, true]);
    await tickRow('Main Layer');
    expect([pictureLines().length, drawOff()]).toEqual([4, false]);
  });

  it('the whole page starts with no Clear marks: a Clear of one panel removes no other guides, and comes back with it', async () => {
    mockDevice.guidesLayer = true;
    mockDevice.elements = [...mockDevice.elements, ...drawnThirds(500, 3, 200, 200, 800, 1000), ...drawnThirds(600, 3, 1000, 200, 1700, 1000)];
    await open(BUTTON_PICK_PANEL);
    await tickRow('Sketch');
    await tap(400, 400);
    await pressLabel('Clear');
    const paint = paintLines().length;
    expect([paint > 0, drawOff()]).toEqual([true, false]);
    await tickRow('Main Layer');
    await tickRow('Sketch');
    expect([selectedLine(), paintLines().length, drawOff()]).toEqual(['Whole page selected', 0, true]);
    await tickRow('Sketch');
    await tickRow('Main Layer');
    expect([paintLines().length, drawOff()]).toEqual([paint, false]);
    await tickRow('Sketch');
  });

  it('a panel has its own guides back after the whole page had others', async () => {
    await open(BUTTON_PICK_PANEL);
    await setUp(400, 400, ['Centre and diagonals']);
    await tickRow('Main Layer');
    expect(selectedLine()).toBe('Whole page selected');
    await pressText('Guides');
    await tickOnly(['Rule of thirds']);
    await back();
    // A new build with the same answer must not put the whole page's guides in the place of what was kept.
    await tickRow('Sketch');
    await tickRow('Sketch');
    await tickRow('Main Layer');
    expect(selectedLine()).toBe('No panel selected');
    await guidesFor(400, 400);
    expect(ticked()).toEqual(['Centre and diagonals']);
    await back();
  });

  it.each([
    ['the lines', () => (mockDevice.readError = new Error('no lines')), STROKES_UNREADABLE_MESSAGE],
    ['the template', () => (mockDevice.templateError = TEMPLATE_UNREADABLE_MESSAGE), TEMPLATE_UNREADABLE_MESSAGE],
  ])('when %s cannot be read nothing is selected by itself, and a tap still selects the whole page', async (_what, fail, message) => {
    mockDevice.elements = [];
    fail();
    await open(BUTTON_PICK_PANEL);
    expect([selectedLine(), bandText()]).toEqual(['Nothing selected', message]);
    await tap(100, 100);
    expect([selectedLine(), bandText()]).toEqual(['Whole page selected', message]);
  });

  it('when the reading failed, a lasso box still selects the whole page, and the band says only what failed', async () => {
    mockDevice.elements = [];
    mockDevice.templateError = TEMPLATE_UNREADABLE_MESSAGE;
    mockDevice.lasso = {left: 300, top: 300, right: 500, bottom: 500};
    await open(BUTTON_COMPOSITION);
    expect([selectedLine(), bandText()]).toEqual(['Whole page selected', TEMPLATE_UNREADABLE_MESSAGE]);
  });

  it('a picture that cannot be shown is no reading failure: the whole page is selected', async () => {
    mockDevice.elements = [];
    mockDevice.picture = null;
    await open(BUTTON_PICK_PANEL);
    expect(selectedLine()).toBe('Whole page selected');
    expect(bandText()).toBe(PICTURE_FAILED_MESSAGE + ' ' + NO_PANELS_MESSAGE);
  });

  describe('a page that is more than half open around its panels (TASK-0137)', () => {
    /** One closed box of an eighth of the page on Main Layer. (600, 600) lies in it, (1500, 2000) outside it. */
    const eighth = () => box(0, 0, 200, 200, 1000, 970);
    /** A line of the whole page that crosses the box. */
    const across = () => drawnLine(900, 3, 640, 40, 640, 2500);
    const targets = () => mockDevice.draws[0].opts.targets.map(t => [t.region === null, (t.rect as Rect).right]);

    it('opens with the whole page selected; a tap on the box selects only the box, a tap outside only the whole page', async () => {
      mockDevice.elements = eighth();
      await open(BUTTON_PICK_PANEL);
      expect([selectedLine(), bandText()]).toEqual(['Whole page selected', OPEN_PAGE_MESSAGE]);
      await tap(600, 600);
      expect([selectedLine(), bandText()]).toEqual(['1 panel selected', 'Tap "Guides" to choose its guides.']);
      await tap(1500, 2000);
      expect(selectedLine()).toBe('Whole page selected');
      await tap(1500, 2000);
      expect([selectedLine(), bandText()]).toEqual(['Nothing selected', 'Tap the page or a panel to choose its guides.']);
      expect((console.log as jest.Mock).mock.calls.flat().filter(l => String(l).includes('panel search:'))).toEqual([expect.stringMatching(/1 panels, open area 8[78] % of the page, \d+ ms/)]);
    });

    it('the last two steps of "When a tap finds no panel" open the guides of the whole page after a tap that selected nothing (TASK-0148)', async () => {
      mockDevice.elements = eighth();
      await open(BUTTON_PICK_PANEL);
      await tap(1500, 2000);
      expect([selectedLine(), rowButtons()[0]]).toEqual(['Nothing selected', ['Guides', false]]);
      // "tap there until the row says "Whole page selected""
      await tap(1500, 2000);
      expect(selectedLine()).toBe('Whole page selected');
      // "Then tap "Guides"."
      await pressRow('Guides');
      expect(title()).toBe('Guides For The Whole Page');
    });

    it('a ruled page with one box of an eighth of the page is open', async () => {
      mockDevice.elements = eighth();
      mockDevice.template = ruled();
      await open(BUTTON_PICK_PANEL);
      expect([selectedLine(), bandText()]).toEqual(['Whole page selected', OPEN_PAGE_MESSAGE]);
      await tap(1500, 2000);
      await tap(1500, 2000);
      expect(selectedLine()).toBe('Whole page selected');
    });

    it('a comic page with three large panels full of ink is not open: nothing is selected, also by a tap between them', async () => {
      mockDevice.elements = [];
      mockDevice.template = templateOf(
        [80, 900, 1720].flatMap((y): [number, number, number, number][] => [
          [80, y, 1760, 8],
          [80, y + 772, 1760, 8],
          [80, y, 8, 780],
          [1832, y, 8, 780],
          // The ink: most of the inside, so little empty space is left in the panel.
          [130, y + 50, 1660, 680],
        ]),
      );
      await open(BUTTON_PICK_PANEL);
      expect(selectedLine()).toBe('No panel selected');
      await tap(960, 880);
      expect([selectedLine(), bandText()]).toEqual(['No panel selected', WHOLE_PAGE_MESSAGE]);
      await tap(100, 100);
      expect(selectedLine()).toBe('1 panel selected');
    });

    it('several boxes are selected together, and a tap outside drops them all', async () => {
      mockDevice.elements = [...eighth(), ...box(10, 0, 1200, 200, 1700, 700)];
      await open(BUTTON_PICK_PANEL);
      await tap(600, 600);
      await tap(1400, 400);
      expect(selectedLine()).toBe('2 panels selected');
      await tap(1500, 2000);
      expect(selectedLine()).toBe('Whole page selected');
    });

    it('guides set for the box and for the whole page are both drawn', async () => {
      mockDevice.elements = eighth();
      await open(BUTTON_PICK_PANEL);
      await pressText('Guides');
      expect(title()).toBe('Guides For The Whole Page');
      await tickOnly(['Rule of thirds']);
      await back();
      expect(bandText()).toBe('Draws guides on the whole page.');
      await setUp(600, 600, ['Centre and diagonals']);
      expect(bandText()).toBe('Draws guides on the whole page and in 1 panel.');
      await pressLabel('Draw');
      await drawEnds();
      expect(targets().sort()).toEqual([[false, expect.any(Number)], [true, 1920]]);
      expect(mockDevice.draws[0].lines).toHaveLength(8);
    });

    it.each([
      ['a tap outside', [[1500, 2000], [1600, 2100]], 'Whole page selected'],
      ['a tap in the box, which wins over the whole page', [[600, 600], [620, 620]], '1 panel selected'],
    ])('two taps that waited for the page never unselect: %s', async (_what, taps, want) => {
      mockDevice.elements = eighth();
      let release = () => {};
      mockDevice.readGate = new Promise<void>(resolve => (release = resolve));
      await open(BUTTON_PICK_PANEL);
      for (const [x, y] of taps) {
        await tap(x, y);
      }
      await act(async () => release());
      await settle();
      expect(selectedLine()).toBe(want);
    });

    it('a lasso box in the box selects the box, not the whole page', async () => {
      mockDevice.elements = eighth();
      mockDevice.lasso = {left: 500, top: 500, right: 700, bottom: 700};
      await open(BUTTON_COMPOSITION);
      expect(selectedLine()).toBe('1 panel selected');
    });

    it('Clear on the box leaves a line of the whole page that crosses it', async () => {
      mockDevice.guidesLayer = true;
      mockDevice.elements = [...eighth(), ...drawnThirds(500, 3, 200, 200, 1000, 970), across()];
      await open(BUTTON_PICK_PANEL);
      await tap(600, 600);
      await pressRow('Clear');
      // The line of the whole page lies in the lasso around the box's guides too, so this removal goes through the file (TASK-0156).
      expect([bandText(), paintLines().length]).toEqual(['! Undo will not bring the removed guides back.', 4]);
      await pressLabel('Draw');
      await drawEnds();
      expect(mockDevice.removed).toEqual([500, 501, 502, 503]);
    });

    it.each(['Clear', 'Clear All'])("%s of the whole page takes the box's guides too", async button => {
      mockDevice.guidesLayer = true;
      mockDevice.elements = [...eighth(), ...drawnThirds(500, 3, 200, 200, 1000, 970), across()];
      await open(BUTTON_PICK_PANEL);
      if (button === 'Clear All') {
        await tap(1500, 2000);
      }
      await pressRow(button);
      expect([bandText(), paintLines().length]).toEqual(['Removes the guides from the whole page.', 5]);
      await pressLabel('Draw');
      await drawEnds();
      expect([...mockDevice.removed].sort()).toEqual([500, 501, 502, 503, 900]);
    });

    it('a layer that brings panels over half of the page keeps what the boxes have, and the whole page comes back with its own', async () => {
      mockDevice.elements = [...eighth(), ...box(10, 1, 100, 1100, 1820, 2500)];
      await open(BUTTON_PICK_PANEL);
      await pressText('Guides');
      await tickOnly(['Rule of thirds']);
      await back();
      await setUp(600, 600, ['Centre and diagonals']);
      const both = pictureLines().length;
      await tickRow('Sketch');
      expect([selectedLine(), pictureLines().length]).toEqual(['No panel selected', 4]);
      await tap(1500, 500);
      expect(bandText()).toBe(WHOLE_PAGE_MESSAGE);
      await tickRow('Sketch');
      expect(pictureLines()).toHaveLength(both);
    });
  });

  it('the "?" opens "Composition Help" and ‹ goes back with the selected panel and its guides kept (TASK-0135)', async () => {
    await open(BUTTON_PICK_PANEL);
    await setUp(400, 400, ['Centre and diagonals']);
    const state = () => [bandText(), shades(), pictureLines().length, rowButtons()];
    const before = state();
    const reads = [mockDevice.templateReads, mockDevice.elementReads, mockDevice.pictureReads];
    await pressLabel('Help');
    expect(title()).toBe('Composition Help');
    expect([byLabel('Help'), buttonWith('Draw'), byTestId('status-band').length]).toEqual([undefined, undefined, 0]);
    const topics = byTestId('help-topic').map(n => n.findAllByType(Text).map(x => [x.props.children].flat().join('')));
    expect(topics[0]).toEqual(expect.arrayContaining(['Put guides in a panel', COMPOSITION_HELP[0].steps![0]]));
    expect(topics[topics.length - 1]).toEqual(expect.arrayContaining(['When a tap finds no panel', COMPOSITION_HELP[COMPOSITION_HELP.length - 1].steps![0]]));
    await back();
    expect(title()).toBe('Composition Guides');
    expect(state()).toEqual(before);
    expect([mockDevice.templateReads, mockDevice.elementReads, mockDevice.pictureReads]).toEqual(reads);
  });

  it('each page behind a row has ‹ and neither Cancel nor Draw', async () => {
    await open(BUTTON_PICK_PANEL);
    const behind = () => {
      expect(byLabel('Back')).toBeDefined();
      expect([byLabel('Cancel'), byLabel('Draw')]).toEqual([undefined, undefined]);
      expect(byTestId('status-band')).toHaveLength(0);
    };
    await pressText('Layer');
    behind();
    await pressLabel('Back');
    await pressText('Panel layers');
    expect(title()).toBe('Panel Layers');
    behind();
    await pressLabel('Back');
    layOut();
    await guidesFor(400, 400);
    behind();
    await pressLabel('Back');
  });

  it('a ticked row has a black box with ✓ and an unticked one an empty box, on Panel Layers and on the guide page', async () => {
    await open(BUTTON_PICK_PANEL);
    const look = (name: string) => {
      const square = buttonWith(name)!.findByType(TickBox).findAll(n => n.type === View && n.props.testID === 'tick-box')[0];
      return [square.findAllByType(Text).map(n => n.props.children), StyleSheet.flatten(square.props.style).backgroundColor];
    };
    const TICKED = [['✓'], '#000000'];
    const EMPTY = [[], '#ffffff'];
    await pressText('Panel layers');
    expect(look('Panels')).toEqual(TICKED);
    await pressText('Panels');
    expect(look('Panels')).toEqual(EMPTY);
    await pressText('Panels');
    await pressLabel('Back');
    layOut();
    await guidesFor(400, 400);
    await tickOnly(['Rule of thirds']);
    expect(look('Rule of thirds')).toEqual(TICKED);
    expect(look(GUIDE_CHOICES[1].label)).toEqual(EMPTY);
    await back();
  });
  describe('going back to the main page finds it where it was left (TASK-0179)', () => {
    let usual: ReturnType<typeof Dimensions.get>;
    beforeAll(() => {
      usual = Dimensions.get('window');
    });
    afterEach(() => act(() => Dimensions.set({window: usual, screen: usual})));
    /** A low window, where the main page is one scrolling list. */
    const low = () => {
      const win = {width: 998, height: 749, scale: 1, fontScale: 1};
      act(() => Dimensions.set({window: win, screen: win}));
    };

    it('from "Layer", the help, the panel layers and a guide page, each of which starts at its top', async () => {
      low();
      await open(BUTTON_PICK_PANEL);
      layOut();
      await tap(400, 400);
      let y = 100;
      const pages: [string, () => Promise<void>][] = [
        ['Layer', () => pressText('Layer')],
        ['Help', () => pressLabel('Help')],
        ['Panel layers', () => pressText('Panel layers')],
        ['guide page', () => pressRow('Guides')],
      ];
      for (const [name, go] of pages) {
        y += 50;
        scrollPage(tree.root, y);
        const main = lists(tree.root)[0].instance;
        await go();
        expect([name, lists(tree.root)[0].instance === main]).toEqual([name, false]);
        // The page behind the row is a list of its own, at its top.
        expect([name, layOut2(tree.root)]).toEqual([name, []]);
        scrollPage(tree.root, 33);
        await pressLabel('Back');
        expect([name, layOut2(tree.root)]).toEqual([name, [y]]);
      }
      // The guide page starts at its top each time, also after it was scrolled.
      layOut();
      await tap(400, 400);
      await pressRow('Guides');
      expect(layOut2(tree.root)).toEqual([]);
    });

    it('and starts at the top when the screen is opened again', async () => {
      low();
      await open(BUTTON_PICK_PANEL);
      scrollPage(tree.root, 300);
      await open(BUTTON_PICK_PANEL);
      expect(layOut2(tree.root)).toEqual([]);
    });
  });
});
