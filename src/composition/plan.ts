/**
 * The rules of the plugin and every sentence its screen shows. Nothing here calls the device or imports sn-plugin-lib,
 * so it is all unit-tested.
 */
import {MAX_STROKES_BESIDE, elementPoints, lassoTakes, strokesBeside} from '../elementPoints';
import {UNDO_WARNING} from '../plan';
import type {Point, Rect, Size} from '../geometry';
import {
  cornerNearest,
  largestOnCross,
  shownGuideLines,
  spiralLookFor,
  GRID_DEFAULT,
  GRID_MAX,
  GRID_MIN,
  POINT_GUIDES,
  SHOW_DEFAULT,
  SPIRAL_DEFAULT,
  SPIRAL_DRAW_DEFAULT,
  SPIRAL_LOOK_DEFAULT,
  SQUARES_ENDS_DEFAULT,
  TRIANGLE_DEFAULT,
  type Corner,
  type GridSize,
  type GuideId,
  type GuideLine,
  type GuideSettings,
  type ShowAs,
  type SpiralChoice,
  type SpiralDirection,
  type SpiralDraw,
  type SpiralLook,
  type SquaresEnds,
  type TriangleFlip,
} from './guides';
import {MIN_PIECE_PX, PEN_UNITS_PER_PX, pointInRegion, polylineLength, regionBounds, type CellGrid} from '../pixels';
import {crossesIn, tagMarkOf, WHITE_PEN, type Cross, type PanelElement, type ReadElement} from '../panels';
import {isPluginGuide, type MarkShape} from '../marks';

/** The pen colour the device gives white strokes; the walls read it from the panels module. */
export {WHITE_PEN};

/** The prefix of every line the plugin writes to the device log: `adb logcat -d -s ReactNativeJS | grep CGTIME`. */
export const LOG_PREFIX = 'CGTIME';

// ---- Layers ---------------------------------------------------------------------------------------------------------

/** The layer the guides go on when the page has it. */
export const GUIDES_LAYER_NAME = 'Guides';

export type Layer = {name: string; layerId: number; isVisible?: boolean; isCurrentLayer?: boolean};

/** The background (template) layer's id; it is never listed or drawn on. */
export const BACKGROUND_LAYER_ID = -1;
/** The ids a layer the plugin makes can have: a page has Main Layer (0) and at most three more. */
export const EXTRA_LAYER_IDS = [1, 2, 3];

/** The layers a user can draw on: every layer except the background. */
export function pickableLayers(layers: Layer[]): Layer[] {
  return layers.filter(l => l.layerId !== BACKGROUND_LAYER_ID);
}

/** The layers in the order of the Supernote's Layers panel, top layer first, background left out. */
export function layersTopFirst(layers: Layer[]): Layer[] {
  return pickableLayers(layers);
}

/** The lowest of 1, 2 and 3 that no layer uses, or null when the page has all three. */
export function freeLayerId(layers: Layer[]): number | null {
  return EXTRA_LAYER_IDS.find(id => !layers.some(l => l.layerId === id)) ?? null;
}

/** The name the "+ New layer" field starts with: "Guides", or "Guides 2", "Guides 3" when the page has that name. */
export function freshLayerName(layers: Layer[]): string {
  const names = new Set(pickableLayers(layers).map(l => l.name));
  if (!names.has(GUIDES_LAYER_NAME)) {
    return GUIDES_LAYER_NAME;
  }
  let n = 2;
  while (names.has(`${GUIDES_LAYER_NAME} ${n}`)) {
    n++;
  }
  return `${GUIDES_LAYER_NAME} ${n}`;
}

/** Which layer the guides go on: one the page has, or a new one with this name. */
export type LayerChoice = {kind: 'existing'; layerId: number} | {kind: 'new'; name: string};

/**
 * The choice each time the screen opens: the layer called "Guides" when the page has it. Otherwise a new layer of that
 * name while an id of 1 to 3 is free. On a page with no free id, no new layer can be made, so it is the layer the user
 * was on (the current one), or the top layer.
 */
export function defaultLayerChoice(layers: Layer[]): LayerChoice {
  const usable = pickableLayers(layers);
  const found = usable.find(l => l.name === GUIDES_LAYER_NAME);
  if (found) {
    return {kind: 'existing', layerId: found.layerId};
  }
  if (freeLayerId(layers) !== null || usable.length === 0) {
    return {kind: 'new', name: freshLayerName(layers)};
  }
  const start = usable.find(l => l.isCurrentLayer) ?? usable[0];
  return {kind: 'existing', layerId: start.layerId};
}

/**
 * The layer a choice means on this page, or null when it cannot be drawn on: an empty new name, an existing id the page no
 * longer has, or a new layer when no id of 1 to 3 is free. A new name the page already has means that layer. A really new
 * layer gets the LOWEST free id of 1 to 3.
 */
export function resolveLayerChoice(layers: Layer[], choice: LayerChoice): {layerId: number; name: string; exists: boolean} | null {
  const usable = pickableLayers(layers);
  if (choice.kind === 'existing') {
    const found = usable.find(l => l.layerId === choice.layerId);
    return found ? {layerId: found.layerId, name: found.name, exists: true} : null;
  }
  const name = choice.name.trim();
  if (name === '') {
    return null;
  }
  const same = usable.find(l => l.name === name);
  if (same) {
    return {layerId: same.layerId, name: same.name, exists: true};
  }
  const free = freeLayerId(layers);
  return free === null ? null : {layerId: free, name, exists: false};
}

export const NO_LAYERS_MESSAGE =
  "This is a real-time recognition note. These notes have no layers, so Drawing Guides can't draw in them. Use a standard note instead.";
export const NOTES_ONLY_MESSAGE = 'Drawing Guides draws composition guides in notes only, not in a PDF.';
export const NO_FREE_LAYER_MESSAGE = 'All three extra layers are in use, so no new layer can be made. Pick a layer from the list.';
export const EMPTY_LAYER_NAME_MESSAGE = 'Give the new layer a name.';
export const MISSING_LAYER_MESSAGE = 'The page no longer has the layer you picked. Pick a layer again.';
export const LAYER_NOT_MADE_MESSAGE = 'The Supernote did not make the new layer, so nothing was drawn.';

/** The error code the device gives when a plugin asks for the layers of a real-time recognition note. */
export const RECOGNITION_NOTE_ERROR_CODE = 804;

/** True for a Supernote note (layers, save and reload apply); false for a PDF or other document. */
export function isNoteFile(filePath: string): boolean {
  return filePath.toLowerCase().endsWith('.note');
}

/**
 * Whether the page can be drawn on, and the sentence to show. `layers` is null while a note's layers are still being read.
 * A note whose layer list holds only the background layer, or nothing, cannot be drawn on: that is a real-time
 * recognition note, which `readLayers` turns into an empty list.
 */
export function layersVerdict(layers: Layer[] | null, isNote: boolean): {canDraw: boolean; message: string | null} {
  if (!isNote) {
    return {canDraw: false, message: NOTES_ONLY_MESSAGE};
  }
  if (layers === null) {
    return {canDraw: false, message: null};
  }
  return pickableLayers(layers).length === 0 ? {canDraw: false, message: NO_LAYERS_MESSAGE} : {canDraw: true, message: null};
}

/** The sentence that says why a layer choice cannot be drawn on, or null when it can. */
export function layerProblem(layers: Layer[], choice: LayerChoice): string | null {
  if (resolveLayerChoice(layers, choice)) {
    return null;
  }
  if (choice.kind === 'existing') {
    return MISSING_LAYER_MESSAGE;
  }
  return choice.name.trim() === '' ? EMPTY_LAYER_NAME_MESSAGE : NO_FREE_LAYER_MESSAGE;
}

/**
 * The line under the rows when the page has no free layer and no layer called "Guides": the guides start on an existing
 * layer, and this says why. Null otherwise.
 */
export function noFreeLayerLine(layers: Layer[], choice: LayerChoice): string | null {
  const usable = pickableLayers(layers);
  if (freeLayerId(layers) !== null || usable.length === 0 || usable.some(l => l.name === GUIDES_LAYER_NAME)) {
    return null;
  }
  const target = resolveLayerChoice(layers, choice);
  return target
    ? `All three extra layers are in use, so no new layer can be made. The guides go on ${target.name}.`
    : NO_FREE_LAYER_MESSAGE;
}

// ---- The choices on the screen --------------------------------------------------------------------------------------

/**
 * The line colours: SDK pen colours (black 0, dark grey 157, light grey 201, white 254) and the square shown for each.
 * `outline`: the square is the colour of the paper, so it needs an outline to be seen.
 */
export const LINE_COLOURS: {label: string; penColor: number; swatch: string; outline: boolean}[] = [
  {label: 'Black', penColor: 0, swatch: '#000000', outline: false},
  {label: 'Dark grey', penColor: 157, swatch: '#9d9d9d', outline: false},
  {label: 'Light grey', penColor: 201, swatch: '#c9c9c9', outline: false},
  {label: 'White', penColor: WHITE_PEN, swatch: '#ffffff', outline: true},
];
/** The colour the screen starts on. */
export const DEFAULT_COLOUR = LINE_COLOURS[2];

/** The pen units the SDK takes for a line; it refuses less than 100. */
export const PEN_WIDTH_MIN = 100;

/**
 * The line widths: the Supernote's pen sizes 0.1 to 2.0 and the two thinner sizes 0.05 and 0.075, each as wide as the pen
 * of that size is drawn (pen units = measured pixels x 96). Thinnest first. The shared line-width standard, version 2.
 */
export const LINE_WIDTHS = [
  {size: 0.05, label: '0.05', units: 100, pixels: 'about 1 px'},
  {size: 0.075, label: '0.075', units: 144, pixels: 'about 1.5 px'},
  {size: 0.1, label: '0.1', units: 192, pixels: '2 px'},
  {size: 0.2, label: '0.2', units: 288, pixels: '3 px'},
  {size: 0.3, label: '0.3', units: 384, pixels: '4 px'},
  {size: 0.4, label: '0.4', units: 480, pixels: '5 px'},
  {size: 0.5, label: '0.5', units: 576, pixels: '6 px'},
  {size: 0.6, label: '0.6', units: 672, pixels: '7 px'},
  {size: 0.7, label: '0.7', units: 864, pixels: '9 px'},
  {size: 0.8, label: '0.8', units: 960, pixels: '10 px'},
  {size: 0.9, label: '0.9', units: 1056, pixels: '11 px'},
  {size: 1.0, label: '1.0', units: 1152, pixels: '12 px'},
  {size: 1.5, label: '1.5', units: 1728, pixels: '18 px'},
  {size: 2.0, label: '2.0', units: 2304, pixels: '24 px'},
];
export type LineWidth = (typeof LINE_WIDTHS)[number];
/** The width the screen starts on: 0.1 (Edwin, 2026-12-19). */
export const DEFAULT_WIDTH = LINE_WIDTHS.find(w => w.size === 0.1) ?? LINE_WIDTHS[0];

/** The guides, in the order of the Guide page. */
export const GUIDE_CHOICES: {value: GuideId; label: string; description: string}[] = [
  {value: 'thirds', label: 'Rule of thirds', description: 'Two lines across and two down, dividing the panel into nine equal parts.'},
  {value: 'golden', label: 'Golden section', description: 'The same four lines at 0.382 and 0.618 of each side, the golden section.'},
  {value: 'spiral', label: 'Golden spiral', description: 'A spiral of quarter circles through eight squares, each smaller than the last.'},
  {value: 'squares', label: 'Squares from each end', description: 'A square laid in from each end, with its diagonals and centre lines.'},
  {value: 'centre', label: 'Centre and diagonals', description: 'One line across and one down through the middle, and the two diagonals.'},
  {value: 'triangles', label: 'Golden triangles', description: 'A diagonal, and from the other two corners a line that meets it at a right angle.'},
  {value: 'armature', label: 'Armature', description: 'The diagonals, lines from each corner to the far sides, and a diamond: 14 lines.'},
  {value: 'grid', label: 'Grid', description: 'Equal parts across and down. Set how many with the Across and Down rows.'},
];
/** The guides ticked when the plugin starts. */
export const DEFAULT_GUIDES: GuideId[] = ['thirds'];

/** The ticked guides with one guide ticked or unticked, always in the order of the Guide page. */
export function toggleGuide(ticked: GuideId[], guide: GuideId): GuideId[] {
  const next = ticked.includes(guide) ? ticked.filter(g => g !== guide) : [...ticked, guide];
  return GUIDE_CHOICES.map(g => g.value).filter(g => next.includes(g));
}

