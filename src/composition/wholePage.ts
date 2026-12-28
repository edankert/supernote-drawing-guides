/**
 * The panels of a page and the empty area around them (TASK-0137). A page with no panel is selected whole. A page whose
 * area around the panels covers more than half of it is open: that area stands for the whole page. It runs on the
 * JavaScript thread at every build of the walls, so it goes over the cells once, row by row, and does not flood-fill each
 * area: it joins the runs of empty cells of each row to those of the row above and keeps only each area's bounds and size.
 * @format
 */

import type {CellGrid} from '../pixels';

/** A panel is at least this wide and high in page pixels, about 8 mm, so a tick box or a small loop is not one. */
export const MIN_PANEL_PX = 100;

type Area = {parent: Area | null; minC: number; maxC: number; minR: number; maxR: number; size: number; done: boolean};
type Run = {from: number; to: number; area: Area};

const root = (a: Area): Area => {
  let r = a;
  while (r.parent) {
    r = r.parent;
  }
  if (r !== a) {
    a.parent = r;
  }
  return r;
};

export type PanelScan = {
  panels: number;
  /**
   * The share of the page's cells that lie in the empty area that reaches all four edges of the page (the largest such),
   * 0 to 1; 0 when there is none. Ink inside a panel makes no difference to it.
   */
  openShare: number;
  /** A cell of that area, or null when there is none. */
  open: {col: number; row: number} | null;
};

/**
 * Goes over the areas of empty cells (joined 4-way, as `floodFill` joins them). An area is a panel when it does not reach
 * all four edges of the page and is at least `MIN_PANEL_PX` wide and high.
 */
export function scanPanels(walls: CellGrid): PanelScan {
  const {cols, rows, cell, cells} = walls;
  let panels = 0;
  let open: PanelScan['open'] = null;
  let openSize = 0;
  /** Counts a complete area, once. */
  const complete = (a: Area, sample: {col: number; row: number}) => {
    if (a.done) {
      return;
    }
    a.done = true;
    if (a.minC === 0 && a.minR === 0 && a.maxC === cols - 1 && a.maxR === rows - 1) {
      if (a.size > openSize) {
        openSize = a.size;
        open = sample;
      }
    } else if ((a.maxC - a.minC + 1) * cell >= MIN_PANEL_PX && (a.maxR - a.minR + 1) * cell >= MIN_PANEL_PX) {
      panels++;
    }
  };
  let above: Run[] = [];
  for (let r = 0; r < rows; r++) {
    const row = cells.subarray(r * cols, (r + 1) * cols);
    const here: Run[] = [];
    let i = 0;
    let from = row.indexOf(0);
    while (from >= 0) {
      const wall = row.indexOf(1, from);
      const to = wall < 0 ? cols - 1 : wall - 1;
      while (i < above.length && above[i].to < from) {
        i++;
      }
      let area: Area | null = null;
      for (let j = i; j < above.length && above[j].from <= to; j++) {
        const other = root(above[j].area);
        if (!area) {
          area = other;
        } else if (other !== area) {
          other.parent = area;
          area.minC = Math.min(area.minC, other.minC);
          area.maxC = Math.max(area.maxC, other.maxC);
          area.minR = Math.min(area.minR, other.minR);
          area.size += other.size;
        }
      }
      area = area ?? {parent: null, minC: from, maxC: to, minR: r, maxR: r, size: 0, done: false};
      area.size += to - from + 1;
      area.minC = Math.min(area.minC, from);
      area.maxC = Math.max(area.maxC, to);
      area.maxR = r;
      here.push({from, to, area});
      from = wall < 0 ? -1 : row.indexOf(0, wall);
    }
    // An area of the row above with no run in this row is complete.
    for (const run of above) {
      const a = root(run.area);
      if (a.maxR < r) {
        complete(a, {col: run.from, row: r - 1});
      }
    }
    above = here;
  }
  for (const run of above) {
    complete(root(run.area), {col: run.from, row: rows - 1});
  }
  return {panels, openShare: openSize / (cols * rows), open};
}
