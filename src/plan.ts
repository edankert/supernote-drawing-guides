/**
 * Small pure decisions the plugin screen and the device layer share. Nothing here imports sn-plugin-lib.
 */
import {isPluginGuide, type MarkShape, type MarksResult} from './marks';
import type {Oval} from './ovals';
import {cutPolyline, cutSegment, polylineLength, pointInRegion, type CellGrid} from './pixels';
import {
  addCurvedLines,
  addGuideLines,
  clipCurve,
  curvedGuides,
  floorGridApplies,
  guideLines,
  isVerticalPoint,
  partsOfOthers,
  type BendDirection,
  type CurvedLines,
  type GuideLines,
  type TwoPointsChoice,
} from './guides';
import {isCompositionTag, isOtherPluginTag, readTag, type GuidePart, type Tag} from './tag';
import {MAX_STROKES_BESIDE, elementPoints, lassoTakes, strokesBeside} from './elementPoints';
import {NO_SOURCES_LABEL, TEMPLATE_LABEL, WHITE_PEN, tagMarkOf, wallKind, type PanelSources} from './panels';
import {pageRect, type Point, type Rect, type Segment, type Size} from './perspective';

/** The layer the plugin draws on. */
export const GUIDES_LAYER_NAME = 'Guides';

export type Layer = {name: string; layerId: number; isVisible?: boolean; isCurrentLayer?: boolean};

/** The background (template) layer's id; it is never listed or drawn on, and `modifyLayers` fails when it is in the list (RISK-0003). */
export const BACKGROUND_LAYER_ID = -1;

/** The layers a user can draw on: every layer except the background. */
export function pickableLayers(layers: Layer[]): Layer[] {
  return layers.filter(l => l.layerId !== BACKGROUND_LAYER_ID);
}

/**
 * The layers for the "Layer" sub-page, in the order of the Supernote's Layers panel (top layer first), background left out.
 * `getLayers` documents no order. On the Probe note, page 2, it listed "Guides" before "Main Layer", as the panel does, so
 * its order is kept (no reversal). Earlier probe notes listed the background first on one note and last on another, so this
 * is not certain: TASK-0032 leaves it as a device check on a page with three or more layers.
 */
export function layersTopFirst(layers: Layer[]): Layer[] {
  return pickableLayers(layers);
}

/** Which layer the guides go on: one the page has, or a new one with this name. */
export type LayerChoice = {kind: 'existing'; layerId: number} | {kind: 'new'; name: string};

/** The ids of the three layers a page can hold besides the Background Layer (id -1) and the Main Layer (id 0). */
const EXTRA_LAYER_IDS = [1, 2, 3];

/** The lowest of 1, 2 and 3 that no layer uses, or null when the page already has all three (it holds five layers at most). */
export function freeLayerId(layers: Layer[]): number | null {
  return EXTRA_LAYER_IDS.find(id => !layers.some(l => l.layerId === id)) ?? null;
}

/** Whether the page has room for one more layer. */
export function canMakeLayer(layers: Layer[]): boolean {
  return freeLayerId(layers) !== null;
}

/** The sentence under the greyed-out "+ New layer" on a page that has no room for one. */
export const PAGE_FULL_MESSAGE = 'This page already has five layers, the most a page can hold. Delete a layer in the Layers panel to make a new one.';

/**
 * The choice each time the screen opens: the layer called "Guides" if the page has it, else a new layer of that name. On a
 * full page with no "Guides" layer a new one cannot be made, so it starts on the layer the user is drawing on, or on the
 * top layer when none is current or the current one is the background.
 */
export function defaultLayerChoice(layers: Layer[]): LayerChoice {
  const usable = pickableLayers(layers);
  const found = usable.find(l => l.name === GUIDES_LAYER_NAME);
  if (found) {
    return {kind: 'existing', layerId: found.layerId};
  }
  if (canMakeLayer(layers) || usable.length === 0) {
    return {kind: 'new', name: GUIDES_LAYER_NAME};
  }
  const current = usable.find(l => l.isCurrentLayer);
  return {kind: 'existing', layerId: (current ?? layersTopFirst(layers)[0]).layerId};
}

/** Whether the fan screen shows its "Layer" row: the page is full and has no "Guides" layer for the fan to go on (TASK-0095). */
export function fanPicksLayer(layers: Layer[] | null): boolean {
  if (!layers) {
    return false;
  }
  const usable = pickableLayers(layers);
  return usable.length > 0 && !canMakeLayer(layers) && !usable.some(l => l.name === GUIDES_LAYER_NAME);
}

/** The name the "New layer…" field starts with: "Guides", or "Guides 2", "Guides 3"… when the page already has that name. */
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

/**
 * The layer a choice means on this page, or null when it cannot be drawn on: a new layer with an empty name, or an
 * existing id the page no longer has. A new name the page already has means that layer (no second layer of the same name);
 * a really new name gets the lowest free id (`freeLayerId`), or null when the page has no room.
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

export const NO_LAYERS_MESSAGE = "This note has no layer to draw on, so Drawing Guides can't draw in it. Use a standard note instead.";

/** What a real-time recognition note shows in place of the layer row: it has no layers, and the guides go on the page with the writing (TASK-0104). */
export const RECOGNITION_NOTE_MESSAGE = 'This is a real-time recognition note. It has no layers, so the guides go on the page with your writing.';

/** The warning a draw writes to the device log (TASK-0117) when, in a recognition note, it went through insertPageElements (the sticker was refused), which may clear undo (Edwin, 2026-12-18). */
export const RECOGNITION_UNDO_WARNING = "Drawing here clears undo, so writing from before the guides can't be undone.";

/** The error code the device gives when a plugin asks for the layers of a real-time recognition note (seen 2026-12-10). */
export const RECOGNITION_NOTE_ERROR_CODE = 804;
export const PDF_LAYER_MESSAGE = 'Guides go on the current layer of this document.';

/**
 * Whether the page can be drawn on, and the sentence to show. `layers` is null for a PDF (no layers; it draws on its
 * current layer) and also while a note's layers are still being read. A note whose layer list holds only the background
 * layer, or nothing, cannot be drawn on. A real-time recognition note answers getLayers with error code 804; `readLayers`
 * reports it as `recognition`, and it draws like a PDF, on the page's only layer (TASK-0104).
 */
export function layersVerdict(layers: Layer[] | null, isNote: boolean, recognition: boolean = false): {canDraw: boolean; message: string | null} {
  if (recognition) {
    return {canDraw: true, message: RECOGNITION_NOTE_MESSAGE};
  }
  if (!isNote) {
    return {canDraw: true, message: PDF_LAYER_MESSAGE};
  }
  if (layers === null) {
    return {canDraw: false, message: null};
  }
  return pickableLayers(layers).length === 0 ? {canDraw: false, message: NO_LAYERS_MESSAGE} : {canDraw: true, message: null};
}

/** The line count stepper: steps of 4 from 4 to 96, opening at 24. */
export const LINE_COUNT_MIN = 4;
export const LINE_COUNT_MAX = 96;
export const LINE_COUNT_STEP = 4;
export const LINE_COUNT_DEFAULT = 24;

/** The line count after pressing "−" (-1) or "+" (1); it stops at the ends. */
export function stepLineCount(count: number, direction: 1 | -1): number {
  return Math.max(LINE_COUNT_MIN, Math.min(LINE_COUNT_MAX, count + direction * LINE_COUNT_STEP));
}

/** The line colours: SDK pen colours (black 0, dark grey 157, light grey 201) and the square shown for each. White is left out. */
export const LINE_COLOURS = [
  {label: 'Black', penColor: 0, swatch: '#000000'},
  {label: 'Dark grey', penColor: 157, swatch: '#9d9d9d'},
  {label: 'Light grey', penColor: 201, swatch: '#c9c9c9'},
];

/** The horizon is one shade darker than the line colour: light grey lines get dark grey, dark grey and black lines get black. */
export function horizonColour(lineColour: number): number {
  return lineColour === 201 ? 157 : 0;
}

/** "Horizon: Thin / Thick". */
export type HorizonChoice = 'thin' | 'thick';
export const HORIZON_CHOICES: {value: HorizonChoice; label: string}[] = [
  {value: 'thick', label: 'Thick'},
  {value: 'thin', label: 'Thin'},
];
/**
 * The Supernote's pen sizes the "Line width" row lists, thinnest first, with the pen units each is drawn at. The numbers
 * are the standard shared by the drawing plugins, version 2 (supernote-plugins-common, ADR-0001, "Pen sizes and pen units"):
 * the measured pixels of the Supernote pen times `PEN_UNITS_PER_PX` (96), not 1150 times the size. 0.05 and 0.075 are
 * the plugins' own sizes, thinner than the Supernote's own pens.
 */