/** The Flip row of the golden triangles. */
export const FLIP_CHOICES: {value: TriangleFlip; label: string}[] = [
  {value: 'oneWay', label: 'One way'},
  {value: 'otherWay', label: 'Other way'},
  {value: 'both', label: 'Both'},
];
/** The Ends row of the squares from each end. */
export const ENDS_CHOICES: {value: SquaresEnds; label: string}[] = [
  {value: 'both', label: 'Both'},
  {value: 'start', label: 'Top or left'},
  {value: 'end', label: 'Bottom or right'},
];
/** The Show row of the guides that have points. */
export const SHOW_CHOICES: {value: ShowAs; label: string}[] = [
  {value: 'lines', label: 'Lines'},
  {value: 'points', label: 'Points'},
];

export const CORNER_CHOICES: {value: Corner; label: string}[] = [
  {value: 'topLeft', label: 'Top left'},
  {value: 'topRight', label: 'Top right'},
  {value: 'bottomLeft', label: 'Bottom left'},
  {value: 'bottomRight', label: 'Bottom right'},
];
/** The direction the screen starts on: the first square is cut off the long side. */
export const DEFAULT_DIRECTION: SpiralDirection = 'long';
export const DIRECTION_CHOICES: {value: SpiralDirection; label: string}[] = [
  {value: 'long', label: 'Long side'},
  {value: 'short', label: 'Short side'},
];

/** What a cross in a panel does to the spiral: sets the corner nearest it, or holds the spiral's eye (Fit "On the cross"). */
export type CrossUse = 'nearest' | 'onCross';
const CROSS_DEFAULT: CrossUse = 'nearest';
/** The Size row of the spiral on the cross: a share of the largest spiral that fits. */
export const SIZE_CHOICES: {value: number; label: string}[] = [
  {value: 1, label: 'Full'},
  {value: 0.75, label: 'Three quarters'},
  {value: 0.5, label: 'Half'},
];
export const SIZE_DEFAULT = 1;

/** The "Old guides" choice: remove the plugin's old guides in the panel, or keep them. */
export type OldGuidesChoice = 'replace' | 'keep';
export const OLD_GUIDES_CHOICES: {value: OldGuidesChoice; label: string}[] = [
  {value: 'replace', label: 'Replace'},
  {value: 'keep', label: 'Keep'},
];
export const OLD_GUIDES_DEFAULT: OldGuidesChoice = 'replace';

/** The longest row description, in characters, that fits on one line on the device. */
export const ROW_DESCRIPTION_MAX = 85;
/**
 * The longest description, in characters, of a row with buttons on the right, such as Old guides. Its two buttons are
 * wide, so about 70 characters fit on its line; 60 leaves room.
 */
export const BUTTONS_ROW_DESCRIPTION_MAX = 60;

/** The description of a guide, on the guide page. */
export function guideDescription(guide: GuideId): string {
  return GUIDE_CHOICES.find(g => g.value === guide)?.description ?? '';
}

/** The title of the page that sets one panel's guides. */
export const GUIDE_PAGE_TITLE = 'Guides For This Panel';
/** The label of the main page's one button, which draws the guides of every panel. */
export const DRAW_BUTTON_LABEL = 'Draw';
/** The title of the main page. */
export const SCREEN_TITLE = 'Composition Guides';
export const SUBPAGE_TITLES = {layer: 'Layer'};

export const READING_SELECTION_MESSAGE = 'Reading the selection…';
export const NO_SELECTION_MESSAGE = 'Nothing is selected. Lasso something inside a panel, or its border, and try again.';
/** The name of the main page's row, and the title of the page it opens. */
export const PANEL_LAYERS_ROW = 'Panel layers';
export const PANEL_LAYERS_TITLE = 'Panel Layers';
export const READING_LINES_MESSAGE = 'Reading the lines on the page…';
export const PICTURE_WAITING_MESSAGE = 'Making the picture of the page…';
/** Shown while the panel under a tap is looked for. */
export const PANEL_SEARCH_MESSAGE = 'Looking for the panel…';
export const READING_TEMPLATE_MESSAGE = 'Reading the template…';
export const DRAWING_MESSAGE = 'Drawing…';
/** The title while Draw only takes guides away. */
export const CLEARING_TITLE = 'Clearing…';
export const NO_LINES_MESSAGE = 'No guide line fits inside the panel.';

// ---- Tags on the lines ----------------------------------------------------------------------------------------------

/** The mark this plugin writes into the `userData` of every element it draws: its letters and the format version. */
export const TAG_MARK = 'cg1';
const ID_PATTERN = /^[0-9a-z]{6}$/;

/** A new id for one tap on "Draw guide": six characters of 0-9 and a-z. */
export function newDrawingId(random: () => number = Math.random): string {
  return Math.floor(random() * 36 ** 6)
    .toString(36)
    .padStart(6, '0');
}

/** The text for an element's `userData`: the mark, the drawing id and the part, such as `cg1|k3x9a2|spiral`. */
export function writeTag(id: string, part: string, mark: string = TAG_MARK): string {
  return [mark, id, part].join('|');
}

export type Tag = {mark: string; id: string; part: string; settings: string};

/** The tag in an element's `userData`, or null when it holds something else. */
export function readTag(userData: unknown): Tag | null {
  if (typeof userData !== 'string') {
    return null;
  }
  const [mark, id, part, ...rest] = userData.split('|');
  if (!/^[a-z]+[0-9]+$/.test(mark ?? '') || !ID_PATTERN.test(id ?? '') || !part) {
    return null;
  }
  return {mark, id, part, settings: rest.join('|')};
}

/** True for this plugin's own mark, in any format version (`cg1`, `cg2`…). */
export function isOwnMark(mark: string): boolean {
  return /^cg[0-9]+$/.test(mark);
}

/** True when the text is any drawing plugin's tag, or the plain text an older plugin wrote: the element is not the user's. */
export function isPluginTagged(userData: unknown): boolean {
  return readTag(userData) !== null || userData === 'tone-fill';
}

// ---- Old guides -----------------------------------------------------------------------------------------------------

/** How far outside a panel's edge, in page pixels, a line's end point may sit and still count as inside it. */
export const PANEL_TOLERANCE_PX = 5;

/** The part of a device element this module reads. Extra fields are allowed; any of these may be missing. */
export type LayerElement = PanelElement & {
  /** The points of a guide drawn as a pen stroke, read from the page (`readGuidePoints`); a stroke has no `geometry`. */
  guidePoints?: Point[];
};

/** One place a draw puts guides: its bounds, and the panel's cells (null for the whole page). */
export type GuideTarget = {rect: Rect; region: CellGrid | null};

/** The old guides of one target: how many, the ids of their drawings, and the box around them. */
export type OldGuideGroup = {nums: number[]; ids: string[]; bounds: Rect};

/**
 * The old guides to remove, for each target that has any. An old guide is an element that carries a tag with this plugin's
 * mark, is on the layer, lies inside the target (every point within its bounds, give or take `tolerance`, and within the
 * panel's cells when the target has cells), and does not belong to the drawing `keepId` that was just made. Nothing else
 * is touched: not an element without a tag, not one with another plugin's tag, and never by pen width or colour. An
 * element with no number or fewer than two points is left alone, so a surprise from the device never deletes something it
 * should not. A guide that lies in two targets counts for the first.
 */
export function oldGuideGroups(
  elements: LayerElement[],
  layerId: number,
  targets: GuideTarget[],
  keepId: string | null,
  tolerance: number = PANEL_TOLERANCE_PX,
): OldGuideGroup[] {
  const groups: ({nums: number[]; ids: string[]; points: Point[]} | undefined)[] = targets.map(() => undefined);
  for (const el of elements) {
    const tag = readTag(el?.userData);
    const pts = elementPoints(el);
    if (!tag || !isOwnMark(tag.mark) || tag.id === keepId) {
      continue;
    }
    if (el.layerNum !== layerId || typeof el.numInPage !== 'number' || !Array.isArray(pts) || pts.length < 2) {
      continue;
    }
    const holds = (t: GuideTarget) => {
      const r = t.rect;
      const inBox = pts.every(p => p.x >= r.left - tolerance && p.x <= r.right + tolerance && p.y >= r.top - tolerance && p.y <= r.bottom + tolerance);
      return inBox && (!t.region || pts.every(p => pointInRegion(t.region as CellGrid, p)));
    };
    // A target of the whole page goes first: its lasso holds the guides of every panel on the page too.
    const whole = targets.findIndex(t => !t.region && holds(t));
    const at = whole >= 0 ? whole : targets.findIndex(holds);
    if (at >= 0) {
      const group = groups[at] ?? {nums: [], ids: [], points: []};
      group.nums.push(el.numInPage);
      group.ids.push(tag.id);
      group.points.push(...pts);
      groups[at] = group;
    }
  }
  return groups.flatMap(g => (g ? [{nums: g.nums, ids: [...new Set(g.ids)], bounds: boundsOf(g.points)}] : []));
}

/** The `numInPage` of each old guide to remove, in all targets together. */
export function oldGuideNumbers(
  elements: LayerElement[],
  layerId: number,
  targets: GuideTarget[],
  keepId: string | null,
  tolerance: number = PANEL_TOLERANCE_PX,
): number[] {
  return oldGuideGroups(elements, layerId, targets, keepId, tolerance)
    .flatMap(g => g.nums)
    .sort((a, b) => a - b);
}

// ---- A drawing that can be undone -----------------------------------------------------------------------------------

/**
 * Whether the Supernote's undo works for a drawing. 'strokes': no, because other lines lie between the old guides.
 * 'refused': no, because the Supernote refused a step. In both cases the lines went in by way of the note's file.
 */
export type UndoVerdict = 'works' | 'strokes' | 'refused';

/**
 * What a draw says about undo. 'dropped': the Supernote accepted the sticker and placed nothing, so the lines went in by
 * way of the note's file. Only a draw sends a sticker, so a lasso and a Clear never answer it.
 */
export type DrawUndo = UndoVerdict | 'dropped';

/** How far the lasso around old guides goes beyond them, in page pixels: the guides have a pen width. */
export const LASSO_EDGE = 20;

/** The smallest box around the points. */
export function boundsOf(points: Point[]): Rect {
  const r = {left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity};
  for (const p of points) {
    r.left = Math.min(r.left, p.x);
    r.top = Math.min(r.top, p.y);
    r.right = Math.max(r.right, p.x);
    r.bottom = Math.max(r.bottom, p.y);
  }
  return r;
}

/** The lasso for a group of old guides: a little wider than the guides, in whole pixels and inside the page. */
export function lassoAround(bounds: Rect, page: Size): Rect {
  return {
    left: Math.max(0, Math.floor(bounds.left - LASSO_EDGE)),
    top: Math.max(0, Math.floor(bounds.top - LASSO_EDGE)),
    right: Math.min(page.width, Math.ceil(bounds.right + LASSO_EDGE)),
    bottom: Math.min(page.height, Math.ceil(bounds.bottom + LASSO_EDGE)),
  };
}

/**
 * Whether what the lasso holds may be deleted: 'works' only when it is exactly the old guides of the group. Every item
 * must carry this plugin's tag with the id of one of the group's drawings, be on the layer, and the count must match.
 */
export function lassoVerdict(held: LayerElement[], layerId: number, group: OldGuideGroup): UndoVerdict {
  if (held.length > group.nums.length) {
    return 'strokes';
  }
  const own = held.filter(el => {
    const tag = readTag(el?.userData);
    return !!tag && isOwnMark(tag.mark) && group.ids.includes(tag.id) && el.layerNum === layerId;
  });
  return own.length === held.length && held.length === group.nums.length ? 'works' : 'refused';
}

/**
 * Whether a draw on a layer the page has will take old guides out through the note's file, so that undo cannot bring them
 * back (TASK-0156). `removeFrom` is the draw's: the cleared panels, and with Replace the panels that get new guides. It
 * asks the draw's own rules about the elements `listed`: the groups (`oldGuideGroups`), the lasso for each
 * (`lassoAround`), what it would hold (`lassoTakes`) and whether that may be deleted (`lassoVerdict`), group by group,
 * each without the groups before it. False when more strokes lie beside the old guides than are read
 * (`MAX_STROKES_BESIDE`), so it is not known. A step the Supernote refuses during the draw is not known here.
 */
export function drawLosesUndo(listed: LayerElement[], layerId: number, removeFrom: GuideTarget[], page: Size): boolean {
  if (strokesBeside(listed, layerId, isCompositionGuide).length > MAX_STROKES_BESIDE) {
    return false;
  }
  let left = listed;
  return oldGuideGroups(listed, layerId, removeFrom, null).some(group => {
    if (lassoVerdict(lassoTakes(left, layerId, lassoAround(group.bounds, page)), layerId, group) !== 'works') {
      return true;
    }
    left = left.filter(el => !group.nums.includes(el.numInPage as number));
    return false;
  });
}

