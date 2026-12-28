/**
 * Where a guide on the page lies, whichever kind it is (FEAT-0020). A straight line element holds its points in
 * `geometry`. A pen stroke has no geometry: the plugin reads its points once and keeps them in `guidePoints`
 * (`readGuidePoints` in `penStrokes.ts`). No device calls, so both halves' rules may use it.
 */
import type {Point, Rect} from './geometry';

/** The guide's points, or undefined for an element that has neither, such as a stroke of the user's. */
export function elementPoints(el: {geometry?: {points?: Point[] | null} | null; guidePoints?: Point[]} | null | undefined): Point[] | undefined {
  return el?.guidePoints ?? el?.geometry?.points ?? undefined;
}

/** True when the line from a to b has a part inside the rectangle. */
function touches(a: Point, b: Point, r: Rect): boolean {
  let from = 0;
  let to = 1;
  for (const [p, d, low, high] of [[a.x, b.x - a.x, r.left, r.right], [a.y, b.y - a.y, r.top, r.bottom]]) {
    if (d === 0) {
      if (p < low || p > high) {
        return false;
      }
      continue;
    }
    const t = [(low - p) / d, (high - p) / d].sort((m, n) => m - n);
    from = Math.max(from, t[0]);
    to = Math.min(to, t[1]);
  }
  return from <= to;
}

/**
 * What the Supernote's lasso takes of one layer, as far as the plugin can tell before it sends one (TASK-0156): a straight
 * line when the rectangle touches it, a pen stroke only when all of it lies inside (supernote-event-probe TST-0018). The
 * layer is the open one, which the plugin makes the guides' layer. An element whose points were not read, such as a
 * freehand stroke of the user's, is left out, so the answer can hold less than the lasso will, never more.
 */
export function lassoTakes<T extends {layerNum?: number; geometry?: {points?: Point[] | null} | null; guidePoints?: Point[]}>(elements: T[], layerId: number, rect: Rect): T[] {
  return elements.filter(el => {
    const points = el?.layerNum === layerId ? elementPoints(el) : undefined;
    if (!points || points.length === 0) {
      return false;
    }
    if (el.guidePoints) {
      return points.every(p => p.x >= rect.left && p.x <= rect.right && p.y >= rect.top && p.y <= rect.bottom);
    }
    return points.some((p, i) => touches(p, points[i + 1] ?? p, rect));
  });
}

/**
 * The most strokes the plugin asks for their points beside the old guides (TASK-0156). Each takes about 2 ms (23 took 54 ms
 * on the tablet, 2026-12-23), and a layer with the user's drawing on it, such as Main Layer, can hold thousands. With more
 * than this, none is read, and the screen says nothing about undo.
 */
export const MAX_STROKES_BESIDE = 500;

/**
 * The pen strokes on the guides' layer whose points are not read yet, such as the other half's guides and the user's own
 * freehand strokes. None when the layer holds no old guide of this half (`isOldGuide`, asked for each `userData`): the
 * draw then removes nothing, so where they lie does not matter.
 */
export function strokesBeside<T extends {layerNum?: number; userData?: unknown; guidePoints?: Point[]}>(listed: T[], layerId: number, isOldGuide: (userData: unknown) => boolean): T[] {
  const onLayer = listed.filter(el => el?.layerNum === layerId);
  if (!onLayer.some(el => isOldGuide(el.userData))) {
    return [];
  }
  return onLayer.filter(el => {
    const {type, stroke} = el as {type?: unknown; stroke?: {points?: {size?: unknown}} | null};
    return type === 0 && !el.guidePoints && typeof stroke?.points?.size === 'function';
  });
}