export const PEN_SIZES: {label: string; units: number}[] = [
  {label: '0.05', units: 100},
  {label: '0.075', units: 144},
  {label: '0.1', units: 192},
  {label: '0.2', units: 288},
  {label: '0.3', units: 384},
  {label: '0.4', units: 480},
  {label: '0.5', units: 576},
  {label: '0.6', units: 672},
  {label: '0.7', units: 864},
  {label: '0.8', units: 960},
  {label: '0.9', units: 1056},
  {label: '1.0', units: 1152},
  {label: '1.5', units: 1728},
  {label: '2.0', units: 2304},
];
/** The size the "Line width" row starts on: the thinnest, 0.05. */
export const LINE_WIDTH_DEFAULT = PEN_SIZES[0].units;
/** The label of the pen size drawn at `units`, for the row's value. */
export function penSizeLabel(units: number): string {
  return PEN_SIZES.find(s => s.units === units)?.label ?? '';
}

/**
 * The pen units of the horizon. Thin is the line's own size. Thick is the next size up in `PEN_SIZES`, and the same size
 * at 2.0, where there is none.
 */
export function horizonWidth(choice: HorizonChoice, lineUnits: number = LINE_WIDTH_DEFAULT): number {
  if (choice === 'thin') {
    return lineUnits;
  }
  const i = PEN_SIZES.findIndex(s => s.units === lineUnits);
  return i >= 0 && i < PEN_SIZES.length - 1 ? PEN_SIZES[i + 1].units : lineUnits;
}

/** The sentence when the note could not be reloaded after its file changed: the guides are in the file, but the page does not show them. */
export const RELOAD_FAILED_NOTE = 'Could not reload the note; close and reopen it to see the lines.';

/**
 * The device log line for a draw that has something to say: guides the Supernote refused, kept old guides, an undo that
 * will not take the drawing away, a "Could not" sentence, or a page read that went wrong (`readNotes`). Null for a clean
 * draw. The screen closes after every draw and shows none of these sentences (TASK-0149).
 */
export function afterDrawLog(report: {requested: number; failed: number; note: string; kept?: boolean; undoLost?: boolean; removed?: number}, readNotes: string[] = []): string | null {
  const said = report.failed > 0 || report.kept || report.undoLost || /could not/i.test(report.note) ? [afterDrawMessage(report)] : [];
  said.push(...readNotes);
  return said.length > 0 ? 'PGLOG after draw: ' + said.join(' ') : null;
}

/** The sentence after a draw in a note that had to go through the note's file: the Supernote's undo will not take it away (TASK-0107). */
export const UNDO_LOST_MESSAGE = "The Supernote's undo will not take this drawing away.";
/** The error when the sticker's guides are on the page but the Supernote refused to move them into place, and to take them away again (TASK-0117). */
export const MISPLACED_MESSAGE = 'The Supernote did not let the guides be moved into place, so they are in the middle of the page. Tap undo to take them away.';
/** The sentence when the plugin could not open the user's own layer again after the draw. */
export const LEFT_ON_LAYER_MESSAGE = 'Could not open your own layer again, so the guides layer is still the open one.';

/** The box of the Supernote's selection as a rectangle in page pixels, or null when it is not four numbers that make a box. */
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

/**
 * Where the selection box of a newly placed sticker must go so that its lines land in their place. The Supernote puts the
 * sticker in the middle of the page, in a box a little wider than the lines. The box keeps its size, which keeps the lines
 * their size and their pen width, and its middle goes to the middle of the lines (supernote-event-probe TST-0008).
 */
export function boxFor(bounds: Rect, box: Rect): Rect {
  const width = Math.round(box.right - box.left);
  const height = Math.round(box.bottom - box.top);
  const left = Math.round((bounds.left + bounds.right - width) / 2);
  const top = Math.round((bounds.top + bounds.bottom - height) / 2);
  return {left, top, right: left + width, bottom: top + height};
}

/** True when two boxes are the same, give or take a pixel. A box already in its place is not moved. */
export function sameBox(a: Rect, b: Rect): boolean {
  return [a.left - b.left, a.top - b.top, a.right - b.right, a.bottom - b.bottom].every(d => Math.abs(d) <= 1);
}

/**
 * What a draw has to say: the failure when nothing was drawn; for a draw that kept the old guides, "Done." with the
 * sentence saying so (TASK-0064); otherwise the report's note. It goes to the device log (`afterDrawLog`).
 */
export function afterDrawMessage(report: {requested: number; failed: number; note: string; kept?: boolean; removed?: number}): string {
  const failure = drawFailure(report);
  if (failure) {
    return failure;
  }
  return report.kept ? `Done. ${report.note}` : report.note;
}

/** The sentence when the Supernote refused the guides, which then all go in with one call. */
export const INSERT_REFUSED_MESSAGE = 'The Supernote refused the guides, so nothing was drawn.';

/**
 * One plain sentence for a draw whose guides the Supernote refused; null when every line went in. Every route puts all the
 * lines in with one call, so a refusal means nothing was drawn. The SDK's own text goes to the device log on its own line.
 * When "Old guides: Replace" had already taken old guides away (`removed`), the sentence says so.
 */
export function drawFailure(report: {requested: number; failed: number; removed?: number}): string | null {
  if (report.failed === 0) {
    return null;
  }
  return (report.removed ?? 0) > 0 ? INSERT_REFUSED_MESSAGE + ' The old guides were already taken away.' : INSERT_REFUSED_MESSAGE;
}

/** The layer to draw on: the existing one named "Guides", or the lowest free id (null when the page has no room for a new layer). */
export function chooseGuidesLayer(layers: Layer[]): {layerId: number | null; exists: boolean} {
  const found = layers.find(l => l.name === GUIDES_LAYER_NAME);
  if (found) {
    return {layerId: found.layerId, exists: true};
  }
  return {layerId: freeLayerId(layers), exists: false};
}

/** Where to draw: each panel, or the whole page when the lasso held no panel. */
export function targetRects(panels: Rect[], page: Size): Rect[] {
  return panels.length > 0 ? panels : [pageRect(page)];
}

/** How a box's vanishing points sit against the page, for example ", both off the page". */
function pageClause(points: Point[], page: Size): string {
  const off = points.filter(q => q.x < 0 || q.y < 0 || q.x > page.width || q.y > page.height).length;
  if (off === points.length) {
    return points.length === 1 ? ', off the page' : points.length === 2 ? ', both off the page' : ', all off the page';
  }
  return off === 0 ? ', all on the page' : `, ${off} off the page`;
}

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/**
 * What the screen shows after reading the lasso, for example "A box: 2 vanishing points, both off the page. Panel 800 × 600 px."
 * With the page size it also says which points are off the page.
 */
export function describeMarks(result: MarksResult, page?: Size): string {
  if (result.kind === 'error') {
    return result.message;
  }
  // Nothing is said when there is no drawn frame: the template has not been read yet, so "no panel" would be a guess.
  const panelText = (panels: Rect[]): string =>
    panels.map(p => `Panel ${Math.round(p.right - p.left)} × ${Math.round(p.bottom - p.top)} px.`).join(' ');
  const boxes = result.boxes ?? [];
  const boxPoints = boxes.reduce((n, q) => n + q.length, 0);
  const others = result.points.length - boxPoints;
  const parts: string[] = boxes.map(
    q => `A box: ${plural(q.length, 'vanishing point', 'vanishing points')}${page && q.length > 0 ? pageClause(q, page) : ''}.`,
  );
  if (boxes.length === 0 || others > 0) {
    parts.push(`${boxes.length > 0 ? 'Other marks: ' : 'Found '}${plural(others, 'vanishing point', 'vanishing points')}.`);
  }
  // The tilt is drawn only when the point is not a vertical point for a panel the guides go into (`guideLines`). A template
  // panel is found only at draw time, so without a drawn frame the page stands in for it.
  const rects = page ? targetRects(result.panels, page) : result.panels;
  const tiltDrawn =
    result.tilt !== undefined && result.points.length === 1 && (rects.length === 0 || rects.some(r => !isVerticalPoint(r, result.points[0])));
  if (result.tilt !== undefined && tiltDrawn) {
    // The size of the lean, as the Supernote showed it while the bar was drawn; the sign follows the page's y-down axis.
    parts.push(`Tilted horizon: ${plural(Math.abs(Math.round((result.tilt * 180) / Math.PI)), 'degree', 'degrees')}.`);
  }
  if (result.leftOut) {
    parts.push(
      `${plural(result.leftOut, 'line was', 'lines were')} left out because ${result.leftOut === 1 ? 'it fits' : 'they fit'} no mark. Draw a box in perspective instead of loose lines.`,
    );
  }
  if (result.circle) {
    parts.push(`A large circle (radius ${Math.round(result.circle.radius)} px) sets the fish-eye circle for Lines: Curved.`);
  }
  const panels = panelText(result.panels);
  if (panels !== '') {
    parts.push(panels);
  }
  return parts.join(' ');
}

