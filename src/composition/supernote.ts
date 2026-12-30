/**
 * Thin wrappers around sn-plugin-lib. Every call to the device lives here; the rules and the sentences are in plan.ts.
 */
import {Inflate} from 'pako';
import {NativeModules, Vibration} from 'react-native';
import {FileUtils, PluginCommAPI, PluginFileAPI, PluginManager, PluginNoteAPI} from 'sn-plugin-lib';
import type {GuideLine} from './guides';
import {elementPoints} from '../elementPoints';
import type {Point, Rect, Size} from '../geometry';
import {movedLeft, stickerShift} from '../stickerPlace';
import {makeStroke, readGuidePoints, askStickerSize} from '../penStrokes';
import {CELL, PEN_UNITS_PER_PX, inkMapRows, parsePng, templateWalls, unpackInkBits, type CellGrid} from '../pixels';
import {
  AWAKE_RELEASED_LINE,
  CLEAR_FAILED_MESSAGE,
  HOLD_CHECK_MS,
  INSERT_SECONDS_PER_LINE,
  LAYER_NOT_MADE_MESSAGE,
  LOG_PREFIX,
  MAKE_SECONDS_PER_LINE,
  MISPLACED_MESSAGE,
  NOTES_ONLY_MESSAGE,
  NO_LAYERS_MESSAGE,
  PLACE_SECONDS,
  PROGRESS_BLOCKS,
  REMOVING_GUIDES_LABEL,
  RECOGNITION_NOTE_ERROR_CODE,
  TEMPLATE_SIZE_MESSAGE,
  TEMPLATE_UNREADABLE_MESSAGE,
  WHITE_PEN,
  asksAgain,
  awakeAskedLine,
  awakeFailedLine,
  awakeReleaseFailedLine,
  boundsOf,
  boxFor,
  holdPattern,
  holdMs,
  isNoteFile,
  isOwnMark,
  lassoAround,
  lassoBox,
  lassoVerdict,
  layerProblem,
  newDrawingId,
  oldGuideGroups,
  oldGuideNumbers,
  oldGuidesAction,
  pickableLayers,
  readTag,
  resolveLayerChoice,
  sameBox,
  templateWallsLine,
  writeTag,
  type ClearReport,
  type DrawReport,
  type DrawUndo,
  type DrawStage,
  type GuideTarget,
  type Layer,
  type LayerChoice,
  type LayerElement,
  type OldGuideGroup,
  type OldGuidesChoice,
  type OldGuidesOutcome,
  type UndoVerdict,
} from './plan';
import type {ReadElement} from '../panels';

/** Pen colours the SDK accepts. */
export const PEN_COLOR = {black: 0, darkGray: 157, lightGray: 201, white: WHITE_PEN} as const;

type ApiResponse<T> = {success: boolean; result?: T; error?: {code?: number; message?: string}};

export type PageInfo = {filePath: string; page: number; size: Size};

/** Permission names; each must also be listed under "uses-permissions" in PluginConfig.json. */
export const FILE_READ = 'plugin.permission.FILE:READ';
export const FILE_WRITE = 'plugin.permission.FILE:WRITE';

const WHY: Record<string, string> = {
  [FILE_READ]: 'Drawing Guides reads the page size, the layers and the selection of the open note.',
  [FILE_WRITE]: 'Drawing Guides adds guide lines to the open note.',
};

/** Writes one line to the device log with the plugin's prefix. */
function logLine(text: string): void {
  console.log(LOG_PREFIX + ' ' + text);
}

/**
 * Logs what the device answered, for the log only. The screen never shows the device's own error text; it shows a plain
 * sentence from plan.ts.
 */
function logFailure(label: string, res: ApiResponse<unknown> | null | undefined): void {
  logLine(label + ' failed: ' + describeError(res));
}

/**
 * Makes sure the plugin holds a permission. The firmware refuses read calls (error 1503) and write calls (1501) until
 * the plugin has it. If it is missing, this shows the device's "Don't allow / Allow this time only / Always allow"
 * dialog; 1 and 2 grant it, 0 and -1 (cancelled) do not. "Allow this time only" ends when the plugin closes, so this
 * runs before every use, as Supernote's permission guide recommends.
 */
export async function ensurePermission(permission: string): Promise<void> {
  const has = (await PluginManager.hasPermission(permission)) as number;
  if (has > 0) {
    return;
  }
  const choice = (await PluginManager.requestPermission(permission, WHY[permission])) as number;
  if (!(choice > 0)) {
    throw new Error(`Permission ${permission} was not granted.`);
  }
}

/** Reads the open file, its current page and that page's size in pixels. */
export async function readCurrentPage(): Promise<PageInfo> {
  await ensurePermission(FILE_READ);
  const pathRes = (await PluginCommAPI.getCurrentFilePath()) as ApiResponse<string>;
  if (!pathRes?.success || !pathRes.result) {
    throw new Error('getCurrentFilePath failed: ' + describeError(pathRes));
  }
  const pageRes = (await PluginCommAPI.getCurrentPageNum()) as ApiResponse<number>;
  if (!pageRes?.success || typeof pageRes.result !== 'number') {
    throw new Error('getCurrentPageNum failed: ' + describeError(pageRes));
  }
  const sizeRes = (await PluginFileAPI.getPageSize(pathRes.result, pageRes.result)) as ApiResponse<Size>;
  if (!sizeRes?.success || !sizeRes.result) {
    throw new Error('getPageSize failed: ' + describeError(sizeRes));
  }
  return {filePath: pathRes.result, page: pageRes.result, size: sizeRes.result};
}

/**
 * Runs one step of a draw and writes how long it took to the device log (logcat, tag ReactNativeJS, prefix CGTIME), so a
 * slow draw can be traced over USB.
 */
export async function timed<T>(label: string, run: () => Promise<T>): Promise<T> {
  const t = Date.now();
  try {
    return await run();
  } finally {
    console.log(LOG_PREFIX + ' ' + label + ' ' + (Date.now() - t) + ' ms');
  }
}


/** Closes the plugin's screen. */
export async function closeScreen(): Promise<void> {
  await PluginManager.closePluginView();
}

/** Who hears about each step of a draw: the screen, to show what is happening. */
type ProgressListener = (stage: DrawStage, label: string, fraction?: number, expectedSeconds?: number) => void;
let progressListener: ProgressListener | null = null;

/** Sets the one listener for draw progress; null removes it. */
export function setProgressListener(listener: ProgressListener | null): void {
  progressListener = listener;
}

/**
 * Tells the screen the step that runs now (`stage`, for its place in the whole draw, and `label`, the words shown): with
 * the share of the step done (0 to 1) when the plugin can see it, and with how long the step usually takes, so the
 * screen can fill the bar by time.
 */
