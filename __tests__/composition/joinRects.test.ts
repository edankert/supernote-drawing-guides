/**
 * The rule that closes the seam between a panel's rectangles (TASK-0134).
 * @format
 */
import {joinRects} from '../../src/PanelPicker';

const r = (left: number, top: number, right: number, bottom: number) => ({left, top, right, bottom});

describe('rectangles one above the other (joinRects)', () => {
  it('makes the upper of two that share a column one screen pixel longer, and leaves a lower edge with nothing under it', () => {
    expect(joinRects([r(0, 0, 10, 5), r(5, 5, 20, 8)], 0.5)).toEqual([r(0, 0, 10, 5.5), r(5, 5, 20, 8)]);
    // In the other order too, and with edges that differ by less than the rounding of the sums.
    expect(joinRects([r(5, 0.1 + 0.2, 20, 8), r(0, 0, 10, 0.3)], 0.5)).toEqual([r(5, 0.1 + 0.2, 20, 8), r(0, 0, 10, 0.8)]);
  });

  it('leaves alone rectangles that only touch at a corner, lie in other columns or do not meet', () => {
    const rects = [r(0, 0, 10, 5), r(10, 5, 20, 8), r(30, 5, 40, 8), r(0, 6, 10, 9)];
    expect(joinRects(rects, 0.5)).toEqual(rects);
  });

  it('joins every strip of a slanted panel to the next one', () => {
    const strips = Array.from({length: 400}, (_, i) => r(i, 2 * i, i + 300, 2 * i + 2));
    expect(joinRects(strips, 0.5).map((s, i) => s.bottom - strips[i].bottom)).toEqual([...Array(399).fill(0.5), 0]);
  });
});
