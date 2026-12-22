/* eslint-disable no-bitwise -- the native answer and the fixture hold packed bits and RGBA bytes */
/**
 * The template read with the plugin's Android module (TASK-0017). `NativeModules.CompositionTemplateDecoder` is replaced
 * by a fake that answers as TemplateDecoderModule.kt does; sn-plugin-lib and fetch are small stand-ins. The Kotlin
 * decode itself runs only on the tablet (TST-0007); InkCellsTest.kt checks its pixel loop on a computer.
 *
 * The checked-in fixture android/app/src/test/resources/ink-fixture.txt holds one small picture and the answer the
 * JavaScript gives for it. Here the JavaScript must still give that answer; InkCellsTest.kt checks the Kotlin loop
 * against the same file, so a change to the ink rule or the bit order on either side fails a test.
 * The fixture's last line holds the walls (TASK-0031): the cells left once thin and short template ink is taken out.
 * To write the fixture again after a deliberate change to the rule: UPDATE_INK_FIXTURE=1 npx jest __tests__/nativeTemplate.test.ts
 */
import fs from 'fs';
import path from 'path';
import {NativeModules} from 'react-native';
import {deflate} from 'pako';
import {CELL, inkMapFromRaw, templateWalls, unpackInkBits} from '../../src/pixels';
import {TEMPLATE_DECODER_MODULE, readTemplateMap, setProgressListener} from '../../src/composition/supernote';

const mockDevice = {
  template: {name: 'style_test', md5: 'md5-0'},
  generated: [] as string[],
  deleted: [] as string[],
};

jest.mock('sn-plugin-lib', () => ({
  PluginManager: {hasPermission: async () => 1, getPluginDirPath: async () => '/plugin'},
  FileUtils: {
    deleteFile: async (p: string) => {
      mockDevice.deleted.push(p);
      return true;
    },
  },
  PluginNoteAPI: {saveCurrentNote: async () => ({success: true, result: true})},
  PluginCommAPI: {},
  PluginFileAPI: {
    getNotePageTemplate: async () => ({success: true, result: mockDevice.template}),
    generateNoteTemplatePng: async (_file: string, _page: number, out: string) => {
      mockDevice.generated.push(out);
      return {success: true, result: true};
    },
  },
}));

// ---- The test picture ------------------------------------------------------------------------------------------------

const WIDTH = 120;
const HEIGHT = 100;
const BLACK = [0, 0, 0, 255];
const PAPER = [255, 255, 255, 255];

/**
 * The picture's rows as a PNG holds them once inflated: a filter byte (0, none) and then RGBA. A frame 4 px thick, which
 * stays a wall, with a cross of 1 px lines in it, which is a thin template line and no wall (TASK-0031).
 */
function rawRows(): Uint8Array {
  const stride = WIDTH * 4 + 1;
  const raw = new Uint8Array(HEIGHT * stride);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const ink = x < 4 || y < 4 || x >= WIDTH - 4 || y >= HEIGHT - 4 || x === 60 || y === 50;
      raw.set(ink ? BLACK : PAPER, y * stride + 1 + x * 4);
    }
  }
  return raw;
}

/** An 8-bit RGBA PNG of the test picture. parsePng does not read the checksums, so they are left at zero. */
function testPng(): Uint8Array {
  const chunk = (type: string, data: Uint8Array): number[] => {
    const len = data.length;
    return [len >>> 24, (len >>> 16) & 0xff, (len >>> 8) & 0xff, len & 0xff, ...Array.from(type, ch => ch.charCodeAt(0)), ...data, 0, 0, 0, 0];
  };
  const ihdr = new Uint8Array([0, 0, 0, WIDTH, 0, 0, 0, HEIGHT, 8, 6, 0, 0, 0]);
  return new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, ...chunk('IHDR', ihdr), ...chunk('IDAT', deflate(rawRows())), ...chunk('IEND', new Uint8Array(0))]);
}

const PICTURE = testPng();
/** The walls: the frame's cells, without the cross. */
const JS_MAP = templateWalls(inkMapFromRaw(rawRows(), WIDTH, HEIGHT, 1), CELL);
const PAGE = {filePath: '/sdcard/Note/test.note', page: 0, size: {width: WIDTH, height: HEIGHT}};

