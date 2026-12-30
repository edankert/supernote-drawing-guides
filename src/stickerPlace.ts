/**
 * Where the lines of a sticker end up (TASK-0107, TASK-0175). The Supernote puts a new sticker in the middle of the page,
 * in a selection box a little wider than the lines, and the plugin moves that box to where the lines belong.
 *
 * On a landscape note the Supernote measures the sticker as if the page were upright, so the box is no wider than the
 * short side of the page. The lines themselves stay whole.
 *
 * When the tablet is held the other way than the page is (a landscape note with the tablet upright), the Supernote places
 * the whole sticker smaller: lines, pen width and box at the page's short side / long side, three quarters on a Manta
 * (TASK-0180). The plugin does not read how the tablet is held: it asks for the size of the sticker file, which the
 * Supernote gives whole (`getStickerSize`, TASK-0182), and makes the box that size. Both halves of the plugin use this file.
 */
import type {Point, Rect, Size} from './geometry';

/** The widest the Supernote's selection box gets, or null where it is not cut: on an upright page no line can be that wide. */
const measuredWidth = (page: Size): number | null => (page.width > page.height ? page.height : null);

/**
 * How far to the left the points are moved before the sticker is written, in whole pixels. On a landscape note the lines
 * go to the left edge of the page, so that the Supernote has something to measure: lines that all lie right of the width
 * it measures might bring no selection (not seen on the tablet). On an upright note nothing moves.
 */
export function stickerShift(bounds: Rect, page: Size): number {
  return measuredWidth(page) === null ? 0 : Math.max(0, Math.floor(bounds.left));
}

/** The points, `by` pixels further left. */
export const movedLeft = (points: Point[], by: number): Point[] => points.map(p => ({x: p.x - by, y: p.y}));

/**
 * Where the selection box of a newly placed sticker must go so that its lines land in their place. The box gets the size
 * of the sticker file, `full`, which gives the lines their size and their pen width, and its middle goes to the middle of
 * the lines (supernote-event-probe TST-0008). `bounds` is where the lines belong on the page. A box of a sticker that was
 * placed whole has that size already; one that was placed smaller is asked for larger, and the lines and their pen width
 * grow with it (measured with build 2.0.5, TASK-0180). Without `full` the box keeps the size it has.
 *
 * When the lines are wider than the box was measured (a landscape note), the box holds only their left part, so it is
 * placed by its left edge: a margin left of the lines, the margin being the one the box shows in its height.
 */
export function boxFor(bounds: Rect, box: Rect, page?: Size, full?: Size | null): Rect {
  const width = Math.round(full ? full.width : box.right - box.left);
  const height = Math.round(full ? full.height : box.bottom - box.top);
  const measured = page ? measuredWidth(page) : null;
  const cut = measured !== null && bounds.right - bounds.left > measured;
  const margin = Math.max(0, (height - (bounds.bottom - bounds.top)) / 2);
  const left = Math.round(cut ? bounds.left - margin : (bounds.left + bounds.right - width) / 2) + 0;
  const top = Math.round((bounds.top + bounds.bottom - height) / 2) + 0;
  return {left, top, right: left + width, bottom: top + height};
}

/** True when two boxes are the same, give or take a pixel. A box already in its place is not moved. */
export function sameBox(a: Rect, b: Rect): boolean {
  return [a.left - b.left, a.top - b.top, a.right - b.right, a.bottom - b.bottom].every(d => Math.abs(d) <= 1);
}