/** True for the `userData` of a composition guide with its tag; the layers that hold one have the strokes beside it read. */
export const isCompositionGuide = (userData: unknown): boolean => isOwnMark(readTag(userData)?.mark ?? '');

/** The warning when a cleared panel's guides are among those undo cannot bring back: "Old guides: Keep" does not keep them. */
export const REMOVED_UNDO_WARNING = 'Undo will not bring the removed guides back.';

/** What the composition screen knows about the coming Draw, as it stands. */
export type BandState = {
  /** The page's elements as read when the screen opened, or null when undo is not to be spoken of. */
  listed: LayerElement[] | null;
  /** The picked layer when the page has it, else null. */
  layerId: number | null;
  page: Size | null;
  /** The cleared panels, whose guides go whatever "Old guides" says. */
  cleared: GuideTarget[];
  /** The panels that get new guides. */
  replaced: GuideTarget[];
  oldGuides: OldGuidesChoice;
  /** How many panels with guides set up have their tap in no panel now. */
  outside: number;
};

/**
 * The warning of the composition screen's band, or '' (TASK-0156). Undo comes first, because it cannot be taken back, then
 * `outsideMessage`. When a cleared panel has guides to remove, the undo words speak of the removed guides, also when
 * replaced panels have old guides too: "Keep" would not keep the cleared ones.
 */
export function bandWarning({listed, layerId, page, cleared, replaced, oldGuides, outside}: BandState): string {
  const removeFrom = oldGuides === 'keep' ? cleared : [...cleared, ...replaced];
  let undo = '';
  if (listed && layerId !== null && page && removeFrom.length > 0 && drawLosesUndo(listed, layerId, removeFrom, page)) {
    undo = oldGuideGroups(listed, layerId, cleared, null).length > 0 ? REMOVED_UNDO_WARNING : UNDO_WARNING;
  }
  return [undo, outside > 0 ? outsideMessage(outside) : ''].filter(t => t !== '').join(' ');
}

/**
 * Where the selection box of newly placed lines must go so that the lines land in their place. The Supernote puts them in
 * the middle of the page, in a box a little wider than the lines. The box keeps its size, which keeps the lines their
 * size, and its middle goes to the middle of the lines.
 */
export function boxFor(bounds: Rect, box: Rect): Rect {
  const width = Math.round(box.right - box.left);
  const height = Math.round(box.bottom - box.top);
  const left = Math.round((bounds.left + bounds.right - width) / 2) + 0;
  const top = Math.round((bounds.top + bounds.bottom - height) / 2) + 0;
  return {left, top, right: left + width, bottom: top + height};
}

/** True when two boxes are the same, give or take a pixel. A box already in its place is not moved. */
export function sameBox(a: Rect, b: Rect): boolean {
  return [a.left - b.left, a.top - b.top, a.right - b.right, a.bottom - b.bottom].every(d => Math.abs(d) <= 1);
}

export const MISPLACED_MESSAGE = 'The Supernote did not let the guides be moved into place, so they are in the middle of the page. Tap undo to take them away.';

/** What a draw does about old guides: 'make-layer' (the layer is new, nothing to remove), 'keep', or 'replace'. */
export type OldGuidesAction = 'make-layer' | 'keep' | 'replace';
export function oldGuidesAction(layerExists: boolean, choice: OldGuidesChoice): OldGuidesAction {
  if (!layerExists) {
    return 'make-layer';
  }
  return choice === 'keep' ? 'keep' : 'replace';
}

// ---- Cutting the guides to the panel --------------------------------------------------------------------------------

/** Cuts every line to the panel's cells: a line that crosses a wall comes out as several pieces, and pieces under about 20 px are dropped. */
export function cutGuideLines(lines: GuideLine[], region: CellGrid): GuideLine[] {
  return lines.flatMap(line => cutLine(line.points, region).map(points => ({part: line.part, points})));
}

/** The last cell column and row of each region, from its bounds, as `cutColumn` and `cutRow` of the pixels module find them. */
const lastCells = new WeakMap<CellGrid, {col: number; row: number}>();
function lastCellOf(region: CellGrid): {col: number; row: number} {
  let last = lastCells.get(region);
  if (!last) {
    const b = regionBounds(region);
    last = b ? {col: Math.round(b.right / region.cell) - 1, row: Math.round(b.bottom / region.cell) - 1} : {col: -1, row: -1};
    lastCells.set(region, last);
  }
  return last;
}

/**
 * Cuts one line to the panel's cells. It gives exactly what `cutPolyline(line, region, null)` of the pixels module gives,
 * pieces and points alike, and the unit tests check that. It is quicker, because the tablet has no JIT and the preview
 * cuts the lines again after each change of a setting. It walks the line a pixel at a time with plain numbers, so no
 * point is made for each step. A step's cell is the same as the step before it for about four steps in five. Where the
 * walk is in a cell that settles the step on its own, it jumps to the last step in that cell. Along a straight piece the
 * cell only moves one way, so the cell of that last step is checked, and every step in between is in it too.
 */
export function cutLine(line: Point[], region: CellGrid): Point[][] {
  const {cols, rows, cell, cells} = region;
  const last = lastCellOf(region);
  const lastCol = last.col;
  const lastRow = last.row;
  const edgeX = (lastCol + 1) * cell;
  const edgeY = (lastRow + 1) * cell;
  const free = (c: number, r: number) => c >= 0 && r >= 0 && c < cols && r < rows && cells[r * cols + c] === 1;
  const pieces: Point[][] = [];
  let run: Point[] | null = null;
  let tailX = 0;
  let tailY = 0;
  const close = () => {
    if (run) {
      const end = run[run.length - 1];
      if (end.x !== tailX || end.y !== tailY) {
        run.push({x: tailX, y: tailY});
      }
      pieces.push(run);
      run = null;
    }
  };
  let pc = -1;
  let pr = -1;
  for (let i = 0; i + 1 < line.length; i++) {
    const sx = line[i].x;
    const sy = line[i].y;
    const dx = line[i + 1].x - sx;
    const dy = line[i + 1].y - sy;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
    for (let j = i === 0 ? 0 : 1; j <= steps; j++) {
      const x = sx + (dx * j) / steps;
      const y = sy + (dy * j) / steps;
      const c = Math.abs(x - edgeX) < 1e-6 ? lastCol : Math.floor(x / cell);
      const r = Math.abs(y - edgeY) < 1e-6 ? lastRow : Math.floor(y / cell);
      const here = c >= 0 && r >= 0 && c < cols && r < rows && cells[r * cols + c] === 1;
      const ok = here && (pc < 0 || c === pc || r === pr || (free(c, pr) && free(pc, r)));
      if (ok) {
        if (!run) {
          run = [{x, y}];
        } else if (j === steps) {
          run.push({x, y});
        }
        tailX = x;
        tailY = y;
      } else {
        close();
      }
      pc = c;
      pr = r;
      // The next steps in this cell are free exactly when this cell is, and only the last of them can matter: as the
      // tail of the run. The last step of the piece is never jumped over, as it ends the run's points.
      if (ok === here && j + 1 < steps) {
        let k = steps - 1;
        if (dx > 0) {
          k = Math.min(k, Math.ceil((((c + 1) * cell - sx) * steps) / dx) - 1);
        } else if (dx < 0) {
          k = Math.min(k, Math.ceil(((c * cell - sx) * steps) / dx) - 1);
        }
        if (dy > 0) {
          k = Math.min(k, Math.ceil((((r + 1) * cell - sy) * steps) / dy) - 1);
        } else if (dy < 0) {
          k = Math.min(k, Math.ceil(((r * cell - sy) * steps) / dy) - 1);
        }
        while (k > j) {
          const kx = sx + (dx * k) / steps;
          const ky = sy + (dy * k) / steps;
          const kc = Math.abs(kx - edgeX) < 1e-6 ? lastCol : Math.floor(kx / cell);
          const kr = Math.abs(ky - edgeY) < 1e-6 ? lastRow : Math.floor(ky / cell);
          if (kc === c && kr === r) {
            if (ok) {
              tailX = kx;
              tailY = ky;
            }
            j = k;
            break;
          }
          k--;
        }
      }
    }
  }
  close();
  const out: Point[][] = [];
  for (const piece of pieces) {
    const rounded: Point[] = [];
    for (const p of piece) {
      const q = {x: Math.round(p.x) + 0, y: Math.round(p.y) + 0};
      const end = rounded[rounded.length - 1];
      if (!end || end.x !== q.x || end.y !== q.y) {
        rounded.push(q);
      }
    }
    if (polylineLength(rounded) >= MIN_PIECE_PX) {
      out.push(rounded);
    }
  }
  return out;
}

/** Rounds every point to a whole pixel and drops repeated points; a line left with fewer than two points is dropped. */
export function roundGuideLines(lines: GuideLine[]): GuideLine[] {
  const out: GuideLine[] = [];
  for (const line of lines) {
    const points: Point[] = [];
    for (const p of line.points) {
      const q = {x: Math.round(p.x) + 0, y: Math.round(p.y) + 0};
      const last = points[points.length - 1];
      if (!last || last.x !== q.x || last.y !== q.y) {
        points.push(q);
      }
    }
    if (points.length >= 2) {
      out.push({part: line.part, points});
    }
  }
  return out;
}

/**
 * One panel as the guides see it: its bounds, its cells (null for the whole page), its spiral's corner and direction, and
 * its own guides and their options.
 */
export type GuidePanel = {bounds: Rect; region: CellGrid | null; spiral: SpiralChoice; settings: GuideSettings};

/**
 * The lines a draw puts down in the panels, in page pixels. For each panel, with its own settings: the lines of its ticked
 * guides, each shared line once, or pluses for the guides shown as points; then cut to the panel's cells, or rounded to
 * whole pixels for the whole page. The draw and every preview call this, so they show the same lines.
 */
export function panelsGuideLines(panels: GuidePanel[]): GuideLine[] {
  return panels.flatMap(p => {
    const whole = shownGuideLines(p.bounds, p.settings, p.spiral);
    return p.region ? cutGuideLines(whole, p.region) : roundGuideLines(whole);
  });
}

// ---- The preview on the settings screen ----------------------------------------------------------------------------

/** How far around a panel the preview shows the page, in page pixels, so the panel's own border is seen too. */
export const PREVIEW_MARGIN_PX = 16;
/** Points of a line closer than this to the last point kept, in screen units, are left out of the preview. */
export const PREVIEW_MIN_GAP = 2;
/** The thinnest a line is drawn in the preview, in screen units, so a 0.05 line still shows on the small picture. */
export const PREVIEW_MIN_THICKNESS = 2;

/** The part of the page the preview of a panel shows: the panel's bounds and a margin, inside the page. */
export function previewFrame(bounds: Rect, page: Size, margin: number = PREVIEW_MARGIN_PX): Rect {
  return {
    left: Math.max(0, bounds.left - margin),
    top: Math.max(0, bounds.top - margin),
    right: Math.min(page.width, bounds.right + margin),
    bottom: Math.min(page.height, bounds.bottom + margin),
  };
}

/** How many screen units one page pixel takes in the preview of this frame, when it fits inside the box. */
export function previewScale(frame: Rect, box: Size): number {
  const w = frame.right - frame.left;
  const h = frame.bottom - frame.top;
  return w > 0 && h > 0 && box.width > 0 && box.height > 0 ? Math.min(box.width / w, box.height / h) : 0;
}

/** How far, in screen units, the preview's straight pieces may stray from the points of a curve they leave out. */
export const PREVIEW_TOLERANCE = 0.5;

/** One straight piece of a line on the preview, in screen units from the frame's top left. `line` is the line's index. */
export type PreviewSegment = {line: number; a: Point; b: Point};