/** Packs cells as TemplateDecoderModule.kt does: cell i is bit (i % 8) of byte (i / 8), then base64. */
function pack(cells: Uint8Array): string {
  const bytes = new Uint8Array(Math.ceil(cells.length / 8));
  cells.forEach((v, i) => {
    if (v) {
      bytes[i >> 3] |= 1 << (i & 7);
    }
  });
  return Buffer.from(bytes).toString('base64');
}

/** The module's answer for the test picture: the walls in 4 px cells. */
function nativeAnswer(): Record<string, unknown> {
  return {width: WIDTH, height: HEIGHT, cols: JS_MAP.cols, rows: JS_MAP.rows, cell: CELL, bits: pack(JS_MAP.cells), ms: 250, wallMs: 38};
}

/** Whether the walls hold the 4 px frame but not the 1 px cross (TASK-0031). */
function frameButNoCross(map: {cols: number; cells: Uint8Array} | null): boolean {
  const wall = (x: number, y: number) => map!.cells[Math.floor(y / CELL) * map!.cols + Math.floor(x / CELL)] === 1;
  return wall(1, 1) && wall(WIDTH - 1, 30) && wall(30, HEIGHT - 1) && !wall(60, 20) && !wall(30, 50);
}

// ---- The stand-ins ---------------------------------------------------------------------------------------------------

const modules = NativeModules as Record<string, unknown>;
let fetched: string[];
let logs: string[];
let said: {fraction?: number; expected?: number}[];
let md5 = 0;
const realFetch = (globalThis as {fetch?: unknown}).fetch;

beforeAll(() => {
  (globalThis as {fetch?: unknown}).fetch = async (url: string) => {
    fetched.push(url);
    return {arrayBuffer: async () => PICTURE.slice().buffer};
  };
});
afterAll(() => {
  (globalThis as {fetch?: unknown}).fetch = realFetch;
});
beforeEach(() => {
  // A new template for each test, so the cache of ink maps starts empty for it.
  mockDevice.template = {name: 'style_test', md5: 'md5-' + ++md5};
  mockDevice.generated = [];
  mockDevice.deleted = [];
  fetched = [];
  logs = [];
  said = [];
  setProgressListener((stage, _label, fraction, expected) => {
    if (stage === 'template') {
      said.push({fraction, expected});
    }
  });
  jest.spyOn(console, 'log').mockImplementation((...a: unknown[]) => {
    logs.push(a.join(' '));
  });
});
afterEach(() => {
  delete modules[TEMPLATE_DECODER_MODULE];
  setProgressListener(null);
  jest.restoreAllMocks();
});

// ---- The tests -------------------------------------------------------------------------------------------------------

