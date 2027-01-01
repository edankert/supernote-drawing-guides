/**
 * A stand-in for the Supernote plugin SDK (`sn-plugin-lib`), for tests that run on a computer (FEAT-0011).
 *
 * It does three things:
 * 1. It keeps one note in memory (file path, page size, layers top first, elements) that the file calls read and change.
 * 2. It records every call with its arguments, in order, so a test can say "no `deleteElements` call was made".
 * 3. It lets a test make any call fail, with an error code and message, or throw.
 *
 * `__mocks__/sn-plugin-lib.ts` hands these objects to the code under test. The state lives on `globalThis`, so a module copy
 * made by `jest.isolateModules` (to start the plugin's own memory fresh) still talks to the same note and the same call list.
 *
 * What the mock assumes about the tablet (see FEAT-0011, "Assumptions"):
 * - `deleteElements` leaves the other elements' `numInPage` as they were. Whether the tablet renumbers is not known.
 * - A new element gets the next `numInPage`, one above the highest ever used on the page, so a deleted number never returns.
 * - `insertLayer` puts the new layer at the top of the list, above every other layer. The background layer stays last.
 * - `getLayers` and `getElements` answer copies, so code that changes an answer does not change the note.
 * - `getElements` lists the elements in the order the note holds them, which is the order the tablet paints them in
 *   (TASK-0162). It is not sorted by `numInPage`.
 * - Pen strokes (FEAT-0020): `createElement(0)` gives an element with three lists that behave as the SDK's
 *   `ElementDataAccessor`: `setRange` on an empty list inserts every value, a fraction of a point is cut off, `size` of an
 *   empty list is -1 and `getRange` past the end gives nothing. The note keeps plain arrays, and `getElements` and
 *   `getLassoElements` hand out lists again. The list calls are recorded as `ElementDataAccessor` calls.
 * - `lassoElements` takes a pen stroke only when it lies wholly inside the rectangle, and a straight line when the rectangle
 *   touches it (supernote-event-probe TST-0018). A rectangle that goes past the page is refused with code 905, as the tablet
 *   refused one on 2026-12-28 (TASK-0154).
 * - Stickers (TASK-0107): `convertElement2Sticker` keeps the elements under the sticker path (and a file there), `insertSticker` puts them
 *   on the open layer, whatever layer they name, as one pending selection in the middle of the page, 8 px wider on every side.
 *   `getLassoRect` answers that box, `resizeLassoRect` moves it, `setLassoBoxState(2)` closes it. `modifyLayers` makes one layer the open one.
 *   A note with no open layer in its setup opens its first layer that is not the background.
 * - How the tablet is held (TASK-0180): `holdTablet`. When it is held upright over a wide page, or sideways over an upright
 *   one, `insertSticker` places the lines, their pen width and the box at short side / long side of the page, as seen on the
 *   tablet both ways round. `getStickerSize` answers the full size of the sticker, and `resizeLassoRect` scales the placed
 *   lines and their pen width with the box, about its top left corner: both measured on the tablet with build 2.0.5.
 *   `stickerRoom` sets how much the box adds to the lines (TASK-0182).
 * - Loading after a new layer (TASK-0138): `insertLayer` with `isCurrentLayer: true` opens the new layer and closes the others
 *   (`keepNewLayerShut` makes it leave the old one open). It starts a load that has read the list of layers and writes it back
 *   at its end, `layerMadeLoadMs` later (135 ms by default, the longest measured). A `modifyLayers` sent before that answers
 *   success and is lost: `getLayers` shows the old list. A sticker sent before that is dropped. `loseLayerChanges` loses every
 *   `modifyLayers`, on any layer.
 * - Loading after a change of layer (TASK-0114): when `modifyLayers` changes the open layer, the note loads again for
 *   `layerLoadMs` (700 ms by default, the longest seen on the tablet). An `insertSticker` sent before that is dropped as the
 *   tablet drops it: it answers success, places nothing and leaves no selection. The stand-in's clock moves only when the
 *   plugin waits: under jest `wait` in src/supernote.ts waits for nothing and calls the function this file puts on
 *   `globalThis` under WAIT_HOOK, which moves the clock on by the wait.
 * - The page template (TASK-0088): `getNotePageTemplate` answers the note's `template` (name and md5), or "blank" when it has none.
 *   `generateNoteTemplatePng` records the path and, when a test gave a picture with `setTemplatePicture`, keeps those bytes as the
 *   file at that path. The plugin reads the file with `fetch('file://' + path)`, which `installFileFetch` answers; `deleteFile` removes it.
 *   With no picture set, no file is written and the read fails, as TASK-0087 found.
 */