/** How far a point lies from the straight piece a to b. */
function offPiece(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

/**
 * The lines of the draw as straight pieces on the preview of one frame. Each point is moved to the frame and scaled. A
 * curve of about 190 points would need as many views, so its points are left out where a straight piece passes them by
 * no more than `tolerance`. A point closer than `minGap` to the last point kept is left out too. A line's first and last
 * points are always kept, and every piece joins two of the line's own points.
 */
export function previewLines(
  lines: GuideLine[],
  frame: Rect,
  scale: number,
  minGap: number = PREVIEW_MIN_GAP,
  tolerance: number = PREVIEW_TOLERANCE,
): PreviewSegment[] {
  const out: PreviewSegment[] = [];
  lines.forEach((line, index) => {
    const pts = line.points.map(p => ({x: (p.x - frame.left) * scale, y: (p.y - frame.top) * scale}));
    const last = pts.length - 1;
    let k = 0;
    while (k < last) {
      // The furthest point a straight piece from point k can reach while it passes every point between them closely.
      let end = k + 1;
      for (let j = k + 2; j <= last; j++) {
        let near = true;
        for (let i = k + 1; i < j && near; i++) {
          near = offPiece(pts[i], pts[k], pts[j]) <= tolerance;
        }
        if (!near) {
          break;
        }
        end = j;
      }
      while (end < last && Math.hypot(pts[end].x - pts[k].x, pts[end].y - pts[k].y) < minGap) {
        end++;
      }
      out.push({line: index, a: pts[k], b: pts[end]});
      k = end;
    }
  });
  return out;
}

/** How thick a line of this pen width is on the preview: its own width scaled, and never under PREVIEW_MIN_THICKNESS. */
export function previewThickness(penUnits: number, scale: number): number {
  return Math.max(PREVIEW_MIN_THICKNESS, (penUnits / PEN_UNITS_PER_PX) * scale);
}

/**
 * Where the thin view of one piece goes: a box as long as the piece and as high as the line is thick, centred on the
 * piece's middle and turned by its angle. It is longer by the thickness, so the pieces of a curve meet with no gap.
 */
export function segmentBox(s: PreviewSegment, thickness: number): {left: number; top: number; width: number; height: number; angle: number} {
  const length = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y) + thickness;
  const mx = (s.a.x + s.b.x) / 2;
  const my = (s.a.y + s.b.y) / 2;
  return {left: mx - length / 2, top: my - thickness / 2, width: length, height: thickness, angle: Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x)};
}

/** The most height the preview at the top of the guide page takes, in screen units, so the rows keep most of the page. */
export const GUIDE_PREVIEW_HEIGHT = 320;

/** The preview of one panel: the part of the page it shows, its scale, the draw's lines for the panel, and their pieces. */
export type PanelPreview = {frame: Rect; scale: number; lines: GuideLine[]; segments: PreviewSegment[]};

/**
 * The preview of one panel with its own settings, fitted into a box of screen units. Its lines are `panelsGuideLines` for
 * this one panel: the lines the draw puts down there.
 */
export function panelPreview(panel: GuidePanel, page: Size, box: Size): PanelPreview {
  const frame = previewFrame(panel.bounds, page);
  const scale = previewScale(frame, box);
  const lines = panelsGuideLines([panel]);
  return {frame, scale, lines, segments: previewLines(lines, frame, scale)};
}

/**
 * The preview of several selected panels: the first panel's guides in a frame around it, as `panelPreview` gives them,
 * with no picture of the page. `shape` holds the panel's own rectangles that lie in the frame, so the preview can show
 * the panel's shape as a plain white area.
 */
export function plainPanelPreview(panel: GuidePanel, rects: Rect[], page: Size, box: Size): PanelPreview & {shape: Rect[]} {
  const shown = panelPreview(panel, page, box);
  return {...shown, shape: rectsInFrame(rects, shown.frame)};
}

/** The rectangles that overlap the frame: the panel lines the preview draws when there is no picture of the page. */
export function rectsInFrame(rects: Rect[], frame: Rect): Rect[] {
  return rects.filter(r => r.right > frame.left && r.left < frame.right && r.bottom > frame.top && r.top < frame.bottom);
}

/** The lasso box as a rectangle in page pixels, or null when the box is not four numbers that make a box. */
export function lassoBox(box: {left?: unknown; top?: unknown; right?: unknown; bottom?: unknown} | null | undefined): Rect | null {
  if (!box) {
    return null;
  }
  const {left, top, right, bottom} = box;
  if (![left, top, right, bottom].every(v => typeof v === 'number' && Number.isFinite(v))) {
    return null;
  }
  const [l, t, r, b] = [left, top, right, bottom] as number[];
  return r < l || b < t ? null : {left: l, top: t, right: r, bottom: b};
}

/** The middle of the lasso box, or null when the box cannot be read. */
export function lassoCentre(box: {left?: unknown; top?: unknown; right?: unknown; bottom?: unknown} | null | undefined): Point | null {
  const r = lassoBox(box);
  return r ? {x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2} : null;
}

// ---- Finding the panel ----------------------------------------------------------------------------------------------

/** Words for the picker and the panel. */
export const NO_PANEL_MESSAGE = 'No panel was found there. Tap inside a panel.';
export const WHOLE_PAGE_MESSAGE = 'That area reaches all four edges of the page, so it is not a panel.';
export const NOTHING_TICKED_MESSAGE = 'Nothing is ticked, so the whole page is selected.';
/** The band when the whole page of an open page with panels on it is selected (TASK-0137). */
export const OPEN_PAGE_MESSAGE = 'The whole page is selected. Tap a panel to select only that.';
/** The band when the walls hold no panel, so the whole page is selected (TASK-0137). */
export const NO_PANELS_MESSAGE = 'No panels found, so the whole page is selected.';
export const PICTURE_FAILED_MESSAGE = 'The picture of the page could not be shown, so the panel lines are drawn on white.';
export const TEMPLATE_UNREADABLE_MESSAGE = 'The template could not be read, so the panels come from the lines on the page alone.';
export const TEMPLATE_SIZE_MESSAGE = 'The template picture is not the size of the page, so the panels come from the lines on the page alone.';
export const STROKES_UNREADABLE_MESSAGE = 'The strokes on the page could not be read, so the panels come from the template alone.';
export const NOT_A_NOTE_MESSAGE = 'This is not a note, so nothing can be picked.';
export const CROSS_USED_MESSAGE = 'A cross in this panel sets where the spiral ends.';
export const CROSS_SEVERAL_MESSAGE = 'More than one cross is in this panel, so no cross is used.';
export const CROSS_EYE_MESSAGE = 'The eye of the spiral, the point it winds in to, is on the cross in this panel.';

/** The sentence for panels set up on the main page whose tap is in no panel with the ticks as they are now. */
export function outsideMessage(count: number): string {
  return count === 1
    ? 'The guides of 1 panel are not drawn: with these Panel layers its tap is in no panel.'
    : `The guides of ${count} panels are not drawn: with these Panel layers their taps are in no panel.`;
}

/** True when a point lies inside a rectangle, edges included. */
export function insideRect(p: Point, r: Rect): boolean {
  return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
}

/** The cross a panel uses for the spiral: one, or none with the reason. */
export type CrossChoice = {kind: 'cross'; cross: Cross} | {kind: 'none'; reason: 'none' | 'several'};

/**
 * The cross of one panel. A cross inside the lasso box is used when there is one there. Otherwise exactly one cross in the
 * panel is used. With several crosses and no lasso box to pick one, none is used.
 */
export function chooseCross(inPanel: Cross[], lasso: Rect | null): CrossChoice {
  const inLasso = lasso ? inPanel.filter(c => insideRect(c.centre, lasso)) : [];
  if (inLasso.length === 1) {
    return {kind: 'cross', cross: inLasso[0]};
  }
  if (inLasso.length > 1) {
    return {kind: 'none', reason: 'several'};
  }
  if (inPanel.length === 1) {
    return {kind: 'cross', cross: inPanel[0]};
  }
  return {kind: 'none', reason: inPanel.length > 1 ? 'several' : 'none'};
}

/**
 * The spiral of one panel. `spiral` is what the draw and the preview pass on for the panel: its corner and direction, and
 * with On the cross its eye and size. `corner` and `direction` repeat the first two for the Corner and Direction rows.
 * `cross`: a cross set the corner or holds the eye. `several`: several crosses were found, so none is used. `hasCross`:
 * the panel has one cross the spiral can use, so the Cross row shows.
 */
export type PanelCorner = {corner: Corner; direction: SpiralDirection; spiral: SpiralChoice; cross: boolean; several: boolean; hasCross: boolean};

/** The spiral's settings a cross acts on, besides the Corner and Direction rows. */
export type SpiralRules = {
  /** Nearest corner or On the cross. */
  cross: CrossUse;
  /** The share of the largest spiral that fits, with On the cross. */
  size: number;
  /** Squares and Shape; Shape counts for a panel with no cross to use. */
  look: SpiralLook;
  /** True when the user changed the Direction row during this run. */
  directionByHand: boolean;
};
export const SPIRAL_RULES_DEFAULT: SpiralRules = {cross: CROSS_DEFAULT, size: SIZE_DEFAULT, look: SPIRAL_LOOK_DEFAULT, directionByHand: false};

/**
 * The spiral in one panel. It uses a cross only when the spiral is ticked and the panel has one cross to use (see
 * `chooseCross`). With Nearest corner, the corner is the one that makes the spiral end nearest the cross, unless the
 * corner was chosen by hand; the direction is the Direction row's. With On the cross, the spiral's eye lies on the cross
 * and its size is `rules.size` of the largest that fits; the corner and direction are those of the largest spiral, unless
 * the corner or the direction was set by hand, and then both are the rows'. A panel with no cross to use gets the rows'
 * corner and direction. `crosses` is null while the page's lines are not read yet.
 */
export function panelCorner(
  panel: {bounds: Rect; region: CellGrid | null},
  ticked: GuideId[],
  spiral: SpiralChoice,
  cornerByHand: boolean,
  crosses: Cross[] | null,
  lasso: Rect | null,
  rules: SpiralRules = SPIRAL_RULES_DEFAULT,
): PanelCorner {
  const rows = {corner: spiral.corner, direction: spiral.direction};
  const keep = (several: boolean, hasCross: boolean): PanelCorner => ({...rows, spiral: rows, cross: false, several, hasCross});
  if (!ticked.includes('spiral') || !crosses) {
    return keep(false, false);
  }
  const inPanel = panel.region ? crossesIn(crosses, panel.region) : crosses;
  const pick = chooseCross(inPanel, lasso);
  if (pick.kind !== 'cross') {
    return keep(!cornerByHand && pick.reason === 'several', false);
  }
  const at = pick.cross.centre;
  if (rules.cross === 'onCross') {
    const way = cornerByHand || rules.directionByHand ? rows : largestOnCross(panel.bounds, at, rows);
    return {...way, spiral: {...way, eye: at, size: rules.size}, cross: true, several: false, hasCross: true};
  }
  if (cornerByHand) {
    return keep(false, true);
  }
  const way = {corner: cornerNearest(panel.bounds, spiral.direction, at, rules.look), direction: spiral.direction};
  return {...way, spiral: way, cross: true, several: false, hasCross: true};
}

// ---- Settings for each panel ----------------------------------------------------------------------------------------

/** The guides that can be shown as lines or as points; each has its own Show row. */
export type PointGuide = 'thirds' | 'golden' | 'grid' | 'triangles';
export const SHOW_GUIDES: PointGuide[] = ['thirds', 'golden', 'grid', 'triangles'];

/** The spiral's Fit row: stretched to fill the panel, the true golden shape, or with its eye on the panel's cross. */
export type SpiralFit = 'fill' | 'true' | 'onCross';

/** The spiral's settings in one panel. The two marks are true when the user set Corner or Direction on this panel. */
export type SpiralSettings = {
  draw: SpiralDraw;
  corner: Corner;
  direction: SpiralDirection;
  fit: SpiralFit;
  size: number;
  cornerByHand: boolean;
  directionByHand: boolean;
};

/** Everything one panel's guides depend on: its ticked guides, in the order of the list, and every guide's options. */
export type PanelSettings = {
  guides: GuideId[];
  show: Record<PointGuide, ShowAs>;
  flip: TriangleFlip;
  grid: GridSize;
  ends: SquaresEnds;
  spiral: SpiralSettings;
};

/** The settings of the first panel: Rule of thirds ticked, and every option as the plugin has always started. */
export function defaultPanelSettings(): PanelSettings {
  return {
    guides: [...DEFAULT_GUIDES],
    show: {thirds: SHOW_DEFAULT, golden: SHOW_DEFAULT, grid: SHOW_DEFAULT, triangles: SHOW_DEFAULT},
    flip: TRIANGLE_DEFAULT,
    grid: {...GRID_DEFAULT},
    ends: SQUARES_ENDS_DEFAULT,
    spiral: {
      draw: SPIRAL_DRAW_DEFAULT,
      corner: SPIRAL_DEFAULT.corner,
      direction: DEFAULT_DIRECTION,
      fit: 'fill',
      size: SIZE_DEFAULT,
      cornerByHand: false,
      directionByHand: false,
    },
  };
}