describe('the template read with the plugin\'s Android module', () => {
  it('uses the plugin\'s Android module, in the package com.perspectiveguides', () => {
    expect(TEMPLATE_DECODER_MODULE).toBe('PerspectiveTemplateDecoder');
    const kotlin = fs.readFileSync(
      path.join(__dirname, '..', '..', 'android', 'app', 'src', 'main', 'java', 'com', 'perspectiveguides', 'TemplateDecoderModule.kt'),
      'utf8',
    );
    expect(kotlin).toContain('package com.perspectiveguides');
    expect(kotlin).toContain('override fun getName(): String = "' + TEMPLATE_DECODER_MODULE + '"');
  });

  it('takes the module\'s grid, reads no file in JavaScript and logs how long it took', async () => {
    const inkMapFromPng = jest.fn(async (_path: string, _cell: number) => nativeAnswer());
    modules[TEMPLATE_DECODER_MODULE] = {inkMapFromPng};
    const out = await readTemplateMap(PAGE);
    expect(out.note).toBeNull();
    expect(out.map).toEqual(expect.objectContaining({cols: JS_MAP.cols, rows: JS_MAP.rows, cell: CELL}));
    expect(Array.from(out.map!.cells)).toEqual(Array.from(JS_MAP.cells));
    expect(inkMapFromPng).toHaveBeenCalledTimes(1);
    expect(inkMapFromPng).toHaveBeenCalledWith(mockDevice.generated[0], CELL);
    expect(mockDevice.generated[0]).toMatch(/^\/plugin\/template-.*\.png$/);
    expect(fetched).toEqual([]);
    expect(logs.some(l => /^CGTIME panel: native decode \d+ ms \(in Kotlin 250 ms\)$/.test(l))).toBe(true);
    expect(logs).toContain('CGTIME template walls: native 120x100, 38 ms');
    expect(frameButNoCross(out.map)).toBe(true);
    expect(logs.some(l => l.includes('native decode unavailable'))).toBe(false);
    expect(logs.some(l => l.includes('template unpack'))).toBe(false);
    expect(mockDevice.deleted).toEqual(mockDevice.generated);
    expect(out.timings).toEqual(expect.objectContaining({cached: false, readMs: 0}));
    // The bar plans about a second and ends full.
    expect(said.length).toBeGreaterThan(0);
    expect(said.every(s => s.expected === 1)).toBe(true);
    expect(said[said.length - 1].fraction).toBe(1);
  });

  const unavailable = [
    ['is missing', () => undefined, 'module not found'],
    ['is there without the method', () => ({}), 'module not found'],
    [
      'rejects',
      () => ({
        inkMapFromPng: async () => {
          throw new Error('BitmapFactory could not decode /plugin/template.png');
        },
      }),
      'BitmapFactory could not decode',
    ],
    ['answers another cell size', () => ({inkMapFromPng: async () => ({...nativeAnswer(), cell: 8})}), 'does not match its picture'],
    ['answers a grid that does not match its picture', () => ({inkMapFromPng: async () => ({...nativeAnswer(), cols: 3})}), 'does not match its picture'],
    ['answers too few bits', () => ({inkMapFromPng: async () => ({...nativeAnswer(), bits: 'AAAA'})}), 'fewer cells'],
    ['answers walls with thin template lines still in them, as before TASK-0031', () => ({inkMapFromPng: async () => ({...nativeAnswer(), wallMs: undefined})}), 'did not leave out thin template lines'],
  ] as const;
  it.each(unavailable)('reads the template in JavaScript and logs why when the module %s', async (_name, make, reason) => {
    const mod = make();
    if (mod) {
      modules[TEMPLATE_DECODER_MODULE] = mod;
    }
    const out = await readTemplateMap(PAGE);
    expect(logs.some(l => l.startsWith('CGTIME panel: native decode unavailable: ') && l.includes(reason))).toBe(true);
    expect(logs.some(l => /^CGTIME panel: native decode \d/.test(l))).toBe(false);
    expect(fetched).toEqual(['file://' + mockDevice.generated[0]]);
    expect(logs.some(l => l.includes('CGTIME panel: template unpack'))).toBe(true);
    expect(out.note).toBeNull();
    expect(Array.from(out.map!.cells)).toEqual(Array.from(JS_MAP.cells));
    // The JavaScript reads one cell per pixel, leaves out thin template lines, then pools the walls into 4 px cells.
    expect(frameButNoCross(out.map)).toBe(true);
    expect(logs.some(l => /^CGTIME template walls: JavaScript 120x100, \d+ ms$/.test(l))).toBe(true);
    expect(mockDevice.deleted).toEqual(mockDevice.generated);
    // The bar plans the JavaScript decode's 26 s once the module has failed.
    expect(said[said.length - 1].expected).toBe(26);
  });
});

