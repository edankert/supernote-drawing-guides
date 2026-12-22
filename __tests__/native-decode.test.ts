/**
 * The native branch of the template read (FEAT-0016, TASK-0101). `readTemplateInkMap` is reached through `prepareTemplateRegion`.
 * `NativeModules.PerspectiveTemplateDecoder` is replaced by a fake that answers like TemplateDecoderModule.kt; the SDK is the
 * in-memory stand-in of test-support/sdk.ts. The Kotlin decode itself runs only on the tablet (TST-0015).
 * Both readers leave out template lines thinner than 4 px or shorter than 48 px (TASK-0118), so a ruled, dotted or grid page
 * has no panel and the guides cover the page.
 */
import {NativeModules} from 'react-native';
import {inflate} from 'pako';
import {CELL, inkMapFromPng, templateWalls} from '../src/pixels';
import {prepareTemplateRegion, setProgressListener} from '../src/supernote';
import {TEMPLATE_SECONDS_JS, TEMPLATE_SECONDS_NATIVE} from '../src/plan';
import {BACKGROUND, MAIN, installFileFetch, sdk} from '../test-support/sdk';
import {COMIC_PAGE, COMIC_PANELS, comicTemplatePng, encodePng} from '../test-support/template';

const PAGE = {filePath: '/sdcard/NOTE/Note/test.note', page: 0, size: COMIC_PAGE};
const CENTRE = {x: 960, y: 980};
const INSIDE = COMIC_PANELS[1];

let picture: Uint8Array;
let restoreFetch: () => void;
let fetched: string[];
let logs: string[];
const modules = NativeModules as Record<string, unknown>;

/** The module's answer for the test picture: the walls from the JavaScript decode, packed as TemplateDecoderModule.kt packs them. */
function nativeAnswer(): Record<string, unknown> {
  const fine = inkMapFromPng(picture, d => inflate(d), 1);
  const map = {...templateWalls(fine, CELL), width: fine.width, height: fine.height};
  const bytes = new Uint8Array(Math.ceil(map.cells.length / 8));
  map.cells.forEach((v, i) => {
    if (v) {
      bytes[i >> 3] |= 1 << (i & 7);
    }
  });
  return {width: map.width, height: map.height, cols: map.cols, rows: map.rows, cell: map.cell, bits: Buffer.from(bytes).toString('base64'), ms: 250, wallMs: 38};
}

function region() {
  return prepareTemplateRegion(PAGE, CENTRE, [], {template: true, layers: []});
}

beforeAll(() => {
  picture = comicTemplatePng();
  restoreFetch = installFileFetch();
  const realFetch = (globalThis as unknown as {fetch: (u: string) => Promise<unknown>}).fetch;
  (globalThis as unknown as {fetch: unknown}).fetch = (u: string) => {
    fetched.push(u);
    return realFetch(u);
  };
});
afterAll(() => restoreFetch());
beforeEach(() => {
  sdk.reset();
  sdk.setNote({layers: [MAIN, BACKGROUND], template: {name: 'style_comic4', md5: 'comic-4-native-' + Math.random()}});
  sdk.setTemplatePicture(picture);
  fetched = [];
  logs = [];
  jest.spyOn(console, 'log').mockImplementation((...a: unknown[]) => {
    logs.push(a.join(' '));
  });
});
afterEach(() => {
  delete modules.PerspectiveTemplateDecoder;
  setProgressListener(null);
  jest.restoreAllMocks();
});

