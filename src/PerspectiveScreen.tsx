/**
 * The perspective screen. Opened by the "Perspective" toolbar button (the one-point fan) or the "Perspective" lasso
 * button (the guides screen), which `App.tsx` passes on as `press`.
 * @format
 */

import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Pressable, Text, View} from 'react-native';
import {BUTTON_GUIDES, type Press} from './buttons';
import {DropDown, DropDownHost} from './DropDown';
import {ColourSquares, LINE_WIDTH_CHOICES, LayerList, LayerValue, SettingRow, Toggle, choiceButton, styles} from './FormRows';
import {ListWindow} from './ListWindow';
import {StatusBand, TickBox, TitleBar} from './Look';
import {paintCurves, paintGuides, type CurvedLines, type GuideLines, type TwoPointsChoice} from './guides';
import {readMarks, type MarksResult} from './marks';
import {HelpPage} from './HelpPage';
import {PERSPECTIVE_HELP, PERSPECTIVE_HELP_TITLE} from './helpTopics';
import {pageRect} from './perspective';
import {
  HORIZON_CHOICES,
  LINES_CHOICES,
  LINE_COUNT_DEFAULT,
  LINE_COUNT_MAX,
  LINE_COUNT_MIN,
  SPOKES_CHOICES,
  BEND_CHOICES,
  BEND_DEFAULT,
  type BendChoice,
  TWO_POINTS_CHOICES,
  defaultLayerChoice,
  describeMarks,
  edgesValueText,
  guidesInput,
  guidesScreenState,
  fanPicksLayer,
  horizonColour,
  horizonWidth,
  guidesRows,
  ROW_DESCRIPTIONS,
  type RowKey,
  markCentre,
  stepLineCount,
  targetRects,
  FINDING_PANEL_STEP,
  planGuides,
  type GuidesPlan,
  panelWithoutRead,
  readProblems,
  type PanelFound,
  isNoteFile,
  type HorizonChoice,
  type LinesChoice,
  type SpokesChoice,
  hiddenPanelLayers,
  OLD_GUIDES_CHOICES,
  OLD_GUIDES_DEFAULT,
  fanRows,
  type OldGuidesChoice,
  fanDrawSeconds,
  holdMs,
  UNDO_WARNING,
  drawLosesUndo,
  isPerspectiveGuide,
  oldGuidesAction,
} from './plan';
import {
  drawSegments,
  readCurrentPage,
  prepareTemplateRegion,
  timedNow,
  closeScreen,
  readLassoShapes,
  whileAwake,
  type Drawable,
  type PageInfo,
} from './supernote';
import {MAX_STROKES_BESIDE, strokesBeside} from './elementPoints';
import {readStrokesBeside} from './penStrokes';
import {choiceKey, choiceLabel, isTicked, panelChoices, sourcesAfterRemember, startingSources, toggleChoice, type PanelSources} from './panels';
import type {MarkShape} from './marks';
import {useDrawBar, useDrawEnd, useLayerRow, useLinePen, useOpenOnPress, useOpenings, useSteps} from './screenState';

/** Where the vanishing point sits, as a fraction of the page: centred, a little above the middle. */
const VP_FRACTION = {x: 0.5, y: 0.4};
/** The page reads run one after another, also across openings of the screen, so two never talk to the device at once. */
let readQueue: Promise<void> = Promise.resolve();
/** The last "Panel edges" ticks (layers by name), kept for as long as the plugin runs (the screen is rebuilt on each button press). */
let stopAtMemory: PanelSources | null = null;
/** The last "Vertical lines" choice, kept the same way. */
let verticalsMemory = true;
/** The last "Floor grid" choice, kept the same way; off until the user turns it on. */
let gridMemory = false;
/** The last "Lines" and "Spokes" choices, kept the same way. */
let linesMemory: LinesChoice = 'straight';
let spokesMemory: SpokesChoice = 'straight';
/** The last "Bend" choice for bent spokes, kept the same way; "To vertical" until the user changes it (TASK-0067). */
let bendMemory: BendChoice = BEND_DEFAULT;
/** The last "Type" (2-point or 4-point) choice, kept the same way. */
let twoPointsMemory: TwoPointsChoice = 'directions';
/** The last "Horizon" choice, kept the same way. */
let horizonMemory: HorizonChoice = 'thick';
/** The last "Number of lines", kept the same way; 24 until the user changes it (TASK-0153). */
let countMemory = LINE_COUNT_DEFAULT;
/** The last "Old guides" choice (Replace or Keep), kept the same way; Replace until the user chooses Keep (TASK-0064). */
let oldGuidesMemory: OldGuidesChoice = OLD_GUIDES_DEFAULT;

