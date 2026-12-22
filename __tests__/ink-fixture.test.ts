/* eslint-disable no-bitwise -- the fixture holds packed bits and RGBA bytes */
/**
 * The checked-in fixture android/app/src/test/resources/ink-fixture.txt holds one small picture and the answers the
 * JavaScript gives for it (TASK-0102). Here the JavaScript must still give those answers; InkCellsTest.kt in the Android
 * project checks the Kotlin decoder against the same file. So a change to the ink rule or the bit order on either side
 * fails a test, and the two sides cannot drift apart without one of them failing.
 * The fixture's last line holds the walls (TASK-0118): the cells left once thin and short template ink is taken out. The
 * file is the same as in supernote-comic-panels and supernote-composition-guides.
 * To regenerate it after a deliberate change to the rule: UPDATE_INK_FIXTURE=1 npx jest __tests__/ink-fixture.test.ts
 */
import fs from 'fs';
import path from 'path';
import {inkMapFromRaw, templateWalls, unpackInkBits} from '../src/pixels';

const FIXTURE = path.join(__dirname, '..', 'android', 'app', 'src', 'test', 'resources', 'ink-fixture.txt');
const WIDTH = 130;
const HEIGHT = 70;
const CELL_SIZE = 4;

type Px = [number, number, number, number];
// Mostly paper, with every edge of the ink rule: alpha 128 / 129, grey 127 / 128, and a coloured pixel.
const PAPER: Px = [255, 255, 255, 255];
const BLACK: Px = [0, 0, 0, 255];
const GREY: Px = [160, 160, 160, 255];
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
 * lies thin and thick ink for the walls (TASK-0118): a level bar 4 px dark with grey edges (stays), one 3 px dark with grey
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
  for (let i = 0; i < WIDTH * HEIGHT; i++) {
    out.push(next() % 30 === 0 ? EDGES[next() % EDGES.length] : PAPER);
  }
  const paint = (x0: number, y0: number, x1: number, y1: number, px: Px) => {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        out[y * WIDTH + x] = px;
      }
    }
  };
  paint(10, 2, 110, 3, GREY); // level bar: grey edge, 4 dark rows, grey edge
  paint(10, 3, 110, 7, BLACK);
  paint(10, 7, 110, 8, GREY);
  paint(10, 11, 110, 12, GREY); // level bar: grey edge, 3 dark rows, grey edge
  paint(10, 12, 110, 15, BLACK);
  paint(10, 15, 110, 16, GREY);
  paint(5, 20, 9, 68, BLACK); // upright bar 48 px long
  paint(14, 20, 18, 67, BLACK); // upright bar 47 px long
  paint(120, 0, 129, 70, BLACK); // 9 px border
  paint(30, 40, 110, 41, BLACK); // 1 px grid
  paint(30, 60, 110, 61, BLACK);
  paint(50, 25, 51, 69, BLACK);
  paint(90, 25, 91, 69, BLACK);
  paint(65, 47, 71, 53, BLACK); // dot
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
function rawRows(pixels: Px[]): Uint8Array {
  const stride = WIDTH * 4;
  const raw = new Uint8Array(HEIGHT * (stride + 1));
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      raw.set(pixels[y * WIDTH + x], y * (stride + 1) + 1 + x * 4);
    }
  }
  return raw;
}

/** The JavaScript answers: every ink cell (inkMapFromRaw), and the walls (templateWalls), packed as base64. */
function jsBits(pixels: Px[]): {ink: string; walls: string} {
  const raw = rawRows(pixels);
  return {
    ink: packed(inkMapFromRaw(raw, WIDTH, HEIGHT, CELL_SIZE).cells),
    walls: packed(templateWalls(inkMapFromRaw(raw, WIDTH, HEIGHT, 1), CELL_SIZE).cells),
  };
}

describe('the Kotlin / JavaScript ink fixture', () => {
  const pixels = makePixels();
  const bits = jsBits(pixels);
  const expected = [WIDTH + ' ' + HEIGHT + ' ' + CELL_SIZE, toHex(pixels), bits.ink, bits.walls].join('\n') + '\n';

  if (process.env.UPDATE_INK_FIXTURE) {
    fs.mkdirSync(path.dirname(FIXTURE), {recursive: true});
    fs.writeFileSync(FIXTURE, expected);
  }

  it('is still what the JavaScript decode gives for its pixels, both every ink cell and the walls', () => {
    expect(fs.readFileSync(FIXTURE, 'utf8')).toBe(expected);
  });

  it('has cells of both kinds, so a wrong rule or bit order cannot pass by luck', () => {
    const [, , ink, walls] = fs.readFileSync(FIXTURE, 'utf8').split('\n');
    const cols = Math.ceil(WIDTH / CELL_SIZE);
    const rows = Math.ceil(HEIGHT / CELL_SIZE);
    for (const b of [ink, walls]) {
      const grid = unpackInkBits(b, cols, rows, CELL_SIZE);
      const n = grid.cells.reduce((s, v) => s + v, 0);
      expect(n).toBeGreaterThan(8);
      expect(n).toBeLessThan(grid.cells.length - 8);
    }
  });

  it('keeps the thick and long ink as walls and leaves out the thin and the short', () => {
    const [, , , walls] = fs.readFileSync(FIXTURE, 'utf8').split('\n');
    const cols = Math.ceil(WIDTH / CELL_SIZE);
    const grid = unpackInkBits(walls, cols, Math.ceil(HEIGHT / CELL_SIZE), CELL_SIZE);
    const wall = (x: number, y: number) => grid.cells[Math.floor(y / CELL_SIZE) * cols + Math.floor(x / CELL_SIZE)] === 1;
    expect([wall(60, 4), wall(60, 13)]).toEqual([true, false]); // level bars 4 and 3 px dark
    expect([wall(6, 66), wall(15, 40)]).toEqual([true, false]); // upright bars 48 and 47 px long
    expect(wall(124, 35)).toBe(true); // 9 px border
    expect([wall(70, 40), wall(50, 30), wall(50, 40), wall(68, 50)]).toEqual([false, false, false, false]); // grid, crossing, dot
  });
});