describe('the template read with the plugin\'s Android module', () => {
  it('uses the module\'s grid, fetches no picture, decodes nothing in JavaScript, and plans about 1 s on the bar', async () => {
    const answer = nativeAnswer();
    const inkMapFromPngNative = jest.fn(async (path: string, cell: number) => {
      expect(path).toMatch(/template-.*\.png$/);
      expect(cell).toBe(CELL);
      return answer;
    });
    modules.PerspectiveTemplateDecoder = {inkMapFromPng: inkMapFromPngNative};
    const said: {fraction?: number; expected?: number}[] = [];
    setProgressListener((stage, _label, fraction, expected) => stage === 'template' && said.push({fraction, expected}));
    const out = await region();
    expect(inkMapFromPngNative).toHaveBeenCalledTimes(1);
    expect(fetched).toEqual([]);
    expect(logs.some(l => l.includes('template unpack'))).toBe(false);
    expect(logs.some(l => l.includes('native decode unavailable'))).toBe(false);
    expect(out.target?.bounds.top).toBeGreaterThanOrEqual(INSIDE.top - CELL);
    expect(said.length).toBeGreaterThan(0);
    expect(said.every(s => s.expected === TEMPLATE_SECONDS_NATIVE)).toBe(true);
    expect(said[said.length - 1].fraction).toBe(1);
    expect(logs).toContain('PGTIME template walls: native 1920x2560, 38 ms');
  });

  const unavailable = [
    ['is missing', () => undefined, 'module not found'],
    ['rejects', () => ({inkMapFromPng: async () => { throw new Error('boom'); }}), 'boom'],
    ['answers another cell size', () => ({inkMapFromPng: async () => ({...nativeAnswer(), cell: 8})}), 'does not match'],
    ['answers a grid that does not match its picture', () => ({inkMapFromPng: async () => ({...nativeAnswer(), cols: 3})}), 'does not match'],
    ['answers walls with thin template lines still in them, as before TASK-0118', () => ({inkMapFromPng: async () => ({...nativeAnswer(), wallMs: undefined})}), 'did not leave out thin template lines'],
  ] as const;
  it.each(unavailable)('falls back to the JavaScript decode and logs why when the module %s', async (_name, make, reason) => {
    const mod = make();
    if (mod) {
      modules.PerspectiveTemplateDecoder = mod;
    }
    const said: (number | undefined)[] = [];
    setProgressListener((stage, _label, _f, expected) => stage === 'template' && said.push(expected));
    const out = await region();
    expect(logs.some(l => l.startsWith('PGTIME panel: native decode unavailable: ') && l.includes(reason))).toBe(true);
    expect(fetched).toHaveLength(1);
    expect(logs.some(l => l.includes('template unpack'))).toBe(true);
    expect(out.target).not.toBeNull();
    expect(said).toContain(TEMPLATE_SECONDS_JS);
    expect(said[said.length - 1]).toBe(TEMPLATE_SECONDS_JS);
    expect(logs.some(l => /^PGTIME template walls: JavaScript 1920x2560, \d+ ms$/.test(l))).toBe(true);
    expect(logs.some(l => l.startsWith('PGTIME template walls: native'))).toBe(false);
  });
});

describe('a template with thin lines (TASK-0118)', () => {
  const {width, height} = COMIC_PAGE;
  // Rulings 1 and 2 px every 36 px, from edge to edge; dots 2 and 6 px across every 40 px and a grid of 1 px lines every 40 px, inside a 100 px margin.
  const inside = (x: number, y: number) => x >= 100 && x < width - 100 && y >= 100 && y < height - 100;
  const pages = {
    ruled: (_x: number, y: number) => y >= 100 && y < height - 100 && (y % 36 === 0 || y % 72 === 1),
    dotted: (x: number, y: number) => inside(x, y) && (x % 80 < 2 ? y % 80 < 2 : x % 80 >= 40 && x % 80 < 46 && y % 80 >= 40 && y % 80 < 46),
    grid: (x: number, y: number) => inside(x, y) && (x % 40 === 0 || y % 40 === 0),
  };

  it.each(Object.entries(pages))('finds no panel on a %s page, so the guides cover the page, with the JavaScript reader', async (_name, isInk) => {
    sdk.setTemplatePicture(encodePng(width, height, isInk));
    const out = await region();
    expect(out.target).toBeNull();
    expect(out.notes).toContain('No panel around the marks, so the guides cover the page.');
    expect(logs.some(l => /^PGTIME template walls: JavaScript 1920x2560, \d+ ms$/.test(l))).toBe(true);
  });

  it('keeps rulings 4 px thick as walls, so the marks find the strip between two of them', async () => {
    // Rulings 4 px thick at y 900 to 903 and 1100 to 1103, from edge to edge of the page.
    sdk.setTemplatePicture(encodePng(width, height, (_x, y) => (y >= 900 && y < 904) || (y >= 1100 && y < 1104)));
    const out = await region();
    expect(out.target).not.toBeNull();
    expect(out.target!.bounds.top).toBeGreaterThanOrEqual(900);
    expect(out.target!.bounds.bottom).toBeLessThanOrEqual(1104);
  });
});