/** How far outside a panel's edge, in page pixels, a guide's end point may sit and still count as inside it. */
export const PANEL_TOLERANCE_PX = 5;

/** The part of a device element this module reads. Extra fields are allowed; any of these may be missing. */
export type LayerElement = {
  layerNum?: number;
  numInPage?: number;
  geometry?: {points?: {x: number; y: number}[] | null; type?: string; penWidth?: number; penColor?: number} | null;
  /** The points of one of this plugin's pen strokes, read from the device (`src/penStrokes.ts`); a pen stroke has no geometry. */
  guidePoints?: {x: number; y: number}[];
  /** The text the element carries; this plugin's own guides hold a tag here (`src/tag.ts`). */
  userData?: unknown;
};

/**
 * The `numInPage` of each element on the given layer whose line or pen stroke lies inside one of the rects: every
 * point within the rect, give or take `tolerance`. Elements with no layer, no index or fewer than two known points
 * (`elementPoints`) are left alone, so a surprise from the device never deletes something it should not.
 */
export function elementsInsideRects(
  elements: LayerElement[],
  layerId: number,
  rects: Rect[],
  tolerance: number = PANEL_TOLERANCE_PX,
  region?: CellGrid | null,
): number[] {
  const found: number[] = [];
  for (const el of elements) {
    const pts = elementPoints(el);
    if (el?.layerNum !== layerId || typeof el.numInPage !== 'number' || !Array.isArray(pts) || pts.length < 2) {
      continue;
    }
    const inside = rects.some(r =>
      pts.every(
        p =>
          p.x >= r.left - tolerance &&
          p.x <= r.right + tolerance &&
          p.y >= r.top - tolerance &&
          p.y <= r.bottom + tolerance,
      ),
    );
    // With a panel's cells, every point must also lie in them: an L-shaped panel's bounding box covers its neighbours.
    if (inside && (!region || pts.every(p => pointInRegion(region, p)))) {
      found.push(el.numInPage);
    }
  }
  return found;
}

/**
 * True for the `userData` of a perspective guide with its tag. An oval has the tag too and is not one (TASK-0171): a draw
 * of new guides, or of the fan, leaves it, and no message counts it.
 */
export const isPerspectiveGuide = (userData: unknown): boolean => {
  const tag = readTag(userData);
  return tag !== null && tag.part !== 'oval';
};

/**
 * What to delete before drawing again: the `numInPage` of each of the plugin's own guides on the layer lying inside the
 * rects. A line or pen stroke is the plugin's own when its userData holds a `pg1` tag (any pen), or when it is a straight
 * line with no tag in the guide pen (`isPluginGuide`), as every guide drawn before the tag was. An untagged pen stroke
 * is never the plugin's own. A line with another plugin's tag, such as
 * `fg1|…`, stays whatever its pen, and so does an oval of this plugin. A stroke or line of the user's on the same layer, outside the guide pen or outside the
 * rects, stays.
 */
export function guideElementsToRemove(
  elements: LayerElement[],
  layerId: number,
  rects: Rect[],
  tolerance: number = PANEL_TOLERANCE_PX,
  region?: CellGrid | null,
): number[] {
  const guides = elements.filter(el => {
    const tag = readTag(el?.userData);
    if (tag) {
      return tag.part !== 'oval';
    }
    if (isOtherPluginTag(el?.userData)) {
      return false;
    }
    const g = el?.geometry;
    return !!g && isPluginGuide({type: g.type ?? '', penWidth: g.penWidth, penColor: g.penColor});
  });
  return elementsInsideRects(guides, layerId, rects, tolerance, region);
}

/** The part of a lasso element this module reads (`getLassoElements`); `type` 700 is a straight line or other shape. */
export type LassoElement = {type?: number; userData?: unknown; geometry?: MarkShape | null};

/** The element type of a shape such as a straight line; a freehand stroke is type 0. */
export const SHAPE_ELEMENT_TYPE = 700;

/** Two points this close (page pixels, on each axis) count as the same point when a geometry is matched to its element. */
const SAME_POINT_PX = 0.5;

function sameShape(a: MarkShape, b: MarkShape): boolean {
  if (a?.type !== b?.type) {
    return false;
  }
  const near = (p: Point, q: Point) => Math.abs(p.x - q.x) <= SAME_POINT_PX && Math.abs(p.y - q.y) <= SAME_POINT_PX;
  const pa = Array.isArray(a.points) ? a.points : [];
  const pb = Array.isArray(b.points) ? b.points : [];
  if (pa.length > 0 || pb.length > 0) {
    return pa.length === pb.length && pa.every((p, i) => near(p, pb[i]));
  }
  return !!a.ellipseCenterPoint && !!b.ellipseCenterPoint && near(a.ellipseCenterPoint, b.ellipseCenterPoint);
}

/** How a lasso's marks were found: `how` is the device log's words for it. */
export type LassoMarks = {shapes: MarkShape[]; tagged: number; how: string};

/**
 * The shapes of a lasso without this plugin's own guides (TASK-0078). `getLassoGeometries` gives shapes with no tag, and
 * `getLassoElements` gives tags with the shapes, so each element that carries a `pg1` or `cg` tag (TASK-0121) takes out the first geometry that
 * is the same shape, at any pen width. When a tagged element matches no geometry, the shapes come from the untagged
 * type 700 elements instead. A line with another plugin's tag has neither, so it stays a mark. With no elements
 * (`getLassoElements` failed, or `null`) the geometries are used as they are and the pen rule in `readMarks` applies.
 * With no geometries (`null`, `getLassoGeometries` failed) the shapes come from the untagged type 700 elements.
 */
export function lassoMarks(geometries: MarkShape[] | null, elements: LassoElement[] | null): LassoMarks {
  if (!elements) {
    return {shapes: geometries ?? [], tagged: 0, how: 'the geometries alone'};
  }
  const isGuide = (el: LassoElement) => readTag(el?.userData) !== null || isCompositionTag(el?.userData);
  const taggedEls = elements.filter(isGuide);
  const untaggedShapes = elements.filter(el => !isGuide(el) && el?.type === SHAPE_ELEMENT_TYPE && el.geometry).map(el => el.geometry as MarkShape);
  if (!geometries) {
    return {shapes: untaggedShapes, tagged: taggedEls.length, how: 'the type 700 elements'};
  }
  const taken = new Set<number>();
  let unmatched = 0;
  for (const el of taggedEls) {
    if (el.type !== SHAPE_ELEMENT_TYPE) {
      continue;
    }
    const geo = el.geometry;
    const i = geo ? geometries.findIndex((g, j) => !taken.has(j) && sameShape(g, geo)) : -1;
    if (i < 0) {
      unmatched++;
    } else {
      taken.add(i);
    }
  }
  if (unmatched > 0) {
    return {shapes: untaggedShapes, tagged: taggedEls.length, how: unmatched + ' tagged shapes matching no geometry, so the type 700 elements'};
  }
  return {shapes: geometries.filter((_, j) => !taken.has(j)), tagged: taggedEls.length, how: 'the geometries without the tagged ones'};
}

// ---- Taking old guides away with the lasso, so undo can bring them back (TASK-0108) --------------------------------------

/** How far the lasso goes beyond the old guides, in page pixels: the guides have a pen width. */
export const LASSO_EDGE = 20;

/** What the lasso route needs for the old guides numbered `nums`: the rectangle round them and the ids of their drawings. */
export type OldGuidesLasso = {rect: Rect; count: number; ids: string[]};

/**
 * The lasso for old guides, or null when the lasso route is not allowed. It is allowed only when every old guide carries this
 * plugin's `pg1` tag (a guide drawn by 1.2.0 or earlier has none, so it goes the old way), and has a line to measure.
 * The rectangle is a little wider than the guides and stays inside the page (`page`) on all four sides: the Supernote
 * refuses a lasso that goes past it, and the guides then go through the file, which empties the undo list (TASK-0154). It
 * may hold other things too; what the lasso holds is read before anything is deleted (`lassoVerdict`).
 */
