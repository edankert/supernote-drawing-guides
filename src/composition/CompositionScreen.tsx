/**
 * The composition guides screen, opened by the "Composition" toolbar button or the "Composition" lasso button, which
 * `App.tsx` passes on as `press`. The main page shows a picture of the page with each panel's guides drawn
 * over it, a row for the selected panels, the rows every panel shares (layer, old guides, line width and colour), a message
 * band under the title bar, and Draw at the right of that bar. A tap on a panel selects it, and a second tap takes it
 * away. Guides opens the guide page for the selected panels, and ‹ there gives each of them the settings. Clear takes
 * the selected panels' guides away, and Clear All, with nothing selected, every panel's: what this opening set up, and the guides already drawn there on the picked
 * layer. Those are painted white on the picture and leave the note at Draw. Draw puts every panel's guides in as one
 * draw, then closes the plugin.
 * @format
 */

import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {PixelRatio, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {BUTTON_COMPOSITION, type Press} from '../buttons';
import {pageRect, type Point, type Rect, type Size} from '../geometry';
import type {GuideLine} from './guides';
import {
  DEFAULT_COLOUR,
  DEFAULT_WIDTH,
  GUIDES_BUTTON_LABEL,
  DRAW_BUTTON_LABEL,
  DRAWING_MESSAGE,
  CLEARING_TITLE,
  GUIDES_LAYER_NAME,
  LINE_COLOURS,
  LINE_WIDTHS,
  LINE_WIDTH_CHOICES,
  MAIN_PAGE_ROWS,
  NOTHING_TICKED_MESSAGE,
  NO_PANELS_MESSAGE,
  OPEN_PAGE_MESSAGE,
  PAGE_POINT,
  isPagePoint,
  selectAt,
  NO_FREE_LAYER_MESSAGE,
  NO_LINES_MESSAGE,
  NO_PANEL_MESSAGE,
  NOT_A_NOTE_MESSAGE,
  REMOVING_GUIDES_LABEL,
  OLD_GUIDES_CHOICES,
  OLD_GUIDES_DEFAULT,
  PANEL_LAYERS_DESCRIPTION,
  PANEL_LAYERS_ROW,
  PANEL_LAYERS_TITLE,
  PANEL_SEARCH_MESSAGE,
  PICTURE_FAILED_MESSAGE,
  PICTURE_WAITING_MESSAGE,
  READING_LINES_MESSAGE,
  READING_TEMPLATE_MESSAGE,
  SCREEN_TITLE,
  STROKES_UNREADABLE_MESSAGE,
  SUBPAGE_TITLES,
  WHOLE_PAGE_MESSAGE,
  NOTHING_TO_REMOVE_LINE,
  clearOutcomeLine,
  drawFailedLine,
  drawOutcomeLine,
  defaultLayerChoice,
  drawShare,
  drawnGuides,
  drawnGuidePoints,
  drawnNotCleared,
  drawState,
  drawSentence,
  freeLayerId,
  freshLayerName,
  guidePanelOf,
  guidesToPaint,
  hasGuides,
  holdMs,
  isCleared,
  isNoteFile,
  lassoCentre,
  layerProblem,
  layersTopFirst,
  layersVerdict,
  leaveGuidePageForSelection,
  newPanelBook,
  noFreeLayerLine,
  ownGuides,
  bandWarning,
  isCompositionGuide,
  paintThickness,
  clipPaint,
  panelsGuideLines,
  previewLines,
  previewThickness,
  progressBar,
  resolveLayerChoice,
  clearAll,
  clearSelected,
  clearedPanels,
  selectionButtons,
  selectionHasCross,
  selectionInPanels,
  selectionText,
  settingsForSelection,
  setupsByPanel,
  stepShare,
  type DrawStage,
  type GuidePanel,
  type GuideTarget,
  type Layer,
  type LayerChoice,
  type LayerElement,
  type LineWidth,
  type MainPageRowKey,
  type OldGuidesChoice,
  type PanelBook,
  type PanelSettings,
  LOG_PREFIX,
  withoutOldGuides,
} from './plan';
import {
  BACKGROUND_LAYER_ID,
  findPanel,
  type PanelFind,
  panelChoices,
  panelIsKnown,
  sourcesAfterRemember,
  stackRanks,
  startingSources,
  toggleChoice,
  wallsAndCrosses,
  choiceKey,
  choiceLabel,
  sourcesSummary,
  type Cross,
  type PanelChoice,
  type PanelSources,
  type PickedPanel,
  type ReadElement,
} from '../panels';
import {BLACK, FRAME, LINE, MARGIN, OFF_OPACITY, SENTENCE_SIZE, TEXT_SIZE, WHITE} from '../Look';
import {PanelPicker, SettingRow, TitleBar, Tick, ListWindow, joinRects, type PickerRow} from '../PanelPicker';
import {DropDown, DropDownHost} from '../DropDown';
import {scanPanels} from './wholePage';
import {HelpPage} from '../HelpPage';
import {COMPOSITION_HELP, COMPOSITION_HELP_TITLE} from '../helpTopics';
import {GuideLinesView, PaintClipsView} from './Preview';
import {GuidePage} from './GuidePage';
import {cellOf, floodFill, nearestEmptyCell, regionRectangles, type CellGrid} from '../pixels';
import {
  closeScreen,
  drawGuideLines,
  makePagePicture,
  readCurrentPage,
  readLassoBox,
  readLayers,
  readPageElements,
  readTemplateMap,
  removeGuides,
  setProgressListener,
  timed,
  whileAwake,
  type PageInfo,
} from './supernote';
import {MAX_STROKES_BESIDE, strokesBeside} from '../elementPoints';
import {readStrokesBeside} from '../penStrokes';

/*
 * The choices below are kept for as long as the plugin runs: the screen is rebuilt on each button press, and a module
 * variable outlives it. The layer starts from the page every time (a layer is found by its name).
 */
let shadeMemory = DEFAULT_COLOUR;
let widthMemory: LineWidth = DEFAULT_WIDTH;
let oldGuidesMemory: OldGuidesChoice = OLD_GUIDES_DEFAULT;
/** The ticks of "Panel layers", by name, for the rest of the run. Null until the user ticks something. */
let sourcesMemory: PanelSources | null = null;
/** The settings of the panel set up last, which a new panel copies. Kept from one opening to the next. */
let lastMemory: PanelSettings | null = null;

/** The layers the "Panel layers" list does not show: the one the guides go on. */
const HIDDEN = {layerIds: [] as number[], names: [GUIDES_LAYER_NAME]};

const EMPTY_SOURCES: PanelSources = {template: false, layers: []};

/** What a point's panel is known by when the whole page is one panel: nothing ticked, or no panel found. */
const WHOLE_PAGE_KEY = 'page';

/**
 * What the walls built for the ticks now make of the page. 'whole': no panel, or nothing ticked, so the whole page is the
 * only panel. 'open': the empty area around the panels covers more than half of it, so it stands for the whole page. 'closed':
 * a tap between the panels selects nothing.
 */
type PageKind = 'whole' | 'open' | 'closed';

/** The walls built for the ticks now, with their crosses, and on an open page the cells of the area around the panels. */
type Built = {walls: CellGrid; crosses: Cross[]; kind: PageKind; openArea: CellGrid | null};

/** Everything the main page reads and writes, as a ref: the async reads check `run` before they change anything. */
type Session = {
  run: number;
  page: PageInfo | null;
  layers: Layer[] | null;
  lasso: Rect | null;
  elements: ReadElement[] | null;
  template: CellGrid | null;
  templateState: 'none' | 'reading' | 'done' | 'failed';
  sources: PanelSources;
  walls: Built | null;
  /** What the last build of this opening made of the page, or null before the first one. */
  kind: PageKind | null;
  /** True while the whole page can be picked and a build of this stretch knew it, with nothing left unread. */
  knownPickable: boolean;
  /** What the panels had when the page turned out to have none; put back when panels come again. */
  aside: Pick<PanelBook, 'setups' | 'cleared'>;
  /** True when the lines on the page could not be read. */
  strokesFailed: boolean;
  /** What went wrong while reading; it stays on the screen. */
  note: string;
  /** Taps that came before the walls were built, and the lasso's centre: answered once the walls are there. */
  pending: Point[];
  startedRun: number;
  /** The settings of every panel set up in this opening, and the panels selected now. */
  book: PanelBook;
  /** This plugin's guides drawn on the page, from the last read of the note: Clear takes these away. */
  guides: LayerElement[];
};

function newSession(run: number): Session {
  return {
    run,
    page: null,
    layers: null,
    lasso: null,
    elements: null,
    template: null,
    templateState: 'none',
    sources: EMPTY_SOURCES,
    walls: null,
    kind: null,
    knownPickable: false,
    aside: {setups: [], cleared: []},
    strokesFailed: false,
    note: '',
    pending: [],
    startedRun: -1,
    book: newPanelBook(lastMemory),
    guides: [],
  };
}

/** A session whose screen opened again or went away: nothing it still has running may change the screen or close the plugin. */
const RETIRED_RUN = -1;

/** True when anything is ticked under Panel layers. */
function anyTicked(sources: PanelSources): boolean {
  return sources.template || sources.layers.length > 0;
}

/** True when a point of an open page lies in the area around the panels. The build found it, so this needs no search. */
function inOpenArea(built: Built, p: Point): boolean {
  const start = built.openArea && !panelIsKnown(built.walls, p) ? cellOf(built.walls, p) : null;
  const empty = start && nearestEmptyCell(built.walls, start);
  return !!empty && built.openArea?.cells[empty.row * built.walls.cols + empty.col] === 1;
}

/** What lies at a point of the page: the whole page, a panel, or neither, with why. */
function spotAt(built: Built, p: Point): {kind: 'page'} | PanelFind {
  if (built.kind === 'whole' || inOpenArea(built, p)) {
    return {kind: 'page'};
  }
  const found = findPanel(built.walls, p);
  return built.kind === 'open' && found.kind === 'none' && found.reason === 'whole-page' ? {kind: 'page'} : found;
}

/**
 * What the panel at a point of the book is known by: its cells, the whole page, or null for no panel. A panel's point
 * never stands for the whole page on an open page, also when its panel is gone.
 */
function panelKeyAt(built: Built, p: Point): CellGrid | typeof WHOLE_PAGE_KEY | null {
  if (built.kind === 'whole' || (isPagePoint(p) && built.kind === 'open')) {
    return WHOLE_PAGE_KEY;
  }
  const found = findPanel(built.walls, p);
  return found.kind === 'panel' ? found.region : null;
}

/** The panel at a point of the book, with its cells and bounds, the whole page, or null for no panel. */
function panelAt(built: Built, page: Size, p: Point): PickedPanel | null {
  if (panelKeyAt(built, p) === WHOLE_PAGE_KEY) {
    return {point: p, region: null, bounds: pageRect(page), rects: [pageRect(page)]};
  }
  const found = findPanel(built.walls, p);
  return found.kind === 'panel' ? {point: p, region: found.region, bounds: found.bounds, rects: found.rects} : null;
}

/** Where a panel's guides lie, as the draw's Replace and Clear take them. */
function targetOf(panel: PickedPanel): GuideTarget {
  return {rect: panel.bounds, region: panel.region};
}

/** A panel that has guides on the main page: where it is, its settings, and its lines as the draw puts them down. */
type PanelGuides = {key: unknown; panel: PickedPanel; settings: PanelSettings; guidePanel: GuidePanel; lines: GuideLine[]};

/**
 * The guide page that is open: the selected panels, earliest selected first, whether at least one of them has a cross,
 * and the settings.
 */
type GuideEdit = {panels: PickedPanel[]; hasCross: boolean; settings: PanelSettings};

/** The guide lines of every panel over the picture of the page, in the colour and width of the draw. */
function PictureLines({scale, page, lines, penUnits, colour}: {scale: number; page: Size; lines: GuideLine[]; penUnits: number; colour: string}): React.JSX.Element {
  const segments = useMemo(() => previewLines(lines, pageRect(page), scale), [lines, page, scale]);
  return <GuideLinesView segments={segments} thickness={previewThickness(penUnits, scale)} colour={colour} testID="picture-line" />;
}

/** The drawn guides of one cleared panel to paint over, and the panel's own rectangles, which cut the paint off. */
type PanelPaint = {lines: GuideLine[]; penUnits: number; rects: Rect[]};

/** White paint over the drawn guides of the cleared panels, a little wider than each line, each panel's inside itself only. */
function PaintOver({scale, page, paints}: {scale: number; page: Size; paints: PanelPaint[]}): React.JSX.Element {
  const clipped = useMemo(
    () =>
      paints.map(p => {
        const thickness = paintThickness(p.penUnits, scale);
        const rects = p.rects.map(r => ({left: r.left * scale, top: r.top * scale, right: r.right * scale, bottom: r.bottom * scale}));
        return {thickness, clips: clipPaint(previewLines(p.lines, pageRect(page), scale), thickness, joinRects(rects, 1 / PixelRatio.get()))};
      }),
    [paints, page, scale],
  );
  return (
    <>
      {clipped.map((c, i) => (
        <PaintClipsView key={i} clips={c.clips} thickness={c.thickness} testID="paint-line" />
      ))}
    </>
  );
}

function CompositionScreen({press}: {press: Press}): React.JSX.Element {
  const [subPage, setSubPage] = useState<'main' | 'layer' | 'help'>('main');
  const session = useRef<Session>(newSession(0));
  /** Where the main page was scrolled, so the guide, "Layer" and help pages go back there; and the number of the opening. */
  const mainPlace = useRef(0);
  const [opening, setOpening] = useState(0);
  const pictureTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [page, setPage] = useState<PageInfo | null>(null);
  const [layers, setLayers] = useState<Layer[] | null>(null);
  const [lasso, setLasso] = useState<Rect | null>(null);
  const [pictureUri, setPictureUri] = useState<string | null>(null);
  const [sources, setSources] = useState<PanelSources>(EMPTY_SOURCES);
  const [walls, setWalls] = useState<Built | null>(null);
  const [book, setBook] = useState<PanelBook>(session.current.book);
  const [editing, setEditing] = useState<GuideEdit | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [layerPick, setLayerPick] = useState<number | 'new'>('new');
  const [newName, setNewName] = useState(GUIDES_LAYER_NAME);
  /** This plugin's guides drawn on the page, as last read (the session keeps the same list for the async steps). */
  const [noteGuides, setNoteGuides] = useState<LayerElement[]>([]);
  /** True while Draw, with only cleared panels, takes their guides off the note; the bar then shows that step alone. */
  const [clearing, setClearing] = useState(false);

  const [shade, setShadeState] = useState(shadeMemory);
  const setShade = (v: (typeof LINE_COLOURS)[number]) => {
    shadeMemory = v;
    setShadeState(v);
  };
  const [width, setWidthState] = useState<LineWidth>(widthMemory);
  const setWidth = (v: LineWidth) => {
    widthMemory = v;
    setWidthState(v);
  };
  const [oldGuides, setOldGuidesState] = useState<OldGuidesChoice>(oldGuidesMemory);
  const setOldGuides = (v: OldGuidesChoice) => {
    oldGuidesMemory = v;
    setOldGuidesState(v);
  };

  /** The draw step or template step running now, from the device code; it sets how full the one bar of the screen is. */
  const [step, setStep] = useState<{stage: DrawStage; label: string; fraction?: number; expected?: number; since: number} | null>(null);
  const drawRun = useRef({withTemplate: false, peak: 0, full: false});
  const [, setTick] = useState(0);
  useEffect(() => {
    setProgressListener((stage, label, fraction, expected) =>
      setStep(prev => ({stage, label, fraction, expected, since: prev && prev.label === label ? prev.since : Date.now()})),
    );
    return () => setProgressListener(null);
  }, []);
  /** True while the guides are drawn. The ref answers a tap at once; the state redraws the screen. */
  const [busy, setBusy] = useState(false);
  const drawing = useRef(false);
  /** True from a tap on Draw until the next page read, so a read still going on in the background ends there (TASK-0156). */
  const drawTapped = useRef(false);
  /** True while the panel under a tap is looked for; the main page then says so. */
  const [searching, setSearching] = useState(false);
  /**
   * The panel search now: `running` while one waits for the screen or runs, and `last`, the touch times (ms, the clock of the
   * touch events) from the tap that started the last search to the search's end.
   */
  const search = useRef<{running: boolean; last: {from: number; to: number} | null}>({running: false, last: null});
  useEffect(() => {
    drawRun.current = {withTemplate: false, peak: 0, full: false};
    if (!busy) {
      setStep(null);
      return;
    }
    // Redraw each second, so the bar of a slow device call keeps filling and never looks stuck.
    const id = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(id);
  }, [busy]);

  /** The panel lines, drawn only when there is no picture; at most 1500, because each one is a view on the screen. */
  const outlines = useMemo(() => (walls && !pictureUri ? regionRectangles(walls.walls).slice(0, 1500) : []), [walls, pictureUri]);
  const choices = useMemo(() => panelChoices(layers ?? [], HIDDEN), [layers]);
  const pickerRows: PickerRow[] = choices.map(c => ({key: choiceKey(c), label: choiceLabel(c), ticked: isTickedIn(sources, c)}));

  /**
   * The panels that have guides, each with its own lines, and how many set-up panels lie in no panel now. The lines over
   * the picture and the draw both come from here, so the picture shows what Draw puts down.
   */
  const setups = book.setups;
  const guided = useMemo((): {panels: PanelGuides[]; outside: number} => {
    if (!walls || !page) {
      return {panels: [], outside: 0};
    }
    const t0 = Date.now();
    const grouped = setupsByPanel(setups, p => panelKeyAt(walls, p));
    const panels = grouped.panels
      .filter(g => hasGuides(g.setup.settings))
      .flatMap(g => {
        const panel = panelAt(walls, page.size, g.setup.point);
        if (!panel) {
          return [];
        }
        const guidePanel = guidePanelOf(panel, g.setup.settings, walls.crosses, lasso);
        return [{key: g.key, panel, settings: g.setup.settings, guidePanel, lines: panelsGuideLines([guidePanel])}];
      });
    if (panels.length > 0) {
      console.log(LOG_PREFIX + ' main page lines: ' + panels.length + ' panels, ' + panels.flatMap(p => p.lines).length + ' lines, ' + (Date.now() - t0) + ' ms');
    }
    return {panels, outside: grouped.outside.filter(o => !isPagePoint(o.point) && hasGuides(o.settings)).length};
    // A tap that selects a panel changes the book but not its setups, so the lines are not worked out again.
  }, [walls, setups, page, lasso]);
  const allLines = useMemo(() => guided.panels.flatMap(p => p.lines), [guided]);

  /** The layer the guides go on, as chosen in the layer row. */
  const layerChoice: LayerChoice = useMemo(() => (layerPick === 'new' ? {kind: 'new', name: newName} : {kind: 'existing', layerId: layerPick}), [layerPick, newName]);
  /** The picked layer when it is on the page already, so it may hold drawn guides; null for a layer not made yet. */
  const drawnLayerId = useMemo(() => {
    const target = layers ? resolveLayerChoice(layers, layerChoice) : null;
    return target && target.exists ? target.layerId : null;
  }, [layers, layerChoice]);

  /**
   * The selected panels' rectangles, shaded on the picture, and the state of the two buttons of the selection row. Clear
   * also counts the guides drawn on the picked layer, from the last read of the note, so no tap calls the device. A panel
   * already cleared does not count.
   */
  const selection = useMemo(() => {
    const panelOf = walls ? (q: Point) => panelKeyAt(walls, q) : () => null;
    const at = (q: Point) => (walls && page ? panelAt(walls, page.size, q) : null);
    const picked = book.selected.map(at).filter((p): p is PickedPanel => p !== null);
    const drawn = drawnNotCleared(noteGuides, drawnLayerId, book, panelOf, q => {
      const p = at(q);
      return p ? targetOf(p) : null;
    });
    return {shades: picked.flatMap(p => p.rects), buttons: selectionButtons(book, panelOf, drawn)};
  }, [walls, page, book, noteGuides, drawnLayerId]);

  /**
   * The cleared panels as they lie now, whose drawn guides Draw takes away, and the white paint that hides those guides on
   * the picture until then (TASK-0029). It reads only the cleared marks of the book, so a tap that selects a panel does not
   * work the paint out again.
   */
  const marked = book.cleared;
  const cleared = useMemo(() => {
    if (!walls || !page) {
      return {keys: [] as unknown[], targets: [] as GuideTarget[], paints: [] as PanelPaint[]};
    }
    const panelOf = (q: Point) => panelKeyAt(walls, q);
    const points = clearedPanels({cleared: marked}, panelOf);
    const panels = points.flatMap(q => {
      const p = panelAt(walls, page.size, q);
      return p ? [p] : [];
    });
    const paints = panels
      .map(p => ({...guidesToPaint(noteGuides, drawnLayerId, [targetOf(p)], width.units), rects: p.rects}))
      .filter(p => p.lines.length > 0);
    return {keys: points.map(panelOf), targets: panels.map(targetOf), paints};
  }, [walls, page, marked, noteGuides, drawnLayerId, width]);

  // ---- The main page: open, read, build the walls, tap, tick -------------------------------------------------------------

  /** Shows a line under the picture, after anything that went wrong while reading. */
  const tell = (text: string) => setMessage([session.current.note, text].filter(t => t !== '').join(' '));

  /** Builds the walls from what is read now, and answers the taps that waited for them. */
  const applyBuild = () => {
    const s = session.current;
    if (!s.page || !s.elements) {
      return;
    }
    const ranks = stackRanks(s.layers ?? []);
    const guidesLayerId = (s.layers ?? []).find(l => l.name === GUIDES_LAYER_NAME)?.layerId ?? null;
    const ticked = new Set(s.sources.layers.map(l => l.layerId));
    const allIds = new Set((s.layers ?? []).filter(l => l.layerId !== BACKGROUND_LAYER_ID).map(l => l.layerId));
    const found = wallsAndCrosses(s.sources.template ? s.template : null, s.page.size, withoutOldGuides(s.elements), ticked, guidesLayerId, ranks, allIds);
    let kind: PageKind = 'whole';
    let openArea: CellGrid | null = null;
    if (anyTicked(s.sources)) {
      const t0 = Date.now();
      const scan = scanPanels(found.walls);
      kind = scan.panels === 0 ? 'whole' : scan.openShare > 0.5 ? 'open' : 'closed';
      openArea = kind === 'open' && scan.open ? floodFill(found.walls, scan.open) : null;
      console.log(LOG_PREFIX + ' panel search: ' + scan.panels + ' panels, open area ' + Math.round(scan.openShare * 100) + ' % of the page, ' + (Date.now() - t0) + ' ms');
    }
    const built: Built = {...found, kind, openArea};
    const before = s.kind;
    s.walls = built;
    s.kind = kind;
    setWalls(built);
    const pend = s.pending;
    s.pending = [];
    // What was set for panels and for a page with no panels stay apart. Such a page starts with no guides set up and no
    // Clear marks: a Clear of one panel must not remove every guide on the page. When panels come again, each gets back
    // what it had. A selected whole page stays selected where the whole page can still be picked.
    const pageWas = s.book.selected.some(isPagePoint);
    const pageStays = pageWas && (kind === 'whole' || openArea !== null);
    let from = s.book;
    if (before !== null && before !== 'whole' && kind === 'whole') {
      s.aside = {setups: s.book.setups, cleared: s.book.cleared};
      from = {...s.book, setups: [], cleared: [], selected: pageStays ? [PAGE_POINT] : []};
    } else if (before === 'whole' && kind !== 'whole') {
      from = {...s.book, ...s.aside, selected: pageStays ? [PAGE_POINT] : []};
    }
    // With lines or a ticked template unread, the page may well have panels: then nothing is selected by itself. With
    // nothing ticked the whole page is the panel whatever was read.
    const unread = anyTicked(s.sources) && (s.strokesFailed || (s.sources.template && s.templateState === 'failed'));
    const pickable = kind === 'whole' || openArea !== null;
    const turnedOut = pickable && !unread && !s.knownPickable;
    s.knownPickable = pickable && (s.knownPickable || !unread);
    // With new Panel layers a selected point may lie in no panel, or two may lie in one panel.
    const panelOf = (q: Point) => panelKeyAt(built, q);
    let kept = selectionInPanels(from, panelOf);
    // Taps and a lasso box that waited for the page only select: a second one must not take the selection away again.
    let missed = '';
    for (const p of pend) {
      const spot = spotAt(built, p);
      if (spot.kind === 'none') {
        missed = spot.reason === 'whole-page' ? WHOLE_PAGE_MESSAGE : NO_PANEL_MESSAGE;
      } else {
        kept = selectAt(kept, spot.kind === 'page' ? PAGE_POINT : p, panelOf, true);
      }
    }
    // The whole page is selected by itself when the page turns out to let it, unless a waiting tap picked a panel.
    if (turnedOut && kept.selected.length === 0) {
      kept = {...kept, selected: [PAGE_POINT]};
    }
    if (kept !== s.book) {
      s.book = kept;
      setBook(kept);
    }
    const selected = pickable && !unread && kept.selected.some(q => panelOf(q) === WHOLE_PAGE_KEY);
    const sentence = kind === 'open' ? OPEN_PAGE_MESSAGE : anyTicked(s.sources) ? NO_PANELS_MESSAGE : NOTHING_TICKED_MESSAGE;
    tell(missed !== '' ? missed : selected ? sentence : '');
  };

  /**
   * A tap on the picture. A tap made while a panel search runs opens nothing. The search blocks the JavaScript thread, so
   * such a tap waits in a queue and arrives only after the search has ended: it is known by its touch time, which falls
   * inside the last search. A tap that arrives while the search waits for the screen is ignored too, and so is a tap during
   * a draw. A panel found before is answered at once; otherwise "Looking for the panel…" is shown and drawn before the
   * search starts.
   */
  const screenTap = (p: Point, time?: number) => {
    const sr = search.current;
    const last = sr.last;
    if (drawing.current || sr.running || (time !== undefined && last !== null && time >= last.from && time <= last.to)) {
      console.log(LOG_PREFIX + ' tap at ' + Math.round(p.x) + ',' + Math.round(p.y) + ': ignored, made during a panel search or a draw');
      return;
    }
    const s = session.current;
    if (!s.walls || s.walls.kind === 'whole' || panelIsKnown(s.walls.walls, p) || inOpenArea(s.walls, p)) {
      tapAt(p);
      return;
    }
    const run = session.current.run;
    sr.running = true;
    const t0 = Date.now();
    setSearching(true);
    // One frame for the sentence to be drawn, then the search.
    requestAnimationFrame(() =>
      setTimeout(() => {
        try {
          // A search for a main page that has opened again since is dropped.
          if (run === session.current.run) {
            tapAt(p);
          }
        } finally {
          sr.running = false;
          sr.last = time === undefined ? null : {from: time, to: time + (Date.now() - t0)};
          setSearching(false);
        }
      }, 0),
    );
  };

  /**
   * One tap, or the lasso's centre: selects the panel under it, or takes it out of the selection when it is selected (see
   * `selectAt`). No page opens. When the whole page is the one panel, every tap is in it. A tap in no panel says
   * why and changes no selection; on an open page a tap around the panels takes the whole page.
   */
  const tapAt = (p: Point) => {
    const s = session.current;
    if (!s.walls || !s.page) {
      s.pending.push(p);
      return;
    }
    const w = s.walls;
    const t0 = Date.now();
    const found = spotAt(w, p);
    console.log(LOG_PREFIX + ' tap at ' + Math.round(p.x) + ',' + Math.round(p.y) + ': ' + found.kind + ', ' + (Date.now() - t0) + ' ms');
    if (found.kind === 'none') {
      tell(found.reason === 'whole-page' ? WHOLE_PAGE_MESSAGE : NO_PANEL_MESSAGE);
      return;
    }
    const next = selectAt(s.book, found.kind === 'page' ? PAGE_POINT : p, q => panelKeyAt(w, q));
    s.book = next;
    setBook(next);
    tell('');
  };

  /**
   * Guides: opens the guide page for the selected panels, with the settings of `settingsForSelection`. On the cross is
   * offered when at least one of them has a cross the spiral can use.
   */
  const openGuides = () => {
    const s = session.current;
    const pg = s.page;
    const w = s.walls;
    if (!w || !pg || drawing.current || s.book.selected.length === 0) {
      return;
    }
    const panels = s.book.selected.map(p => panelAt(w, pg.size, p)).filter((p): p is PickedPanel => p !== null);
    if (panels.length === 0) {
      return;
    }
    const hasCross = selectionHasCross(panels, w.crosses, s.lasso);
    const settings = settingsForSelection(s.book, q => panelKeyAt(w, q), hasCross);
    tell('');
    setEditing({panels, hasCross, settings});
  };

  /**
   * Clear, or Clear all with nothing selected: the selected panels, or every panel, are set back to nothing ticked. Each
   * of those panels that holds this plugin's guides on the picked layer is marked as cleared: the picture paints its drawn
   * guides white, and they leave the note at Draw. No device call is made and the note is not read again (TASK-0029).
   */
  const clearGuides = () => {
    const s = session.current;
    const w = s.walls;
    const pg = s.page;
    if (drawing.current) {
      return;
    }
    const panelOf = w ? (q: Point) => panelKeyAt(w, q) : () => null;
    let next: PanelBook;
    if (s.book.selected.length === 0) {
      // Where the whole page can be picked, the guides on the layer are all its own: clearing it takes a box's too.
      const drawnAt = !w ? [] : w.kind === 'closed' ? drawnGuidePoints(s.guides, drawnLayerId, panelOf) : drawnGuides(s.guides, drawnLayerId, []).onLayer ? [PAGE_POINT] : [];
      next = clearAll(s.book, panelOf, drawnAt);
    } else {
      const holdsDrawn = (q: Point) => {
        const panel = w && pg ? panelAt(w, pg.size, q) : null;
        return panel !== null && drawnGuides(s.guides, drawnLayerId, [targetOf(panel)]).inSelected;
      };
      next = clearSelected(s.book, panelOf, holdsDrawn);
    }
    // What the band said of the selection no longer holds: it says what Draw will do now.
    tell('');
    s.book = next;
    setBook(next);
  };

  /** ‹ on the guide page: each selected panel gets its own copy of the settings, and the selection is cleared. Nothing is drawn. */
  const leaveGuides = () => {
    const s = session.current;
    const e = editing;
    if (e && s.walls) {
      const w = s.walls;
      const next = leaveGuidePageForSelection(s.book, e.settings, q => panelKeyAt(w, q));
      s.book = next;
      lastMemory = next.last;
      setBook(next);
    }
    setEditing(null);
  };

  /** Reads the template when "Background Layer" is ticked, then builds the walls. Stale answers are dropped by the run counter. */
  const readTemplateFor = async (run: number) => {
    const s = session.current;
    if (!s.page) {
      return;
    }
    s.templateState = 'reading';
    setLoading(true);
    setMessage(READING_TEMPLATE_MESSAGE);
    const r = await readTemplateMap(s.page);
    if (run !== s.run) {
      return;
    }
    if (r.map) {
      s.template = r.map;
      s.templateState = 'done';
    } else {
      s.templateState = 'failed';
      s.note = r.note ?? '';
    }
    setStep(null);
    setLoading(false);
    applyBuild();
  };

  /** Reads the page's lines, then the template if ticked, and builds the walls. Runs once per opening. */
  const startReads = async (run: number) => {
    if (pictureTimer.current) {
      clearTimeout(pictureTimer.current);
    }
    const s = session.current;
    if (run !== s.run || s.startedRun === run || !s.page) {
      return;
    }
    s.startedRun = run;
    setLoading(true);
    setMessage(READING_LINES_MESSAGE);
    try {
      const els = await readPageElements(s.page);
      if (run !== s.run) {
        return;
      }
      drawTapped.current = false;
      s.elements = els;
      s.guides = ownGuides(els.map(r => r.el));
      setNoteGuides(s.guides);
    } catch (e) {
      if (run !== s.run) {
        return;
      }
      console.log(LOG_PREFIX + ' panel: strokes failed: ' + (e instanceof Error ? e.message : String(e)));
      s.elements = [];
      s.strokesFailed = true;
      s.note = STROKES_UNREADABLE_MESSAGE;
    }
    if (s.sources.template) {
      await readTemplateFor(run);
      return;
    }
    setLoading(false);
    applyBuild();
  };

  /**
   * Opens the main page: reads the page, its layers and the lasso, then shows the picture; the reads of the lines and the
   * template start when the picture shows. From the lasso button, the panel under the middle of the lasso box is
   * selected once the walls are built; no page opens.
   */
  const openMain = (fromLasso: boolean) => {
    const run = session.current.run + 1;
    session.current.run = RETIRED_RUN;
    session.current = newSession(run);
    // A new opening starts at its top, with a new list.
    mainPlace.current = 0;
    setOpening(n => n + 1);
    setSubPage('main');
    setEditing(null);
    setBook(session.current.book);
    setNoteGuides([]);
    setPage(null);
    setLayers(null);
    setLasso(null);
    setPictureUri(null);
    setSources(EMPTY_SOURCES);
    setWalls(null);
    setMessage('');
    setLoading(true);
    (async () => {
      const p = await readCurrentPage();
      const box = await readLassoBox().catch(() => null);
      const found = await readLayers(p);
      if (run !== session.current.run) {
        return;
      }
      const s = session.current;
      s.page = p;
      s.layers = found;
      s.lasso = box;
      const chs = panelChoices(found ?? [], HIDDEN);
      s.sources = sourcesAfterRemember(chs, sourcesMemory, startingSources(chs));
      setPage(p);
      setLayers(found);
      setLasso(box);
      const first = defaultLayerChoice(found ?? []);
      setLayerPick(first.kind === 'existing' ? first.layerId : 'new');
      setNewName(first.kind === 'new' ? first.name : freshLayerName(found ?? []));
      setSources(s.sources);
      if (!isNoteFile(p.filePath)) {
        setMessage(NOT_A_NOTE_MESSAGE);
        setLoading(false);
        return;
      }
      if (fromLasso && box) {
        const centre = lassoCentre(box);
        if (centre) {
          s.pending.push(centre);
        }
      }
      setMessage(PICTURE_WAITING_MESSAGE);
      const uri = await makePagePicture(p);
      if (run !== session.current.run) {
        return;
      }
      if (uri) {
        setPictureUri(uri);
        // The reads wait for the picture to show. When the device never says that it did, they start after 5 s.
        pictureTimer.current = setTimeout(() => startReads(run), 5000);
      } else {
        s.note = PICTURE_FAILED_MESSAGE;
        startReads(run);
      }
    })().catch((e: Error) => {
      if (run !== session.current.run) {
        return;
      }
      setMessage(e.message);
      setLoading(false);
    });
  };

  // Runs when the screen first shows and on every press after that, also of the same button.
  useLayoutEffect(() => {
    openMain(press.id === BUTTON_COMPOSITION);
    // openMain reads only the session ref and the state setters, which do not change between renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [press.n]);

  // The screen is gone: reads and a draw still running for it stop at their next check.
  useEffect(
    () => () => {
      session.current.run = RETIRED_RUN;
      if (pictureTimer.current) {
        clearTimeout(pictureTimer.current);
      }
    },
    [],
  );

  /** Ticking a row changes the walls from the data already read; only the first template read calls the device. */
  const toggleRow = (key: string) => {
    const s = session.current;
    if (!s.page || drawing.current) {
      return;
    }
    const choice = panelChoices(s.layers ?? [], HIDDEN).find(c => choiceKey(c) === key);
    if (!choice) {
      return;
    }
    const next = toggleChoice(s.sources, choice, panelChoices(s.layers ?? [], HIDDEN));
    s.sources = next;
    sourcesMemory = next;
    setSources(next);
    if (next.template && s.templateState === 'none' && s.elements) {
      s.walls = null;
      setWalls(null);
      readTemplateFor(s.run);
      return;
    }
    if (s.templateState !== 'reading') {
      applyBuild();
    }
  };

  // ---- The warning before a draw ------------------------------------------------------------------------------------------

  /** The page's elements as read when this opening began; a draw lists them again, and closes the screen. */
  const pageElements = (): LayerElement[] | null => session.current.elements?.map(r => r.el as LayerElement) ?? null;
  const guidedTargets = (): GuideTarget[] => guided.panels.map(p => ({rect: p.panel.bounds, region: p.panel.region}));

  /**
   * The strokes beside the old guides have no points from the page read, so they are read after it, with nothing waiting
   * (TASK-0156): none when there are too many, and no further from the tap on Draw on.
   */
  const [, setStrokesRead] = useState(0);
  useEffect(() => {
    const listed = pageElements();
    if (!walls || !listed || drawnLayerId === null) {
      return;
    }
    const strokes = strokesBeside(listed, drawnLayerId, isCompositionGuide);
    let left = false;
    if (strokes.length <= MAX_STROKES_BESIDE) {
      readStrokesBeside(strokes, () => left || drawTapped.current, LOG_PREFIX).then(read => read > 0 && setStrokesRead(n => n + 1));
    }
    return () => {
      left = true;
    };
  }, [walls, drawnLayerId]);

  // ---- The draw -----------------------------------------------------------------------------------------------------------

  const isNote = page ? isNoteFile(page.filePath) : true;
  const layerTarget = layers ? resolveLayerChoice(layers, layerChoice) : null;
  const layerVerdict = layersVerdict(layers, isNote);
  const noLayers = page !== null && !layerVerdict.canDraw && layerVerdict.message !== null;
  const guidesState = drawState(
    guided.panels.map(p => p.settings),
    cleared.targets.length,
  );

  /** Fills the bar, waits a moment so it can be seen, and closes the plugin, unless the draw's screen is retired. */
  const closeAfterDraw = async (s: Session) => {
    if (s.run === RETIRED_RUN) {
      return;
    }
    drawRun.current.full = true;
    setTick(t => t + 1);
    await new Promise<void>(resolve => setTimeout(resolve, 700));
    if (s.run === RETIRED_RUN) {
      return;
    }
    closeScreen();
  };

  /**
   * Draw with only cleared panels: their drawn guides on the picked layer leave the note (`removeGuides`). The log gets
   * the outcome; the page closes in `drawAll`.
   */
  const removeCleared = async (pg: PageInfo, targets: GuideTarget[]) => {
    const layerId = drawnLayerId;
    if (layerId === null) {
      console.log(NOTHING_TO_REMOVE_LINE);
      return;
    }
    const report = await removeGuides(pg, {layerId, targets});
    console.log(clearOutcomeLine(report));
  };

  /**
   * Draw: every panel's guides, each with its own settings, in one draw, and the drawn guides of the cleared panels go in
   * the same run. With only cleared panels the guides are only removed. The plugin closes when the run ends, whatever it
   * reports and also when it throws (TASK-0030); the outcome goes to the device log, not the screen.
   */
  const drawAll = async () => {
    const s = session.current;
    const pg = s.page;
    const clearedTargets = cleared.targets;
    if (!pg || (guided.panels.length === 0 && clearedTargets.length === 0) || drawing.current) {
      return;
    }
    const removeOnly = allLines.length === 0 && clearedTargets.length > 0;
    drawing.current = true;
    drawTapped.current = true;
    setStep(null);
    setClearing(removeOnly);
    setBusy(true);
    setMessage(removeOnly ? REMOVING_GUIDES_LABEL : DRAWING_MESSAGE);
    try {
      await whileAwake(holdMs(null), async () => {
        if (removeOnly) {
          await removeCleared(pg, clearedTargets);
          await closeAfterDraw(s);
          return;
        }
        // The lines over the picture: the same function gave them for these settings.
        const lines = await timed('panel: guide lines', async () => allLines);
        const drawn = await drawGuideLines(lines, pg, {
          layer: layerChoice,
          targets: guidedTargets(),
          oldGuides,
          style: {penColor: shade.penColor, penWidth: width.units},
          cleared: clearedTargets,
        });
        console.log(drawOutcomeLine(drawn));
        await closeAfterDraw(s);
      });
    } catch (e) {
      console.log(drawFailedLine(e instanceof Error ? e.message : String(e)));
      await closeAfterDraw(s);
    } finally {
      drawing.current = false;
      setBusy(false);
      setClearing(false);
    }
  };

  /** Guides are set but none of their lines fits its panel, and no cleared panel waits: Draw would have nothing to do. */
  const noLines = guidesState.canDraw && allLines.length === 0 && cleared.targets.length === 0;
  const canDraw = !!page && !busy && !loading && !!walls && guidesState.canDraw && !noLines && !!layers && layerVerdict.canDraw && layerTarget !== null;

  /** How full the draw's one bar is: never less than it has been during this draw. */
  const drawBar = () => {
    if (drawRun.current.full) {
      return progressBar(1);
    }
    if (step?.stage === 'template') {
      drawRun.current.withTemplate = true;
    }
    const share = step ? drawShare(step.stage, step.fraction, (Date.now() - step.since) / 1000, step.expected ?? 1, drawRun.current.withTemplate, oldGuides !== 'keep' || cleared.targets.length > 0) : 0;
    drawRun.current.peak = Math.max(drawRun.current.peak, share);
    return progressBar(drawRun.current.peak);
  };

  // ---- The pages ----------------------------------------------------------------------------------------------------------

  /** On the guide page of one cleared panel, its drawn guides are painted over in white, as on the main page. */
  const editPaint = useMemo(() => {
    const w = walls;
    if (!editing || editing.panels.length !== 1 || !w) {
      return null;
    }
    const p = editing.panels[0];
    if (!isCleared(book, p.point, q => panelKeyAt(w, q))) {
      return null;
    }
    return guidesToPaint(noteGuides, drawnLayerId, [targetOf(p)], width.units);
  }, [editing, walls, book, noteGuides, drawnLayerId, width]);

  if (editing && page) {
    const e = editing;
    return (
      <View style={styles.container}>
        <GuidePage
          page={page.size}
          pictureUri={pictureUri}
          outlines={outlines}
          panel={e.panels[0]}
          count={e.panels.length}
          hasCross={e.hasCross}
          crosses={walls ? walls.crosses : null}
          lasso={lasso}
          settings={e.settings}
          penUnits={width.units}
          colour={shade.swatch}
          paint={editPaint}
          onChange={settings => setEditing({...e, settings})}
          onBack={leaveGuides}
        />
      </View>
    );
  }

  if (subPage === 'help') {
    return <HelpPage title={COMPOSITION_HELP_TITLE} topics={COMPOSITION_HELP} onBack={() => setSubPage('main')} />;
  }

  if (subPage === 'layer') {
    return (
      <View style={styles.container}>
        <TitleBar title={SUBPAGE_TITLES.layer} onBack={() => setSubPage('main')} />
        <ListWindow>
          {layersTopFirst(layers ?? []).map(l => (
            <SettingRow
              key={l.layerId}
              name={l.name}
              onPress={() => {
                setLayerPick(l.layerId);
                setSubPage('main');
              }}>
              {layerPick === l.layerId && <Tick />}
            </SettingRow>
          ))}
          {freeLayerId(layers ?? []) !== null ? (
            <SettingRow name="+ New layer" onPress={() => setLayerPick('new')}>
              {layerPick === 'new' && <Tick />}
            </SettingRow>
          ) : (
            <Text style={styles.found}>{NO_FREE_LAYER_MESSAGE}</Text>
          )}
          {layerPick === 'new' && freeLayerId(layers ?? []) !== null && (
            <View style={styles.nameBox}>
              <TextInput style={styles.nameInput} value={newName} onChangeText={setNewName} placeholder="Layer name" placeholderTextColor="#777777" autoCorrect={false} />
            </View>
          )}
        </ListWindow>
      </View>
    );
  }

  const layerValue = layerPick === 'new' ? (newName.trim() === '' ? 'New layer' : newName.trim()) : (layerTarget?.name ?? '');
  const rowControls: Record<MainPageRowKey, React.ReactNode> = {
    layer: (
      <View style={styles.valueRow}>
        <Text style={styles.value}>{layerValue}</Text>
        <Text style={styles.chevron}>›</Text>
      </View>
    ),
    oldGuides: (
      <View style={styles.choiceGroup}>
        {OLD_GUIDES_CHOICES.map(c => (
          <Pressable key={c.value} style={[styles.choice, c.value === oldGuides && styles.choiceOn]} onPress={() => setOldGuides(c.value)}>
            <Text style={[styles.choiceText, c.value === oldGuides && styles.choiceOnText]}>{c.label}</Text>
          </Pressable>
        ))}
      </View>
    ),
    width: <DropDown name="Line width" value={width.size} choices={LINE_WIDTH_CHOICES} onChange={v => setWidth(LINE_WIDTHS.find(w => w.size === v) ?? DEFAULT_WIDTH)} />,
    colour: (
      <View style={styles.swatches}>
        {LINE_COLOURS.map(c => (
          <Pressable key={c.label} accessibilityLabel={c.label} style={[styles.swatchFrame, c.penColor === shade.penColor && styles.swatchFrameOn]} onPress={() => setShade(c)}>
            <View testID="swatch" style={[styles.swatch, {backgroundColor: c.swatch}, c.outline && styles.swatchOutline]} />
          </Pressable>
        ))}
      </View>
    ),
  };
  const rowsBelow = MAIN_PAGE_ROWS.map(r => (
    <SettingRow key={r.key} name={r.name} description={r.description} onPress={r.key === 'layer' ? () => (busy ? undefined : setSubPage('layer')) : undefined}>
      {rowControls[r.key]}
    </SettingRow>
  ));

  const second = selection.buttons.second;
  // The row speaks of the whole page when that is what is selected, or when nothing is and the page can be picked.
  const pageWords = !!walls && (book.selected.length === 0 ? walls.kind !== 'closed' : walls.kind === 'whole' || book.selected.some(isPagePoint));
  const selectionRow = (
    <View testID="selection-row" style={styles.selectionRow}>
      <Text style={styles.selectionText}>{selectionText(book.selected.length, pageWords)}</Text>
      <View style={styles.selectionButtons}>
        <RowButton label={GUIDES_BUTTON_LABEL} on={selection.buttons.guides && !busy} onPress={openGuides} />
        <RowButton label={second.label} on={second.on && !busy} onPress={clearGuides} />
      </View>
    </View>
  );

  const layerLine = layers && !noLayers ? (layerProblem(layers, layerChoice) ?? noFreeLayerLine(layers, layerChoice)) : null;
  const ready = !!walls && !loading && !noLayers;
  const pageLine = [
    message,
    noLayers && isNote ? (layerVerdict.message ?? '') : '',
    ready && noLines ? NO_LINES_MESSAGE : '',
    layerLine ?? '',
  ]
    .filter(t => t !== '')
    .join(' ');
  // A cleared panel that got new guides is in both lists; it counts as drawn alone.
  const onlyCleared = cleared.keys.filter(key => !guided.panels.some(g => g.key === key));
  const pageDrawn = guided.panels.some(g => g.key === WHOLE_PAGE_KEY);
  const pageCleared = onlyCleared.includes(WHOLE_PAGE_KEY);
  // Undo is spoken of only while Draw can be tapped. With no lines, Draw takes only the cleared panels' guides.
  const warning = !ready || busy ? '' : bandWarning({
    listed: canDraw ? pageElements() : null,
    layerId: drawnLayerId,
    page: page?.size ?? null,
    cleared: cleared.targets,
    replaced: allLines.length === 0 ? [] : guidedTargets(),
    oldGuides,
    outside: guided.outside,
  });
  // With nothing to report, the band says what Draw will do, or what to tap first; a warning takes that hint's place.
  const bandLine = pageLine !== '' || warning !== '' || !ready || busy ? pageLine : drawSentence(guided.panels.length - (pageDrawn ? 1 : 0), onlyCleared.length - (pageCleared ? 1 : 0), book.selected.length, {
    drawn: pageDrawn,
    cleared: pageCleared,
    tap: walls?.kind === 'whole' ? 'page' : walls?.openArea ? 'either' : undefined,
  });
  const clearBar = () => (step ? progressBar(stepShare(step.fraction, (Date.now() - step.since) / 1000, step.expected ?? 1)) : '');
  // The running step and its bar stand apart in the status band; before the first step there is no bar.
  const stepLine = busy ? (step ? step.label : clearing ? REMOVING_GUIDES_LABEL : DRAWING_MESSAGE) : loading ? (step ? step.label : message) : '';
  const stepSquares = !step || !(busy || loading) ? undefined : busy ? (clearing ? clearBar() : drawBar()) : progressBar(step.fraction ?? 0);

  return (
    <View style={styles.container}>
      <DropDownHost>
        <PanelPicker
          key={opening}
          place={mainPlace}
          page={page ? page.size : null}
          pictureUri={pictureUri}
          shades={selection.shades}
          outlines={outlines}
          message={bandLine}
          warning={warning}
          onHelp={() => setSubPage('help')}
          busy={loading || busy}
          progress={stepLine}
          squares={stepSquares}
          searching={searching}
          layersValue={sourcesSummary(sources)}
          rows={pickerRows}
          texts={{title: SCREEN_TITLE, layersTitle: PANEL_LAYERS_TITLE, layersRow: PANEL_LAYERS_ROW, next: DRAW_BUTTON_LABEL, searching: PANEL_SEARCH_MESSAGE, layersDescription: PANEL_LAYERS_DESCRIPTION}}
          onToggleRow={toggleRow}
          onTap={(p, time) => screenTap(p, time)}
          onPictureShown={ok => {
            console.log(LOG_PREFIX + ' picture ' + (ok ? 'shown' : 'not shown'));
            if (!ok) {
              session.current.note = PICTURE_FAILED_MESSAGE;
              setPictureUri(null);
            }
            startReads(session.current.run);
          }}
          onClose={() => closeScreen()}
          onNext={drawAll}
          nextEnabled={canDraw}
          renderUnderShades={page && cleared.paints.length > 0 ? scale => <PaintOver scale={scale} page={page.size} paints={cleared.paints} /> : undefined}
          renderOverPicture={
            page && allLines.length > 0 ? scale => <PictureLines scale={scale} page={page.size} lines={allLines} penUnits={width.units} colour={shade.swatch} /> : undefined
          }
          below={rowsBelow}
          underPicture={selectionRow}
          working={busy ? (clearing ? CLEARING_TITLE : DRAWING_MESSAGE) : undefined}
        />
      </DropDownHost>
    </View>
  );
}

/** A button of the selection row; it is greyed and does nothing while it is off. */
function RowButton({label, on, onPress}: {label: string; on: boolean; onPress: () => void}): React.JSX.Element {
  return (
    <Pressable accessibilityLabel={label} accessibilityState={{disabled: !on}} disabled={!on} style={[styles.rowButton, !on && styles.rowButtonOff]} onPress={onPress}>
      <Text style={styles.rowButtonText}>{label}</Text>
    </Pressable>
  );
}

/** True when the row of the choice is ticked in the set. */
function isTickedIn(sources: PanelSources, choice: PanelChoice): boolean {
  return choice.kind === 'template' ? sources.template : sources.layers.some(l => l.layerId === choice.layerId);
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: WHITE},
  found: {fontSize: SENTENCE_SIZE, color: BLACK, marginHorizontal: MARGIN, marginTop: 16},
  choiceGroup: {flexDirection: 'row', alignSelf: 'stretch', gap: 10},
  // A row that opens a page: its value and ›. A long value wraps or is cut beside ›, which keeps its place.
  valueRow: {flexDirection: 'row', alignItems: 'center', gap: 14, maxWidth: '100%'},
  value: {fontSize: TEXT_SIZE, color: BLACK, flexShrink: 1},
  // › is a mark that says the row opens a page, not text.
  chevron: {fontSize: 40, color: BLACK, marginTop: -6},
  // Close together and at the right of the row.
  swatches: {flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 2},
  swatchFrame: {padding: 3, borderWidth: FRAME, borderColor: WHITE},
  swatchFrameOn: {borderColor: BLACK},
  swatch: {width: 44, height: 44},
  // The white swatch is the colour of the paper: its outline lets it be seen.
  swatchOutline: {borderWidth: LINE, borderColor: BLACK},
  nameBox: {marginHorizontal: MARGIN, marginTop: 16},
  nameInput: {borderWidth: LINE, borderColor: BLACK, paddingVertical: 10, paddingHorizontal: 14, fontSize: TEXT_SIZE, color: BLACK},
  choice: {flex: 1, minHeight: 52, borderWidth: LINE, borderColor: BLACK, paddingVertical: 8, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center'},
  choiceOn: {backgroundColor: BLACK},
  choiceText: {fontSize: TEXT_SIZE, color: BLACK},
  choiceOnText: {color: WHITE},
  // The selection row: one compact line directly under the picture, so the picture keeps its room.
  selectionRow: {marginHorizontal: MARGIN, paddingVertical: 8, borderBottomWidth: LINE, borderBottomColor: BLACK, flexDirection: 'row', alignItems: 'center'},
  selectionText: {flex: 1, fontSize: TEXT_SIZE, color: BLACK},
  selectionButtons: {flexDirection: 'row', gap: 10},
  rowButton: {minHeight: 48, minWidth: 140, borderWidth: LINE, borderColor: BLACK, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center'},
  rowButtonOff: {opacity: OFF_OPACITY},
  rowButtonText: {fontSize: TEXT_SIZE, color: BLACK},
});

export default CompositionScreen;
