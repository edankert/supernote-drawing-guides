/**
 * White guides do not clear walls (TASK-0018). A white stroke on a ticked layer clears the walls under it (FEAT-0002), but
 * a line that carries this plugin's tag is never part of the walls, so a white guide leaves the panels as they were.
 */
import type {Point} from '../../src/geometry';
import {findPanel, wallsAndCrosses, type ReadElement} from '../../src/panels';
import {WHITE_PEN, newDrawingId, writeTag} from '../../src/composition/plan';
import {CELL} from '../../src/pixels';

const PAGE = {width: 400, height: 400};
const at = (x: number, y: number): Point => ({x, y});
const cellAt = (g: {cols: number; cells: Uint8Array}, x: number, y: number) => g.cells[Math.floor(y / CELL) * g.cols + Math.floor(x / CELL)];

/** A straight line on the page as it is read: dark or white, with or without a tag. */
const line = (ref: number, a: Point, b: Point, white = false, userData?: string): ReadElement => ({
  ref,
  el: {layerNum: 0, userData, geometry: {points: [a, b], penColor: white ? WHITE_PEN : 0}},
  points: [a, b],
  white,
  order: ref,
  straight: true,
});

/** A box from (50, 50) to (350, 350), cut in two by a dark wall down x = 200, all on layer 0, which is ticked. */
const box: ReadElement[] = [
  line(0, at(50, 50), at(350, 50)),
  line(1, at(350, 50), at(350, 350)),
  line(2, at(350, 350), at(50, 350)),
  line(3, at(50, 350), at(50, 50)),
  line(4, at(200, 50), at(200, 350)),
];
const walls = (extra: ReadElement[]) => wallsAndCrosses(null, PAGE, [...box, ...extra], new Set([0]), null, new Map([[0, 0]]), new Set([0])).walls;
/** The right edge of the panel found at a point in the left half. */
const rightEdgeOfLeftPanel = (extra: ReadElement[]) => {
  const found = findPanel(walls(extra), at(120, 200));
  if (found.kind !== 'panel') {
    throw new Error('no panel found: ' + found.reason);
  }
  return found.bounds.right;
};

describe('a white guide on a wall', () => {
  // Along the middle of the wall, clear of the box's own border.
  const onWall = (userData?: string) => line(5, at(200, 100), at(200, 300), true, userData);

  it('without anything white, the wall splits the box in two', () => {
    expect(cellAt(walls([]), 200, 200)).toBe(1);
    expect(rightEdgeOfLeftPanel([])).toBeLessThanOrEqual(200);
  });
  it("does not open the wall when it carries the plugin's tag", () => {
    const tagged = onWall(writeTag(newDrawingId(), 'thirds'));
    expect(cellAt(walls([tagged]), 200, 200)).toBe(1);
    expect(rightEdgeOfLeftPanel([tagged])).toBeLessThanOrEqual(200);
  });
  it('nor when it is a tagged white pen stroke', () => {
    const points = [at(200, 100), at(200, 300)];
    const stroke = (userData: string): ReadElement => ({ref: 5, el: {layerNum: 0, userData, geometry: null, stroke: {penColor: WHITE_PEN}}, points, white: true, order: 5, straight: false, widthPx: 8});
    expect(cellAt(walls([stroke(writeTag(newDrawingId(), 'thirds'))]), 200, 200)).toBe(1);
    // The same stroke without the tag is the user's, and clears the wall.
    expect(cellAt(walls([stroke('')]), 200, 200)).toBe(0);
  });
  it('a white stroke with no tag still clears the wall, so the two halves are one panel', () => {
    const plain = onWall();
    expect(cellAt(walls([plain]), 200, 200)).toBe(0);
    expect(rightEdgeOfLeftPanel([plain])).toBeGreaterThan(300);
  });
});