export type Pt = {x: number; y: number};
export type NoteLayer = {name: string; layerId: number; isVisible?: boolean; isCurrentLayer?: boolean};
export type NoteElement = {
  layerNum?: number;
  numInPage?: number;
  pageNum?: number;
  type?: number;
  thickness?: number;
  geometry?: {type?: string; points?: Pt[]; penColor?: number; penWidth?: number; penType?: number; [k: string]: unknown} | null;
  stroke?: {penColor?: number; points?: unknown} | null;
  [k: string]: unknown;
};
export type NoteTemplate = {name?: string; md5?: string};
export type NoteSetup = {
  filePath?: string;
  page?: number;
  size?: {width: number; height: number};
  /** The layers, top first, the background layer (id -1) last. */
  layers?: NoteLayer[];
  elements?: NoteElement[];
  template?: NoteTemplate | null;
};
export type Note = {
  filePath: string;
  page: number;
  size: {width: number; height: number};
  layers: NoteLayer[];
  elements: NoteElement[];
  template: NoteTemplate | null;
  /** The highest `numInPage` ever given on this page. */
  lastNum: number;
};
export type Call = {api: string; name: string; args: unknown[]};
export type ButtonListener = {onButtonPress: (event: {id: number}) => void};
type Failure = {code?: number; message?: string; throws?: string; times: number; after: number};

export const BACKGROUND: NoteLayer = {name: 'Background Layer', layerId: -1, isVisible: true};
export const MAIN: NoteLayer = {name: 'Main Layer', layerId: 0, isVisible: true};
/** How long the note loads again after a change of layer, unless a test sets another time: the longest seen on the tablet (TASK-0114). */
export const DEFAULT_LAYER_LOAD_MS = 700;
/** How long the load that `insertLayer` starts takes before it writes its list of layers back (TASK-0138). */
export const DEFAULT_LAYER_MADE_LOAD_MS = 135;