/** A copy of the settings that shares nothing with them, so changing one never changes the other. */
export function copyPanelSettings(s: PanelSettings): PanelSettings {
  return {...s, guides: [...s.guides], show: {...s.show}, grid: {...s.grid}, spiral: {...s.spiral}};
}

/** True when the panel has at least one guide ticked. A panel with none gives no lines and is not drawn. */
export function hasGuides(s: PanelSettings): boolean {
  return s.guides.length > 0;
}

/**
 * The settings a new panel opens with: a copy of `last`, the settings of the panel set up last, or the first panel's
 * settings when there is none. The copy leaves out the marks for Corner and Direction set by hand, so a cross in the new
 * panel still sets its corner. On the cross becomes True shape when the new panel has no cross the spiral can use; Size
 * is kept for when a cross is drawn later.
 */
export function newPanelSettings(last: PanelSettings | null, hasCross: boolean): PanelSettings {
  if (!last) {
    return defaultPanelSettings();
  }
  const s = copyPanelSettings(last);
  s.spiral.cornerByHand = false;
  s.spiral.directionByHand = false;
  if (s.spiral.fit === 'onCross' && !hasCross) {
    s.spiral.fit = 'true';
  }
  return s;
}

/** The settings with the spiral's options changed. A change of Corner or Direction marks it as set by hand. */
export function withSpiral(s: PanelSettings, change: Partial<Omit<SpiralSettings, 'cornerByHand' | 'directionByHand'>>): PanelSettings {
  const next = copyPanelSettings(s);
  next.spiral = {
    ...next.spiral,
    ...change,
    cornerByHand: next.spiral.cornerByHand || change.corner !== undefined,
    directionByHand: next.spiral.directionByHand || change.direction !== undefined,
  };
  return next;
}

/** True when the panel has one cross the spiral can use (see `chooseCross`). `crosses` is null while the lines are not read. */
export function panelHasCross(panel: {region: CellGrid | null}, crosses: Cross[] | null, lasso: Rect | null): boolean {
  if (!crosses) {
    return false;
  }
  return chooseCross(panel.region ? crossesIn(crosses, panel.region) : crosses, lasso).kind === 'cross';
}

/** The Fit a panel draws with: On the cross counts only in a panel with a cross to use, and is True shape otherwise. */
export function fitInUse(fit: SpiralFit, hasCross: boolean): SpiralFit {
  return fit === 'onCross' && !hasCross ? 'true' : fit;
}

/** The look of a panel's spiral: what its Draw row draws, in the shape of its Fit (On the cross is a true shape). */
export function spiralLookOf(s: PanelSettings, hasCross: boolean): SpiralLook {
  return spiralLookFor(s.spiral.draw, fitInUse(s.spiral.fit, hasCross) === 'fill' ? 'fill' : 'true');
}

/** What decides one panel's lines besides its spiral's corner and direction, as the guides take it. */
export function guideSettingsOf(s: PanelSettings, hasCross: boolean): GuideSettings {
  return {
    guides: [...s.guides],
    options: {triangles: s.flip, grid: {...s.grid}, squares: s.ends, spiral: spiralLookOf(s, hasCross)},
    show: {...s.show},
  };
}

/**
 * The spiral in one panel with its own settings, as `panelCorner` works it out: a cross sets the corner nearest it,
 * unless this panel's Corner was set by hand; with On the cross the spiral's eye lies on the cross, and the corner and
 * direction are those of the largest spiral unless this panel's Corner or Direction was set by hand.
 */
export function panelSpiral(panel: {bounds: Rect; region: CellGrid | null}, s: PanelSettings, crosses: Cross[] | null, lasso: Rect | null): PanelCorner {
  const hasCross = panelHasCross(panel, crosses, lasso);
  const rules: SpiralRules = {
    cross: fitInUse(s.spiral.fit, hasCross) === 'onCross' ? 'onCross' : 'nearest',
    size: s.spiral.size,
    look: spiralLookOf(s, hasCross),
    directionByHand: s.spiral.directionByHand,
  };
  return panelCorner(panel, s.guides, {corner: s.spiral.corner, direction: s.spiral.direction}, s.spiral.cornerByHand, crosses, lasso, rules);
}

/** One panel with its own settings, as the draw and the previews take it (see `panelsGuideLines`). */
export function guidePanelOf(panel: {bounds: Rect; region: CellGrid | null}, s: PanelSettings, crosses: Cross[] | null, lasso: Rect | null): GuidePanel {
  const hasCross = panelHasCross(panel, crosses, lasso);
  return {bounds: panel.bounds, region: panel.region, spiral: panelSpiral(panel, s, crosses, lasso).spiral, settings: guideSettingsOf(s, hasCross)};
}

// ---- Which panel holds which settings -------------------------------------------------------------------------------

/** The settings of one panel, kept at the point that was tapped. `leftAt` counts up each time a guide page is left. */
export type PanelSetup = {point: Point; settings: PanelSettings; leftAt: number};

/**
 * The settings of every panel in this opening, and `last`: the settings of the panel set up last, which a new panel
 * copies. "Set up last" is the panel whose guide page was left most recently with at least one guide ticked.
 * `selected` holds the panels selected on the main page, each as the tap that selected it, earliest first. `cleared`
 * holds the panels whose drawn guides Clear marked to go at Draw, each as a point inside it (TASK-0029).
 */
export type PanelBook = {setups: PanelSetup[]; clock: number; last: PanelSettings | null; selected: Point[]; cleared: Point[]};

/** The book an opening starts with: no panel has settings and none is selected; `last` is kept from an earlier opening. */
export function newPanelBook(last: PanelSettings | null = null): PanelBook {
  return {setups: [], clock: 0, last: last ? copyPanelSettings(last) : null, selected: [], cleared: []};
}

/** Of several setups in one panel, the one that counts: one with guides before one without, then the one left last. */
function winner(a: PanelSetup, b: PanelSetup): PanelSetup {
  if (hasGuides(a.settings) !== hasGuides(b.settings)) {
    return hasGuides(a.settings) ? a : b;
  }
  return b.leftAt >= a.leftAt ? b : a;
}

/**
 * The setups grouped by the panel their point is in now. `panelOf` gives a key for the panel at a point (the same key for
 * the same panel), or null when the point is in no panel. When two points land in one panel, as after a change of Panel
 * layers, the settings of the one set up last count. A point in no panel keeps its settings in `outside` and gives no lines.
 */
export function setupsByPanel<K>(setups: PanelSetup[], panelOf: (p: Point) => K | null): {panels: {key: K; setup: PanelSetup}[]; outside: PanelSetup[]} {
  const panels: {key: K; setup: PanelSetup}[] = [];
  const outside: PanelSetup[] = [];
  for (const setup of setups) {
    const key = panelOf(setup.point);
    if (key === null) {
      outside.push(setup);
      continue;
    }
    const at = panels.findIndex(p => p.key === key);
    if (at < 0) {
      panels.push({key, setup});
    } else {
      panels[at] = {key, setup: winner(panels[at].setup, setup)};
    }
  }
  return {panels, outside};
}

/**
 * The settings the guide page opens with for a tap at `point`: a copy of the settings of the panel there when it has
 * any, also when all its guides are unticked, or else a new panel's settings (see `newPanelSettings`).
 */
export function settingsForTap<K>(book: PanelBook, point: Point, panelOf: (p: Point) => K | null, hasCross: boolean): PanelSettings {
  const key = panelOf(point);
  const found = key === null ? undefined : setupsByPanel(book.setups, panelOf).panels.find(p => p.key === key);
  return found ? copyPanelSettings(found.setup.settings) : newPanelSettings(book.last, hasCross);
}

/**
 * The book after ‹ on the guide page of the panel at `point`: the panel's earlier setups are replaced by these settings.
 * They become the settings of the panel set up last when at least one guide is ticked.
 */
export function leaveGuidePage<K>(book: PanelBook, point: Point, settings: PanelSettings, panelOf: (p: Point) => K | null): PanelBook {
  const key = panelOf(point);
  const samePanel = (s: PanelSetup) => (key === null ? s.point.x === point.x && s.point.y === point.y : panelOf(s.point) === key);
  const clock = book.clock + 1;
  return {
    ...book,
    setups: [...book.setups.filter(s => !samePanel(s)), {point, settings: copyPanelSettings(settings), leftAt: clock}],
    clock,
    last: hasGuides(settings) ? copyPanelSettings(settings) : book.last,
  };
}

// ---- The selection on the main page ---------------------------------------------------------------------------------

/**
 * The point by which the book knows the whole page as a panel (TASK-0137). It is off the page, so it never comes to lie
 * in a panel when the Panel layers change.
 */
export const PAGE_POINT: Point = {x: -1, y: -1};
export const isPagePoint = (p: Point): boolean => p.x < 0;

/**
 * Selects the panel at `point`, or takes it out when it is selected and `onlySelect` is false. The whole page and panels
 * are not selected together: selecting one takes the other out.
 */
export function selectAt<K>(book: PanelBook, point: Point, panelOf: (p: Point) => K | null, onlySelect = false): PanelBook {
  const key = panelOf(point);
  if (key === null) {
    return book;
  }
  if (book.selected.some(p => panelOf(p) === key)) {
    return onlySelect ? book : toggleSelection(book, point, panelOf);
  }
  const others = isPagePoint(point) ? [] : book.selected.filter(p => !isPagePoint(p));
  return {...book, selected: [...others, point]};
}

/** The texts of the row under the picture, and the sentence under the preview of several panels. */
export const GUIDES_BUTTON_LABEL = 'Guides';
export const CLEAR_BUTTON_LABEL = 'Clear';
export const CLEAR_ALL_BUTTON_LABEL = 'Clear All';
export const SEVERAL_PANELS_SENTENCE = 'Each panel gets these guides in its own shape.';

/** What the row under the picture says: "1 panel selected", "3 panels selected"; on a page selected whole, "Whole page selected". */
export function selectionText(count: number, wholePage = false): string {
  if (wholePage) {
    return count === 0 ? 'Nothing selected' : 'Whole page selected';
  }
  return count === 0 ? 'No panel selected' : count === 1 ? '1 panel selected' : `${count} panels selected`;
}

/** The title of the guide page: "Guides For This Panel" for one panel, "Guides For 3 Panels" for several. */
export function guidePageTitle(count: number, wholePage = false): string {
  if (wholePage) {
    return 'Guides For The Whole Page';
  }
  return count > 1 ? `Guides For ${count} Panels` : GUIDE_PAGE_TITLE;
}

/**
 * The book after a tap at `point` on the main page. A tap in a panel that holds a selected point takes that point away,
 * wherever in the panel the tap lands; a tap in any other panel selects it. A tap in no panel changes nothing.
 */
export function toggleSelection<K>(book: PanelBook, point: Point, panelOf: (p: Point) => K | null): PanelBook {
  const key = panelOf(point);
  if (key === null) {
    return book;
  }
  const kept = book.selected.filter(p => panelOf(p) !== key);
  return {...book, selected: kept.length < book.selected.length ? kept : [...book.selected, point]};
}

/**
 * The selection after a change of Panel layers: a point that lies in no panel now leaves it, and of two points that now
 * lie in one panel only the one selected first stays.
 */
export function selectionInPanels<K>(book: PanelBook, panelOf: (p: Point) => K | null): PanelBook {
  const keys: K[] = [];
  const selected = book.selected.filter(p => {
    const key = panelOf(p);
    if (key === null || keys.includes(key)) {
      return false;
    }
    keys.push(key);
    return true;
  });
  return selected.length === book.selected.length ? book : {...book, selected};
}

/** The setup that counts for the panel at each point (see `setupsByPanel`), or null for a panel never set up. */
function setupsAt<K>(book: PanelBook, points: Point[], panelOf: (p: Point) => K | null): (PanelSetup | null)[] {
  const panels = setupsByPanel(book.setups, panelOf).panels;
  return points.map(p => {
    const key = panelOf(p);
    return key === null ? null : (panels.find(g => g.key === key)?.setup ?? null);
  });
}

/**
 * Whether the buttons of the row under the picture are on, and what the second one says. Guides is off with nothing
 * selected. With a selection the second button is Clear, on when a selected panel has a guide set up in this opening or
 * holds guides drawn on the note (`drawn.inSelected`). With none it is Clear all, on when any panel set up in this opening
 * has a guide, also one whose tap lies in no panel now, or when the picked layer holds drawn guides (`drawn.onLayer`).
 * `drawn` leaves out the panels already cleared (`drawnNotCleared`), so a cleared panel no longer turns Clear on.
 */
