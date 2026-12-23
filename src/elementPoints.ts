/**
 * Where a guide on the page lies, whichever kind it is (FEAT-0020). A straight line element holds its points in
 * `geometry`. A pen stroke has no geometry: the plugin reads its points once and keeps them in `guidePoints`
 * (`readGuidePoints` in `penStrokes.ts`). No device calls, so both halves' rules may use it.
 */
import type {Point} from './geometry';

/** The guide's points, or undefined for an element that has neither, such as a stroke of the user's. */
export function elementPoints(el: {geometry?: {points?: Point[] | null} | null; guidePoints?: Point[]} | null | undefined): Point[] | undefined {
  return el?.guidePoints ?? el?.geometry?.points ?? undefined;
}