export function oldGuidesLasso(elements: LayerElement[], nums: number[], page: Size): OldGuidesLasso | null {
  const wanted = new Set(nums);
  const old = elements.filter(el => typeof el?.numInPage === 'number' && wanted.has(el.numInPage));
  if (old.length === 0 || old.length !== wanted.size) {
    return null;
  }
  const tags = old.map(el => readTag(el.userData));
  const points = old.flatMap(el => elementPoints(el) ?? []);
  if (tags.some(t => t === null) || points.length < 2) {
    return null;
  }
  const b = boundsOf(points);
  return {
    rect: {
      left: Math.max(0, Math.floor(b.left - LASSO_EDGE)),
      top: Math.max(0, Math.floor(b.top - LASSO_EDGE)),
      right: Math.min(page.width, Math.ceil(b.right + LASSO_EDGE)),
      bottom: Math.min(page.height, Math.ceil(b.bottom + LASSO_EDGE)),
    },
    count: old.length,
    ids: [...new Set(tags.map(t => (t as Tag).drawingId))],
  };
}

/** A rectangle that holds every line of a layer, wherever it lies: a draw on the whole layer needs no page size for it. */
export const WHOLE_LAYER: Rect = {left: -Infinity, top: -Infinity, right: Infinity, bottom: Infinity};

/** The warning on the screens before a draw that has to take old guides out through the note's file (TASK-0156). */
export const UNDO_WARNING = 'Undo will not bring the old guides back. To keep them, set "Old guides" to Keep.';

/**
 * Whether a draw with Replace, on a layer the page has, will take old guides out through the note's file, so that undo
 * cannot bring them back (TASK-0156). It asks the draw's own rules about the elements `listed`: which guides go
 * (`guideElementsToRemove`), whether the lasso may be used for them (`oldGuidesLasso`), what it would hold (`lassoTakes`)
 * and whether that may be deleted (`lassoVerdict`). False when there is no old guide to remove, and when more strokes lie
 * beside them than are read (`MAX_STROKES_BESIDE`), so it is not known. A step the Supernote refuses during the draw is not
 * known here.
 */
export function drawLosesUndo(listed: LayerElement[], layerId: number, panels: Rect[] | null, page: Size, region?: CellGrid | null): boolean {
  const nums = guideElementsToRemove(listed, layerId, panels ?? [WHOLE_LAYER], undefined, region);
  if (nums.length === 0 || strokesBeside(listed, layerId, isPerspectiveGuide).length > MAX_STROKES_BESIDE) {
    return false;
  }
  const lasso = oldGuidesLasso(listed, nums, page);
  return !lasso || lassoVerdict(lassoTakes(listed, layerId, lasso.rect), layerId, lasso) !== 'works';
}

/**
 * Whether what the lasso holds may be deleted: 'works' only when it is exactly the old guides. Each item must carry this
 * plugin's tag with the id of one of the old drawings and, when it names a layer, be on the guides' layer, and the count must
 * match. 'strokes': the lasso holds more than the old guides (a stroke of the user's lies between them). 'refused': it
 * holds the right number but not these guides, or fewer.
 */
export function lassoVerdict(held: LayerElement[], layerId: number, lasso: OldGuidesLasso): 'works' | 'strokes' | 'refused' {
  if (held.length > lasso.count) {
    return 'strokes';
  }
  const own = held.filter(el => {
    const tag = readTag(el?.userData);
    return tag !== null && tag.part !== 'oval' && lasso.ids.includes(tag.drawingId) && (el.layerNum === undefined || el.layerNum === layerId);
  });
  return own.length === held.length && held.length === lasso.count ? 'works' : 'refused';
}

/** How many of the elements numbered `nums` carry this plugin's tag; the device log says it after a draw with Replace. */
export function taggedAmong(elements: LayerElement[], nums: number[]): number {
  const wanted = new Set(nums);
  return elements.filter(el => typeof el?.numInPage === 'number' && wanted.has(el.numInPage) && readTag(el.userData) !== null).length;
}

/** True for a Supernote note (layers, save and reload apply); false for a PDF or other document. */
export function isNoteFile(filePath: string): boolean {
  return filePath.toLowerCase().endsWith('.note');
}

/**
 * The report sentence naming the panel's extent and where it came from (FEAT-0006, FEAT-0009), for example
 * "Panel: the box around your marks, from the template and Main Layer, Sketch, x 168 to 1824, y 700 to 980."
 * `sources` are the ticks of "Panel edges"; `lineCount` is the dark straight lines and `whiteCount` the white strokes read from
 * the ticked layers. The layers are named only when they gave lines or white covers. The words are "the template", "the
 * template and A, B", or "A, B" when the template is not ticked.
 */
export function panelSentence(bounds: Rect, lineCount: number, whiteCount: number, sources: PanelSources | null = null): string {
  const names = sources && lineCount + whiteCount > 0 ? sources.layers.map(l => l.name) : [];
  const withTemplate = !sources || sources.template || names.length === 0;
  const list = names.join(', ');
  const source = withTemplate ? (names.length > 0 ? `the template and ${list}` : 'the template') : list;
  const r = (n: number) => Math.round(n);
  return `Panel: the box around your marks, from ${source}, x ${r(bounds.left)} to ${r(bounds.right)}, y ${r(bounds.top)} to ${r(bounds.bottom)}.`;
}

/** The layer the panel lines are read from, as the page's elements name it (`layerNum`). */
export function elementOnLayer(el: {layerNum?: number} | null | undefined, layerId: number): boolean {
  return el?.layerNum === layerId;
}

/**
 * The layers the "Panel edges" list leaves out: the layer the guides go on (`guidesLayerId`, when it exists on the page) and
 * any layer named "Guides". The guides are never panel lines. Pass the result to `panelChoices` (src/panels.ts, shared).
 */
export function hiddenPanelLayers(guidesLayerId: number | null): {layerIds: number[]; names: string[]} {
  return {layerIds: guidesLayerId === null ? [] : [guidesLayerId], names: [GUIDES_LAYER_NAME]};
}

/** What the screen says while the template is read for the first time. */
export const READING_TEMPLATE_MESSAGE = 'Reading the template…';

/** The "Lines" choice on the guides screen. */
export type LinesChoice = 'straight' | 'curved';
export const LINES_CHOICES: {value: LinesChoice; label: string}[] = [
  {value: 'straight', label: 'Straight'},
  {value: 'curved', label: 'Curved'},
];
/** The "Spokes" choice shown for fish-eye guides. */
export type SpokesChoice = 'straight' | 'bent';
export const SPOKES_CHOICES: {value: SpokesChoice; label: string}[] = [
  {value: 'straight', label: 'Straight'},
  {value: 'bent', label: 'Bent'},
];
/** The "Bend" choice shown for bent fish-eye spokes (TASK-0067): which way they curve. */
export type BendChoice = BendDirection;
export const BEND_CHOICES: {value: BendChoice; label: string}[] = [
  {value: 'upright', label: 'To vertical'},
  {value: 'horizon', label: 'To horizon'},
];
/** The "Bend" choice the screen starts on. */
export const BEND_DEFAULT: BendChoice = 'upright';

/** The "Type" choice shown for Curved with two level points: "2-point" was "Two directions", "4-point" was "Both ends". */
export const TWO_POINTS_CHOICES: {value: TwoPointsChoice; label: string}[] = [
  {value: 'directions', label: '2-point'},
  {value: 'ends', label: '4-point'},
];

/** What the screen says when Curved is chosen and the marks give neither one point nor two level points. */
export const CURVED_NEEDS_MESSAGE =
  'Curved guides need one point (fish-eye), two points on a horizon, or three points (a box or crosses). Choose Lines: Straight, or change the marks.';

/** What the screen says when three points have a right or blunt angle, so no box with square corners made them. */
export const NOT_A_BOX_MESSAGE = "These three points cannot be the corners of a square box; check the box's lines";

/** Which choices the guides screen shows and whether "Draw" is enabled, for the marks' points and the "Lines" choice. */
export type GuidesScreenState = {showSpokes: boolean; showBend: boolean; showTwoPoints: boolean; showVerticals: boolean; showGrid: boolean; canDraw: boolean; message: string | null};

/** The options `curvedGuides` takes besides the points, the rectangle and the count. */
export type CurvedOptions = NonNullable<Parameters<typeof curvedGuides>[3]>;

/**
 * Why Curved cannot draw these points, or null when it can (TASK-0116). It asks the draw's own function, `curvedGuides`,
 * for every rectangle the draw will use (each lassoed frame, or the panel found on the page, or the page), so the screen
 * and the draw cannot disagree. The count is 0: whether `curvedGuides` gives lines at all does not depend on the count,
 * and with no lines to make the question is cheap. The sentence is NOT_A_BOX_MESSAGE for three points and
 * CURVED_NEEDS_MESSAGE for anything else.
 */
