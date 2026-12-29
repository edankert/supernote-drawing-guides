/* eslint-disable no-bitwise -- the fixture holds packed bits */
/**
 * The slant fixture (TASK-0138): one picture with slanted borders, thin slanted rulings and a thick circle, and the walls
 * the JavaScript reader gives for it. InkCellsTest.kt reads the same file, so both readers are held to one answer.
 * To write it again after a deliberate change to the rule: UPDATE_INK_FIXTURE=1 npx jest __tests__/slantedFixture.test.ts
 */
import fs from 'fs';
import path from 'path';
import type {Point} from '../src/geometry';
import {CELL, templateWalls} from '../src/pixels';

const FIXTURE = path.join(__dirname, '..', 'android', 'app', 'src', 'test', 'resources', 'ink-slant-fixture.txt');
const SIZE = 480;

/** One byte per pixel: a pixel is ink when its middle lies within half the width of a line. */
function picture(): Uint8Array {
  const cells = new Uint8Array(SIZE * SIZE);
  const line = (a: Point, b: Point, width: number) => {
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const len2 = dx * dx + dy * dy;
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const t = Math.max(0, Math.min(1, ((x + 0.5 - a.x) * dx + (y + 0.5 - a.y) * dy) / len2));
        if (Math.hypot(x + 0.5 - a.x - t * dx, y + 0.5 - a.y - t * dy) <= width / 2) {
          cells[y * SIZE + x] = 1;
        }
      }
    }
  };
  const P = (x: number, y: number): Point => ({x, y});
  const shape = (corners: Point[], width: number) => corners.forEach((c, i) => line(c, corners[(i + 1) % corners.length], width));
  // A panel with a side 13 degrees off upright, one with a side 40 degrees off level, and one with a side of 5 px.
  shape([P(20, 20), P(200, 20), P(150, 240), P(20, 240)], 8);
  shape([P(230, 20), P(460, 20), P(460, 200), P(230, 60)], 10);
  line(P(30, 270), P(220, 330), 5);
  // Thin slanted rulings, and a thick circle.
  for (let x = 240; x < 320; x += 30) {
    line(P(x, 220), P(x + 160, 460), 2);
    line(P(x + 160, 220), P(x, 460), 3);
  }
  for (let i = 0; i < 60; i++) {
    const at = (k: number) => P(120 + 80 * Math.cos((k * Math.PI) / 30), 380 + 80 * Math.sin((k * Math.PI) / 30));
    line(at(i), at(i + 1), 10);
  }
  return cells;
}

/** Bit i % 8 of byte i / 8, then base64, as InkCells.kt packs. */
function pack(cells: Uint8Array): string {
  const bytes = new Uint8Array(Math.ceil(cells.length / 8));
  cells.forEach((v, i) => {
    if (v) {
      bytes[i >> 3] |= 1 << (i & 7);
    }
  });
  return Buffer.from(bytes).toString('base64');
}

it('gives the walls of the slant fixture, which InkCellsTest.kt gives too', () => {
  const ink = picture();
  const walls = templateWalls({cols: SIZE, rows: SIZE, cell: 1, cells: ink}, CELL);
  const text = [`${SIZE} ${SIZE} ${CELL}`, pack(ink), pack(walls.cells), ''].join('\n');
  if (process.env.UPDATE_INK_FIXTURE) {
    fs.writeFileSync(FIXTURE, text);
  }
  expect(fs.readFileSync(FIXTURE, 'utf8')).toBe(text);
  expect(walls.cells.reduce((n, v) => n + v, 0)).toBeGreaterThan(400);
});