describe('the cache of ink maps by template md5', () => {
  it('keeps the module\'s answer: the second read of the same template asks nothing', async () => {
    const inkMapFromPng = jest.fn(async () => nativeAnswer());
    modules[TEMPLATE_DECODER_MODULE] = {inkMapFromPng};
    const first = await readTemplateMap(PAGE);
    const second = await readTemplateMap(PAGE);
    expect(inkMapFromPng).toHaveBeenCalledTimes(1);
    expect(mockDevice.generated).toHaveLength(1);
    expect(second.timings?.cached).toBe(true);
    expect(second.map).toBe(first.map);
  });

  it('keeps the JavaScript answer too: the second read neither fetches nor asks the module', async () => {
    const first = await readTemplateMap(PAGE);
    const inkMapFromPng = jest.fn(async () => nativeAnswer());
    modules[TEMPLATE_DECODER_MODULE] = {inkMapFromPng};
    const second = await readTemplateMap(PAGE);
    expect(fetched).toHaveLength(1);
    expect(inkMapFromPng).not.toHaveBeenCalled();
    expect(second.timings?.cached).toBe(true);
    expect(second.map).toBe(first.map);
  });

  it('reads a different template again', async () => {
    const inkMapFromPng = jest.fn(async () => nativeAnswer());
    modules[TEMPLATE_DECODER_MODULE] = {inkMapFromPng};
    await readTemplateMap(PAGE);
    mockDevice.template = {name: 'style_other', md5: 'md5-other-' + md5};
    await readTemplateMap(PAGE);
    expect(inkMapFromPng).toHaveBeenCalledTimes(2);
  });
});

// ---- The fixture shared with InkCellsTest.kt -------------------------------------------------------------------------

const FIXTURE = path.join(__dirname, '..', '..', 'android', 'app', 'src', 'test', 'resources', 'ink-fixture.txt');
const FX_WIDTH = 130;
const FX_HEIGHT = 70;
const CELL_SIZE = 4;

type Px = [number, number, number, number];
// Mostly paper, with every edge of the ink rule: alpha 128 / 129, grey 127 / 128, and a coloured pixel.
const FX_PAPER: Px = [255, 255, 255, 255];
const FX_BLACK: Px = [0, 0, 0, 255];
const FX_GREY: Px = [160, 160, 160, 255];
const EDGES: Px[] = [
  [0, 0, 0, 255],
  [0, 0, 0, 129],
  [0, 0, 0, 128],
  [127, 127, 127, 255],
  [128, 128, 128, 255],
  [90, 130, 40, 255],
  [200, 20, 20, 255],
  [0, 0, 0, 0],
];

/**
 * The same pixels every run: a small linear congruential generator picks one in thirty pixels to be an edge case. Over them
 * lies thin and thick ink for the walls (TASK-0031): a level bar 4 px dark with grey edges (stays), one 3 px dark with grey
 * edges (goes), upright bars 4 px wide and 48 px long (stays, across the 64-row band) and 47 px long (goes), a 9 px border
 * (stays), 1 px grid lines that cross (go), and a dot 6 px across (goes).
 */
function makePixels(): Px[] {
  let seed = 12345;
  const next = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    return seed >> 8;
  };
  const out: Px[] = [];
  for (let i = 0; i < FX_WIDTH * FX_HEIGHT; i++) {
    out.push(next() % 30 === 0 ? EDGES[next() % EDGES.length] : FX_PAPER);
  }
  const paint = (x0: number, y0: number, x1: number, y1: number, px: Px) => {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        out[y * FX_WIDTH + x] = px;
      }
    }
  };
  paint(10, 2, 110, 3, FX_GREY); // level bar: grey edge, 4 dark rows, grey edge
  paint(10, 3, 110, 7, FX_BLACK);
  paint(10, 7, 110, 8, FX_GREY);
  paint(10, 11, 110, 12, FX_GREY); // level bar: grey edge, 3 dark rows, grey edge
  paint(10, 12, 110, 15, FX_BLACK);
  paint(10, 15, 110, 16, FX_GREY);
  paint(5, 20, 9, 68, FX_BLACK); // upright bar 48 px long
  paint(14, 20, 18, 67, FX_BLACK); // upright bar 47 px long
  paint(120, 0, 129, 70, FX_BLACK); // 9 px border
  paint(30, 40, 110, 41, FX_BLACK); // 1 px grid
  paint(30, 60, 110, 61, FX_BLACK);
  paint(50, 25, 51, 69, FX_BLACK);
  paint(90, 25, 91, 69, FX_BLACK);
  paint(65, 47, 71, 53, FX_BLACK); // dot
  return out;
}