export function curvedRefusal(points: Point[], rects: Rect[], options: CurvedOptions = {}): string | null {
  const refused = rects.some(rect => curvedGuides(points, rect, 0, options) === null);
  if (!refused) {
    return null;
  }
  return points.length === 3 ? NOT_A_BOX_MESSAGE : CURVED_NEEDS_MESSAGE;
}

/**
 * The screen's state. `rects` are the rectangles the guides will fill: each lassoed frame, or the panel found on the page, or
 * the page. The first tells a level point from a vertical one, for the rows. For Curved, "Draw" is on only when
 * `curvedRefusal` finds that every rectangle gives curves, with `options` as the draw passes them (TASK-0116); a box's two
 * points with "4-point" may draw whether or not the box fits, as the 4-point draw does not use the fit.
 * "Two points" shows for Curved with exactly two level points, from crosses or from a box (Edwin, 2026-12-10); "Both ends" is
 * the four-point grid. "Floor grid" shows for Straight with one or two level points plus at most one vertical point
 * (`floorGridApplies`), for Curved with one point (fish-eye, TASK-0061), and for Curved with two level points while
 * `twoPoints` is 'ends' ("4-point", TASK-0063); not while it is 'directions' ("2-point"). "Bend" shows only with "Spokes"
 * while `spokes` is 'bent' (TASK-0067).
 */
export function guidesScreenState(
  points: Point[],
  rects: Rect | Rect[],
  lines: LinesChoice,
  twoPoints: TwoPointsChoice = 'directions',
  spokes: SpokesChoice = 'straight',
  options: CurvedOptions = {},
): GuidesScreenState {
  const all = Array.isArray(rects) ? rects : [rects];
  const rect = all[0];
  if (lines === 'straight') {
    return {showSpokes: false, showBend: false, showTwoPoints: false, showVerticals: true, showGrid: floorGridApplies(rect, points), canDraw: true, message: null};
  }
  const refusal = curvedRefusal(points, all, {...options, twoPoints, spokes});
  if (points.length === 3) {
    return {showSpokes: false, showBend: false, showTwoPoints: false, showVerticals: false, showGrid: false, canDraw: refusal === null, message: refusal};
  }
  const fishEye = points.length === 1;
  const twoLevel = points.length === 2 && points.every(q => !isVerticalPoint(rect, q));
  const fourPoint = twoLevel && twoPoints === 'ends';
  return {showSpokes: fishEye, showBend: fishEye && spokes === 'bent', showTwoPoints: twoLevel, showVerticals: false, showGrid: fishEye || fourPoint, canDraw: refusal === null, message: refusal};
}

/** What the screen says above Draw when no guide line is left inside the panel found on the page (TASK-0116). */
export const NO_FIT_PANEL_MESSAGE = 'No guide line fits inside the panel around your marks. Select the marks again, or change the ticks under Panel edges.';
/** What the screen says above Draw when no guide line is left inside the lassoed frames; the "Panel edges" row is hidden then. */
export const NO_FIT_FRAME_MESSAGE = 'No guide line fits inside the frame you selected. Select the frame and the marks again.';

/**
 * The sentence for "no guide line fits": `where` is 'frame' for a lassoed frame and 'panel' for a panel found on the page.
 * The panel's sentence is followed by the notes of the page read (the "Panel: …" sentence), so the user sees which panel
 * was found.
 */
export function noGuideFitsMessage(where: 'panel' | 'frame', notes: string[] = []): string {
  if (where === 'frame') {
    return NO_FIT_FRAME_MESSAGE;
  }
  return [NO_FIT_PANEL_MESSAGE, ...notes].join(' ');
}


/** The rows of the guides and fan screens. The "stopAt" key is the "Panel edges" row; "oldGuides" is the "Old guides" row. */
export type RowKey = 'count' | 'colour' | 'horizon' | 'lines' | 'spokes' | 'bend' | 'type' | 'verticals' | 'grid' | 'stopAt' | 'layer' | 'oldGuides' | 'width';

/** The longest row description, in characters, that still fits on one line on the device (lines broke at 88 to 94, TASK-0065). */
export const ROW_DESCRIPTION_MAX = 85;

/**
 * The one line under each row's name, at most `ROW_DESCRIPTION_MAX` characters (TASK-0065), the same for every choice in
 * the row (TASK-0069). The full explanation of each row is its bullet in README.md, "The guides screen".
 */
export const ROW_DESCRIPTIONS: Record<RowKey, string> = {
  oldGuides: 'Replace: earlier guides in this panel are removed. Keep: the new guides are added.',
  count: 'How many lines run from each vanishing point. More lines take longer to draw.',
  colour: 'The colour of the guide lines. Light grey is the easiest to draw over.',
  horizon: 'The horizon is drawn a shade darker than the guides. Thick also makes it wider.',
  width: 'How wide the guides are drawn, as the Supernote\'s pen sizes. 0.05 is the thinnest.',
  lines: 'Straight: ordinary perspective. Curved: guides bend as through a fish-eye lens.',
  spokes: 'The lines from the vanishing point. Straight is true to a lens; Bent is for effect.',
  bend: 'Which way bent spokes curve: up toward the vertical, or flat toward the horizon.',
  type: '2-point: curves meet at your two points. 4-point: two more points, above and below.',
  verticals: 'Adds vertical lines for walls and posts. On a tilted horizon they lean with it.',
  grid: 'Adds lines across the floor, closer together toward the horizon, like floor tiles.',
  stopAt: 'The guides stay in one panel. Tick the layers and template that make its edges.',
  layer: 'The guides go on this layer. Hide it in the Layers panel to see only your drawing.',
};

/**
 * Which described rows the guides screen shows, top to bottom: "Old guides" first in a note (TASK-0065). `hasPanels` is true when the lasso held a drawn frame (then
 * "Panel edges" is hidden); `isNote` is false for a PDF, which has no layer row and no template lines, so no "Panel edges"
 * either. `noLayers` is true for a note the plugin cannot draw in: no settings rows show at all.
 */
export function guidesRows(screen: GuidesScreenState, opts: {hasPanels: boolean; isNote: boolean; noLayers?: boolean}): RowKey[] {
  if (opts.noLayers) {
    return [];
  }
  const rows: RowKey[] = opts.isNote ? ['oldGuides'] : [];
  rows.push('count', 'colour', 'width', 'horizon', 'lines');
  if (screen.showSpokes) {
    rows.push('spokes');
  }
  if (screen.showBend) {
    rows.push('bend');
  }
  if (screen.showTwoPoints) {
    rows.push('type');
  }
  if (screen.showVerticals) {
    rows.push('verticals');
  }
  if (screen.showGrid) {
    rows.push('grid');
  }
  if (!opts.hasPanels && opts.isNote) {
    rows.push('stopAt');
  }
  if (opts.isNote) {
    rows.push('layer');
  }
  return rows;
}

/**
 * The rows the fan screen shows: those `guidesRows` gives the guides screen for one point in the middle of the page
 * (`screen`, TASK-0152), without "Panel edges" (the fan covers the page) and with "Layer" only when `layerRow` is set (a
 * full page with no "Guides" layer, `fanPicksLayer`). "Old guides" is first in a note (TASK-0065). A PDF has no layers, so
 * nothing is removed there and the row is hidden; a note without layers shows no rows at all, as the guides screen does.
 */
export function fanRows(screen: GuidesScreenState, opts: {isNote: boolean; noLayers?: boolean; layerRow?: boolean}): RowKey[] {
  const rows = guidesRows(screen, {hasPanels: true, isNote: opts.isNote, noLayers: opts.noLayers}).filter(k => k !== 'layer');
  if (opts.layerRow && opts.isNote && !opts.noLayers) {
    rows.push('layer');
  }
  return rows;
}

/** The longest list of names the "Panel edges" row shows: its value column takes about this many characters (TASK-0140). */
export const EDGES_VALUE_MAX = 20;

/**
 * The value on the "Panel edges" row: the ticked names, or, when they are too long for the row, the first name and how many
 * more are ticked, such as "Background Layer + 1" (TASK-0140). The shared `sourcesSummary` cuts off later, for a wider row.
 */
export function edgesValueText(sources: PanelSources): string {
  const names = [...(sources.template ? [TEMPLATE_LABEL] : []), ...sources.layers.map(l => l.name)];
  if (names.length === 0) {
    return NO_SOURCES_LABEL;
  }
  const full = names.join(', ');
  return names.length === 1 || full.length <= EDGES_VALUE_MAX ? full : names[0] + ' + ' + (names.length - 1);
}

/** The "Old guides" choice: remove the plugin's old guides before drawing (as before TASK-0064), or keep them. */
export type OldGuidesChoice = 'replace' | 'keep';
export const OLD_GUIDES_CHOICES: {value: OldGuidesChoice; label: string}[] = [
  {value: 'replace', label: 'Replace'},
  {value: 'keep', label: 'Keep'},
];
/** The value the row starts with until the user chooses otherwise. */
export const OLD_GUIDES_DEFAULT: OldGuidesChoice = 'replace';

