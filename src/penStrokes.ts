/**
 * A guide as a pen stroke (FEAT-0020): makes one, and reads the points of the guides already on the page back. The
 * Supernote writes a pen stroke in about a quarter of the time of a straight line element. Both halves use this file, so
 * it holds device calls and imports nothing from either half's rules. The caller says which strokes are its own and
 * writes the device log.
 */
import {PluginCommAPI} from 'sn-plugin-lib';
import type {Point} from './geometry';

/** The element type of a pen stroke. */
const STROKE_ELEMENT_TYPE = 0;
/** 10 is the technical (fineliner) pen. */
const PEN_TYPE_TECHNICAL = 10;
/** The pressure of every point. The technical pen draws one width, whatever the pressure. */
const PRESSURE = 1500;

/** What a stroke is made from. `thickness` is in pen units, and `userData` is the guide's tag, by which it is found again. */
export type StrokeSpec = {points: Point[]; pageNum: number; layerNum: number; thickness: number; penColor: number; userData: string};

/** The new element, or the call the Supernote refused with its answer, for the caller's device log. */
export type MadeStroke = {element: Record<string, unknown>} | {refused: string; answer: {success: boolean; result?: unknown; error?: {code?: number; message?: string}} | null | undefined};

/** One list of a stroke's points, as the SDK gives it (`ElementDataAccessor`). */
type List<T> = {
  size(): Promise<number>;
  getRange(start: number, count: number): Promise<T[]>;
  setRange(start: number, end: number, values: T[]): Promise<boolean>;
};

/** A new element of type 0, as far as this file fills it in. */
type NewStroke = {
  pageNum?: number;
  layerNum?: number;
  thickness?: number;
  userData?: string;
  stroke: {penType?: number; penColor?: number; points: List<Point>; pressures: List<number>; flagDraw: List<boolean>};
  recognizeResult?: Record<string, unknown>;
};

/** The points in whole pixels, because the SDK cuts a fraction off; a point equal to the one before it is left out. */
function wholePoints(points: Point[]): Point[] {
  const whole: Point[] = [];
  for (const p of points) {
    const q = {x: Math.round(p.x), y: Math.round(p.y)};
    const last = whole[whole.length - 1];
    if (!last || last.x !== q.x || last.y !== q.y) {
      whole.push(q);
    }
  }
  return whole;
}

/** Makes one pen stroke: `createElement(0)`, the pen fields, and the three lists, which must be equally long. */
export async function makeStroke(spec: StrokeSpec): Promise<MadeStroke> {
  const created = (await PluginCommAPI.createElement(STROKE_ELEMENT_TYPE)) as {success: boolean; result?: NewStroke; error?: {code?: number; message?: string}} | null;
  if (!created?.success || !created.result) {
    return {refused: 'createElement', answer: created};
  }
  const el = created.result;
  const points = wholePoints(spec.points);
  el.pageNum = spec.pageNum;
  el.layerNum = spec.layerNum;
  el.thickness = spec.thickness;
  el.userData = spec.userData;
  el.stroke.penType = PEN_TYPE_TECHNICAL;
  el.stroke.penColor = spec.penColor;
  const xs = points.map(p => p.x);
  const ys = points.map(p => p.y);
  el.recognizeResult = {
    ...el.recognizeResult,
    predict_name: 'others',
    up_left_point_x: xs.reduce((a, b) => Math.min(a, b)),
    up_left_point_y: ys.reduce((a, b) => Math.min(a, b)),
    down_right_point_x: xs.reduce((a, b) => Math.max(a, b)),
    down_right_point_y: ys.reduce((a, b) => Math.max(a, b)),
  };
  // A new stroke's lists are empty, so setRange inserts every value and no size() call is needed. The three calls do not
  // wait for each other: the SDK does each one's work before it returns, in the order sent.
  const end = points.length - 1;
  const set = await Promise.all([
    el.stroke.points.setRange(0, end, points),
    el.stroke.pressures.setRange(0, end, points.map(() => PRESSURE)),
    el.stroke.flagDraw.setRange(0, end, points.map(() => true)),
  ]);
  const refused = set.findIndex(ok => !ok);
  if (refused >= 0) {
    return {refused: 'setRange on stroke.' + ['points', 'pressures', 'flagDraw'][refused], answer: {success: false, result: false}};
  }
  return {element: el as unknown as Record<string, unknown>};
}

/** An element as `getElements` lists it, as far as reading its stroke needs. */
export type StrokeElement = {type?: number; userData?: unknown; stroke?: unknown; guidePoints?: Point[]};

/** The points of an element's stroke. None for a list that is empty, for which `size()` answers 0 or -1. */
async function strokePoints(list: List<Point>): Promise<Point[]> {
  const n = await list.size();
  return n > 0 ? list.getRange(0, n) : [];
}

/**
 * Reads the points of every pen stroke whose `userData` the caller calls its own, all at once, and keeps them on the
 * element in `guidePoints`. No other stroke is read. Gives the number of strokes read.
 */
export async function readGuidePoints(elements: StrokeElement[], isMine: (userData: unknown) => boolean): Promise<number> {
  const mine: {el: StrokeElement; list: List<Point>}[] = [];
  for (const el of elements) {
    const list = (el?.stroke as {points?: List<Point>} | null | undefined)?.points;
    if (el?.type === STROKE_ELEMENT_TYPE && isMine(el.userData) && typeof list?.size === 'function') {
      mine.push({el, list});
    }
  }
  await Promise.all(
    mine.map(async ({el, list}) => {
      el.guidePoints = await strokePoints(list);
    }),
  );
  return mine.length;
}