export function selectionButtons<K>(
  book: PanelBook,
  panelOf: (p: Point) => K | null,
  drawn: DrawnGuides = NO_DRAWN_GUIDES,
): {guides: boolean; second: {label: string; on: boolean}} {
  if (book.selected.length === 0) {
    return {guides: false, second: {label: CLEAR_ALL_BUTTON_LABEL, on: drawn.onLayer || book.setups.some(s => hasGuides(s.settings))}};
  }
  const own = setupsAt(book, book.selected, panelOf);
  return {guides: true, second: {label: CLEAR_BUTTON_LABEL, on: drawn.inSelected || own.some(s => s !== null && hasGuides(s.settings))}};
}

/** The settings with nothing ticked; every option stays as it was. */
function untick(s: PanelSettings): PanelSettings {
  return {...copyPanelSettings(s), guides: []};
}

/** The cleared panels with each point added whose panel is not cleared yet and lies in a panel; one point per panel. */
function markCleared<K>(cleared: Point[], points: Point[], panelOf: (p: Point) => K | null): Point[] {
  const out = [...cleared];
  for (const p of points) {
    const key = panelOf(p);
    if (key !== null && !out.some(q => panelOf(q) === key)) {
      out.push(p);
    }
  }
  return out;
}

/**
 * Clear: the selected panels are set back to nothing ticked and the selection is cleared. Each selected panel for which
 * `holdsDrawn` is true, because guides are drawn in it on the picked layer, is marked as cleared: its drawn guides go at
 * the next Draw. Other panels, and the panel set up last, stay as they were. Nothing on the note changes at the tap.
 */
export function clearSelected<K>(book: PanelBook, panelOf: (p: Point) => K | null, holdsDrawn: (p: Point) => boolean = () => false): PanelBook {
  const keys = book.selected.map(panelOf).filter((k): k is K => k !== null);
  const setups = book.setups.map(s => {
    const key = panelOf(s.point);
    return key !== null && keys.includes(key) ? {...s, settings: untick(s.settings)} : s;
  });
  return {...book, setups, selected: [], cleared: markCleared(book.cleared, book.selected.filter(holdsDrawn), panelOf)};
}

/**
 * Clear all: every panel set up in this opening is set back to nothing ticked, and every panel that holds drawn guides
 * (a point in each, `drawnAt`, from `drawnGuidePoints`) is marked as cleared. The panel set up last stays as it was.
 */
export function clearAll<K>(book: PanelBook, panelOf: (p: Point) => K | null = () => null, drawnAt: Point[] = []): PanelBook {
  return {...book, setups: book.setups.map(s => ({...s, settings: untick(s.settings)})), selected: [], cleared: markCleared(book.cleared, drawnAt, panelOf)};
}

/** True when the panel at `point` is marked as cleared. */
export function isCleared<K>(book: PanelBook, point: Point, panelOf: (p: Point) => K | null): boolean {
  const key = panelOf(point);
  return key !== null && book.cleared.some(q => panelOf(q) === key);
}

/**
 * The cleared panels as they lie now, a point in each: a point that lies in no panel now, as after a change of Panel
 * layers, is left out, and of two points in one panel only the first counts. Draw takes these panels' drawn guides away.
 */
export function clearedPanels<K>(book: Pick<PanelBook, 'cleared'>, panelOf: (p: Point) => K | null): Point[] {
  return markCleared([], book.cleared, panelOf);
}

// ---- Guides already drawn on the note, for Clear (TASK-0028) ----------------------------------------------------------

/** Whether this plugin's guides are drawn on the picked layer: in a selected panel, and anywhere on the page. */
export type DrawnGuides = {inSelected: boolean; onLayer: boolean};
export const NO_DRAWN_GUIDES: DrawnGuides = {inSelected: false, onLayer: false};

/**
 * This plugin's guides among the elements read from the page: pen strokes and straight lines with its tag, a number and
 * two points or more, the same guides Replace may remove. The page keeps this short list from its read of the note, so the buttons need no device call.
 */
export function ownGuides(elements: LayerElement[]): LayerElement[] {
  return elements.filter(el => {
    const tag = readTag(el?.userData);
    const pts = elementPoints(el);
    return !!tag && isOwnMark(tag.mark) && typeof el.numInPage === 'number' && typeof el.layerNum === 'number' && Array.isArray(pts) && pts.length >= 2;
  });
}

/**
 * Whether drawn guides lie on the picked layer (`layerId`, null for a layer not made yet): in the selected panels
 * (`selected`, chosen as Replace chooses them, see `oldGuideGroups`), and anywhere on the page. Guides on another layer do
 * not count.
 */
export function drawnGuides(guides: LayerElement[], layerId: number | null, selected: GuideTarget[]): DrawnGuides {
  if (layerId === null) {
    return NO_DRAWN_GUIDES;
  }
  const onLayer = ownGuides(guides).filter(el => el.layerNum === layerId);
  return {inSelected: selected.length > 0 && oldGuideGroups(onLayer, layerId, selected, null).length > 0, onLayer: onLayer.length > 0};
}