/**
 * What a draw in a note does with old guides before it draws (TASK-0064). 'make-layer': the layer is new, so it is made
 * and there is nothing to remove. 'keep': nothing is removed. 'remove': the plugin's own perspective guides are deleted
 * (`guideElementsToRemove`), those inside the panel, or all of the layer's for the fan's own "Guides" layer. A layer is
 * never emptied, so everything else on it stays (TASK-0141).
 */
export type OldGuidesAction = 'make-layer' | 'keep' | 'remove';
export function oldGuidesAction(layerExists: boolean, choice: OldGuidesChoice = OLD_GUIDES_DEFAULT): OldGuidesAction {
  if (!layerExists) {
    return 'make-layer';
  }
  if (choice === 'keep') {
    return 'keep';
  }
  return 'remove';
}

/**
 * The line after a draw that kept the old guides. `count` is the number of the plugin's guides in the panel when the page's
 * elements were already read (null when they were not; no extra read is made to count). `inPanel` is false for the fan
 * screen, which draws on the whole layer.
 */
export function keptSentence(count: number | null, inPanel: boolean): string {
  if (!inPanel) {
    return 'Kept the old guides on this layer.';
  }
  if (count === null) {
    return 'Kept the old guides in this panel.';
  }
  if (count === 0) {
    return 'No old guides in this panel.';
  }
  return count === 1 ? 'Kept 1 old guide in this panel.' : `Kept ${count} old guides in this panel.`;
}

/**
 * What the guides are drawn from: the points, the panels, a large circle if the selection held one, and the tilt of a
 * one-point horizon in radians when a lone cross leans (`readMarks`). Straight guides and fish-eye guides (Curved, one
 * point) turn with the tilt; the other curved guides ignore it.
 */
export type GuidesInput = {points: Point[]; panels: Rect[]; circle: {centre: Point; radius: number} | null; fromBox: boolean; tilt?: number};

/**
 * The marks as input for the guides. A lone large circle is an "error" result (it makes no vanishing point); with
 * Curved chosen it is enough for fish-eye, so it becomes one point at its centre. Null when nothing can be drawn.
 */
export function guidesInput(marks: MarksResult, lines: LinesChoice): GuidesInput | null {
  if (marks.kind === 'ok') {
    const boxPoints = (marks.boxes ?? []).reduce((n, b) => n + b.length, 0);
    const fromBox = boxPoints > 0 && boxPoints === marks.points.length;
    return {points: marks.points, panels: marks.panels, circle: marks.circle ?? null, fromBox, ...(marks.tilt !== undefined ? {tilt: marks.tilt} : {})};
  }
  if (lines === 'curved' && marks.circle) {
    return {points: [marks.circle.centre], panels: marks.panels ?? [], circle: marks.circle, fromBox: false};
  }
  return null;
}

/** The middle of the bounding box of the selected marks (the plugin's own guides do not count); null when there are none. */
export function markCentre(shapes: MarkShape[]): Point | null {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const s of shapes) {
    if (isPluginGuide(s)) {
      continue;
    }
    // Every stored shape carries ellipseCenterPoint, set to (0, 0) on a straight line (seen on the device, 2026-12-10),
    // so only a circle or ellipse contributes its centre.
    const isRound = /circle|ellipse/i.test(s.type);
    const pts = [...(s.points ?? []), ...(isRound && s.ellipseCenterPoint ? [s.ellipseCenterPoint] : [])];
    for (const p of pts) {
      xs.push(p.x);
      ys.push(p.y);
    }
  }
  if (xs.length === 0) {
    return null;
  }
  return {x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2};
}

/** A key for a straight line's two end points, whichever way round and to the nearest pixel, to tell the marks from other lines. */
/** How far, in page pixels, a page element's point may sit from the lassoed mark's point and still be that mark. */
export const MARK_MATCH_PX = 4;

/**
 * True when the page element with these points is one of the lassoed marks: same number of points, each within
 * `tol` pixels of the mark's, in the same or reverse order. On the device (1.0.1, 2026-12-11) an exact match by
 * `lineKey` missed Edwin's "+" marks, so their bars became panel edges and cut the horizon short.
 */
export function isMarkLine(points: Point[], marks: {points?: Point[] | null}[], tol: number = MARK_MATCH_PX): boolean {
  const near = (a: Point, b: Point) => Math.abs(a.x - b.x) <= tol && Math.abs(a.y - b.y) <= tol;
  return marks.some(m => {
    const mp = m.points;
    if (!mp || mp.length < 2 || mp.length !== points.length) {
      return false;
    }
    const same = mp.every((p, i) => near(p, points[i]));
    const reversed = mp.every((p, i) => near(p, points[points.length - 1 - i]));
    return same || reversed;
  });
}

/** The white pen's colour on the device (the shared `WHITE_PEN`); `PEN_COLOR.white` in supernote.ts is this value. */
export {WHITE_PEN};

/**
 * What one page element does to the panel walls (FEAT-0006, FEAT-0009): `'line'` for a straight line that adds a wall (dark) or
 * clears one (white), `'white-stroke'` for a white freehand stroke that clears walls, `'skip'` for everything else.
 * `ticked` is the ids of the layers ticked in "Panel edges". Two things only this plugin knows are skipped first: the
 * lassoed marks, and a line with no tag in the guide pen (a guide drawn before the `pg1` tag). The rest is the shared
 * `wallKind`: a layer that is not ticked, the guides layer, a dark freehand stroke (whose points are then never read, as
 * each read is a slow device call), a dark straight line thinner than 4 px (its `thickness` under 384 pen units, TASK-0119), and
 * any tagged line except a Comic Panels border (`cp` and digits), which is a wall.
 * A guide tag (`pg`, `cg`, `fg`, `tf`, `tone-fill`) is never a wall, at any pen width.
 */
export function pageStrokeKind(
  el: {layerNum?: number; userData?: unknown; thickness?: number; geometry?: {type?: string; points?: unknown; penWidth?: number; penColor?: number} | null; stroke?: {penColor?: number} | null} | null | undefined,
  ticked: ReadonlySet<number>,
  guidesLayerId: number | null,
  marks: {points?: Point[] | null}[],
): 'line' | 'white-stroke' | 'skip' {
  if (!el) {
    return 'skip';
  }
  const geo = el.geometry;
  const untagged = tagMarkOf(el.userData) === null && el.userData !== 'tone-fill';
  if (untagged && geo && isPluginGuide({type: geo.type ?? '', penWidth: geo.penWidth, penColor: geo.penColor} as MarkShape)) {
    return 'skip';
  }
  const kind = wallKind(el as Parameters<typeof wallKind>[0], ticked, guidesLayerId);
  if (kind === 'line' && geo && Array.isArray(geo.points) && isMarkLine(geo.points as Point[], marks)) {
    return 'skip';
  }
  return kind;
}

export function lineKey(points: Point[]): string {
  return points
    .map(p => Math.round(p.x) + ',' + Math.round(p.y))
    .sort()
    .join('|');
}

/** Cuts every curve to the region and the strokes, splitting it where it meets one; pieces under about 20 px are dropped. */
export function cutCurves(curves: Point[][], region: CellGrid, blocked: Uint8Array | null): Point[][] {
  return curves.flatMap(c => cutPolyline(c, region, blocked));
}

/** Cuts every guide line to the region and the strokes; lines that never enter the region are dropped. */
export function cutGuides(segments: Segment[], points: Point[], region: CellGrid, blocked: Uint8Array | null): Segment[] {
  const out: Segment[] = [];
  for (const s of segments) {
    const cut = cutSegment(s, region, blocked, points);
    if (cut) {
      out.push(cut);
    }
  }
  return out;
}

/** `cutGuides` for guide lines with their parts: each cut line keeps the part of the line it came from. */
export function cutGuideLines(lines: GuideLines, points: Point[], region: CellGrid, blocked: Uint8Array | null): GuideLines {
  const others: Segment[] = [];
  const parts: GuidePart[] = [];
  partsOfOthers(lines).forEach((part, i) => {
    const cut = cutSegment(lines.others[i], region, blocked, points);
    if (cut) {
      others.push(cut);
      parts.push(part);
    }
  });
  return {horizons: cutGuides(lines.horizons, points, region, blocked), others, parts};
}

