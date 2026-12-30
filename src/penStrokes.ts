/**
 * A guide as a pen stroke (FEAT-0020): makes one, and reads the points of the guides already on the page back. The
 * Supernote writes a pen stroke in about a quarter of the time of a straight line element. Both halves use this file, so
 * it holds device calls and imports nothing from either half's rules. The caller says which strokes are its own and
 * writes the device log.
 */
import {PluginCommAPI} from 'sn-plugin-lib';
import type {Point, Size} from './geometry';

/** The element type of a pen stroke. */
const STROKE_ELEMENT_TYPE = 0;
/** 10 is the technical (fineliner) pen. */
const PEN_TYPE_TECHNICAL = 10;
/** The pressure of every point. The technical pen draws one width, whatever the pressure. */
const PRESSURE = 1500;

/** How long a draw waits for the size of its sticker once the sticker's selection box is there. */
const STICKER_SIZE_WAIT_MS = 2000;

/**
 * Asks the Supernote for the size of a sticker file (TASK-0182): the full size, also when the sticker is then placed
 * smaller. Call it before the insert, and call what it returns once the selection box is there. That gives the size, or
 * null when the Supernote refuses, throws or says nothing in time. It never throws, and every answer goes to `log`.
 */
export function askStickerSize(stickerPath: string, log: (text: string) => void): () => Promise<Size | null> {
  let answered = false;
  let size: Size | null = null;
  let arrived = () => {};
  const answer = new Promise<void>(resolve => (arrived = resolve));
  const take = (said: string, width?: number, height?: number) => {
    answered = true;
    size = (width ?? 0) > 0 && (height ?? 0) > 0 ? {width: width!, height: height!} : null;
    log('getStickerSize answered ' + said);
    arrived();
  };
  const failed = (e: unknown) => take('by throwing: ' + String(e));
  try {
    PluginCommAPI.getStickerSize(stickerPath).then(a => take(JSON.stringify(a), a?.result?.width, a?.result?.height), failed);
  } catch (e) {
    failed(e);
  }
  return async () => {
    if (!answered) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      await Promise.race([answer, new Promise<void>(resolve => (timer = setTimeout(resolve, STICKER_SIZE_WAIT_MS)))]);
      clearTimeout(timer);
    }
    if (!size) {
      log('no size from getStickerSize, so the box keeps its size');
    }
    return size;
  };
}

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

/** How many strokes `readStrokesBeside` asks for at once: after a tap on Draw at most this many are still on their way. */
const STROKES_PER_BATCH = 20;

/**
 * Reads the points of the strokes beside the old guides (`strokesBeside`), so the screen can tell before a draw whether the
 * lasso around the old guides would hold them (TASK-0156). Nothing waits for it. It asks a few at a time and stops as soon
 * as `stopped` says so, which it does from the tap on Draw on. Gives the number of strokes read; when a batch cannot be
 * read it stops there and gives the number read before it. With strokes unread the screen can miss its warning, and never
 * shows one it would not show with all of them. `prefix` starts its line in the device log.
 */
export async function readStrokesBeside(strokes: StrokeElement[], stopped: () => boolean, prefix: string): Promise<number> {
  const t = Date.now();
  let read = 0;
  try {
    for (let at = 0; at < strokes.length && !stopped(); at += STROKES_PER_BATCH) {
      read += await readGuidePoints(strokes.slice(at, at + STROKES_PER_BATCH), () => true);
    }
  } catch (e) {
    console.log(prefix + ' reading the strokes beside the guides failed: ' + (e instanceof Error ? e.message : String(e)));
    return read;
  }
  if (strokes.length > 0) {
    console.log(prefix + ' read the points of ' + read + ' other strokes on the guides layer ' + (Date.now() - t) + ' ms');
  }
  return read;
}