/** A point to find a drawn guide's panel by: the middle of its first stretch, which lies inside the panel. */
export function guideProbe(points: Point[]): Point {
  const [a, b] = points;
  return {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
}

/**
 * The panels that hold drawn guides on the picked layer, one target each, earliest guide first: what Clear all takes the
 * guides from. `panelAt` gives the panel at a point, with a key that is the same for every point of one panel, or null
 * for a point in no panel. A guide in no panel is left out, and `oldGuideGroups` later skips a guide that does not lie
 * wholly in its panel.
 */
export function panelsOfGuides<K>(guides: LayerElement[], layerId: number | null, panelAt: (p: Point) => {key: K; target: GuideTarget} | null): GuideTarget[] {
  if (layerId === null) {
    return [];
  }
  const found: {key: K; target: GuideTarget}[] = [];
  for (const el of ownGuides(guides)) {
    if (el.layerNum !== layerId) {
      continue;
    }
    const hit = panelAt(guideProbe(elementPoints(el) as Point[]));
    if (hit && !found.some(f => f.key === hit.key)) {
      found.push(hit);
    }
  }
  return found.map(f => f.target);
}

/**
 * A point in each panel that holds drawn guides on the picked layer, earliest guide first: the panels Clear all marks as
 * cleared. A guide is placed by `guideProbe`; a guide in no panel is left out.
 */
export function drawnGuidePoints<K>(guides: LayerElement[], layerId: number | null, panelOf: (p: Point) => K | null): Point[] {
  if (layerId === null) {
    return [];
  }
  const probes = ownGuides(guides)
    .filter(el => el.layerNum === layerId)
    .map(el => guideProbe(elementPoints(el) as Point[]));
  return markCleared([], probes, panelOf);
}

/**
 * Whether drawn guides on the picked layer lie in panels that are not cleared yet: in a selected panel (each selected
 * point's panel is given by `targetAt`, null for no panel), and in any panel of the page. A cleared panel does not count,
 * and neither does a guide in no panel. The buttons of the selection row take this (`selectionButtons`).
 */
export function drawnNotCleared<K>(
  guides: LayerElement[],
  layerId: number | null,
  book: PanelBook,
  panelOf: (p: Point) => K | null,
  targetAt: (p: Point) => GuideTarget | null,
): DrawnGuides {
  if (layerId === null) {
    return NO_DRAWN_GUIDES;
  }
  const open = book.selected.filter(p => !isCleared(book, p, panelOf)).flatMap(p => {
    const t = targetAt(p);
    return t ? [t] : [];
  });
  return {
    inSelected: drawnGuides(guides, layerId, open).inSelected,
    // A cleared whole page takes every guide on the layer with it.
    onLayer: !isCleared(book, PAGE_POINT, panelOf) && drawnGuidePoints(guides, layerId, panelOf).some(p => !isCleared(book, p, panelOf)),
  };
}

/** How much wider, in screen units, the white paint over a cleared guide is than the line, so no edge of it shows. */
export const PAINT_EXTRA = 2;

/**
 * The drawn guides the main page paints over in white because their panel is cleared (`targets`), chosen as Draw will
 * remove them (`oldGuideGroups`), as lines; and the pen width to paint them with: the widest of them, read from the
 * element, or `fallbackUnits` when the element does not say. The paint is on the plugin's page only.
 */
export function guidesToPaint(guides: LayerElement[], layerId: number | null, targets: GuideTarget[], fallbackUnits: number): {lines: GuideLine[]; penUnits: number} {
  if (layerId === null || targets.length === 0) {
    return {lines: [], penUnits: fallbackUnits};
  }
  const nums = new Set(oldGuideGroups(guides, layerId, targets, null).flatMap(g => g.nums));
  const painted = ownGuides(guides).filter(el => el.layerNum === layerId && nums.has(el.numInPage as number));
  const widths = painted.map(el => (typeof el.thickness === 'number' && el.thickness > 0 ? el.thickness : el.geometry?.penWidth)).filter((w): w is number => typeof w === 'number' && w > 0);
  return {
    // The part only names the line for the preview's drawing; the white paint does not read it.
    lines: painted.map(el => ({part: (readTag(el.userData)?.part ?? 'thirds') as GuideLine['part'], points: elementPoints(el) as Point[]})),
    penUnits: widths.length > 0 ? Math.max(...widths) : fallbackUnits,
  };
}

/** How thick the white paint over a cleared guide is on the picture: the line's own thickness and `PAINT_EXTRA`. */
export function paintThickness(penUnits: number, scale: number): number {
  return previewThickness(penUnits, scale) + PAINT_EXTRA;
}

/** The part of the white paint that shows in one of a cleared panel's rectangles: the rectangle, and the pieces touching it. */
export type PaintClip = {left: number; top: number; width: number; height: number; segments: PreviewSegment[]};

/**
 * The paint of one cleared panel, cut off at the panel's own rectangles (TASK-0134), so none of it covers the panel's border
 * or the next panel. `segments` and `rects` are in the same screen units; a clip's segments are counted from its own top
 * left. A clip holds only the pieces that can reach it, and a rectangle no piece reaches gets no clip, so a slanted panel of
 * hundreds of thin rectangles stays quick.
 */
export function clipPaint(segments: PreviewSegment[], thickness: number, rects: Rect[]): PaintClip[] {
  // The box around each piece's view: the view reaches past the piece's ends and sides by less than its thickness.
  const boxes = segments.map(s => ({
    s,
    left: Math.min(s.a.x, s.b.x) - thickness,
    right: Math.max(s.a.x, s.b.x) + thickness,
    top: Math.min(s.a.y, s.b.y) - thickness,
    bottom: Math.max(s.a.y, s.b.y) + thickness,
  }));
  return rects.flatMap(r => {
    const inside = boxes
      .filter(b => b.right > r.left && b.left < r.right && b.bottom > r.top && b.top < r.bottom)
      .map(({s}) => ({line: s.line, a: {x: s.a.x - r.left, y: s.a.y - r.top}, b: {x: s.b.x - r.left, y: s.b.y - r.top}}));
    return inside.length > 0 ? [{left: r.left, top: r.top, width: r.right - r.left, height: r.bottom - r.top, segments: inside}] : [];
  });
}

/** The words and the progress bar's step while Clear takes guides off the note, and while a draw removes old guides. */
export const REMOVING_GUIDES_LABEL = 'Removing the old guides';

/** What a Clear did on the note: how many guides it removed, and whether undo can bring them back. */
export type ClearReport = {
  removed: number;
  /** True when guides that should have gone may still be on the note. */
  failed: boolean;
  /** 'works' when every guide went with a lasso; otherwise the rest went through the note's file. */
  undo: UndoVerdict;
  /** False when the note could not be loaded again after a change in its file. */
  reloaded: boolean;
  /** True when the layer the user was on could not be opened again. */
  leftOnLayer: boolean;
  layerName: string;
};

export const CLEAR_FAILED_MESSAGE = 'The guides could not be taken off the note, so they are still there.';
/** How full the bar is for one step on its own, such as a Clear: known progress, or time against the usual length, at most 90 %. */
export function stepShare(fraction: number | undefined, elapsed: number, stepSeconds: number): number {
  return fraction !== undefined ? Math.max(0, Math.min(1, fraction)) : Math.min(0.9, Math.max(0, elapsed) / Math.max(0.1, stepSeconds));
}

/** True when two panels' settings are the same in every tick and option, the marks for Corner and Direction included. */
export function sameSettings(a: PanelSettings, b: PanelSettings): boolean {
  const sa = a.spiral;
  const sb = b.spiral;
  return (
    a.guides.length === b.guides.length &&
    a.guides.every((g, i) => g === b.guides[i]) &&
    SHOW_GUIDES.every(g => a.show[g] === b.show[g]) &&
    a.flip === b.flip &&
    a.grid.across === b.grid.across &&
    a.grid.down === b.grid.down &&
    a.ends === b.ends &&
    sa.draw === sb.draw &&
    sa.corner === sb.corner &&
    sa.direction === sb.direction &&
    sa.fit === sb.fit &&
    sa.size === sb.size &&
    sa.cornerByHand === sb.cornerByHand &&
    sa.directionByHand === sb.directionByHand
  );
}

/**
 * The settings the guide page opens with for the selected panels. When every selected panel has a guide and all have the
 * same settings, a copy of those, marks for Corner and Direction included. Otherwise the settings of the selected panel
 * set up last among those with a guide, copied as for a new panel (see `newPanelSettings`), so a cross in each panel
 * still sets its own corner. When no selected panel has a guide, a new panel's settings. `hasCross` is true when at
 * least one selected panel has a cross the spiral can use.
 */
export function settingsForSelection<K>(book: PanelBook, panelOf: (p: Point) => K | null, hasCross: boolean): PanelSettings {
  const own = setupsAt(book, book.selected, panelOf);
  const withGuides = own.filter((s): s is PanelSetup => s !== null && hasGuides(s.settings));
  if (withGuides.length === 0) {
    return newPanelSettings(book.last, hasCross);
  }
  if (withGuides.length === book.selected.length && withGuides.every(s => sameSettings(s.settings, withGuides[0].settings))) {
    return copyPanelSettings(withGuides[0].settings);
  }
  const latest = withGuides.reduce((a, b) => (b.leftAt > a.leftAt ? b : a));
  return newPanelSettings(latest.settings, hasCross);
}

/** True when at least one of the panels has a cross the spiral can use: the guide page then offers On the cross. */
export function selectionHasCross(panels: {region: CellGrid | null}[], crosses: Cross[] | null, lasso: Rect | null): boolean {
  return panels.some(p => panelHasCross(p, crosses, lasso));
}

/**
 * The book after ‹ on the guide page of the selected panels: each selected panel gets its own copy of the settings (see
 * `leaveGuidePage`), and the selection is cleared. With nothing ticked the panels are left without guides.
 */
export function leaveGuidePageForSelection<K>(book: PanelBook, settings: PanelSettings, panelOf: (p: Point) => K | null): PanelBook {
  const after = book.selected.reduce((b, point) => leaveGuidePage(b, point, settings, panelOf), book);
  return {...after, selected: []};
}

/**
 * Whether Draw is on: at least one panel has a guide ticked, or `cleared` panels wait for their drawn guides to go
 * (TASK-0029). Since 2026-12-23 the status band says what to tap while Draw is off (see `drawSentence`). That sentence
 * claims nothing about guides already on the page: the hint that did went out on 2026-12-19, because it was wrong when
 * the page had guides (Edwin).
 */
export function drawState(panels: PanelSettings[], cleared: number = 0): {canDraw: boolean} {
  return {canDraw: cleared > 0 || panels.some(hasGuides)};
}

/** What Draw does to the whole page, and what a tap picks: a panel, the page, or either. */
export type PageWords = {drawn?: boolean; cleared?: boolean; tap?: 'page' | 'either'};

/** "1 panel", "2 panels". */
const panelCount = (n: number) => `${n} ${n === 1 ? 'panel' : 'panels'}`;

/**
 * What the status band says when there is nothing to report (FEAT-0021, "The status band"): what Draw will do, or what to
 * tap first. `drawn` panels get guides; `cleared` panels only lose their drawn guides, so a cleared panel that got new
 * guides counts as drawn alone; `selected` panels are picked on the main page. The whole page is not counted among the
 * panels of `drawn` and `cleared`: `page` says what happens to it, and what a tap can pick.
 */
export function drawSentence(drawn: number, cleared: number, selected: number, page: PageWords = {}): string {
  const draws = page.drawn
    ? `Draws guides on the whole page${drawn > 0 ? ` and in ${panelCount(drawn)}` : ''}.`
    : drawn > 0 ? `Draws guides in ${panelCount(drawn)}.` : '';
  const removes = page.cleared
    ? `Removes the guides from the whole page${cleared > 0 ? ` and from ${panelCount(cleared)}` : ''}.`
    : cleared > 0 ? `Removes the guides from ${panelCount(cleared)}.` : '';
  if (draws !== '' || removes !== '') {
    return [draws, removes].filter(t => t !== '').join(' ');
  }
  if (selected > 0) {
    return selected === 1 ? 'Tap "Guides" to choose its guides.' : 'Tap "Guides" to choose their guides.';
  }
  if (page.tap === 'page') {
    return 'Tap the page to choose its guides.';
  }
  return page.tap === 'either' ? 'Tap the page or a panel to choose its guides.' : 'Tap a panel to choose its guides.';
}

// ---- The guide page's rows ------------------------------------------------------------------------------------------

/** The rows that sit under a ticked guide on the guide page. */
export type GuideRowKey = 'draw' | 'corner' | 'direction' | 'fit' | 'size' | 'flip' | 'across' | 'down' | 'ends' | 'show';
/** How a row is set: a drop-down (named choices in a list), two buttons, or − and + buttons. */
export type RowKind = 'dropDown' | 'buttons' | 'stepper';
export type GuideRow = {key: GuideRowKey; kind: RowKind};

export const GUIDE_ROW_KINDS: Record<GuideRowKey, RowKind> = {
  draw: 'dropDown',
  corner: 'dropDown',
  direction: 'buttons',
  fit: 'dropDown',
  size: 'dropDown',
  flip: 'dropDown',
  across: 'stepper',
  down: 'stepper',
  ends: 'dropDown',
  show: 'buttons',
};

export const GUIDE_ROW_NAMES: Record<GuideRowKey, string> = {
  draw: 'Draw',
  corner: 'Corner',
  direction: 'Direction',
  fit: 'Fit',
  size: 'Size',
  flip: 'Flip',
  across: 'Across',
  down: 'Down',
  ends: 'Ends',
  show: 'Show',
};

/** The one line under each row of the guide page. */
export const GUIDE_ROW_DESCRIPTIONS: Record<GuideRowKey, string> = {
  draw: 'The curve and the squares it runs through, or only one of them.',
  corner: 'The corner where the spiral starts. It winds in from there.',
  direction: 'Which side the first square is cut off. Long side is the usual golden spiral.',
  fit: 'Stretched to fill the panel, the true 1.618 shape, or with its eye on your cross.',
  size: 'How large the spiral on the cross is: the largest that fits, or less.',
  flip: 'Which diagonal the golden triangles are built on, or both of them.',
  across: 'How many equal parts the grid has across the panel, from 2 to 12.',
  down: 'How many equal parts the grid has down the panel, from 2 to 12.',
  ends: 'Which ends of the panel get a square: both ends, or only one.',
  show: "Points: a small plus where this guide's lines cross, in place of the lines.",
};

/** The spiral's Draw row. */
export const SPIRAL_DRAW_CHOICES: {value: SpiralDraw; label: string}[] = [
  {value: 'both', label: 'Spiral and squares'},
  {value: 'spiral', label: 'Spiral only'},
  {value: 'squares', label: 'Squares only'},
];

/** The spiral's Fit row. On the cross is a choice only in a panel with a cross the spiral can use. */
export const FIT_CHOICES: {value: SpiralFit; label: string}[] = [
  {value: 'fill', label: 'Fill panel'},
  {value: 'true', label: 'True shape'},
  {value: 'onCross', label: 'On the cross'},
];
export function fitChoices(hasCross: boolean): {value: SpiralFit; label: string}[] {
  return hasCross ? FIT_CHOICES : FIT_CHOICES.filter(c => c.value !== 'onCross');
}

/** The named choices of a drop-down or two-button row on the guide page; null for Across and Down. */
export function guideRowChoices(key: GuideRowKey, hasCross: boolean): {value: string | number; label: string}[] | null {
  switch (key) {
    case 'draw':
      return SPIRAL_DRAW_CHOICES;
    case 'corner':
      return CORNER_CHOICES;
    case 'direction':
      return DIRECTION_CHOICES;
    case 'fit':
      return fitChoices(hasCross);
    case 'size':
      return SIZE_CHOICES;
    case 'flip':
      return FLIP_CHOICES;
    case 'ends':
      return ENDS_CHOICES;
    case 'show':
      return SHOW_CHOICES;
    default:
      return null;
  }
}

/** The rows under each guide, before the Show row of a guide that has points. */
const OWN_ROWS: Record<GuideId, GuideRowKey[]> = {
  thirds: [],
  golden: [],
  spiral: ['draw', 'corner', 'direction', 'fit'],
  squares: ['ends'],
  centre: [],
  triangles: ['flip'],
  armature: [],
  grid: ['across', 'down'],
};

/**
 * The eight guides of the guide page in the list's order, each with its tick and the rows that sit under it. An unticked
 * guide has no rows. The spiral's Size row shows only with On the cross in a panel with a cross to use. Each guide that
 * has points ends with its own Show row.
 */
export function guideRows(s: PanelSettings, hasCross: boolean): {guide: GuideId; label: string; ticked: boolean; rows: GuideRow[]}[] {
  return GUIDE_CHOICES.map(g => {
    const ticked = s.guides.includes(g.value);
    const keys: GuideRowKey[] = !ticked
      ? []
      : [
          ...OWN_ROWS[g.value],
          ...(g.value === 'spiral' && fitInUse(s.spiral.fit, hasCross) === 'onCross' ? (['size'] as GuideRowKey[]) : []),
          ...(POINT_GUIDES.includes(g.value) ? (['show'] as GuideRowKey[]) : []),
        ];
    return {guide: g.value, label: g.label, ticked, rows: keys.map(key => ({key, kind: GUIDE_ROW_KINDS[key]}))};
  });
}

/** The corner and direction the spiral's rows show in a panel: those the draw uses there (see `panelSpiral`). */
export type ShownSpiral = {corner: Corner; direction: SpiralDirection};

/**
 * The value a row under a guide shows. Corner and Direction show what the panel's spiral uses, so a cross in the panel
 * sets the Corner the page opens with. Fit shows what the panel draws: On the cross is True shape in a panel with no
 * cross to use. Show is the value of the guide the row sits under.
 */
export function guideRowValue(s: PanelSettings, guide: GuideId, key: GuideRowKey, shown: ShownSpiral, hasCross: boolean): string | number {
  switch (key) {
    case 'draw':
      return s.spiral.draw;
    case 'corner':
      return shown.corner;
    case 'direction':
      return shown.direction;
    case 'fit':
      return fitInUse(s.spiral.fit, hasCross);
    case 'size':
      return s.spiral.size;
    case 'flip':
      return s.flip;
    case 'across':
      return s.grid.across;
    case 'down':
      return s.grid.down;
    case 'ends':
      return s.ends;
    case 'show':
      return isPointGuide(guide) ? s.show[guide] : SHOW_DEFAULT;
  }
}

/** True for a guide that has a Show row. */
function isPointGuide(guide: GuideId): guide is PointGuide {
  return (SHOW_GUIDES as GuideId[]).includes(guide);
}

/** Whether the − and + of Across or Down work at this count: − is off at 2, + is off at 12. */
export function stepperLimits(count: number): {less: boolean; more: boolean} {
  return {less: count > GRID_MIN, more: count < GRID_MAX};
}

/**
 * The settings after a row under a guide is set to `value`. A change of Corner or Direction marks it as set by hand for
 * this panel (see `withSpiral`). The other of the two keeps the value it shows, so it does not jump when the cross stops
 * setting it. Across and Down stay from 2 to 12. A value the row does not offer changes nothing.
 */
export function setGuideRow(s: PanelSettings, guide: GuideId, key: GuideRowKey, value: string | number, shown: ShownSpiral): PanelSettings {
  const offered = (choices: {value: string | number}[]) => choices.some(c => c.value === value);
  const next = copyPanelSettings(s);
  switch (key) {
    case 'draw':
      return offered(SPIRAL_DRAW_CHOICES) ? withSpiral(s, {draw: value as SpiralDraw}) : next;
    case 'corner': {
      if (!offered(CORNER_CHOICES)) {
        return next;
      }
      const out = withSpiral(s, {corner: value as Corner});
      out.spiral.direction = shown.direction;
      return out;
    }
    case 'direction': {
      if (!offered(DIRECTION_CHOICES)) {
        return next;
      }
      const out = withSpiral(s, {direction: value as SpiralDirection});
      out.spiral.corner = shown.corner;
      return out;
    }
    case 'fit':
      return offered(FIT_CHOICES) ? withSpiral(s, {fit: value as SpiralFit}) : next;
    case 'size':
      return offered(SIZE_CHOICES) ? withSpiral(s, {size: value as number}) : next;
    case 'flip':
      if (offered(FLIP_CHOICES)) {
        next.flip = value as TriangleFlip;
      }
      return next;
    case 'ends':
      if (offered(ENDS_CHOICES)) {
        next.ends = value as SquaresEnds;
      }
      return next;
    case 'across':
    case 'down':
      if (typeof value === 'number' && Number.isFinite(value)) {
        next.grid = {...next.grid, [key]: Math.min(GRID_MAX, Math.max(GRID_MIN, Math.round(value)))};
      }
      return next;
    case 'show':
      if (isPointGuide(guide) && offered(SHOW_CHOICES)) {
        next.show = {...next.show, [guide]: value as ShowAs};
      }
      return next;
  }
}

/**
 * The sentence under the spiral's rows about the cross in the panel: it holds the spiral's eye, it sets the corner, or
 * several crosses mean none is used. Null when no cross acts on the spiral.
 */
export function crossSentence(pc: PanelCorner): string | null {
  if (pc.cross) {
    return pc.spiral.eye ? CROSS_EYE_MESSAGE : CROSS_USED_MESSAGE;
  }
  return pc.several ? CROSS_SEVERAL_MESSAGE : null;
}

// ---- The main page's rows -------------------------------------------------------------------------------------------

/** The four rows of the main page under Panel layers: the name with one line of description at the left, the control at the right. */
export type MainPageRowKey = 'layer' | 'oldGuides' | 'width' | 'colour';
/** How a main page row is set: a name and › that opens a page, two buttons, a drop-down, or colour swatches. */
export type MainPageRowKind = 'page' | 'buttons' | 'dropDown' | 'swatches';

/** Every line width as a choice of the Line width drop-down, thinnest first. */
export const LINE_WIDTH_CHOICES: {value: number; label: string}[] = LINE_WIDTHS.map(w => ({value: w.size, label: w.label}));

/** The line under the name of the Panel layers row on the main page. */
export const PANEL_LAYERS_DESCRIPTION = 'The layers whose lines mark the edges of the panels.';

export const MAIN_PAGE_ROWS: {key: MainPageRowKey; name: string; description: string; kind: MainPageRowKind; choices: {value: string | number; label: string}[]}[] = [
  {key: 'layer', name: 'Layer', description: 'The layer the guides are drawn on.', kind: 'page', choices: []},
  {key: 'oldGuides', name: 'Old guides', description: 'Replace removes the old guides in panels that get new ones.', kind: 'buttons', choices: OLD_GUIDES_CHOICES},
  {key: 'width', name: 'Line width', description: 'How thick the guide lines are.', kind: 'dropDown', choices: LINE_WIDTH_CHOICES},
  {key: 'colour', name: 'Line colour', description: 'The colour of the guide lines. White shows on dark areas.', kind: 'swatches', choices: LINE_COLOURS.map(c => ({value: c.penColor, label: c.label}))},
];

// ---- What a draw reports ------------------------------------------------------------------------------------------------

/** What happened to the old guides: none to remove (a new layer), removed, none found, could not remove, kept. */
export type OldGuidesOutcome = 'none' | 'removed' | 'nothing' | 'failed' | 'kept';

export type DrawReport = {
  requested: number;
  inserted: number;
  failed: number;
  totalMs: number;
  layerName: string;
  layerId: number;
  layerCreated: boolean;
  removed: number;
  old: OldGuidesOutcome;
  /** True when the page shows the lines: the note was reloaded, or the drawing needed no reload. */
  reloaded: boolean;
  undo: DrawUndo;
  /** True when the layer the user was on could not be opened again, so they are on the guides' layer now. */
  leftOnLayer: boolean;
};

/** "yes" or "no", for the device log. */
const yesNo = (b: boolean): string => (b ? 'yes' : 'no');

/*
 * The page closes after every Draw, so the screen says nothing about how a draw went (TASK-0030). Its outcome goes to the
 * device log instead, as one line, and so does the reason of a draw that throws.
 */

/** The device log line with a draw's outcome, for example "CGTIME draw: outcome: drew 12 of 12 lines on Guides, ...". */
export function drawOutcomeLine(report: DrawReport): string {
  return (
    `${LOG_PREFIX} draw: outcome: drew ${report.inserted} of ${report.requested} lines on ${report.layerName}${report.layerCreated ? ' (a new layer)' : ''}, ` +
    `old guides ${report.old}, removed ${report.removed}, undo ${report.undo}, reloaded ${yesNo(report.reloaded)}, ` +
    `left on the guides layer ${yesNo(report.leftOnLayer)}, ${report.totalMs} ms`
  );
}

/** The device log line with the outcome of a Draw with only cleared panels, which only removes guides. */
export function clearOutcomeLine(report: ClearReport): string {
  return (
    `${LOG_PREFIX} draw: outcome: drew 0 lines, removed ${report.removed} old guides${report.failed ? ', some could not be removed' : ''}, ` +
    `undo ${report.undo}, reloaded ${yesNo(report.reloaded)}, left on the guides layer ${yesNo(report.leftOnLayer)}`
  );
}

/** The device log line of a Draw with only cleared panels when no layer holds this plugin's guides. */
export const NOTHING_TO_REMOVE_LINE = `${LOG_PREFIX} draw: outcome: drew 0 lines, no layer holds drawn guides, so nothing was removed`;

/** The device log line of a draw that threw, with its reason. */
export function drawFailedLine(message: string): string {
  return `${LOG_PREFIX} draw: failed: ${message}`;
}

// ---- Progress -------------------------------------------------------------------------------------------------------

/** How many blocks the draw's progress bar has. */
export const PROGRESS_BLOCKS = 20;

/** The steps of a draw, in order, and how long each usually takes on the device, in seconds. */
export type DrawStage = 'template' | 'strokes' | 'panel' | 'save' | 'draw' | 'remove';
export const DRAW_STAGES: {stage: DrawStage; seconds: number}[] = [
  {stage: 'template', seconds: 26},
  {stage: 'strokes', seconds: 6.5},
  {stage: 'panel', seconds: 1},
  {stage: 'save', seconds: 0.5},
  {stage: 'remove', seconds: 3},
  {stage: 'draw', seconds: 4},
];

/** How long making one line usually takes on the device, and how long putting them all in their place takes, in seconds. */
export const MAKE_SECONDS_PER_LINE = 0.03;
export const PLACE_SECONDS = 4;

/** How long inserting one line by way of the note's file usually takes on the device, in seconds. */
export const INSERT_SECONDS_PER_LINE = 0.045;

/**
 * How much of the whole draw is done, 0 to 1, for the one progress bar. Each step takes a share of the bar by its usual
 * length; the step running now uses its own estimate (`stepSeconds`). `fraction` is known progress within the step; without
 * it the step fills with `elapsed` against `stepSeconds` and stops at 90 % of its share. The template's share counts only
 * when it is read in this draw (`withTemplate`), the removing step only when old guides are removed (`withRemove`). The
 * result never reaches 1, as the screen closes when the draw ends.
 */
export function drawShare(
  stage: DrawStage,
  fraction: number | undefined,
  elapsed: number,
  stepSeconds: number,
  withTemplate: boolean,
  withRemove: boolean = true,
): number {
  const counted = DRAW_STAGES.filter(
    s => (s.stage !== 'template' || withTemplate || stage === 'template') && (s.stage !== 'remove' || withRemove || stage === 'remove'),
  );
  const index = counted.findIndex(s => s.stage === stage);
  const own = Math.max(0.1, stepSeconds);
  const total = counted.reduce((sum, s, i) => sum + (i === index ? own : s.seconds), 0);
  const before = counted.slice(0, Math.max(0, index)).reduce((sum, s) => sum + s.seconds, 0);
  const inStep = fraction !== undefined ? Math.max(0, Math.min(1, fraction)) : Math.min(0.9, Math.max(0, elapsed) / own);
  return Math.min((PROGRESS_BLOCKS - 0.5) / PROGRESS_BLOCKS, (before + inStep * own) / total);
}

/** The progress bar for a share done (0 to 1): `PROGRESS_BLOCKS` blocks, ■ filled and □ empty. */
export function progressBar(share: number): string {
  const filled = Math.max(0, Math.min(PROGRESS_BLOCKS, Math.floor(share * PROGRESS_BLOCKS)));
  return '■'.repeat(filled) + '□'.repeat(PROGRESS_BLOCKS - filled);
}

/** How many pixels short of the end of a list still count as the end, so a list scrolled to its last row hides the marker. */
export {showsMoreBelow} from '../geometry';

// ---- Keeping the tablet awake during a draw -------------------------------------------------------------------------

/*
 * The Supernote goes to sleep 20 s after the last touch, with the plugin's screen still showing, and nothing runs while it
 * sleeps. The tablet's vibration service holds a wake lock while it plays a pattern, and the Supernote has no vibration
 * motor, so a pattern that waits a long time and then "vibrates" for 1 ms keeps the tablet awake with nothing felt or
 * heard. The pattern ends by itself, so a hold is never left behind for long if the plugin's code dies. Each new request
 * replaces the pattern playing, so a draw asks for one long pattern and asks again only when it runs short.
 */

/** The shortest hold the plugin asks for. */
export const HOLD_MIN_MS = 60_000;
/** The longest hold the plugin asks for at once. */
export const HOLD_MAX_MS = 600_000;
/** The hold for a draw whose length the plugin cannot estimate when it asks. */
export const HOLD_UNKNOWN_MS = 300_000;
/** The draw asks again with a fresh pattern when less than this is left of the one playing. */
export const HOLD_REARM_MS = 30_000;
/** How often the draw checks whether the pattern runs short. */
export const HOLD_CHECK_MS = 5_000;

/**
 * How long to ask the tablet to stay awake for a draw expected to take `expectedSeconds`: twice that plus 30 s, at least
 * HOLD_MIN_MS and at most HOLD_MAX_MS, in whole milliseconds. Null, when the plugin cannot estimate the draw, gives HOLD_UNKNOWN_MS.
 */
export function holdMs(expectedSeconds: number | null): number {
  if (expectedSeconds === null || !Number.isFinite(expectedSeconds)) {
    return HOLD_UNKNOWN_MS;
  }
  const ms = Math.round(2 * Math.max(0, expectedSeconds) * 1000 + 30_000);
  return Math.min(HOLD_MAX_MS, Math.max(HOLD_MIN_MS, ms));
}

/** The pattern for the vibration service: wait `ms`, then vibrate 1 ms. A single duration would hold nothing. */
export function holdPattern(ms: number): number[] {
  return [ms, 1];
}

/** Whether the draw asks again: less than HOLD_REARM_MS is left of the pattern that ends at `heldUntilMs`. */
export function asksAgain(heldUntilMs: number, nowMs: number): boolean {
  return heldUntilMs - nowMs < HOLD_REARM_MS;
}

/**
 * The device log line with how long the template read took to leave out thin template lines (TASK-0031), for the native
 * reader and for the JavaScript one, for example "CGTIME template walls: native 1404x1872, 38 ms".
 */
export function templateWallsLine(reader: 'native' | 'JavaScript', width: number, height: number, ms: number): string {
  return `${LOG_PREFIX} template walls: ${reader} ${width}x${height}, ${Math.round(ms)} ms`;
}

/** The device log line when the vibration service took the request, for example "CGTIME awake: asked for 300 s". */
export function awakeAskedLine(ms: number): string {
  return `${LOG_PREFIX} awake: asked for ${Math.round(ms / 1000)} s`;
}

/** The device log line when asking threw. */
export function awakeFailedLine(message: string): string {
  return `${LOG_PREFIX} awake: asking failed: ${message}`;
}

/** The device log line when the draw gave the hold back. */
export const AWAKE_RELEASED_LINE = `${LOG_PREFIX} awake: released`;

/** The device log line when giving the hold back threw. */
export function awakeReleaseFailedLine(message: string): string {
  return `${LOG_PREFIX} awake: release failed: ${message}`;
}

/**
 * The elements without the plugin's guides from before the tag: a straight line with no tag in the guide pen (`isPluginGuide`).
 * Two of them that cross look like a cross the user drew, so they are left out before the crosses are looked for (TASK-0143).
 * They are too thin to be a wall, so the walls lose nothing. Tagged guides are skipped by `wallsAndCrosses` itself.
 */
export function withoutOldGuides(elements: ReadElement[]): ReadElement[] {
  return elements.filter(r => !(r.straight && tagMarkOf(r.el.userData) === null && isPluginGuide({type: '', ...r.el.geometry} as MarkShape)));
}