/** `cutCurves` for curved lines with their parts: every piece keeps the part of the curve it came from. */
export function cutCurvedLines(lines: CurvedLines, region: CellGrid, blocked: Uint8Array | null): CurvedLines {
  const others: Point[][] = [];
  const parts: GuidePart[] = [];
  partsOfOthers(lines).forEach((part, i) => {
    for (const piece of cutPolyline(lines.others[i], region, blocked)) {
      others.push(piece);
      parts.push(part);
    }
  });
  return {horizons: cutCurves(lines.horizons, region, blocked), others, parts};
}

/**
 * The pieces of a closed line that `cut` keeps. A plain cut would break a piece in two where the line's points start, so the
 * line is cut going round twice: every piece then comes whole at least once, and the broken ends of the trace are left out.
 */
function cutLoop(loop: Point[], cut: (line: Point[]) => Point[][]): Point[][] {
  const trace = [...loop, ...loop.slice(1)];
  const start = {x: Math.round(loop[0].x), y: Math.round(loop[0].y)};
  const atStart = (p: Point) => Math.round(p.x) === start.x && Math.round(p.y) === start.y;
  const pieces = cut(trace);
  if (pieces.length === 1 && atStart(pieces[0][0]) && atStart(pieces[0][pieces[0].length - 1]) && polylineLength(pieces[0]) > 1.5 * polylineLength(loop)) {
    return cut(loop);
  }
  const whole = pieces.filter((p, i) => !(i === 0 && atStart(p[0])) && !(i === pieces.length - 1 && atStart(p[p.length - 1])));
  return [...new Map(whole.map(p => [JSON.stringify(p.map(q => [Math.round(q.x), Math.round(q.y)])), p])).values()];
}

/** One oval and its centre lines as they go on the page: cut to each of `rects`, or to a panel's cells, in whole pixels. */
export function cutOval(oval: Pick<Oval, 'points' | 'centreLines'>, rects: Rect[], region: CellGrid | null = null): Point[][] {
  const cuts = region ? [(line: Point[]) => cutPolyline(line, region, null)] : rects.map(rect => (line: Point[]) => clipCurve(line, rect));
  return cuts.flatMap(cut => [...cutLoop(oval.points, cut), ...oval.centreLines.flatMap(cut)]).map(l => l.map(q => ({x: Math.round(q.x), y: Math.round(q.y)})));
}

// ---- The panel and the guides, found when the guides screen opens (TASK-0116) ----------------------------------------

/** The panel the page read found (`prepareTemplateRegion` in src/supernote.ts): its cells and bounds, or null for the whole page. */
export type PanelFound = {target: {region: CellGrid; bounds: Rect} | null; notes: string[]; listed?: LayerElement[]};

/** The note when the template could not be read; the device's error follows it. */
export const TEMPLATE_FAILED_NOTE = 'Could not read the template, so the guides cover the page.';
/** The note when the template picture does not match the page. */
export const TEMPLATE_SIZE_NOTE = 'The template picture is not the size of the page, so the guides cover the page.';
/** How the note starts when the strokes of the ticked layers could not be read. */
export const STROKES_FAILED_NOTE = 'Could not read the strokes on the page';

/**
 * The notes of a page read that say something went wrong, so the screen shows them above Draw once the read ends. The
 * other notes (the panel sentence, "No panel around the marks …") show only in the "no guide line fits" sentence.
 */
export function readProblems(notes: string[]): string[] {
  return notes.filter(n => n.startsWith(TEMPLATE_FAILED_NOTE) || n === TEMPLATE_SIZE_NOTE || n.startsWith(STROKES_FAILED_NOTE));
}

/**
 * The panel when the page need not be read: nothing ticked under "Panel edges", a PDF, or no marks to start from. Null
 * when the template or the strokes must be read. `prepareTemplateRegion` answers with this before it reads anything, and
 * the screen uses it to cut the guides at once, with no progress row.
 */
export function panelWithoutRead(filePath: string, centre: Point | null, sources: PanelSources): PanelFound | null {
  if (!sources.template && sources.layers.length === 0) {
    // Nothing ticked: the template is not read, and the guides fill the page.
    return {target: null, notes: []};
  }
  if (!isNoteFile(filePath)) {
    return {target: null, notes: ['PDF: no template, so the guides cover the page.']};
  }
  if (!centre) {
    return {target: null, notes: ['No marks to start from, so the guides cover the page.']};
  }
  return null;
}

/** The choices that shape the guides: every row that changes which lines are drawn, and none that changes only how they look. */
export type GuidesChoices = {
  lines: LinesChoice;
  count: number;
  verticals: boolean;
  floorGrid: boolean;
  spokes: SpokesChoice;
  bend: BendChoice;
  twoPoints: TwoPointsChoice;
};

/**
 * The guides a draw puts on the page, cut to the panel, and whether Draw may run. `lines` holds straight segments for
 * Straight and curves for Curved. `removeIn` is where "Old guides: Replace" removes the earlier guides; `region` the
 * panel's cells; `listed` the page's elements the read listed. `refusal` is the sentence the screen shows when Draw stays off.
 */
export type GuidesPlan = {
  curved: boolean;
  lines: GuideLines | CurvedLines;
  removeIn: Rect[];
  region: CellGrid | null;
  listed?: LayerElement[];
  refusal: string | null;
};

/**
 * Makes the guides for the marks, the choices and the panel (TASK-0116). With lassoed frames (`input.panels`) the guides
 * fill each frame and `found` is ignored. Without, they fill the panel the page read found (`found.target`) and are cut
 * to it, or the page when it found none. Curved refuses marks `curvedGuides` cannot draw, with the screen's sentence. When
 * no line is left, `refusal` is the "no guide line fits" sentence for a frame or a panel. Pure: the screen calls it when the
 * read ends and again when a row that shapes the guides changes, and Draw draws what it gives.
 */
export function planGuides(input: GuidesInput, page: Size, choices: GuidesChoices, found: PanelFound | null): GuidesPlan {
  const frames = input.panels.length > 0;
  const target = frames ? null : (found?.target ?? null);
  const rects = frames ? targetRects(input.panels, page) : [target ? target.bounds : pageRect(page)];
  const region = target ? target.region : null;
  const removeIn = frames ? input.panels : rects;
  const base = {removeIn, region, ...(found?.listed && !frames ? {listed: found.listed} : {})};
  const curved = choices.lines === 'curved';
  let lines: GuideLines | CurvedLines;
  if (curved) {
    const options: CurvedOptions = {
      spokes: choices.spokes,
      bend: choices.bend,
      circle: input.circle,
      box: input.fromBox,
      twoPoints: choices.twoPoints,
      floorGrid: choices.floorGrid,
      tilt: input.tilt,
    };
    const curves: CurvedLines = {horizons: [], others: []};
    for (const rect of rects) {
      const one = curvedGuides(input.points, rect, choices.count, options);
      if (!one) {
        return {curved, lines: curves, ...base, refusal: input.points.length === 3 ? NOT_A_BOX_MESSAGE : CURVED_NEEDS_MESSAGE};
      }
      addCurvedLines(curves, region ? cutCurvedLines(one, region, null) : one);
    }
    lines = curves;
  } else {
    const straight: GuideLines = {horizons: [], others: []};
    for (const rect of rects) {
      const one = guideLines(input.points, rect, choices.count, {verticals: choices.verticals, tilt: input.tilt, floorGrid: choices.floorGrid});
      addGuideLines(straight, region ? cutGuideLines(one, input.points, region, null) : one);
    }
    lines = straight;
  }
  const empty = lines.horizons.length + lines.others.length === 0;
  return {curved, lines, ...base, refusal: empty ? noGuideFitsMessage(frames ? 'frame' : 'panel', found?.notes ?? []) : null};
}

/** How many blocks the draw's progress bar has; Edwin found 10 too few (2026-12-11). */
export const PROGRESS_BLOCKS = 20;

/** The steps of a draw, in order, and how long each usually takes on the device, in seconds (TASK-0044 timings). */
export type DrawStage = 'template' | 'strokes' | 'panel' | 'save' | 'remove' | 'make' | 'draw';
/** How long reading the template usually takes in the plugin's Android module (573 ms on the Nomad, 2026-12-18). */
export const TEMPLATE_SECONDS_NATIVE = 1;
/** How long reading the template takes when the module is missing and JavaScript decodes the picture (25 to 26 s on the Nomad). */
export const TEMPLATE_SECONDS_JS = 26;
/**
 * How long making one pen-stroke guide and its part of the sticker takes, in seconds. An estimate from supernote-common
 * REF-0015 until the tablet gives real times (FEAT-0020).
 */
