/**
 * The search for the panels of a page and the empty area around them (TASK-0137).
 * @format
 */
import {scanPanels, MIN_PANEL_PX} from '../../src/composition/wholePage';
import {emptyGrid, floodFill, regionBounds, touchesAllEdges, type CellGrid} from '../../src/pixels';

const PAGE = {width: 1920, height: 2560};

/** Marks a rectangle of cells as wall. */
const fill = (g: CellGrid, c: number, r: number, w: number, h: number) => {
  for (let y = r; y < r + h; y++) {
    g.cells.fill(1, y * g.cols + c, y * g.cols + c + w);
  }
};
/** A closed box whose inside is `w` by `h` cells. */
const box = (g: CellGrid, c: number, r: number, w: number, h: number) => {
  fill(g, c, r, w + 2, 1);
  fill(g, c, r + h + 1, w + 2, 1);
  fill(g, c, r, 1, h + 2);
  fill(g, c + w + 1, r, 1, h + 2);
};

/** The same answers from a flood fill of each area, as `findPanel` looks at one. */
function byFlood(walls: CellGrid): {panels: number; openShare: number} {
  const seen = new Uint8Array(walls.cells.length);
  let panels = 0;
  let open = 0;
  for (let i = 0; i < walls.cells.length; i++) {
    if (walls.cells[i] === 0 && !seen[i]) {
      const area = floodFill(walls, {col: i % walls.cols, row: Math.floor(i / walls.cols)});
      let size = 0;
      area.cells.forEach((v, j) => {
        seen[j] = seen[j] || v;
        size += v;
      });
      const b = regionBounds(area)!;
      if (touchesAllEdges(area)) {
        open = Math.max(open, size);
      } else if (b.right - b.left >= MIN_PANEL_PX && b.bottom - b.top >= MIN_PANEL_PX) {
        panels++;
      }
    }
  }
  return {panels, openShare: open / walls.cells.length};
}

describe('scanPanels', () => {
  const side = MIN_PANEL_PX / 4;

  it('finds none on an empty page, which is all open area, or in a box under 100 px wide or high', () => {
    const g = emptyGrid(PAGE);
    expect(scanPanels(g)).toMatchObject({panels: 0, openShare: 1});
    box(g, 20, 20, side - 1, 200);
    box(g, 200, 20, 200, side - 1);
    expect(scanPanels(g).panels).toBe(0);
  });

  it('finds a box of 100 px each way, also one near the foot of the page, and the area around it', () => {
    for (const row of [20, 600]) {
      const g = emptyGrid(PAGE);
      box(g, 20, row, side, side);
      const scan = scanPanels(g);
      expect(scan).toMatchObject({panels: 1, openShare: 1 - ((side + 2) * (side + 2)) / (g.cols * g.rows)});
      expect(touchesAllEdges(floodFill(g, scan.open!))).toBe(true);
    }
  });

  it('gives the same open area whatever ink lies inside a panel', () => {
    const g = emptyGrid(PAGE);
    box(g, 2, 2, 400, 500);
    const before = scanPanels(g);
    fill(g, 20, 20, 360, 460);
    expect(scanPanels(g)).toEqual(before);
  });

  it('gives no open area when no area reaches all four edges', () => {
    const g = emptyGrid(PAGE);
    fill(g, 0, 300, g.cols, 1);
    expect(scanPanels(g)).toMatchObject({openShare: 0, open: null});
  });

  it('counts an area that touches three edges, as a tap does', () => {
    const g = emptyGrid(PAGE);
    fill(g, 0, 300, g.cols, 1);
    expect(scanPanels(g).panels).toBeGreaterThan(0);
  });

  it('joins the arms of an area that meet only lower down', () => {
    const g = emptyGrid(PAGE);
    box(g, 20, 20, 60, 60);
    fill(g, 40, 21, 10, 50);
    expect(scanPanels(g)).toMatchObject({panels: 1, openShare: (g.cols * g.rows - 62 * 62) / (g.cols * g.rows)});
  });

  it('answers as a flood fill of every area does, on random small pages', () => {
    let seed = 1;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let open = 0;
    let closed = 0;
    for (let n = 0; n < 600; n++) {
      const g = emptyGrid({width: 240, height: 240});
      const share = 0.02 + (n % 10) * 0.03;
      g.cells.forEach((_, i) => (g.cells[i] = random() < share / 4 ? 1 : 0));
      for (let k = 0; k < 6; k++) {
        const c = Math.floor(random() * 50);
        const r = Math.floor(random() * 50);
        fill(g, c, r, random() < 0.5 ? 1 : 10 + Math.floor(random() * (50 - Math.min(c, 39))), 1);
        fill(g, c, r, 1, 10 + Math.floor(random() * (50 - Math.min(r, 39))));
      }
      const want = byFlood(g);
      const got = scanPanels(g);
      expect([n, got.panels, got.openShare]).toEqual([n, want.panels, want.openShare]);
      expect([n, got.open !== null]).toEqual([n, want.openShare > 0]);
      open += want.panels > 0 && want.openShare > 0.5 ? 1 : 0;
      closed += want.panels > 0 && want.openShare <= 0.5 ? 1 : 0;
    }
    // Both kinds came up often enough for the comparison to mean something.
    expect(open).toBeGreaterThan(5);
    expect(closed).toBeGreaterThan(5);
  });

  it('takes under a second on a full page, also on one full of dots', () => {
    const blank = emptyGrid(PAGE);
    const dots = emptyGrid(PAGE);
    for (let r = 2; r < dots.rows; r += 8) {
      for (let c = 2; c < dots.cols; c += 8) {
        fill(dots, c, r, 2, 2);
      }
    }
    for (const [name, g] of [['blank', blank], ['dotted', dots]] as const) {
      const t0 = Date.now();
      for (let i = 0; i < 20; i++) {
        expect(scanPanels(g).panels).toBe(0);
      }
      const each = (Date.now() - t0) / 20;
      process.stdout.write('scanPanels, ' + name + ' 1920 x 2560 page: ' + each + ' ms\n');
      expect(each).toBeLessThan(1000);
    }
  });
});