/** The guides of a plan as they go on the page: each line or curve with its colour, width and tag part. Both screens draw these. */
function paintPlan(plan: GuidesPlan, lineColour: number, horizon: HorizonChoice, lineWidth: number): {shape: Drawable; penColor: number; penWidth: number; part: string}[] {
  const look = [lineColour, horizonColour(lineColour), horizonWidth(horizon, lineWidth), lineWidth] as const;
  return plan.curved
    ? paintCurves(plan.lines as CurvedLines, ...look).map(c => ({shape: c.points, penColor: c.penColor, penWidth: c.penWidth, part: c.part}))
    : paintGuides(plan.lines as GuideLines, ...look).map(g => ({shape: g.segment, penColor: g.penColor, penWidth: g.penWidth, part: g.part}));
}

/** `press` is null until a button is pressed: the screen then waits as the fan screen, reading nothing. */
function PerspectiveScreen({press}: {press: Press | null}): React.JSX.Element {
  const [subPage, setSubPage] = useState<'main' | 'layer' | 'edges' | 'help'>('main');
  const [mode, setMode] = useState<'draw' | 'guides'>('draw');
  const [page, setPage] = useState<PageInfo | null>(null);
  const [count, setCountState] = useState(countMemory);
  const setCount = (v: number) => {
    countMemory = v;
    setCountState(v);
  };
  const {shade, setShade, lineWidth, setLineWidth} = useLinePen();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>('');
  const [horizon, setHorizonState] = useState<HorizonChoice>(horizonMemory);
  const setHorizon = (v: HorizonChoice) => {
    horizonMemory = v;
    setHorizonState(v);
  };
  const steps = useSteps();
  const {step} = steps;
  /**
   * The panel the page read found when the guides screen opened (TASK-0116), with the key of the settings it was read for: the
   * opening, the page and the "Panel edges" ticks. A result for other settings is not used.
   */
  const [panelRead, setPanelRead] = useState<{key: string; found: PanelFound} | null>(null);
  const [marks, setMarks] = useState<MarksResult | null>(null);
  const [lasso, setLasso] = useState<MarkShape[]>([]);
  /** True once the page's layers are read for this opening, so the "Panel edges" ticks are known and the page can be read. */
  const [layersKnown, setLayersKnown] = useState(false);
  /** How many times the screen was opened; part of the page read's key, so a new opening reads again. */
  const {openings, begin} = useOpenings();
  const layerRow = useLayerRow(page, setMessage);
  const {layers, recognition, layerPick, setLayerPick, newName, setNewName, isNote, layerChoice, layerTarget, layerVerdict, layerValue} = layerRow;
  const {closeAfterDraw, finishDraw} = useDrawEnd(openings, steps);
  /** What was picked on the "Panel edges" sub-page (or remembered from last time); the row shows it only if this page offers it. */
  const [stopAtPick, setStopAtPick] = useState<PanelSources | null>(stopAtMemory);
  const setStopAt = (v: PanelSources) => {
    stopAtMemory = v;
    setStopAtPick(v);
  };
  const [linesChoice, setLinesState] = useState<LinesChoice>(linesMemory);
  const setLinesChoice = (v: LinesChoice) => {
    linesMemory = v;
    setLinesState(v);
  };
  const [spokes, setSpokesState] = useState<SpokesChoice>(spokesMemory);
  const setSpokes = (v: SpokesChoice) => {
    spokesMemory = v;
    setSpokesState(v);
  };
  const [bend, setBendState] = useState<BendChoice>(bendMemory);
  const setBend = (v: BendChoice) => {
    bendMemory = v;
    setBendState(v);
  };
  const [twoPoints, setTwoPointsState] = useState<TwoPointsChoice>(twoPointsMemory);
  const setTwoPoints = (v: TwoPointsChoice) => {
    twoPointsMemory = v;
    setTwoPointsState(v);
  };
  const [verticals, setVerticalsState] = useState(verticalsMemory);
  const setVerticals = (v: boolean) => {
    verticalsMemory = v;
    setVerticalsState(v);
  };
  const [grid, setGridState] = useState(gridMemory);
  const setGrid = (v: boolean) => {
    gridMemory = v;
    setGridState(v);
  };
  const [oldGuides, setOldGuidesState] = useState<OldGuidesChoice>(oldGuidesMemory);
  const setOldGuides = (v: OldGuidesChoice) => {
    oldGuidesMemory = v;
    setOldGuidesState(v);
  };

  /** Where the main list was scrolled, for the guides and for the fan, so a page behind a row or the help goes back there. */
  const guidesPlace = useRef(0);
  const fanPlace = useRef(0);

  /** The opening code of the screen, for the button pressed. */
  const open = (id: number) => {
    setSubPage('main');
    setMessage('');
    setMarks(null);
    guidesPlace.current = 0;
    fanPlace.current = 0;
    // Each opening reads the page for the panel afresh (TASK-0116).
    const stale = begin();
    setPanelRead(null);
    setLayersKnown(false);
    if (id === BUTTON_GUIDES) {
      setMode('guides');
      setPage(null);
      layerRow.reset();
      Promise.all([readCurrentPage(), readLassoShapes()]).then(
        ([p, shapes]) => {
          if (stale()) {
            return;
          }
          setPage(p);
          setLasso(shapes);
          setMarks(readMarks(shapes));
          // The layer row starts on "Guides" every time the screen opens.
          layerRow.read(p, stale, found => {
            layerRow.startOnGuides(found);
            setLayersKnown(true);
          });
        },
        (e: Error) => (stale() ? undefined : setMessage(e.message)),
      );
    } else {
      setMode('draw');
      layerRow.forget();
      // Read the layers at once, so a real-time recognition note is known before Draw fan is tapped.
      readCurrentPage().then(
        p => {
          if (stale()) {
            return;
          }
          setPage(p);
          layerRow.read(p, stale, found => {
            // On a full page with no "Guides" layer the fan's Layer row starts on the layer being drawn on.
            const first = defaultLayerChoice(found ?? []);
            setLayerPick(fanPicksLayer(found) && first.kind === 'existing' ? first.layerId : 'new');
          });
        },
        (e: Error) => (stale() ? undefined : setMessage(e.message)),
      );
    }
  };

  useOpenOnPress(press, open);

  const draw = useCallback(async () => {
    if (!page) {
      return;
    }
    const opening = openings.current;
    setBusy(true);
    setMessage('Drawing…');
    try {
      // The fan is what the lasso screen draws for one level cross at this point with no panel on the page: the same
      // `planGuides` and the same painting, with no tilt and no page read (TASK-0152).
      const vp = {x: page.size.width * VP_FRACTION.x, y: page.size.height * VP_FRACTION.y};
      const fan = planGuides({points: [vp], panels: [], circle: null, fromBox: false}, page.size, {lines: linesChoice, count, verticals, floorGrid: grid, spokes, bend, twoPoints}, null);
      const painted = paintPlan(fan, shade.penColor, horizon, lineWidth);
      // The tablet is held awake from before the first device call (TASK-0070); the fan's length is known, so is its time.
      // On a full page with no "Guides" layer the fan goes on the layer picked, and Replace removes only the plugin's own
      // guides on it over the whole page, never the whole layer (TASK-0095, RISK-0005).
      const onPicked = fanPicksLayer(layers) && typeof layerPick === 'number';
      const straightLines = !isNoteFile(page.filePath) || recognition;
      const drawn = await whileAwake(holdMs(fanDrawSeconds(painted.length, straightLines)), () =>
        drawSegments(
          painted.map(p => p.shape),
          page,
          onPicked ? fan.removeIn : null,
          {penColor: shade.penColor, penWidth: lineWidth},
          painted.map(p => p.penColor),
          {widths: painted.map(p => p.penWidth), parts: painted.map(p => p.part), oldGuides, ...(onPicked ? {layer: {kind: 'existing' as const, layerId: layerPick as number}} : {})},
        ),
      );
      await finishDraw(drawn, opening);
    } catch (e) {
      console.log('PGLOG draw: failed: ' + (e as Error).message);
      await closeAfterDraw(opening);
    } finally {
      setBusy(false);
    }
  }, [page, linesChoice, count, verticals, grid, spokes, bend, twoPoints, shade, horizon, lineWidth, oldGuides, layers, layerPick, finishDraw, closeAfterDraw, recognition, openings]);

  /**
   * The ticks of "Panel edges": each shown layer except the one the guides go on (top first), then "Background Layer", the
   * page's template. Any number of them can be ticked, none included.
   */
  const stopChoices = useMemo(
    () => panelChoices(layers ?? [], hiddenPanelLayers(layerTarget?.exists ? layerTarget.layerId : null)),
    [layers, layerTarget?.exists, layerTarget?.layerId],
  );
  // A recognition note can have a template, but the plugin does not read it (ISS-0014): the guides cover the page, as in a PDF.
  const stopAt = useMemo<PanelSources>(
    () => (recognition ? {template: false, layers: []} : sourcesAfterRemember(stopChoices, stopAtPick, startingSources(stopChoices))),
    [recognition, stopChoices, stopAtPick],
  );

  /** The marks as input for the guides; one object per change of the marks or the "Lines" choice, so the guides below are cut only when needed. */
  const input = useMemo(() => (marks ? guidesInput(marks, linesChoice) : null), [marks, linesChoice]);
  const centre = useMemo(() => markCentre(lasso), [lasso]);
  const onMainGuides = mode === 'guides' && subPage === 'main';
  /**
   * The panel when the page need not be read (lassoed frames, a PDF, a recognition note, nothing ticked under "Panel edges"),
   * so the guides are cut at once (TASK-0116). Null while the page must be read.
   */
  const unread = useMemo<PanelFound | null>(() => {
    if (!page || !input) {
      return null;
    }
    if (input.panels.length > 0) {
      return {target: null, notes: []};
    }
    return panelWithoutRead(page.filePath, centre, stopAt);
  }, [page, input, centre, stopAt]);
  /**
   * The key of the page read the screen needs now: the opening, the page and the "Panel edges" ticks (a change of the "Layer"
   * row that hides a layer from "Panel edges" changes the ticks). Null when no read is needed or the layers are not read yet.
   */
  const readKey =
    mode === 'guides' && page && input && layersKnown && layerVerdict.canDraw && !unread
      ? JSON.stringify([openings.current, page.filePath, page.page, stopAt.template, stopAt.layers.map(l => [l.layerId, l.name])])
      : null;
  /** What the read needs, kept for the read that starts when the key changes. */
  const readArgs = useRef({page, centre, lasso, stopAt});
  readArgs.current = {page, centre, lasso, stopAt};
  /** The key the screen wants now, so a read that ends for older settings is thrown away. */
  const wantedKey = useRef<string | null>(null);
  wantedKey.current = readKey;
  /** The key of the last read asked for and of the last read done. */
  const readAsked = useRef<string | null>(null);
  const readDone = useRef<string | null>(null);
  /** True once a draw from this screen changed the page, so the next draw lists the page's elements again. */
  const pageChanged = useRef(false);
  /** True from the tap on Draw on: the strokes beside the guides are read no further (TASK-0156). */
  const drawTapped = useRef(false);
  // Reads the page for the panel once the screen knows the lasso and the layers, and again when the "Panel edges" ticks change.
  // It starts only on the main screen, so ticks changed on the "Panel edges" page are read once, on return (TASK-0116).
  useEffect(() => {
    if (!readKey || !onMainGuides || busy || readAsked.current === readKey) {
      return;
    }
    readAsked.current = readKey;
    const key = readKey;
    readQueue = readQueue.then(async () => {
      const args = readArgs.current;
      // A read whose settings were changed before it started, or that an earlier read already did, is skipped.
      if (wantedKey.current !== key || readDone.current === key || !args.page) {
        return;
      }
      const p = args.page;
      let result: PanelFound;
      try {
        // The read can take seconds; the tablet is held awake for it and let go when it ends (TASK-0070, ISS-0003).
        result = await whileAwake(holdMs(null), () => prepareTemplateRegion(p, args.centre, args.lasso, args.stopAt));
      } catch (e) {
        result = {target: null, notes: [(e as Error).message]};
      }
      readDone.current = key;
      if (readAsked.current === key) {
        readAsked.current = null;
      }
      // A result for settings the screen no longer shows is thrown away.
      if (wantedKey.current === key) {
        pageChanged.current = false;
        drawTapped.current = false;
        setPanelRead({key, found: result});
      }
    });
  }, [readKey, onMainGuides, busy]);
  // The screen is gone: a read not yet started is skipped, and a read or draw still running changes nothing.
  useEffect(
    () => () => {
      wantedKey.current = null;
    },
    [],
  );
  /** The panel the guides fill: found at once, or by the read for the settings shown now; null while the read runs. */
  const found = unread ?? (readKey !== null && panelRead?.key === readKey ? panelRead.found : null);
  /** True from the moment the screen needs a page read until it ends: the screen shows the read's steps and keeps Draw off. */
  const reading = readKey !== null && found === null;
  /** What the progress row is showing: the page read when the screen opens, a draw, or nothing. */
  const phase = busy ? 'draw' : reading ? 'read' : null;
  const drawBar = useDrawBar(steps, phase, oldGuides !== 'keep');
  const pageSize = page?.size ?? null;
  /** The guides Draw will put on the page, cut to the panel; made again only when a row that shapes them changes. */
  const plan = useMemo(() => {
    if (!input || !pageSize || !found) {
      return null;
    }
    const make = () => planGuides(input, pageSize, {lines: linesChoice, count, verticals, floorGrid: grid, spokes, bend, twoPoints}, found);
    return found.target ? timedNow('panel: cut guides', make) : make();
  }, [input, pageSize, found, linesChoice, count, verticals, grid, spokes, bend, twoPoints]);
  /** The rectangles the guides fill, for the screen's check: the frames, the panel found, or the page until the read ends. */
  const checkRects = useMemo(
    () => {
      const size = pageSize ?? {width: 1920, height: 2560};
      if (input && input.panels.length > 0) {
        return targetRects(input.panels, size);
      }
      return [found?.target ? found.target.bounds : pageRect(size)];
    },
    [input, pageSize, found],
  );
  const screen = useMemo(
    () =>
      input
        ? guidesScreenState(input.points, checkRects, linesChoice, twoPoints, spokes, {bend, circle: input.circle, box: input.fromBox, floorGrid: grid, tilt: input.tilt})
        : null,
    [input, checkRects, linesChoice, twoPoints, spokes, bend, grid],
  );
  /** The sentence above Draw when no guide line fits, or when the page read went wrong (the guides then cover the page). */
  const planNotice = plan?.refusal && plan.refusal !== screen?.message ? plan.refusal : found ? readProblems(found.notes).join(' ') : '';

  const drawGuides = useCallback(async () => {
    if (!page || !plan) {
      return;
    }
    // A second guard: Draw is off while the plan refuses, so this is not reached (TASK-0116).
    if (plan.refusal) {
      setMessage(plan.refusal);
      return;
    }
    const opening = openings.current;
    drawTapped.current = true;
    setBusy(true);
    setMessage('Drawing…');
    try {
      // The tablet is held awake from before the first device call (TASK-0070). The panel was found when the screen opened, so
      // the draw starts with its first drawing step.
      await whileAwake(holdMs(null), async () => {
        const painted = paintPlan(plan, shade.penColor, horizon, lineWidth);
        const drawn = await drawSegments(
          painted.map(p => p.shape),
          page,
          plan.removeIn,
          {penColor: shade.penColor, penWidth: lineWidth},
          painted.map(p => p.penColor),
          {widths: painted.map(p => p.penWidth), parts: painted.map(p => p.part), layer: layerChoice, region: plan.region, listed: pageChanged.current ? undefined : plan.listed, oldGuides},
        );
        await finishDraw(drawn, opening, found ? readProblems(found.notes) : []);
      });
    } catch (e) {
      console.log('PGLOG draw: failed: ' + (e as Error).message);
      await closeAfterDraw(opening);
    } finally {
      // The page changed: a next draw from this screen lists the page's elements again (the panel stays as it was).
      pageChanged.current = true;
      setBusy(false);
    }
  }, [page, plan, found, shade, horizon, lineWidth, layerChoice, oldGuides, finishDraw, closeAfterDraw, openings]);

  const canDraw =
    !!page &&
    !busy &&
    !reading &&
    !!input &&
    !!screen &&
    screen.canDraw &&
    !!plan &&
    plan.refusal === null &&
    layerVerdict.canDraw &&
    (!isNote || layerTarget !== null);
  /** Set when points read after the page read arrive, so the screen is drawn again and the warning worked out anew (TASK-0156). */
  const [, setStrokesRead] = useState(0);
  useEffect(() => {
    if (!found?.listed || !layerTarget?.exists) {
      return;
    }
    // None is read when there are too many, and none after Draw or after a change that asks for another read.
    const strokes = strokesBeside(found.listed, layerTarget.layerId, isPerspectiveGuide);
    let left = false;
    if (strokes.length <= MAX_STROKES_BESIDE) {
      readStrokesBeside(strokes, () => left || drawTapped.current, 'PGTIME').then(read => read > 0 && setStrokesRead(n => n + 1));
    }
    return () => {
      left = true;
    };
  }, [found, layerTarget?.exists, layerTarget?.layerId]);
  /**
   * The warning under the title bar: Draw, as the rows stand, will take old guides out through the note's file, so undo
   * cannot bring them back (TASK-0156). It asks about the elements the page read listed, the ones Draw will use; with no
   * such list (lassoed frames, a PDF, nothing ticked under "Panel edges", and the fan screen, which reads no page) it is not
   * known and nothing is said. Nothing is said while Draw cannot be tapped either.
   */
  const warning =
    canDraw && pageSize && layerTarget?.exists && oldGuidesAction(true, oldGuides) === 'remove' && plan?.listed && !pageChanged.current && drawLosesUndo(plan.listed, layerTarget.layerId, plan.removeIn, pageSize, plan.region)
      ? UNDO_WARNING
      : undefined;

  /** A choice row of the form: the name left, the control right-aligned, the description under the name. */
  const described = (key: RowKey, name: string, control: React.ReactNode, onPress?: () => void) => (
    <SettingRow key={key} name={name} description={ROW_DESCRIPTIONS[key]} onPress={onPress}>
      {control}
    </SettingRow>
  );

  // The rows from the line count to "Floor grid" are shared by the fan and the guides screens.
  const countRow = described(
    'count',
    'Number of lines',
    <View style={styles.spread}>
      <Pressable
        accessibilityLabel="Fewer lines"
        style={[styles.stepButton, count <= LINE_COUNT_MIN && styles.disabled]}
        disabled={count <= LINE_COUNT_MIN}
        onPress={() => setCount(stepLineCount(count, -1))}>
        <Text style={styles.stepText}>−</Text>
      </Pressable>
      <Text style={styles.countText}>{count}</Text>
      <Pressable
        accessibilityLabel="More lines"
        style={[styles.stepButton, count >= LINE_COUNT_MAX && styles.disabled]}
        disabled={count >= LINE_COUNT_MAX}
        onPress={() => setCount(stepLineCount(count, 1))}>
        <Text style={styles.stepText}>+</Text>
      </Pressable>
    </View>,
  );
  const linesRow = described(
    'lines',
    'Lines',
    <View style={styles.choiceGroup}>
      {LINES_CHOICES.map(c => choiceButton(c.value, c.label, c.value === linesChoice, () => setLinesChoice(c.value)))}
    </View>,
  );
  const spokesRow = described(
    'spokes',
    'Spokes',
    <View style={styles.choiceGroup}>
      {SPOKES_CHOICES.map(c => choiceButton(c.value, c.label, c.value === spokes, () => setSpokes(c.value)))}
    </View>,
  );
  const bendRow = described(
    'bend',
    'Bend',
    <View style={styles.choiceGroup}>
      {BEND_CHOICES.map(c => choiceButton(c.value, c.label, c.value === bend, () => setBend(c.value)))}
    </View>,
  );
  const verticalsRow = described('verticals', 'Vertical lines', <Toggle on={verticals} onPress={() => setVerticals(!verticals)} />, () => setVerticals(!verticals));
  const gridRow = described('grid', 'Floor grid', <Toggle on={grid} onPress={() => setGrid(!grid)} />, () => setGrid(!grid));
  const colourRow = described(
    'colour',
    'Line colour',
    <ColourSquares shade={shade} onPick={setShade} />,
  );
  // A drop-down that opens the pen sizes over the screen (TASK-0113, REF-0008 "The drop-down"); no page of its own.
  const widthRow = described('width', 'Line width', <DropDown name="Line width" value={lineWidth} choices={LINE_WIDTH_CHOICES} onChange={setLineWidth} />);
  const horizonRow = described(
    'horizon',
    'Horizon',
    <View style={styles.choiceGroup}>
      {HORIZON_CHOICES.map(c => choiceButton(c.value, c.label, c.value === horizon, () => setHorizon(c.value)))}
    </View>,
  );
  // "Old guides", shared by the fan and the guides screens; only in a note with layers.
  const oldGuidesRow = described(
    'oldGuides',
    'Old guides',
    <View style={styles.choiceGroup}>
      {OLD_GUIDES_CHOICES.map(c => choiceButton(c.value, c.label, c.value === oldGuides, () => setOldGuides(c.value)))}
    </View>,
  );

  const noLayers = isNote && layers !== null && !layerVerdict.canDraw;
  const rows = screen ? guidesRows(screen, {hasPanels: (input?.panels.length ?? 0) > 0, isNote, noLayers}) : [];
  const showRow = (key: RowKey) => rows.includes(key);
  /** The settings show once the marks are read, unless the note has no layers to draw on. */
  const settingsShown = !!input && !noLayers;
  /** The fan screen's rows once the page is read: "Old guides" only in a note with layers. */
  const fanLayerRow = isNote && !noLayers && fanPicksLayer(layers);
  // The fan's state is the guides screen's for one point in the middle of the page (TASK-0152).
  const fanState = page
    ? guidesScreenState([{x: page.size.width * VP_FRACTION.x, y: page.size.height * VP_FRACTION.y}], pageRect(page.size), linesChoice, twoPoints, spokes, {bend, floorGrid: grid})
    : null;
  const fanShown = fanState ? fanRows(fanState, {isNote, noLayers, layerRow: fanLayerRow}) : [];
  const onLayerPage = subPage === 'layer' && (mode === 'guides' || fanLayerRow);
  const onEdgesPage = mode === 'guides' && subPage === 'edges';
  const edgesValue = edgesValueText(stopAt);
  /** Opens the page behind a row. While a draw runs no page opens, so its title and band stay in view (TASK-0142). */
  const openPage = (next: 'layer' | 'edges') => {
    if (!busy) {
      setSubPage(next);
    }
  };

  const title = onLayerPage ? 'Layer' : mode === 'guides' ? (onEdgesPage ? 'Panel Edges' : 'Perspective Guides') : 'One-Point Perspective';
  const onSubPage = onLayerPage || onEdgesPage;
  /** The word at the right of the title bar: it draws what the screen shows. */
  const drawWord =
    mode === 'guides'
      ? {label: 'Draw', on: canDraw, onPress: drawGuides}
      : {label: 'Draw Fan', on: !!page && !busy && !noLayers, onPress: draw};
  /** What was found on the page or in the marks, followed by the reason why "Draw" is grey or a page read that went wrong. */
  const foundText =
    mode === 'guides'
      ? [
          marks ? describeMarks(marks, page?.size) : 'Reading the selection…',
          marks && marks.kind === 'error' && input ? `A large circle: radius ${Math.round(input.circle?.radius ?? 0)} px. Curved guides use it as the fish-eye circle.` : '',
          planNotice,
        ]
          .filter(t => t !== '')
          .join(' ')
      : page
        ? `Page ${page.page + 1}: ${page.size.width} × ${page.size.height} px`
        : 'Reading the current page…';
  /** The "?" of the band: on the main page only, and not while a draw runs. */
  const openHelp = !onSubPage && !busy ? () => setSubPage('help') : undefined;
  /** A page behind a row has a band of one line; the main page keeps the usual two (TASK-0161). */
  const bandLines = onSubPage ? 1 : undefined;
  /**
   * The band under the title bar: while the page is read for the panel or a draw runs, the step and the one bar; otherwise
   * what went wrong, or else what was found (TASK-0116, TASK-0131).
   */
  const statusBand =
    phase !== null ? (
      <StatusBand text={step ? step.label : phase === 'draw' ? message : FINDING_PANEL_STEP} squares={drawBar()} onHelp={openHelp} lines={bandLines} />
    ) : (
      // Under a warning stands only an answer or a read that went wrong: what was found is a hint, and gives way to it.
      <StatusBand text={message !== '' ? message : warning ? planNotice : foundText} warning={warning} onHelp={openHelp} lines={bandLines} />
    );

  // Nothing of the screen changes for it, so a page read that runs goes on and ‹ comes back to every choice.
  if (subPage === 'help') {
    return <HelpPage title={PERSPECTIVE_HELP_TITLE} topics={PERSPECTIVE_HELP} onBack={() => setSubPage('main')} />;
  }

  return (
    <View style={styles.container}>
      {/* The host lets the Line width drop-down open its list over the whole screen, list included (TASK-0113). */}
      <DropDownHost>
        <TitleBar
          title={busy && !onSubPage ? 'Drawing…' : title}
          onBack={onSubPage ? () => setSubPage('main') : undefined}
          leave={{label: 'Cancel', on: !busy, onPress: () => closeScreen()}}
          action={{...drawWord, on: drawWord.on && !busy}}
        />
        {/* A page behind a row has the band only while a draw runs. */}
        {!onSubPage || busy ? statusBand : null}

        {mode === 'guides' && onEdgesPage ? (
          <ListWindow>
            {stopChoices.map(c => (
              <SettingRow key={choiceKey(c)} name={choiceLabel(c)} onPress={() => setStopAt(toggleChoice(stopAt, c, stopChoices))}>
                <TickBox ticked={isTicked(stopAt, c)} />
              </SettingRow>
            ))}
          </ListWindow>
        ) : onLayerPage ? (
          <LayerList
            layers={layers ?? []}
            pick={layerPick}
            newName={newName}
            onName={setNewName}
            onPick={picked => {
              setLayerPick(picked);
              // A layer the page has is picked and the page closes; a new one first needs its name.
              if (picked !== 'new') {
                setSubPage('main');
              }
            }}
          />
        ) : mode === 'guides' ? (
          <>
            {/* The key gives each opening a new list, at its top. */}
            <ListWindow key={'guides' + openings.current} place={guidesPlace}>
              {settingsShown && showRow('oldGuides') && oldGuidesRow}
              {settingsShown && countRow}
              {settingsShown && colourRow}
              {settingsShown && widthRow}
              {settingsShown && horizonRow}

              {settingsShown && linesRow}

              {input && showRow('spokes') && spokesRow}

              {input && showRow('bend') && bendRow}

              {input &&
                showRow('type') &&
                described(
                  'type',
                  'Type',
                  <View style={styles.choiceGroup}>
                    {TWO_POINTS_CHOICES.map(c => choiceButton(c.value, c.label, c.value === twoPoints, () => setTwoPoints(c.value)))}
                  </View>,
                )}

              {screen?.message && <Text style={styles.found}>{screen.message}</Text>}

              {input && showRow('verticals') && verticalsRow}

              {input && showRow('grid') && gridRow}

              {input &&
                showRow('stopAt') &&
                described(
                  'stopAt',
                  'Panel edges',
                  <View style={styles.valueRow}>
                    {/* Cut in the middle, if a long layer name is ever too wide, so the count at the end stays. */}
                    <Text style={styles.value} numberOfLines={1} ellipsizeMode="middle">
                      {edgesValue}
                    </Text>
                    <Text style={styles.chevron}>›</Text>
                  </View>,
                  () => openPage('edges'),
                )}

              {input &&
                layers &&
                showRow('layer') &&
                described(
                  'layer',
                  'Layer',
                  <LayerValue value={layerValue} />,
                  () => openPage('layer'),
                )}
              {layerVerdict.message && (input || (page && (isNote || recognition))) && <Text style={styles.found}>{layerVerdict.message}</Text>}

            </ListWindow>
          </>
        ) : (
          <>
            <ListWindow key={'fan' + openings.current} place={fanPlace}>
              {fanShown.includes('oldGuides') && oldGuidesRow}
              {!noLayers && countRow}
              {!noLayers && colourRow}
              {!noLayers && widthRow}
              {!noLayers && horizonRow}
              {fanShown.includes('lines') && linesRow}
              {fanShown.includes('spokes') && spokesRow}
              {fanShown.includes('bend') && bendRow}
              {fanShown.includes('verticals') && verticalsRow}
              {fanShown.includes('grid') && gridRow}
              {fanLayerRow &&
                described(
                  'layer',
                  'Layer',
                  <LayerValue value={layerValue} />,
                  () => openPage('layer'),
                )}
              {(noLayers || recognition) && <Text style={styles.found}>{layerVerdict.message}</Text>}
            </ListWindow>
          </>
        )}
      </DropDownHost>
    </View>
  );
}

export default PerspectiveScreen;