export const MAKE_SECONDS_PER_GUIDE = 0.03;
/** The same for a straight line element, which a PDF and a recognition note still get (83 ms; supernote-event-probe TST-0007). */
export const STRAIGHT_LINE_MAKE_SECONDS_PER_GUIDE = 0.083;
/**
 * How long a draw waits after it opens another layer, before its next step on the page, in seconds (TASK-0114). The note app
 * loads the note again after the change, which took 0.5 to 0.7 s on the tablet, and drops a sticker sent before it is done.
 * A draw that makes a layer waits this long after that too, because the load then writes the old open layer back (TASK-0138).
 */
export const LAYER_LOAD_SECONDS = 1;
/**
 * How long putting the sticker on the page takes, in seconds: the wait after the guides' layer is opened (TASK-0114), then
 * the sticker with its move and its close (0.5 s; supernote-event-probe TST-0007). A layer the draw has just made is open
 * and has had its wait already, so there the wait is taken off (TASK-0138).
 */
export const PLACE_SECONDS = LAYER_LOAD_SECONDS + 0.5;
export const DRAW_STAGES: {stage: DrawStage; seconds: number}[] = [
  {stage: 'template', seconds: TEMPLATE_SECONDS_NATIVE},
  {stage: 'strokes', seconds: 6.5},
  {stage: 'panel', seconds: 1},
  {stage: 'save', seconds: 0.5},
  {stage: 'remove', seconds: 3},
  // TASK-0107: making the guides takes about 30 ms each (3 s for 96), and putting them on the page as one sticker about 0.5 s,
  // after the 1 s wait for the guides' layer to load (TASK-0114).
  {stage: 'make', seconds: 3},
  {stage: 'draw', seconds: PLACE_SECONDS},
];

/** The name of the step that finds the panel in the ink, and what the guides screen shows before the read names a step (TASK-0116). */
export const FINDING_PANEL_STEP = 'Finding the panel';

/** The steps of the page read the guides screen runs when it opens, before Draw is tapped (TASK-0116). */
export const READ_STAGES: DrawStage[] = ['template', 'strokes', 'panel'];

/**
 * How much of the whole draw is done, 0 to 1, for the one progress bar that runs over the whole draw (TASK-0046).
 * Each step takes a share of the bar by its usual length; the step running now uses its own estimate
 * (`stepSeconds`, which for removing and drawing depends on the number of guides). `fraction` is known progress
 * within the step (the template decode); without it the step fills with `elapsed` against `stepSeconds` and stops
 * at 90 % of its share until the next step starts. The template's share counts only when the template is read in this
 * draw (`withTemplate`); it is cached after the first draw. The result never reaches 1, as the screen closes when
 * the draw ends. Edwin, 2026-12-11: "can we have all the blocks visible when starting and increase throughout and have
 * the text then achored to the right?" The removing step counts only when old guides are removed (`withRemove`;
 * "Old guides: Keep" skips it, TASK-0064). `templateSeconds` is how long this draw's template step is planned to take: the
 * native figure unless the JavaScript decode ran, which takes 26. `part` (TASK-0116) limits the bar to the page read the guides
 * screen runs when it opens ('read': the template, the strokes and the panel) or to the draw after it ('draw': the rest), so
 * each bar starts empty; 'whole' counts every step.
 */
export function drawShare(
  stage: DrawStage,
  fraction: number | undefined,
  elapsed: number,
  stepSeconds: number,
  withTemplate: boolean,
  withRemove: boolean = true,
  templateSeconds: number = TEMPLATE_SECONDS_NATIVE,
  part: 'whole' | 'read' | 'draw' = 'whole',
): number {
  const inPart = (s: DrawStage) => part === 'whole' || (part === 'read') === READ_STAGES.includes(s);
  const counted = DRAW_STAGES.filter(
    s =>
      (inPart(s.stage) || s.stage === stage) &&
      (s.stage !== 'template' || withTemplate || stage === 'template') &&
      (s.stage !== 'remove' || withRemove || stage === 'remove'),
  );
  const index = counted.findIndex(s => s.stage === stage);
  const own = Math.max(0.1, stepSeconds);
  const planned = (s: {stage: DrawStage; seconds: number}) => (s.stage === 'template' ? templateSeconds : s.seconds);
  const total = counted.reduce((sum, s, i) => sum + (i === index ? own : planned(s)), 0);
  const before = counted.slice(0, Math.max(0, index)).reduce((sum, s) => sum + planned(s), 0);
  const inStep = fraction !== undefined ? Math.max(0, Math.min(1, fraction)) : Math.min(0.9, Math.max(0, elapsed) / own);
  return Math.min((PROGRESS_BLOCKS - 0.5) / PROGRESS_BLOCKS, (before + inStep * own) / total);
}

/** The progress bar for a share done (0 to 1): `PROGRESS_BLOCKS` blocks, ■ filled and □ empty. */
export function progressBar(share: number): string {
  const filled = Math.max(0, Math.min(PROGRESS_BLOCKS, Math.floor(share * PROGRESS_BLOCKS)));
  return '■'.repeat(filled) + '□'.repeat(PROGRESS_BLOCKS - filled);
}

// ---- Keeping the tablet awake during a draw ---------------------------------------------------------------------------

/*
 * The Supernote goes to sleep 20 s after the last touch, with the plugin's screen still showing, and nothing runs while
 * it sleeps (ISS-0003). The tablet's vibration service holds a wake lock (a request to keep the processor running) while
 * it plays a pattern, and the Supernote has no vibration motor, so a pattern that waits a long time and then "vibrates"
 * for 1 ms keeps the tablet awake with nothing felt or heard (TASK-0070). The pattern ends by itself, so a hold is never
 * left behind for long if the plugin's code dies. Each new request replaces the pattern playing, so a draw asks for one
 * long pattern and asks again only when it runs short.
 */

/** The shortest hold the plugin asks for. */
export const HOLD_MIN_MS = 60_000;
/** The longest hold the plugin asks for at once: the most the tablet stays awake after the plugin's code dies. */
export const HOLD_MAX_MS = 600_000;
/** The hold for a draw whose length the plugin cannot estimate when it asks. */
export const HOLD_UNKNOWN_MS = 300_000;
/** The draw asks again with a fresh pattern when less than this is left of the one playing. */
export const HOLD_REARM_MS = 30_000;
/** How often the draw checks whether the pattern runs short. */
export const HOLD_CHECK_MS = 5_000;

/** How long inserting one pen-stroke guide through the note's file takes, in seconds (FEAT-0020's estimate). This is the fallback draw. */
export const INSERT_SECONDS_PER_GUIDE = 0.045;
/** How long clearing the guides layer usually takes on the device, in seconds. */
export const CLEAR_LAYER_SECONDS = 2;

/**
 * How long a draw of the "Draw fan" button usually takes, in seconds: saving the note, clearing the old guides, making
 * `guides` lines and placing them as one sticker (TASK-0107), with the wait after the guides' layer is opened (TASK-0114).
 * No reload follows; holdMs doubles the estimate and adds 30 s. `straightLines` is true for a PDF and a recognition note.
 */
export function fanDrawSeconds(guides: number, straightLines: boolean = false): number {
  const save = DRAW_STAGES.find(s => s.stage === 'save')?.seconds ?? 0;
  return save + CLEAR_LAYER_SECONDS + Math.max(1, Math.max(0, guides) * (straightLines ? STRAIGHT_LINE_MAKE_SECONDS_PER_GUIDE : MAKE_SECONDS_PER_GUIDE)) + PLACE_SECONDS;
}

/**
 * How long to ask the tablet to stay awake for a draw expected to take `expectedSeconds`: twice that plus 30 s, at least
 * HOLD_MIN_MS and at most HOLD_MAX_MS, in whole milliseconds. Null, when the plugin cannot estimate the draw, gives
 * HOLD_UNKNOWN_MS.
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
 * The device log line with how long the template read took to leave out thin template lines (TASK-0118), for the native
 * reader and for the JavaScript one, for example "PGTIME template walls: native 1404x1872, 38 ms".
 */
export function templateWallsLine(reader: 'native' | 'JavaScript', width: number, height: number, ms: number): string {
  return `PGTIME template walls: ${reader} ${width}x${height}, ${Math.round(ms)} ms`;
}

/** The device log line when the vibration service took the request, for example "PGTIME awake: asked for 300 s". */
export function awakeAskedLine(ms: number): string {
  return `PGTIME awake: asked for ${Math.round(ms / 1000)} s`;
}

/** The device log line when asking threw. */
export function awakeFailedLine(message: string): string {
  return `PGTIME awake: asking failed: ${message}`;
}

/** The device log line when the draw gave the hold back. */
export const AWAKE_RELEASED_LINE = 'PGTIME awake: released';

/** The device log line when giving the hold back threw. */
export function awakeReleaseFailedLine(message: string): string {
  return `PGTIME awake: release failed: ${message}`;
}