function say(stage: DrawStage, label: string, fraction?: number, expectedSeconds?: number): void {
  progressListener?.(stage, label, fraction, expectedSeconds);
}

// ---- Keeping the tablet awake during a draw ---------------------------------------------------------------------------

/** The message of a thrown value. */
function messageOf(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/**
 * Asks the tablet's vibration service to play a pattern that waits `ms` and then vibrates 1 ms; the service holds the
 * tablet awake while the pattern plays. Gives true when the call did not throw. Never throws: the host may
 * not offer the vibration module, and a failure here must not fail the draw.
 */
function askToStayAwake(ms: number): boolean {
  try {
    Vibration.vibrate(holdPattern(ms));
  } catch (e) {
    console.log(awakeFailedLine(messageOf(e)));
    return false;
  }
  console.log(awakeAskedLine(ms));
  return true;
}

/** Stops the pattern, so the tablet may sleep again. Never throws. */
function letTabletSleep(): void {
  try {
    Vibration.cancel();
  } catch (e) {
    console.log(awakeReleaseFailedLine(messageOf(e)));
    return;
  }
  console.log(AWAKE_RELEASED_LINE);
}

/**
 * Runs a draw with the tablet held awake, so it does not stand still while the tablet sleeps. Call it before
 * the draw's first device call. It asks the vibration service for a pattern of `holdForMs`, checks every HOLD_CHECK_MS
 * and asks again when less than HOLD_REARM_MS of the pattern is left (asksAgain), and stops the pattern when `run`
 * ends, also when it throws. A failed request is logged and the draw goes on without a hold.
 */
export async function whileAwake<T>(holdForMs: number, run: () => Promise<T>): Promise<T> {
  /** When the pattern playing now ends; null when no request is in force. */
  let heldUntil: number | null = null;
  /** True once the vibration service took a request during this draw, so the pattern is stopped at the end. */
  let everHeld = false;
  const ask = (now: number): void => {
    if (askToStayAwake(holdForMs)) {
      heldUntil = now + holdForMs;
      everHeld = true;
    } else {
      heldUntil = null;
    }
  };
  ask(Date.now());
  const timer = setInterval(() => {
    const now = Date.now();
    if (heldUntil !== null && asksAgain(heldUntil, now)) {
      ask(now);
    }
  }, HOLD_CHECK_MS);
  try {
    return await run();
  } finally {
    clearInterval(timer);
    if (everHeld) {
      letTabletSleep();
    }
  }
}

/** Lets the screen redraw during long plugin work. */
const letScreenUpdate = () => new Promise<void>(resolve => setTimeout(resolve, 0));

/** The share of the template's decode time spent unpacking the picture; the row unfilter takes the rest. Measured on the device: unpack 11.8 s, unfilter 14.1 s. */
const UNPACK_SHARE = 0.45;

/**
 * PNG bytes to the template's walls, in parts: it unpacks 64 KB at a time and unfilters 64 rows at a time, telling the
 * screen the share done after each part and letting it redraw. Before, the decode held the plugin for about 22 s with
 * the screen frozen. The rows are read one cell per pixel; then thin template lines are left out and the rest is pooled
 * into 4 px cells (`templateWalls`, TASK-0031), as the native reader does.
 */
async function decodeTemplate(png: Uint8Array, label: string): Promise<CellGrid & {width: number; height: number}> {
  const info = parsePng(png);
  const t0 = Date.now();
  const unpack = new Inflate();
  let shown = -1;
  const part = 8 * 1024;
  const total = info.idat.length;
  for (let at = 0; at < total || at === 0; at += part) {
    const end = Math.min(at + part, total);
    unpack.push(info.idat.subarray(at, end), end >= total);
    if (unpack.err) {
      throw new Error('Could not unpack the template picture: ' + unpack.msg);
    }
    const share = total > 0 ? (UNPACK_SHARE * end) / total : UNPACK_SHARE;
    if (Math.floor(share * PROGRESS_BLOCKS) !== shown) {
      shown = Math.floor(share * PROGRESS_BLOCKS);
      say('template', label, share, 26);
      await letScreenUpdate();
    }
    if (total === 0) {
      break;
    }
  }
  const t1 = Date.now();
  const rows = inkMapRows(unpack.result, info.width, info.height, 1);
  let step = rows.next();
  while (!step.done) {
    // The screen redraws only when another block fills: each redraw costs time and an e-ink refresh.
    const share = UNPACK_SHARE + (1 - UNPACK_SHARE) * step.value;
    if (Math.floor(share * PROGRESS_BLOCKS) !== shown) {
      shown = Math.floor(share * PROGRESS_BLOCKS);
      say('template', label, share, 26);
      await letScreenUpdate();
    }
    step = rows.next();
  }
  console.log(LOG_PREFIX + ' panel: template unpack ' + (t1 - t0) + ' ms, unfilter ' + (Date.now() - t1) + ' ms');
  const tw = Date.now();
  const walls = templateWalls(step.value, CELL);
  console.log(templateWallsLine('JavaScript', info.width, info.height, Date.now() - tw));
  return {...walls, width: info.width, height: info.height};
}

/** The template step's label on the screen. */
export const TEMPLATE_STEP = 'Reading the template';


export type TemplateTimings = {cached: boolean; generateMs: number; readMs: number; decodeMs: number; strokesMs: number | null; strokeCount: number | null};

/** Saves the open note, so file calls see what is on the page. Stops with a plain sentence when the save fails. */
export async function saveNote(): Promise<void> {
  const saved = (await PluginNoteAPI.saveCurrentNote()) as ApiResponse<boolean>;
  if (!saved?.success || saved.result === false) {
    logFailure('saveCurrentNote', saved);
    throw new Error('Could not save the note first, so nothing was drawn.');
  }
}

/**
 * The page's layers, background included, for the layer row. Saves the note first so the file matches the screen; a failed
 * save does not stop the read. A real-time recognition note answers with error 804 and has no layers: the list is empty.
 */
export async function readLayers(page: PageInfo): Promise<Layer[] | null> {
  if (!isNoteFile(page.filePath)) {
    return null;
  }
  try {
    await saveNote();
  } catch {
    // read what the file holds
  }
  const res = (await PluginFileAPI.getLayers(page.filePath, page.page)) as ApiResponse<Layer[]>;
  if (isRecognitionNote(res)) {
    return [];
  }
  if (!res?.success || !Array.isArray(res.result)) {
    logFailure('getLayers', res);
    throw new Error('The Supernote did not list the layers of this page.');
  }
  return res.result;
}

/** The lasso box in page pixels, or null when the box cannot be read (nothing is lassoed). */
export async function readLassoBox(): Promise<Rect | null> {
  await ensurePermission(FILE_READ);
  const res = (await PluginCommAPI.getLassoRect()) as unknown as ApiResponse<Record<string, unknown>>;
  logLine('lasso rect: ' + JSON.stringify(res));
  return res?.success ? lassoBox(res.result as Record<string, unknown>) : null;
}

/**
 * Builds one pen stroke per line (FEAT-0020), each tagged with the drawing id and its part in `userData`. A refusal of
 * the Supernote stops the draw.
 */
export async function makeElements(
  lines: GuideLine[],
  pageNum: number,
  layerId: number,
  style: {penColor: number; penWidth: number},
  drawingId: string,
): Promise<Record<string, unknown>[]> {
  const elements: Record<string, unknown>[] = [];
  for (const line of lines) {
    const made = await makeStroke({points: line.points, pageNum, layerNum: layerId, thickness: style.penWidth, penColor: style.penColor, userData: writeTag(drawingId, line.part)});
    if ('refused' in made) {
      logFailure(made.refused, made.answer as ApiResponse<unknown>);
      throw new Error('The Supernote would not make a line, so nothing was drawn.');
    }
    elements.push(made.element);
  }
  return elements;
}

/** How the lines look. */
type LineStyle = {penColor: number; penWidth: number};

/** The page and the layer a draw goes to. */
type DrawPlace = {page: PageInfo; layerId: number};

/** setLassoBoxState's number for taking the selection away. */
const LASSO_GONE = 2;
/** How often the plugin asks for the selection of newly placed lines, and how long it waits in between. */
const LASSO_TRIES = 10;
const LASSO_WAIT_MS = 200;
/** How long the Supernote gets to add a step to its undo list. It took up to 0.55 s after the last call. */
const SETTLE_MS = 1500;
/**
 * How long the plugin waits after it opened another layer, before it works on the page. After a change of layer the
 * note app loads the note again. On 2026-12-19 that took about 0.6 s, and a sticker sent 70 ms after the change was
 * accepted but never placed: the log said "getStickerToLayer isLoadNoteDateFinish false". 1 s covers the 0.6 s seen.
 * The note app also loads the page after insertLayer, and at the end of that load writes back the list of layers it read
 * at its start, so a modifyLayers sent meanwhile is lost (TASK-0138). The plugin waits this long after it made a layer too.
 */
export const LAYER_LOAD_MS = 1000;
/** How many times a draw sends its sticker when no selection box comes for it. */
const STICKER_TRIES = 2;
/**
 * How often the plugin reads the page for its new lines after a reload, and how long it waits in between. Right after
 * insertElements, getElements still gives the list from before; after reloadFile the next read held the new lines.
 */
const READ_TRIES = 5;
const READ_WAIT_MS = 300;
/** The file the lines pass through, in the plugin's own folder. Each draw writes it again. */
const STICKER_FILE = 'guides.sticker';

/** The layer every element of a sticker names: the device refuses a sticker whose marks name another layer ("sticker trails must be on main layer"). */
const STICKER_LAYER = 0;

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/** One device step of a draw, timed. True when the device did it; a refusal or a throw goes to the log. */
async function accepted(label: string, run: () => Promise<unknown>): Promise<boolean> {
  try {
    const res = (await timed('draw: ' + label, run)) as ApiResponse<unknown>;
    if (res?.success && res.result !== false) {
      return true;
    }
    logFailure(label, res);
  } catch (e) {
    logLine(label + ' failed: ' + messageOf(e));
  }
  return false;
}

/** Makes one layer of the page the open one. The background is left out of the list, because the device refuses it. */
function openLayer(page: PageInfo, layers: Layer[], layerId: number): Promise<boolean> {
  const list = pickableLayers(layers).map(l => ({layerId: l.layerId, name: l.name, isCurrentLayer: l.layerId === layerId, isVisible: l.isVisible !== false}));
  return accepted('modifyLayers, open ' + layerId, () => PluginFileAPI.modifyLayers(page.filePath, page.page, list));
}

/** True when the page lists the layer as the open one. False, after saying so in the log, when it does not or no list comes. */
async function isOpenLayer(page: PageInfo, layerId: number): Promise<boolean> {
  try {
    const res = (await timed('draw: getLayers, open check', () => PluginFileAPI.getLayers(page.filePath, page.page))) as ApiResponse<Layer[]>;
    if (res?.success && Array.isArray(res.result)) {
      if (res.result.some(l => l.layerId === layerId && l.isCurrentLayer)) {
        return true;
      }
      logLine('layer: ' + layerId + ' is not the open layer after the wait');
    } else {
      logFailure('getLayers', res);
    }
  } catch (e) {
    logLine('getLayers failed: ' + messageOf(e));
  }
  return false;
}

/**
 * For the layer that `insertLayer` has just made as the open one, after the wait that followed: true when it is the open
 * layer. When it is not, it is opened once as a layer the page already has is opened, and true when that worked (TASK-0138).
 */
async function openNewLayer(page: PageInfo, layers: Layer[], layerId: number): Promise<boolean> {
  return (await isOpenLayer(page, layerId)) || openLayerForPage(page, layers, layerId);
}

/**
 * Opens a layer before the plugin works on the page, then waits LAYER_LOAD_MS, so the note has loaded again before
 * the next lasso or sticker, and reads the layers to see that it is open (TASK-0138). Use it for every change of layer that is followed by a step on the page. Going back to the
 * user's own layer at the end needs no wait. Gives false, with no wait, when the device refused the layer, and after the
 * wait when the layer is not the open one or the layers cannot be read.
 */
async function openLayerForPage(page: PageInfo, layers: Layer[], layerId: number): Promise<boolean> {
  if (!(await openLayer(page, layers, layerId))) {
    return false;
  }
  logLine('layer: opened ' + layerId + ', waiting ' + LAYER_LOAD_MS + ' ms for the note to load');
  await wait(LAYER_LOAD_MS);
  return isOpenLayer(page, layerId);
}

/** Takes the selection away. The device answers with an error when there is none. */
function closeLasso(): Promise<boolean> {
  return accepted('setLassoBoxState', () => PluginCommAPI.setLassoBoxState(LASSO_GONE));
}

/** Makes the lines and writes them to the plugin's sticker file. Null when the device does not write it. */
async function writeSticker(lines: GuideLine[], to: DrawPlace, style: LineStyle, drawingId: string): Promise<string | null> {
  // On a landscape note the lines are made at the left edge; placeSticker moves them to their place (TASK-0175).
  const shift = stickerShift(boundsOf(lines.flatMap(l => l.points)), to.page.size);
  const made = shift === 0 ? lines : lines.map(l => ({...l, points: movedLeft(l.points, shift)}));
  const elements = await timed('draw: makeElements ' + made.length, () => makeElements(made, to.page.page, STICKER_LAYER, style, drawingId));
  try {
    const machineType = (await PluginManager.getDeviceType()) as unknown;
    const dir = (await PluginManager.getPluginDirPath()) as string | null | undefined;
    if (typeof machineType !== 'number' || !dir) {
      logLine('sticker: device type ' + String(machineType) + ', plugin folder ' + (dir ? 'known' : 'unknown'));
      return null;
    }
    const stickerPath = (dir.endsWith('/') ? dir : dir + '/') + STICKER_FILE;
    const written = await accepted('convertElement2Sticker ' + elements.length, () => PluginCommAPI.convertElement2Sticker({machineType, elements, stickerPath}));
    return written ? stickerPath : null;
  } catch (e) {
    logLine('sticker: ' + messageOf(e));
    return null;
  }
}

/**
 * Reads the points of this half's own pen strokes, so the rules of plan.ts can tell where they lie (FEAT-0020), and logs
 * how long it took. Call it on a new answer of getElements, before anything asks where a guide lies.
 */
async function readOwnStrokes(elements: LayerElement[]): Promise<void> {
  const t = Date.now();
  const read = await readGuidePoints(elements, userData => isOwnMark(readTag(userData)?.mark ?? ''));
  logLine('read the points of ' + read + ' guide strokes ' + (Date.now() - t) + ' ms');
}

/**
 * The elements of the page, or null when they cannot be read. The points of this half's strokes are not read yet; use
 * `listElements` when the old guides are looked for.
 */
async function getPageElements(page: PageInfo): Promise<LayerElement[] | null> {
  try {
    const listed = (await timed('draw: getElements (old guides)', () => PluginFileAPI.getElements(page.page, page.filePath))) as ApiResponse<LayerElement[]>;
    if (listed?.success && Array.isArray(listed.result)) {
      return listed.result;
    }
    logFailure('getElements', listed);
  } catch (e) {
    logLine('getElements failed: ' + messageOf(e));
  }
  return null;
}

/** The elements of the page with the points of this half's strokes, or null when either cannot be read. */
async function listElements(page: PageInfo): Promise<LayerElement[] | null> {
  const listed = await getPageElements(page);
  if (!listed) {
    return null;
  }
  try {
    await readOwnStrokes(listed);
  } catch (e) {
    logLine('reading the guide strokes failed: ' + messageOf(e));
    return null;
  }
  return listed;
}

/**
 * Deletes one group of old guides by way of a lasso, which undo can bring back. A lasso takes everything in its box, so
 * this reads what it holds first and deletes nothing unless that is exactly the old guides.
 */
async function lassoAway(group: OldGuideGroup, to: DrawPlace): Promise<UndoVerdict> {
  if (!(await accepted('lassoElements', () => PluginCommAPI.lassoElements(lassoAround(group.bounds, to.page.size))))) {
    return 'refused';
  }
  let verdict: UndoVerdict = 'refused';
  try {
    const held = (await timed('draw: getLassoElements', () => PluginCommAPI.getLassoElements())) as ApiResponse<LayerElement[]>;
    if (held?.success && Array.isArray(held.result)) {
      verdict = lassoVerdict(held.result, to.layerId, group);
      const tagged = held.result.filter(el => readTag(el?.userData) !== null).length;
      logLine('lasso: holds ' + held.result.length + ', tagged ' + tagged + ', old guides ' + group.nums.length + ': ' + verdict);
    } else {
      logFailure('getLassoElements', held);
    }
  } catch (e) {
    logLine('getLassoElements failed: ' + messageOf(e));
  }
  if (verdict === 'works' && !(await accepted('deleteLassoElements ' + group.nums.length, () => PluginCommAPI.deleteLassoElements()))) {
    verdict = 'refused';
  }
  if (verdict !== 'works') {
    await closeLasso();
    return verdict;
  }
  await wait(SETTLE_MS);
  return verdict;
}

/** The selection box of newly placed lines, which comes a moment after them. Null when it does not come. */
async function placedBox(): Promise<Rect | null> {
  for (let i = 0; i < LASSO_TRIES; i++) {
    await wait(LASSO_WAIT_MS);
    const box = await readLassoBox().catch(() => null);
    if (box) {
      return box;
    }
  }
  return null;
}

/**
 * Puts the lines of the sticker file on the open layer, in their place. This is one step for the Supernote's undo.
 * When no selection box comes for the sticker, the sticker was not placed, so it is sent once more. 'dropped' means that
 * none came then either, or that the second send was refused (TASK-0124). 'lost' means that lines are on the page which
 * the plugin could neither move into place nor take away. `closed` is false when the lines are placed but the Supernote
 * refused to close the selection: undo gets its step only when it closes.
 */
async function placeSticker(stickerPath: string, bounds: Rect, page: Size): Promise<{outcome: 'works' | 'refused' | 'dropped' | 'lost'; closed: boolean}> {
  // The size the box must have (TASK-0182). Asked before the insert, read when the box is there.
  const fullSize = askStickerSize(stickerPath, text => logLine('sticker size: ' + text));
  let box: Rect | null = null;
  for (let attempt = 1; attempt <= STICKER_TRIES && !box; attempt++) {
    if (attempt > 1) {
      logLine('sticker: no selection box after ' + LASSO_TRIES + ' asks, so the sticker is sent again');
    }
    if (!(await accepted(attempt === 1 ? 'insertSticker' : 'insertSticker, again', () => PluginCommAPI.insertSticker(stickerPath)))) {
      // A refusal of the second sticker comes after a first one that brought no selection, so nothing was placed.
      return {outcome: attempt === 1 ? 'refused' : 'dropped', closed: false};
    }
    box = await placedBox();
  }
  if (!box) {
    return {outcome: 'dropped', closed: false};
  }
  logLine('sticker size: box from getLassoRect ' + JSON.stringify(box));
  const rect = boxFor(bounds, box, page, await fullSize());
  if (!sameBox(rect, box)) {
    if (!(await accepted('resizeLassoRect ' + JSON.stringify(rect), () => PluginCommAPI.resizeLassoRect(rect)))) {
      if (await accepted('deleteLassoElements, the new lines', () => PluginCommAPI.deleteLassoElements())) {
        return {outcome: 'refused', closed: false};
      }
      await closeLasso();
      return {outcome: 'lost', closed: false};
    }
    // For the log only: shows whether the device keeps a box that reaches past the page.
    await readLassoBox().catch(() => null);
  }
  const closed = await closeLasso();
  await wait(SETTLE_MS);
  return {outcome: 'works', closed};
}

/**
 * Reads the page until it holds the whole new drawing, a few times with a short wait in between. Null when the new
 * lines are never all there, or the page cannot be read.
 */
async function readWithNewLines(page: PageInfo, drawingId: string, count: number): Promise<LayerElement[] | null> {
  let mine = 0;
  for (let i = 0; i < READ_TRIES; i++) {
    if (i > 0) {
      await wait(READ_WAIT_MS);
    }
    // Counting the new lines needs only their tags, so the points are read from the last answer alone.
    const listed = await getPageElements(page);
    mine = (listed ?? []).filter(el => readTag(el?.userData)?.id === drawingId).length;
    if (listed && mine >= count) {
      try {
        await readOwnStrokes(listed);
      } catch (e) {
        logLine('reading the guide strokes failed: ' + messageOf(e));
        return null;
      }
      return listed;
    }
  }
  logLine('remove: ' + mine + ' of ' + count + ' new lines found after ' + READ_TRIES + ' reads, so no old guide is removed');
  return null;
}

/**
 * The old way to draw, for when the other one is refused: inserts the lines in the note's file, reloads the note, and
 * then removes the old guides by number and reloads again. getElements gives the list from before the insert until the
 * note is reloaded, so the page is read after the reload, and only the numbers from the read that holds the whole new
 * drawing are deleted. When the new lines are never found, no old guide is removed. A reload empties the undo list.
 */
async function drawThroughFile(
  lines: GuideLine[],
  to: DrawPlace,
  opts: {targets: GuideTarget[]; replace: boolean; style: LineStyle},
  drawingId: string,
): Promise<{inserted: boolean; removed: number; failed: boolean; reloaded: boolean}> {
  await saveNote();
  const elements = await timed('draw: makeElements ' + lines.length, () => makeElements(lines, to.page.page, to.layerId, opts.style, drawingId));
  say('draw', drawingLabel(lines.length), undefined, Math.max(1, lines.length * INSERT_SECONDS_PER_LINE));
  if (!(await accepted('insertElements ' + elements.length, () => PluginFileAPI.insertElements(to.page.filePath, to.page.page, elements)))) {
    return {inserted: false, removed: 0, failed: false, reloaded: false};
  }
  const reloaded = await reloadNote();
  if (!opts.replace) {
    return {inserted: true, removed: 0, failed: false, reloaded};
  }
  say('remove', REMOVING_GUIDES_LABEL, undefined, 3);
  const listed = await readWithNewLines(to.page, drawingId, lines.length);
  if (!listed) {
    return {inserted: true, removed: 0, failed: true, reloaded};
  }
  const nums = oldGuideNumbers(listed, to.layerId, opts.targets, drawingId);
  if (nums.length === 0) {
    return {inserted: true, removed: 0, failed: false, reloaded};
  }
  const gone = await accepted('deleteElements ' + nums.length, () => PluginFileAPI.deleteElements(to.page.filePath, to.page.page, nums));
  return {inserted: true, removed: gone ? nums.length : 0, failed: !gone, reloaded: (await reloadNote()) && reloaded};
}

/**
 * Takes this plugin's guides off the note for Clear on the main page: those on the layer `layerId` that lie in the
 * targets, chosen as Replace chooses them (`oldGuideGroups`). It is the first half of a draw with Replace: save the note,
 * open the guides' layer when another is open (and wait while the note loads again), take each group away with a lasso,
 * save, and open the user's layer again. The Supernote's undo then brings the guides back. A lasso deletes only when it
 * holds exactly the guides. When it holds anything else, or the device refuses a step, the guides still there are deleted
 * in the note's file and the note is loaded again, which empties the undo list. Only lines with this plugin's tag are
 * ever removed.
 */
export async function removeGuides(page: PageInfo, opts: {layerId: number; targets: GuideTarget[]}): Promise<ClearReport> {
  await ensurePermission(FILE_WRITE);
  if (!isNoteFile(page.filePath)) {
    throw new Error(NOTES_ONLY_MESSAGE);
  }
  say('remove', REMOVING_GUIDES_LABEL, undefined, 3);
  try {
    await timed('clear: save note', () => saveNote());
  } catch {
    throw new Error(CLEAR_FAILED_MESSAGE);
  }
  const layersRes = (await timed('clear: getLayers', () => PluginFileAPI.getLayers(page.filePath, page.page))) as ApiResponse<Layer[]>;
  if (!layersRes?.success || !Array.isArray(layersRes.result)) {
    logFailure('getLayers', layersRes);
    throw new Error(CLEAR_FAILED_MESSAGE);
  }
  const layers = layersRes.result;
  const {layerId, targets} = opts;
  const to: DrawPlace = {page, layerId};
  const home = pickableLayers(layers).find(l => l.isCurrentLayer)?.layerId ?? null;
  const report: ClearReport = {removed: 0, failed: false, undo: 'works', reloaded: true, leftOnLayer: false, layerName: layers.find(l => l.layerId === layerId)?.name ?? ''};
  const listed = await listElements(page);
  if (!listed) {
    return {...report, failed: true};
  }
  const groups = oldGuideGroups(listed, layerId, targets, null);
  logLine('clear: ' + groups.length + ' groups, ' + groups.reduce((n, g) => n + g.nums.length, 0) + ' guides on layer ' + layerId);
  if (groups.length === 0) {
    return report;
  }

  let removed = 0;
  let undo: UndoVerdict = 'refused';
  // Once modifyLayers is sent, the guides' layer may be the open one, whatever the read after it says.
  const switched = home !== layerId;
  if (!switched || (await openLayerForPage(page, layers, layerId))) {
    undo = 'works';
    // A selection left from the lasso button would be deleted with the guides.
    await closeLasso();
    for (const group of groups) {
      say('remove', REMOVING_GUIDES_LABEL, undefined, 3);
      undo = await lassoAway(group, to);
      if (undo !== 'works') {
        break;
      }
      removed += group.nums.length;
    }
  }

  /** Opens the layer the user was on again. Gives true when they are left on the guides' layer. */
  const leave = async (): Promise<boolean> => switched && (home === null || (!(await openLayer(page, layers, home)) && !(await isOpenLayer(page, home))));
  /** For a note that could not be saved, so the layer is not changed: true when the user is not on their own layer. */
  const stranded = async (): Promise<boolean> => switched && (home === null || !(await isOpenLayer(page, home)));

  // The page has changed where the file has not, so the note is saved before anything changes in the file.
  const saved = !switched && undo === 'works' ? true : await accepted('saveCurrentNote', () => PluginNoteAPI.saveCurrentNote());
  if (undo === 'works') {
    const leftOnLayer = saved ? await leave() : await stranded();
    logLine('clear: undo works, removed ' + removed + ', left on the guides layer ' + leftOnLayer);
    return {...report, removed, leftOnLayer};
  }
  logLine('clear: by way of the file, because: ' + undo);
  if (!saved) {
    return {...report, removed, undo, failed: true, leftOnLayer: await stranded()};
  }
  const rest = await listElements(page);
  const nums = rest ? oldGuideNumbers(rest, layerId, targets, null) : [];
  const gone = rest !== null && nums.length > 0 && (await accepted('deleteElements ' + nums.length, () => PluginFileAPI.deleteElements(page.filePath, page.page, nums)));
  const leftOnLayer = await leave();
  // The file changed, or the user's layer was opened again in it: the note is loaded again so the page matches.
  const reloaded = gone || switched ? await reloadNote() : true;
  logLine('clear: removed ' + (removed + (gone ? nums.length : 0)) + ', left on the guides layer ' + leftOnLayer);
  return {...report, removed: removed + (gone ? nums.length : 0), undo, failed: rest === null || (nums.length > 0 && !gone), reloaded, leftOnLayer};
}

const drawingLabel = (count: number): string => (count === 1 ? 'Drawing 1 line' : 'Drawing ' + count + ' lines');

/** Reloads the open note after its file changed, so the page matches it. A failed reload is reported, not fatal. */
async function reloadNote(): Promise<boolean> {
  return accepted('reloadFile', () => PluginCommAPI.reloadFile());
}

/**
 * Draws the lines on the chosen layer of the current page and, with "Replace", removes the older guides of this plugin.
 * The Supernote's undo takes the drawing away: one undo step, plus one for each layer the draw opened. For that, the lines go on the page as one sticker, and the old
 * guides go with a lasso; inserting or deleting in the note's file, or reloading the note, would empty the undo list.
 *
 * The order is: save the note, write the lines to the sticker file, make the layer when it is new (the free id was chosen
 * by `resolveLayerChoice`) and wait while the note loads it, open that layer because a sticker lands on the open one (wait while the note loads again, and see that it is open), take the old guides away, put the
 * sticker in its place, and open the user's own layer again. When the device refuses a step or drops the sticker,
 * `drawThroughFile` draws the lines instead and the report says that undo does not work. A layer is never cleared, and lines are never recognised by
 * pen width or colour.
 *
 * `cleared` are the panels Clear marked on the main page (TASK-0029): their old guides go in the same run, before the
 * sticker, as Replace takes them, whatever `oldGuides` says. With Keep only theirs go.
 */
export async function drawGuideLines(
  lines: GuideLine[],
  page: PageInfo,
  opts: {layer: LayerChoice; targets: GuideTarget[]; oldGuides: OldGuidesChoice; style: LineStyle; cleared?: GuideTarget[]},
): Promise<DrawReport> {
  await ensurePermission(FILE_WRITE);
  const started = Date.now();
  if (!isNoteFile(page.filePath)) {
    throw new Error(NOTES_ONLY_MESSAGE);
  }
  say('save', 'Saving the note', undefined, 0.5);
  await timed('draw: save note', () => saveNote());
  const layersRes = (await timed('draw: getLayers', () => PluginFileAPI.getLayers(page.filePath, page.page))) as ApiResponse<Layer[]>;
  if (isRecognitionNote(layersRes)) {
    throw new Error(NO_LAYERS_MESSAGE);
  }
  if (!layersRes?.success || !Array.isArray(layersRes.result)) {
    logFailure('getLayers', layersRes);
    throw new Error('The Supernote did not list the layers of this page, so nothing was drawn.');
  }
  let layers = layersRes.result;
  const target = resolveLayerChoice(layers, opts.layer);
  if (!target) {
    throw new Error(layerProblem(layers, opts.layer) ?? LAYER_NOT_MADE_MESSAGE);
  }
  const {layerId} = target;
  const to: DrawPlace = {page, layerId};
  const action = oldGuidesAction(target.exists, opts.oldGuides);
  const replace = action === 'replace';
  // The panels whose old guides go: the cleared ones first, then, with Replace, the panels that get new guides. A new
  // layer holds no old guides.
  const cleared = action === 'make-layer' ? [] : (opts.cleared ?? []);
  const removeFrom = replace ? [...cleared, ...opts.targets] : cleared;
  const removes = removeFrom.length > 0;
  const home = pickableLayers(layers).find(l => l.isCurrentLayer)?.layerId ?? null;

  // A new layer adds the wait after it is made.
  say('save', 'Preparing the lines', undefined, Math.max(1, lines.length * MAKE_SECONDS_PER_LINE) + (target.exists ? 0 : LAYER_LOAD_MS / 1000));
  const drawingId = newDrawingId();
  const sticker = await writeSticker(lines, to, opts.style, drawingId);
  const listed = removes ? await listElements(page) : [];
  if (!target.exists) {
    const made = await accepted('insertLayer ' + layerId, () =>
      // The new layer is made as the open one, so no modifyLayers has to follow (TASK-0138).
      PluginFileAPI.insertLayer(page.filePath, page.page, {layerId, name: target.name, isCurrentLayer: true, isVisible: true}),
    );
    if (!made) {
      throw new Error(LAYER_NOT_MADE_MESSAGE);
    }
    // The note loads the page now and writes the list of layers back, so no layer is changed until that is done (TASK-0138).
    logLine('layer: made ' + layerId + ', waiting ' + LAYER_LOAD_MS + ' ms for the note to load');
    await wait(LAYER_LOAD_MS);
    layers = [{layerId, name: target.name, isCurrentLayer: true, isVisible: true}, ...layers];
  }

  let removed = 0;
  let undo: DrawUndo | 'lost' = 'refused';
  let closed = false;
  // True while the guides' layer is the open one, or may be: a new layer is, from insertLayer on.
  let switched = !target.exists;
  let left = false;

  /** Opens the layer the user was on again. Gives true when they are left on the guides' layer. */
  const leave = async (): Promise<boolean> => {
    left = true;
    // The guides' layer may never have opened, so a refusal here need not mean the user was moved.
    return switched && (home === null || (!(await openLayer(page, layers, home)) && !(await isOpenLayer(page, home))));
  };

  let inserted = true;
  let removeFailed = listed === null;
  let reloaded = true;
  let leftOnLayer = false;
  try {
    let open = false;
    if (sticker !== null) {
      if (!target.exists) {
        open = await openNewLayer(page, layers, layerId);
      } else if (home === layerId) {
        open = true;
      } else {
        // Once modifyLayers is sent, the guides' layer may be the open one, whatever the read after it says.
        switched = true;
        open = await openLayerForPage(page, layers, layerId);
      }
    }
    if (sticker !== null && open) {
      undo = 'works';
      // A selection left from the lasso button would be taken for the new lines.
      await closeLasso();
      for (const group of listed ? oldGuideGroups(listed, layerId, removeFrom, drawingId) : []) {
        say('remove', REMOVING_GUIDES_LABEL, undefined, 3);
        undo = await lassoAway(group, to);
        if (undo !== 'works') {
          break;
        }
        removed += group.nums.length;
      }
      if (undo === 'works') {
        // A new layer has had its wait already.
        say('draw', drawingLabel(lines.length), undefined, target.exists ? PLACE_SECONDS : PLACE_SECONDS - LAYER_LOAD_MS / 1000);
        ({outcome: undo, closed} = await placeSticker(sticker, boundsOf(lines.flatMap(l => l.points)), to.page.size));
      }
    }

    if (undo === 'works' || undo === 'lost') {
      // The page holds lines that the file does not, so the note is saved before the layer changes in the file.
      const saved = !switched || (await accepted('saveCurrentNote', () => PluginNoteAPI.saveCurrentNote()));
      if (saved) {
        leftOnLayer = await leave();
      } else {
        // Nothing may change the layer in the file now, and the way out of an error below must not either.
        left = true;
        leftOnLayer = switched && (home === null || !(await isOpenLayer(page, home)));
      }
      if (undo === 'lost') {
        throw new Error(MISPLACED_MESSAGE);
      }
    } else {
      if (undo === 'dropped') {
        logLine('sticker: no selection came for the sticker after two sends');
      }
      logLine('draw: by way of the file, because: ' + undo);
      const done = await drawThroughFile(lines, to, {targets: removeFrom, replace: removes, style: opts.style}, drawingId);
      inserted = done.inserted;
      removed += done.removed;
      removeFailed = done.failed;
      leftOnLayer = await leave();
      reloaded = done.inserted ? done.reloaded : true;
      // The user's layer, opened again, has to be loaded; so does a new layer when the insert was refused.
      if (switched || !done.inserted) {
        reloaded = (await reloadNote()) && reloaded;
      }
    }
  } catch (e) {
    // An error must not leave the user on the guides' layer.
    if (!left) {
      await leave();
    }
    throw e;
  }

  let old: OldGuidesOutcome = action === 'keep' ? 'kept' : 'none';
  if (replace) {
    old = removeFailed ? 'failed' : removed > 0 ? 'removed' : 'nothing';
  } else if (removes && removeFailed) {
    // With Keep, the cleared panels' guides that could not go are reported as old guides not removed.
    old = 'failed';
  }
  logLine('draw: ' + (undo === 'works' && !closed ? 'guides placed, the selection did not close' : 'undo ' + undo) + ', removed ' + removed + ', left on the guides layer ' + leftOnLayer);
  return {
    requested: lines.length,
    inserted: inserted ? lines.length : 0,
    failed: inserted ? 0 : lines.length,
    totalMs: Date.now() - started,
    layerName: target.name,
    layerId,
    layerCreated: !target.exists,
    removed,
    old,
    reloaded,
    undo,
    leftOnLayer,
  };
}

// ---- The picture, the template and the elements ----------------------------------------------------------------------

type InkMap = CellGrid & {width: number; height: number};
/** Ink maps by template md5. Module state survives closing and reopening the plugin screen, not a plugin restart. */
const inkMaps = new Map<string, InkMap>();

/**
 * The plugin's own Android module that decodes the template picture (TemplateDecoderModule.kt in
 * android/app/src/main/java/com/perspectiveguides/). The name is this plugin's own: every plugin runs in one host process.
 */
export const TEMPLATE_DECODER_MODULE = 'PerspectiveTemplateDecoder';
/** How long the native decode usually takes, in seconds, for the bar on the screen. The JavaScript decode takes about 26. */
const TEMPLATE_SECONDS_NATIVE = 1;

/** The module's answer. `wallMs` comes only with the walls (a cell above 1): the time spent leaving out thin template lines. */
type NativeInkMap = {width: number; height: number; cols: number; rows: number; cell: number; bits: string; ms: number; wallMs?: number};
type NativeDecoder = {inkMapFromPng(path: string, cell: number): Promise<NativeInkMap>};

/**
 * Decodes the template picture in the plugin's Android module, which runs the platform's own PNG decoder (about half a
 * second instead of about 25 s). Returns null, after logging why, when the module is missing or fails; the caller then
 * decodes in JavaScript.
 */
async function decodeTemplateNative(path: string): Promise<InkMap | null> {
  try {
    const mod = (NativeModules as Record<string, unknown>)[TEMPLATE_DECODER_MODULE] as NativeDecoder | undefined;
    if (!mod || typeof mod.inkMapFromPng !== 'function') {
      logLine('panel: native decode unavailable: module not found');
      return null;
    }
    const t = Date.now();
    const r = await mod.inkMapFromPng(path, CELL);
    if (!r || r.cell !== CELL || !(r.width > 0) || !(r.height > 0) || r.cols !== Math.ceil(r.width / CELL) || r.rows !== Math.ceil(r.height / CELL)) {
      throw new Error('the module answered a grid that does not match its picture');
    }
    if (typeof r.wallMs !== 'number') {
      // A module built before TASK-0031 keeps thin template lines; the JavaScript read leaves them out.
      throw new Error('the module did not leave out thin template lines');
    }
    const grid = unpackInkBits(r.bits, r.cols, r.rows, r.cell);
    logLine('panel: native decode ' + (Date.now() - t) + ' ms (in Kotlin ' + Math.round(r.ms) + ' ms)');
    console.log(templateWallsLine('native', r.width, r.height, r.wallMs));
    return {...grid, width: r.width, height: r.height};
  } catch (e) {
    logLine('panel: native decode unavailable: ' + messageOf(e));
    return null;
  }
}

/**
 * The page template as an ink map (one cell per 4 x 4 pixels), from the cache when this template was read before.
 * First time: the SDK renders the template to a PNG in the plugin's own folder, and the plugin's Android module decodes
 * it (about half a second). When that module is missing or fails, the plugin reads the file with fetch and decodes it
 * with pako and its own row unfilter (about 25 s on the device). Then the file is deleted.
 */
async function readTemplateInkMap(
  page: PageInfo,
  onReading?: () => void,
): Promise<{map: InkMap; timings: TemplateTimings}> {
  await ensurePermission(FILE_READ);
  const info = (await PluginFileAPI.getNotePageTemplate(page.filePath, page.page)) as ApiResponse<{name?: string; md5?: string}>;
  if (!info?.success || !info.result) {
    throw new Error('getNotePageTemplate failed: ' + describeError(info));
  }
  const key = info.result.md5 || info.result.name || 'template';
  const hit = inkMaps.get(key);
  if (hit) {
    return {map: hit, timings: {cached: true, generateMs: 0, readMs: 0, decodeMs: 0, strokesMs: null, strokeCount: null}};
  }
  onReading?.();
  say('template', TEMPLATE_STEP, 0, TEMPLATE_SECONDS_NATIVE);
  const dir = (await PluginManager.getPluginDirPath()) as string | null | undefined;
  if (!dir) {
    throw new Error('The plugin has no folder to write the template picture to.');
  }
  const path = (dir.endsWith('/') ? dir : dir + '/') + 'template-' + key.replace(/[^A-Za-z0-9_-]/g, '') + '.png';
  const t0 = Date.now();
  const gen = (await PluginFileAPI.generateNoteTemplatePng(page.filePath, page.page, path)) as ApiResponse<boolean>;
  if (!gen?.success || gen.result === false) {
    throw new Error('generateNoteTemplatePng failed: ' + describeError(gen));
  }
  const t1 = Date.now();
  let map = await decodeTemplateNative(path);
  let t2 = Date.now();
  if (map) {
    // The native read has no file read of its own: its time counts as the decode.
    say('template', TEMPLATE_STEP, 1, TEMPLATE_SECONDS_NATIVE);
    t2 = t1;
  } else {
    const bytes = new Uint8Array(await (await fetch('file://' + path)).arrayBuffer());
    t2 = Date.now();
    // decodeTemplate tells the screen the JavaScript decode's 26 s from its first part on.
    map = await decodeTemplate(bytes, TEMPLATE_STEP);
  }
  const t3 = Date.now();
  try {
    await FileUtils.deleteFile(path);
  } catch {
    // the file is small; leaving it does no harm
  }
  inkMaps.set(key, map);
  return {map, timings: {cached: false, generateMs: t1 - t0, readMs: t2 - t1, decodeMs: t3 - t2, strokesMs: null, strokeCount: null}};
}


/** Reads a template's ink map for the page and checks that it matches the page size. Never throws: it gives a sentence. */
export async function readTemplateMap(page: PageInfo): Promise<{map: CellGrid | null; note: string | null; timings: TemplateTimings | null}> {
  try {
    await timed('panel: save note', () => saveNote());
    const {map, timings} = await timed('panel: template', () => whileAwake(holdMs(26), () => readTemplateInkMap(page)));
    if (Math.abs(map.width - page.size.width) > 1 || Math.abs(map.height - page.size.height) > 1) {
      return {map: null, note: TEMPLATE_SIZE_MESSAGE, timings};
    }
    return {map, note: null, timings};
  } catch (e) {
    logLine('panel: template failed: ' + messageOf(e));
    return {map: null, note: TEMPLATE_UNREADABLE_MESSAGE, timings: null};
  }
}

/** An element's drawn width in page pixels, from its `thickness`, or undefined. */
function strokeWidthPx(el: Record<string, any>): number | undefined {
  const t = typeof el?.thickness === 'number' ? el.thickness : typeof el?.geometry?.penWidth === 'number' ? el.geometry.penWidth : undefined;
  return t !== undefined && t > 0 ? t / PEN_UNITS_PER_PX : undefined;
}

/**
 * Every element of the page, read once: one getElements call, then the points of this half's own strokes, then the points
 * of each white freehand stroke that is not one of those. The walls for any set of ticks are worked out from this list in
 * memory (panels.ts), so ticking a layer makes no device call. An element's painting order is its place in the list from
 * `getElements`, not its `numInPage`: after a lasso move the numbers can run against the order the Supernote paints in
 * (TASK-0162). `numInPage` stays on the element, as what names it for a delete.
 */
export async function readPageElements(page: PageInfo): Promise<ReadElement[]> {
  const listed = (await timed('panel: getElements', () => PluginFileAPI.getElements(page.page, page.filePath))) as ApiResponse<Record<string, any>[]>;
  if (!listed?.success || !Array.isArray(listed.result)) {
    logFailure('getElements', listed);
    throw new Error('The strokes on the page could not be read.');
  }
  await readOwnStrokes(listed.result as LayerElement[]);
  const out: ReadElement[] = [];
  for (const [ref, el] of listed.result.entries()) {
    // A guide of this half drawn as a pen stroke: its points are read already, so a white one is not read again below.
    const own = (el as LayerElement | null)?.guidePoints;
    if (own) {
      out.push({ref, el, points: elementPoints(el) ?? null, white: el.stroke?.penColor === PEN_COLOR.white, order: ref, straight: false, widthPx: strokeWidthPx(el)});
      continue;
    }
    const pts = el?.geometry?.points;
    if (Array.isArray(pts) && pts.length >= 2) {
      out.push({ref, el, points: pts as Point[], white: el.geometry?.penColor === PEN_COLOR.white, order: ref, straight: true, widthPx: strokeWidthPx(el)});
      continue;
    }
    const acc = el?.stroke?.points;
    // A dark freehand stroke is never a wall, so its points are not read: reading them takes seconds on a busy page.
    if (acc && typeof acc.size === 'function' && el.stroke?.penColor === PEN_COLOR.white) {
      const n = await acc.size();
      if (n > 0) {
        out.push({ref, el, points: (await acc.getRange(0, n)) as Point[], white: el.stroke?.penColor === PEN_COLOR.white, order: ref, straight: false, widthPx: strokeWidthPx(el)});
        continue;
      }
    }
    out.push({ref, el, points: null, white: false, order: ref, straight: false});
  }
  return out;
}

/** The file the last picture was written to; it is deleted when the next picture is made. */
let picturePath: string | null = null;

/**
 * Renders the page to a PNG in the plugin's folder and returns the file address to show it with. The previous picture is
 * deleted first. Null when the picture cannot be made; the picker then says so and outlines the picks on white.
 */
export async function makePagePicture(page: PageInfo): Promise<string | null> {
  try {
    await timed('panel: save note', () => saveNote());
    const dir = (await PluginManager.getPluginDirPath()) as string | null | undefined;
    if (!dir) {
      throw new Error('The plugin has no folder to write the picture to.');
    }
    const path = (dir.endsWith('/') ? dir : dir + '/') + 'picker-' + Date.now() + '.png';
    const res = (await timed('panel: generateNotePng', () =>
      PluginFileAPI.generateNotePng({notePath: page.filePath, page: page.page, times: 1, pngPath: path, type: 1}),
    )) as ApiResponse<boolean>;
    if (!res?.success || res.result === false) {
      logFailure('generateNotePng', res);
      return null;
    }
    const old = picturePath;
    picturePath = path;
    if (old) {
      try {
        await FileUtils.deleteFile(old);
      } catch {
        // a leftover picture is small
      }
    }
    return 'file://' + path;
  } catch (e) {
    logLine('panel: picture failed: ' + messageOf(e));
    return null;
  }
}

/** A real-time recognition note has no layers; the device refuses getLayers on it with code 804. */
function isRecognitionNote(res: ApiResponse<unknown> | null | undefined): boolean {
  return !!res && !res.success && Number(res.error?.code) === RECOGNITION_NOTE_ERROR_CODE;
}

export function describeError(res: ApiResponse<unknown> | null | undefined): string {
  if (!res) {
    return 'no response';
  }
  if (res.error) {
    return `${res.error.message ?? 'unknown error'} (code ${res.error.code ?? '?'})`;
  }
  return `unexpected result ${JSON.stringify(res.result)}`;
}