/** True when the line from a to b has a part inside the rectangle. */
function touches(a: Pt, b: Pt, r: {left: number; top: number; right: number; bottom: number}): boolean {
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

/** Where an element lies: the points of its geometry, or of its pen stroke. */
const pointsOfElement = (el: NoteElement): Pt[] => (el.geometry?.points ?? (el.stroke?.points as Pt[] | undefined) ?? []) as Pt[];

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const ok = <T,>(result: T) => ({success: true, result});

function makeNote(setup: NoteSetup = {}): Note {
  const note: Note = {
    filePath: setup.filePath ?? '/sdcard/NOTE/Note/test.note',
    page: setup.page ?? 0,
    size: setup.size ?? {width: 1920, height: 2560},
    layers: clone(setup.layers ?? [MAIN, BACKGROUND]),
    elements: [],
    template: setup.template ?? null,
    lastNum: -1,
  };
  if (!note.layers.some(l => l.isCurrentLayer)) {
    const open = note.layers.find(l => l.layerId !== BACKGROUND.layerId);
    if (open) {
      open.isCurrentLayer = true;
    }
  }
  for (const el of setup.elements ?? []) {
    const copy = clone(el);
    if (typeof copy.numInPage !== 'number') {
      copy.numInPage = note.lastNum + 1;
    }
    note.lastNum = Math.max(note.lastNum, copy.numInPage);
    note.elements.push(copy);
  }
  return note;
}

export function createSdk() {
  let note: Note = makeNote();
  let lasso: unknown[] = [];
  /** What getLassoElements returns; null makes it fail, as it does on a device that cannot read the lasso's elements. */
  let lassoElements: unknown[] | null = null;
  let calls: Call[] = [];
  let failures = new Map<string, Failure>();
  /** The calls a test holds back (`hold`): how many of them still answer at once, and the answers waiting. */
  let holds = new Map<string, {after: number; waiting: (() => void)[]}>();
  let listeners: ButtonListener[] = [];
  let permission = 1;
  let pluginDir: string | null = '/data/plugin';
  let picture: Uint8Array | null = null;
  let files = new Map<string, Uint8Array>();
  /** The elements of each sticker file, by path; the selection a placed sticker leaves; the numbers of the elements it put in. */
  let stickers = new Map<string, NoteElement[]>();
  let box: {left: number; top: number; right: number; bottom: number} | null = null;
  let placed: number[] = [];
  /** How the tablet is held; null is as the page is. */
  let holding: 'upright' | 'sideways' | null = null;
  /** What the selection box of a sticker adds to the lines it measures, both sides together, at full size. */
  let room = 16;
  /**
   * The size of a sticker file, and where its lines start. The device measures a sticker as if the page were upright
   * (TASK-0175): on a landscape note the width ends at the short side of the page, and the lines stay whole. Seen with
   * lines from edge to edge. For lines that start further right it is taken as the worst case: only what lies left of that
   * width is measured. Null when nothing does, and then no selection comes.
   */
  function measure(sticker: NoteElement[]): {minX: number; minY: number; width: number; height: number} | null {
    const pts = sticker.flatMap(pointsOfElement);
    const minX = Math.min(...pts.map(p => p.x));
    const minY = Math.min(...pts.map(p => p.y));
    const wide = note.size.width > note.size.height;
    const measured = Math.min(note.size.width, note.size.height);
    if (wide && minX >= measured) {
      return null;
    }
    const right = Math.max(...pts.map(p => p.x));
    const width = (wide ? Math.min(right, measured) : right) - minX + room;
    return {minX, minY, width, height: Math.max(...pts.map(p => p.y)) - minY + room};
  }
  /** Moves the elements of the sticker that was just placed: `move` for their points, `scale` for their pen width. */
  function movePlaced(move: (p: Pt) => Pt, scale: number = 1): void {
    for (const e of note.elements) {
      if (!placed.includes(e.numInPage as number)) {
        continue;
      }
      if (e.geometry?.points) {
        e.geometry.points = e.geometry.points.map(move);
      } else if (e.stroke?.points) {
        e.stroke.points = (e.stroke.points as Pt[]).map(move);
      }
      if (scale !== 1) {
        if (typeof e.thickness === 'number') {
          e.thickness *= scale;
        }
        const geometry = e.geometry as {penWidth?: number} | null | undefined;
        if (typeof geometry?.penWidth === 'number') {
          geometry.penWidth *= scale;
        }
      }
    }
  }
  /** The numbers of the elements the lasso holds after `lassoElements` (TASK-0108), and the old-guide deletions made with the lasso. */
  let selected: number[] = [];
  let lassoDeletions: {at: number; nums: number[]}[] = [];
  /** Whether `lassoElements` takes elements of every layer (true) or only of the open layer (false, the default). Not known on the tablet yet. */
  let lassoEveryLayer = false;
  /** The element numbers the next `lassoElements` selects instead of those in its rectangle; null, the default, uses the rectangle. */
  let lassoTakes: number[] | null = null;
  /** The stand-in's clock in ms, which moves only when the plugin waits; each wait with how many calls had been made then (TASK-0114). */
  let clock = 0;
  let waits: {at: number; ms: number}[] = [];
  /** How long the note loads again after `modifyLayers` changes the open layer; the clock time at which it is loaded; the stickers dropped meanwhile. */
  let layerLoadMs = DEFAULT_LAYER_LOAD_MS;
  let loadedAt = 0;
  /** The load after `insertLayer`: how long it takes, when it ends, and whether every change of layer is lost (TASK-0138). */
  let layerMadeLoadMs = DEFAULT_LAYER_MADE_LOAD_MS;
  let madeLoadedAt = 0;
  let loseChanges = false;
  let newLayerShut = false;
  let dropped = 0;
  /** How many more stickers are dropped whatever the clock says (`dropStickers`). */
  let dropNext = 0;

  /** Records the call, then fails it when a test asked for that, else runs it. */
  function call<T>(api: string, name: string, args: unknown[], run: () => T): Promise<unknown> {
    calls.push({api, name, args});
    const key = api + '.' + name;
    const f = failures.get(key);
    if (f && f.after > 0) {
      f.after -= 1;
    } else if (f) {
      f.times -= 1;
      if (f.times <= 0) {
        failures.delete(key);
      }
      if (f.throws !== undefined) {
        return Promise.reject(new Error(f.throws));
      }
      return Promise.resolve({success: false, error: {code: f.code, message: f.message}});
    }
    const held = holds.get(key);
    if (held && held.after > 0) {
      held.after -= 1;
    } else if (held) {
      return new Promise(resolve => held.waiting.push(() => resolve(run())));
    }
    try {
      return Promise.resolve(run());
    } catch (e) {
      return Promise.reject(e);
    }
  }

  /**
   * One list of a pen stroke, as the SDK's `ElementDataAccessor`. It turns into its plain array when the element is copied
   * (`toJSON`), so the note and a sticker file hold arrays.
   */
  function pointList(listName: string, values: unknown[]) {
    const asStored = (v: unknown): unknown => (v && typeof v === 'object' ? {x: Math.trunc((v as Pt).x), y: Math.trunc((v as Pt).y)} : v);
    return {
      size: () => call('ElementDataAccessor', 'size', [listName], () => (values.length === 0 ? -1 : values.length)).then(n => (typeof n === 'number' ? n : -1)),
      getRange: (start: number, count: number) =>
        call('ElementDataAccessor', 'getRange', [listName, start, count], () => (start + count > values.length ? [] : clone(values.slice(start, start + count)))).then(r => (Array.isArray(r) ? r : [])),
      setRange: (start: number, end: number, given: unknown[]) =>
        call('ElementDataAccessor', 'setRange', [listName, start, end, clone(given)], () => {
          values.splice(values.length === 0 ? 0 : start, values.length === 0 ? 0 : end - start + 1, ...given.map(asStored));
          return true;
        }).then(r => r === true),
      toJSON: () => values,
    };
  }

  /** A copy of an element as the device hands it out: a pen stroke's arrays become lists. */
  function handOut(el: unknown): unknown {
    const copy = clone(el) as {stroke?: Record<string, unknown> | null};
    const stroke = copy?.stroke;
    if (stroke && Array.isArray(stroke.points)) {
      for (const list of ['points', 'pressures', 'flagDraw']) {
        stroke[list] = pointList(list, (stroke[list] as unknown[] | undefined) ?? []);
      }
    }
    return copy;
  }

  const sdk = {
    // ---- what a test does ------------------------------------------------------------------------------------------
    /** Starts a new note. */
    setNote(setup: NoteSetup = {}): Note {
      note = makeNote(setup);
      return note;
    },
    /** The note as it is now (live, not a copy). */
    get note(): Note {
      return note;
    },
    /** How the tablet is held from now on; null, the default, is as the page is (TASK-0180). */
    holdTablet(how: 'upright' | 'sideways' | null): void {
      holding = how;
    },
    /** Sets what the selection box of a sticker adds to its lines from now on, 16 pixels at first (TASK-0182). */
    stickerRoom(pixels: number): void {
      room = pixels;
    },
    /** Sets what the lasso returns. */
    setLasso(shapes: unknown[]): void {
      lasso = shapes;
    },
    /** Sets what getLassoElements returns (the lasso's elements, with their tags); null, the default, makes the call fail. */
    setLassoElements(elements: unknown[] | null): void {
      lassoElements = elements;
    },
    /** Makes the next `lassoElements` select exactly the elements with these numbers, whatever its rectangle. */
    setLassoTakes(nums: number[]): void {
      lassoTakes = nums;
    },
    /** Makes `lassoElements` take elements of every layer, not only the open one. */
    setLassoEveryLayer(value: boolean): void {
      lassoEveryLayer = value;
    },
    /** The deletions made with `deleteLassoElements` of elements selected by `lassoElements` (not of a placed sticker), in call order; `at` is how many calls had been made. */
    get lassoDeletions(): {at: number; nums: number[]}[] {
      return lassoDeletions;
    },
    /** 1 or 2 grants the permission, 0 or -1 refuses it. */
    setPermission(value: number): void {
      permission = value;
    },
    setPluginDir(dir: string | null): void {
      pluginDir = dir;
    },
    /** The PNG bytes `generateNoteTemplatePng` writes for every template, or null to write nothing. */
    setTemplatePicture(png: Uint8Array | null): void {
      picture = png;
    },
    /** The bytes of a file the stand-in holds (written by `generateNoteTemplatePng`), or undefined. */
    fileAt(path: string): Uint8Array | undefined {
      return files.get(path);
    },
    get fileCount(): number {
      return files.size;
    },
    /**
     * Makes the call fail with {success: false, error: {code, message}}. `times` calls fail; the default is every call. The
     * first `after` calls still work, so a test can refuse the second `insertSticker` of a draw (TASK-0117).
     */
    fail(api: string, name: string, code: number, message: string, times: number = Infinity, after: number = 0): void {
      failures.set(api + '.' + name, {code, message, times, after});
    },
    /** Makes the call throw, the way a native error does. */
    failByThrowing(api: string, name: string, message: string, times: number = Infinity): void {
      failures.set(api + '.' + name, {throws: message, times, after: 0});
    },
    /**
     * Drops the next `times` stickers as the tablet drops one sent while the note loads: `insertSticker` answers success,
     * places nothing and leaves no selection. For a note with no change of layer, such as a recognition note (TASK-0117).
     */
    dropStickers(times: number = Infinity): void {
      dropNext = times;
    },
    /** Holds the answers of the call back, after the first `after` of them, until the function this returns is called. */
    hold(api: string, name: string, after: number = 0): () => void {
      const held = {after, waiting: [] as (() => void)[]};
      holds.set(api + '.' + name, held);
      return () => {
        holds.delete(api + '.' + name);
        held.waiting.splice(0).forEach(answer => answer());
      };
    },
    clearFailures(): void {
      failures = new Map();
    },
    /** How long the note loads again after `modifyLayers` changes the open layer (TASK-0114); a sticker sent meanwhile is dropped. */
    setLayerLoadMs(ms: number): void {
      layerLoadMs = ms;
    },
    /** How long the load after `insertLayer` takes (TASK-0138); a `modifyLayers` sent meanwhile is lost. */
    setLayerMadeLoadMs(ms: number): void {
      layerMadeLoadMs = ms;
    },
    /** `insertLayer` makes the layer but leaves the open one as it was, whatever `isCurrentLayer` says. */
    keepNewLayerShut(value: boolean = true): void {
      newLayerShut = value;
    },
    /** Every `modifyLayers` answers success and changes nothing. */
    loseLayerChanges(value: boolean = true): void {
      loseChanges = value;
    },
    /** What the plugin's `wait` calls under jest: the clock moves on by `ms`. */
    passTime(ms: number): void {
      waits.push({at: calls.length, ms});
      clock += ms;
    },
    /** The stand-in's clock, in ms. */
    get clock(): number {
      return clock;
    },
    /** Every wait of the plugin, in order; `at` is how many calls had been made. */
    get waits(): {at: number; ms: number}[] {
      return waits;
    },
    /** How many stickers were dropped because they came while the note was loading. */
    get droppedStickers(): number {
      return dropped;
    },
    /** Every call so far, in order. */
    get calls(): Call[] {
      return calls;
    },
    /** The calls to one function, in order. */
    callsTo(name: string): Call[] {
      return calls.filter(c => c.name === name);
    },
    /** What the plugin does when the owner presses a toolbar button: every listener registered now hears it. */
    press(id: number): void {
      for (const l of [...listeners]) {
        l.onButtonPress({id});
      }
    },
    get listenerCount(): number {
      return listeners.length;
    },
    /** Back to an empty default note, no calls, no failures, no listeners. */
    reset(): void {
      note = makeNote();
      lasso = [];
      lassoElements = null;
      selected = [];
      lassoDeletions = [];
      lassoEveryLayer = false;
      lassoTakes = null;
      calls = [];
      failures = new Map();
      holds = new Map();
      listeners = [];
      permission = 1;
      pluginDir = '/data/plugin';
      picture = null;
      files = new Map();
      stickers = new Map();
      box = null;
      placed = [];
      holding = null;
      room = 16;
      clock = 0;
      waits = [];
      layerLoadMs = DEFAULT_LAYER_LOAD_MS;
      loadedAt = 0;
      layerMadeLoadMs = DEFAULT_LAYER_MADE_LOAD_MS;
      madeLoadedAt = 0;
      loseChanges = false;
      newLayerShut = false;
      dropped = 0;
      dropNext = 0;
    },

    // ---- what the plugin calls -------------------------------------------------------------------------------------
    PluginManager: {
      init(): void {
        calls.push({api: 'PluginManager', name: 'init', args: []});
      },
      registerButton(...args: unknown[]): void {
        calls.push({api: 'PluginManager', name: 'registerButton', args});
      },
      registerButtonListener(listener: ButtonListener): {remove: () => void} {
        calls.push({api: 'PluginManager', name: 'registerButtonListener', args: [listener]});
        listeners.push(listener);
        return {
          remove: () => {
            calls.push({api: 'PluginManager', name: 'removeButtonListener', args: []});
            listeners = listeners.filter(l => l !== listener);
          },
        };
      },
      hasPermission: (...args: unknown[]) => call('PluginManager', 'hasPermission', args, () => permission),
      requestPermission: (...args: unknown[]) => call('PluginManager', 'requestPermission', args, () => permission),
      closePluginView: (...args: unknown[]) => call('PluginManager', 'closePluginView', args, () => true),
      getPluginDirPath: (...args: unknown[]) => call('PluginManager', 'getPluginDirPath', args, () => pluginDir),
      getDeviceType: (...args: unknown[]) => call('PluginManager', 'getDeviceType', args, () => 2),
    },
    PluginCommAPI: {
      getCurrentFilePath: (...args: unknown[]) => call('PluginCommAPI', 'getCurrentFilePath', args, () => ok(note.filePath)),
      getCurrentPageNum: (...args: unknown[]) => call('PluginCommAPI', 'getCurrentPageNum', args, () => ok(note.page)),
      getLassoGeometries: (...args: unknown[]) => call('PluginCommAPI', 'getLassoGeometries', args, () => ok(clone(lasso))),
      /** Selects the elements of the open layer (every layer when a test said so) that lie wholly inside the rectangle. */
      lassoElements: (...args: unknown[]) =>
        call('PluginCommAPI', 'lassoElements', args, () => {
          const r = args[0] as {left: number; top: number; right: number; bottom: number};
          if (r.left < 0 || r.top < 0 || r.right > note.size.width || r.bottom > note.size.height) {
            return {success: false, error: {code: 905, message: 'Invalid selection area. Cannot call the API!'}};
          }
          const open = note.layers.find(l => l.isCurrentLayer)?.layerId;
          selected = note.elements
            .filter(e => lassoEveryLayer || e.layerNum === open)
            .filter(e => {
              const pts = pointsOfElement(e);
              if (e.geometry?.points) {
                return pts.some((p, i) => touches(p, pts[i + 1] ?? p, r));
              }
              return pts.length > 0 && pts.every(p => p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom);
            })
            .map(e => e.numInPage as number);
          selected = lassoTakes ?? selected;
          lassoTakes = null;
          return ok(true);
        }),
      getLassoElements: (...args: unknown[]) =>
        call('PluginCommAPI', 'getLassoElements', args, () => {
          if (lassoElements !== null) {
            return ok(lassoElements.map(handOut));
          }
          if (selected.length > 0) {
            return ok(note.elements.filter(e => selected.includes(e.numInPage as number)).map(handOut));
          }
          return {success: false, error: {code: 500, message: 'no lasso elements'}};
        }),
      recycleElement: (...args: unknown[]) => call('PluginCommAPI', 'recycleElement', args, () => true),
      /** A blank element, as the device makes one; the plugin fills in the layer, page and geometry. */
      createElement: (...args: unknown[]) =>
        call('PluginCommAPI', 'createElement', args, () =>
          ok(
            args[0] === 0
              ? {
                  type: 0,
                  geometry: null,
                  stroke: {penType: 0, penColor: 0, points: pointList('points', []), pressures: pointList('pressures', []), flagDraw: pointList('flagDraw', [])},
                  recognizeResult: {predict_name: 'others'},
                }
              : {type: args[0] as number},
          ),
        ),
      reloadFile: (...args: unknown[]) => call('PluginCommAPI', 'reloadFile', args, () => ok(true)),
      convertElement2Sticker: (...args: unknown[]) =>
        call('PluginCommAPI', 'convertElement2Sticker', args, () => {
          const p = args[0] as {elements: NoteElement[]; stickerPath: string};
          // The device answers false for a mark on any layer but the main one ("sticker trails must be on main layer").
          if (p.elements.some(el => el.layerNum !== undefined && el.layerNum !== 0)) {
            return ok(false);
          }
          stickers.set(p.stickerPath, clone(p.elements));
          files.set(p.stickerPath, new Uint8Array(1));
          return ok(true);
        }),
      getStickerSize: (...args: unknown[]) =>
        call('PluginCommAPI', 'getStickerSize', args, () => {
          const sticker = stickers.get(args[0] as string);
          if (!sticker || !files.has(args[0] as string)) {
            return {success: false, error: {code: 500, message: 'no such sticker file'}};
          }
          const size = measure(sticker);
          return size ? ok({width: size.width, height: size.height}) : {success: false, error: {code: 500, message: 'nothing to measure'}};
        }),
      insertSticker: (...args: unknown[]) =>
        call('PluginCommAPI', 'insertSticker', args, () => {
          const sticker = stickers.get(args[0] as string);
          if (!sticker || !files.has(args[0] as string)) {
            return {success: false, error: {code: 500, message: 'no such sticker file'}};
          }
          if (clock < loadedAt || dropNext > 0) {
            // As on the tablet: the note is still loading after a change of layer, so the sticker is answered and never placed.
            dropNext = Math.max(0, dropNext - 1);
            dropped += 1;
            return ok(true);
          }
          const open = note.layers.find(l => l.isCurrentLayer)?.layerId ?? 0;
          const size = measure(sticker);
          if (!size) {
            return ok(true);
          }
          const {minX, minY, width: w, height: h} = size;
          placed = sticker.map(el => sdk.addElement(clone({...el, layerNum: open})).numInPage as number);
          const otherWay = holding !== null && (holding === 'upright') === note.size.width > note.size.height;
          const share = otherWay ? Math.min(note.size.width, note.size.height) / Math.max(note.size.width, note.size.height) : 1;
          const left = Math.round((note.size.width - w * share) / 2);
          const top = Math.round((note.size.height - h * share) / 2);
          box = {left, top, right: left + Math.round(w * share), bottom: top + Math.round(h * share)};
          // The sticker lies where its box is, half the room (at full size) inside the left and top edge.
          movePlaced(p => ({x: left + (p.x - minX + room / 2) * share, y: top + (p.y - minY + room / 2) * share}), share);
          return ok(true);
        }),
      getLassoRect: (...args: unknown[]) =>
        call('PluginCommAPI', 'getLassoRect', args, () => (box ? ok({...box}) : {success: false, error: {code: 904, message: 'No lasso action has been performed.'}})),
      resizeLassoRect: (...args: unknown[]) =>
        call('PluginCommAPI', 'resizeLassoRect', args, () => {
          const to = args[0] as NonNullable<typeof box>;
          // The selected lines go where the box goes, and take its size.
          if (box) {
            const from = box;
            const sx = (to.right - to.left) / (from.right - from.left);
            const sy = (to.bottom - to.top) / (from.bottom - from.top);
            movePlaced(p => ({x: to.left + (p.x - from.left) * sx, y: to.top + (p.y - from.top) * sy}), (sx + sy) / 2);
          }
          box = {...to};
          return ok(true);
        }),
      setLassoBoxState: (...args: unknown[]) =>
        call('PluginCommAPI', 'setLassoBoxState', args, () => {
          if (!box) {
            return {success: false, error: {code: 904, message: 'No lasso action has been performed.'}};
          }
          box = null;
          return ok(true);
        }),
      deleteLassoElements: (...args: unknown[]) =>
        call('PluginCommAPI', 'deleteLassoElements', args, () => {
          // What the lasso selected goes; with no selection, a just-placed sticker goes.
          const gone = selected.length > 0 ? selected : placed;
          if (selected.length > 0) {
            lassoDeletions.push({at: calls.length, nums: [...selected]});
          }
          note.elements = note.elements.filter(e => !gone.includes(e.numInPage as number));
          selected = [];
          placed = [];
          box = null;
          selected = [];
          return ok(true);
        }),
      /** A PDF has no layers: the lines are kept beside the others, with no layer number. */
      insertPageElements: (...args: unknown[]) =>
        call('PluginCommAPI', 'insertPageElements', args, () => {
          for (const el of args[0] as NoteElement[]) {
            sdk.addElement(el);
          }
          return ok(true);
        }),
    },
    PluginFileAPI: {
      getPageSize: (...args: unknown[]) => call('PluginFileAPI', 'getPageSize', args, () => ok({...note.size})),
      getLayers: (...args: unknown[]) => call('PluginFileAPI', 'getLayers', args, () => ok(clone(note.layers))),
      modifyLayers: (...args: unknown[]) =>
        call('PluginFileAPI', 'modifyLayers', args, () => {
          const list = args[2] as NoteLayer[];
          const openBefore = note.layers.find(l => l.isCurrentLayer)?.layerId;
          // Lost: the load after insertLayer writes its own list over this one. The note app still loads for this call.
          if (loseChanges || clock < madeLoadedAt) {
            loadedAt = clock + layerLoadMs;
            return ok(true);
          }
          for (const l of note.layers) {
            const given = list.find(g => g.layerId === l.layerId);
            if (given) {
              l.isCurrentLayer = !!given.isCurrentLayer;
            }
          }
          if (note.layers.find(l => l.isCurrentLayer)?.layerId !== openBefore) {
            loadedAt = clock + layerLoadMs;
          }
          return ok(true);
        }),
      getElements: (...args: unknown[]) =>
        call('PluginFileAPI', 'getElements', args, () => ok(note.elements.map(handOut))),
      insertLayer: (...args: unknown[]) =>
        call('PluginFileAPI', 'insertLayer', args, () => {
          const layer = args[2] as NoteLayer;
          const opens = !!layer.isCurrentLayer && !newLayerShut;
          if (opens) {
            note.layers.forEach(l => (l.isCurrentLayer = false));
          }
          note.layers.unshift({name: layer.name, layerId: layer.layerId, isVisible: layer.isVisible ?? true, isCurrentLayer: opens});
          madeLoadedAt = clock + layerMadeLoadMs;
          loadedAt = Math.max(loadedAt, madeLoadedAt);
          return ok(true);
        }),
      insertElements: (...args: unknown[]) =>
        call('PluginFileAPI', 'insertElements', args, () => {
          for (const el of args[2] as NoteElement[]) {
            sdk.addElement(el);
          }
          return ok(true);
        }),
      deleteElements: (...args: unknown[]) =>
        call('PluginFileAPI', 'deleteElements', args, () => {
          const nums = new Set(args[2] as number[]);
          note.elements = note.elements.filter(e => !nums.has(e.numInPage as number));
          return ok(true);
        }),
      clearLayerElements: (...args: unknown[]) =>
        call('PluginFileAPI', 'clearLayerElements', args, () => {
          note.elements = note.elements.filter(e => e.layerNum !== args[2]);
          return ok(true);
        }),
      getNotePageTemplate: (...args: unknown[]) => call('PluginFileAPI', 'getNotePageTemplate', args, () => ok({...(note.template ?? {name: 'blank', md5: 'blank'})})),
      generateNoteTemplatePng: (...args: unknown[]) =>
        call('PluginFileAPI', 'generateNoteTemplatePng', args, () => {
          if (picture) {
            files.set(args[2] as string, picture);
          }
          return ok(true);
        }),
    },
    PluginNoteAPI: {
      saveCurrentNote: (...args: unknown[]) => call('PluginNoteAPI', 'saveCurrentNote', args, () => ok(true)),
    },
    FileUtils: {
      deleteFile: (...args: unknown[]) =>
        call('FileUtils', 'deleteFile', args, () => {
          files.delete(args[0] as string);
          return true;
        }),
    },

    /** The answer of `fetch('file://' + path)` for a file the stand-in holds; a missing file is a network error, as on the tablet. */
    async fetchFile(url: string): Promise<{ok: boolean; status: number; arrayBuffer: () => Promise<ArrayBuffer>}> {
      const bytes = files.get(url.replace(/^file:\/\//, ''));
      if (!bytes) {
        throw new TypeError('Network request failed');
      }
      return {ok: true, status: 200, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer};
    },

    /** Puts an element into the note with the next `numInPage` (used by the insert calls; a test may use it to set up). */
    addElement(el: NoteElement): NoteElement {
      const copy = clone(el);
      if (typeof copy.numInPage !== 'number') {
        copy.numInPage = note.lastNum + 1;
      }
      note.lastNum = Math.max(note.lastNum, copy.numInPage);
      note.elements.push(copy);
      return copy;
    },
  };
  return sdk;
}

export type Sdk = ReturnType<typeof createSdk>;

const KEY = '__perspectiveGuidesTestSdk';
const holder = globalThis as unknown as Record<string, Sdk | undefined>;

/** The one SDK stand-in of this test file, shared by every module copy. */
export const sdk: Sdk = holder[KEY] ?? (holder[KEY] = createSdk());

/** The name of the function `wait` in src/supernote.ts calls under jest (its TEST_WAIT_HOOK); it moves the stand-in's clock on. */
export const WAIT_HOOK = '__perspectiveGuidesWaited';
(globalThis as unknown as Record<string, unknown>)[WAIT_HOOK] = (ms: number) => sdk.passTime(ms);

/** Makes `fetch` answer file:// paths from the stand-in's files. Returns the function that puts the old `fetch` back; call it in afterAll. */
export function installFileFetch(): () => void {
  const g = globalThis as unknown as {fetch?: unknown};
  const before = g.fetch;
  g.fetch = (url: string) => sdk.fetchFile(String(url));
  return () => {
    g.fetch = before;
  };
}

/** A straight line element as the device lists it: on a layer, with a pen colour and width. */
export function lineElement(layerNum: number, points: Pt[], pen: {penColor?: number; penWidth?: number} = {}): NoteElement {
  return {
    layerNum,
    type: 700,
    thickness: pen.penWidth ?? 100,
    geometry: {type: 'straightLine', points, penColor: pen.penColor ?? 0, penWidth: pen.penWidth ?? 100, penType: 10},
  };
}