function toHex(pixels: Px[]): string {
  return pixels.map(p => p.map(v => v.toString(16).padStart(2, '0')).join('')).join('');
}

/** Cells packed as the Kotlin packs them: cell i is bit (i % 8) of byte (i / 8), then base64. */
function packed(cells: Uint8Array): string {
  const bytes = new Uint8Array(Math.ceil(cells.length / 8));
  cells.forEach((v, i) => {
    if (v) {
      bytes[i >> 3] |= 1 << (i & 7);
    }
  });
  return Buffer.from(bytes).toString('base64');
}

/** The pixels as unfiltered PNG rows (filter byte 0). */
function fixtureRows(pixels: Px[]): Uint8Array {
  const stride = FX_WIDTH * 4;
  const raw = new Uint8Array(FX_HEIGHT * (stride + 1));
  for (let y = 0; y < FX_HEIGHT; y++) {
    for (let x = 0; x < FX_WIDTH; x++) {
      raw.set(pixels[y * FX_WIDTH + x], y * (stride + 1) + 1 + x * 4);
    }
  }
  return raw;
}

/** The JavaScript answers: every ink cell (inkMapFromRaw), and the walls (templateWalls), packed as base64. */
function jsBits(pixels: Px[]): {ink: string; walls: string} {
  const raw = fixtureRows(pixels);
  return {
    ink: packed(inkMapFromRaw(raw, FX_WIDTH, FX_HEIGHT, CELL_SIZE).cells),
    walls: packed(templateWalls(inkMapFromRaw(raw, FX_WIDTH, FX_HEIGHT, 1), CELL_SIZE).cells),
  };
}

describe('the ink fixture shared with the Kotlin test', () => {
  const pixels = makePixels();
  const bits = jsBits(pixels);
  const expected = [FX_WIDTH + ' ' + FX_HEIGHT + ' ' + CELL_SIZE, toHex(pixels), bits.ink, bits.walls].join('\n') + '\n';

  if (process.env.UPDATE_INK_FIXTURE) {
    fs.mkdirSync(path.dirname(FIXTURE), {recursive: true});
    fs.writeFileSync(FIXTURE, expected);
  }

  it('is still what the JavaScript decode gives for its pixels, both every ink cell and the walls', () => {
    expect(fs.readFileSync(FIXTURE, 'utf8')).toBe(expected);
  });

  it('has cells of both kinds, so a wrong rule or bit order cannot pass by luck', () => {
    const [, , ink, walls] = fs.readFileSync(FIXTURE, 'utf8').split('\n');
    const cols = Math.ceil(FX_WIDTH / CELL_SIZE);
    const rows = Math.ceil(FX_HEIGHT / CELL_SIZE);
    for (const b of [ink, walls]) {
      const grid = unpackInkBits(b, cols, rows, CELL_SIZE);
      const n = grid.cells.reduce((s, v) => s + v, 0);
      expect(n).toBeGreaterThan(8);
      expect(n).toBeLessThan(grid.cells.length - 8);
    }
  });

  it('keeps the thick and long ink as walls and leaves out the thin and the short', () => {
    const [, , , walls] = fs.readFileSync(FIXTURE, 'utf8').split('\n');
    const cols = Math.ceil(FX_WIDTH / CELL_SIZE);
    const grid = unpackInkBits(walls, cols, Math.ceil(FX_HEIGHT / CELL_SIZE), CELL_SIZE);
    const wall = (x: number, y: number) => grid.cells[Math.floor(y / CELL_SIZE) * cols + Math.floor(x / CELL_SIZE)] === 1;
    expect([wall(60, 4), wall(60, 13)]).toEqual([true, false]); // level bars 4 and 3 px dark
    expect([wall(6, 66), wall(15, 40)]).toEqual([true, false]); // upright bars 48 and 47 px long
    expect(wall(124, 35)).toBe(true); // 9 px border
    expect([wall(70, 40), wall(50, 30), wall(50, 40), wall(68, 50)]).toEqual([false, false, false, false]); // grid, crossing, dot
  });
});
