/**
 * The perspective screen. Opened by the "Perspective" toolbar button (the one-point fan) or the "Perspective guides" lasso
 * button (the guides screen), which `App.tsx` passes on as `press`.
 * @format
 */

import React, {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {BUTTON_GUIDES, type Press} from './buttons';
import {DropDown, DropDownHost, type DropDownChoice} from './DropDown';
import {ListWindow} from './ListWindow';
import {fanWithHorizon, paintCurves, paintGuides, type CurvedLines, type GuideLines, type TwoPointsChoice} from './guides';
import {readMarks, type MarksResult} from './marks';
import {fanTowardHorizon, pageRect} from './perspective';
import {
  HORIZON_CHOICES,
  LINE_WIDTH_DEFAULT,
  PEN_SIZES,
  LINES_CHOICES,
  LINE_COLOURS,
  LINE_COUNT_DEFAULT,
  LINE_COUNT_MAX,
  LINE_COUNT_MIN,
  SPOKES_CHOICES,
  BEND_CHOICES,
  BEND_DEFAULT,
  type BendChoice,
  TWO_POINTS_CHOICES,
  describeMarks,
  guidesInput,
  guidesScreenState,
  closesAfterDraw,
  PAGE_FULL_MESSAGE,
  canMakeLayer,
  defaultLayerChoice,
  fanPicksLayer,
  horizonColour,
  horizonWidth,
  layersVerdict,
  layersTopFirst,
  guidesRows,
  ROW_DESCRIPTIONS,
  type RowKey,
  markCentre,
  resolveLayerChoice,
  stepLineCount,
  targetRects,
  FINDING_PANEL_STEP,
  planGuides,
  panelWithoutRead,
  readProblems,
  type PanelFound,
  GUIDES_LAYER_NAME,
  freshLayerName,
  isNoteFile,
  type HorizonChoice,
  type Layer,
  type LayerChoice,
  type LinesChoice,
  type SpokesChoice,
  hiddenPanelLayers,
  progressBar,
  drawShare,
  TEMPLATE_SECONDS_NATIVE,
  type DrawStage,
  OLD_GUIDES_CHOICES,
  OLD_GUIDES_DEFAULT,
  afterDrawLog,
  afterDrawMessage,
  fanRows,
  type OldGuidesChoice,
  fanDrawSeconds,
  holdMs,
} from './plan';
import {
  PEN_COLOR,
  drawSegments,
  readCurrentPage,
  readLayers,
  prepareTemplateRegion,
  timedNow,
  closeScreen,
  setProgressListener,
  readLassoShapes,
  whileAwake,
  type DrawReport,
  type Drawable,
  type PageInfo,
} from './supernote';
import {choiceKey, choiceLabel, isTicked, panelChoices, sourcesAfterRemember, sourcesSummary, startingSources, toggleChoice, type PanelSources} from './panels';
import type {MarkShape} from './marks';

/** Dark grey is the colour the screen opens with, since the first device run (light grey was too faint). */
const DEFAULT_SHADE = LINE_COLOURS.find(c => c.penColor === PEN_COLOR.darkGray) ?? LINE_COLOURS[0];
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
/** The last "Line width" choice, in pen units, kept the same way; 0.05 until the user chooses another. */
let lineWidthMemory = LINE_WIDTH_DEFAULT;
/** The "Line width" drop-down's choices: every pen size, its pen units as the value and its size as the label. */
const LINE_WIDTH_CHOICES: DropDownChoice<number>[] = PEN_SIZES.map(s => ({value: s.units, label: s.label}));
/** The last "Old guides" choice (Replace or Keep), kept the same way; Replace until the user chooses Keep (TASK-0064). */
let oldGuidesMemory: OldGuidesChoice = OLD_GUIDES_DEFAULT;

/**
 * The black bar across the top of every screen, the title centred. A main screen shows ✕, which closes the plugin. A sub-page (with `onBack`) shows only ‹, which goes back, in the place the ✕ has. The ‹ is drawn as a shape
 * as big as the ✕, because the text character is much smaller. The bar is shared by the plugins: see ../supernote-plugins-common/docs/reference/REF-0008-Screens-Shared-By-The-Plugins.md.
 */
function TitleBar({title, onBack}: {title: string; onBack?: () => void}): React.JSX.Element {
  return (
    <View style={styles.titleBar}>
      <Text style={styles.titleText} pointerEvents="none">
        {title}
      </Text>
      {onBack ? (
        <Pressable accessibilityLabel="Back" style={styles.barButton} onPress={onBack}>
          <View style={styles.backChevron} />
        </Pressable>
      ) : (
        <Pressable accessibilityLabel="Close" style={styles.barButton} onPress={() => closeScreen()}>
          <Text style={styles.barIcon}>✕</Text>
        </Pressable>
      )}
    </View>
  );
}

/**
 * One full-width row, as on the Supernote's Settings pages: on the left the name with its description under it, on the
 * right the control, centred on the row. The name always sits the same distance below the line above, however tall the
 * control is (TASK-0048).
 */
function SettingRow({
  name,
  description,
  bold,
  disabled,
  onPress,
  children,
}: {
  name: string;
  description?: string;
  bold?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  children?: React.ReactNode;
}): React.JSX.Element {
  const inner = (
    <>
      <View style={styles.settingText}>
        <Text style={[styles.settingName, bold && styles.settingNameBold]}>{name}</Text>
        {description ? <Text style={styles.settingDescription}>{description}</Text> : null}
      </View>
      {children ? <View style={styles.settingControl}>{children}</View> : null}
    </>
  );
  return disabled ? (
    <Pressable style={[styles.setting, styles.disabled]} disabled onPress={onPress}>
      {inner}
    </Pressable>
  ) : onPress ? (
    <Pressable style={styles.setting} onPress={onPress}>
      {inner}
    </Pressable>
  ) : (
    <View style={styles.setting}>{inner}</View>
  );
}

/** The round black ✓ that marks the chosen row of a choice list. */
function Tick(): React.JSX.Element {
  return (
    <View style={styles.tick}>
      <Text style={styles.tickText}>✓</Text>
    </View>
  );
}

/** An ON/OFF switch like the Settings pages'. */
function Toggle({on, onPress}: {on: boolean; onPress: () => void}): React.JSX.Element {
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{checked: on}} style={styles.controls} onPress={onPress}>
      <Text style={styles.toggleText}>{on ? 'ON' : 'OFF'}</Text>
      <View style={[styles.track, on && styles.trackOn]}>
        <View style={[styles.knob, on ? styles.knobOn : styles.knobOff]} />
      </View>
    </Pressable>
  );
}

/** `press` is null until a button is pressed: the screen then waits as the fan screen, reading nothing. */
function PerspectiveScreen({press}: {press: Press | null}): React.JSX.Element {
  const [subPage, setSubPage] = useState<'main' | 'layer' | 'edges'>('main');
  const [mode, setMode] = useState<'draw' | 'guides'>('draw');
  const [page, setPage] = useState<PageInfo | null>(null);
  const [count, setCount] = useState(LINE_COUNT_DEFAULT);
  const [shade, setShade] = useState(DEFAULT_SHADE);
  const [layers, setLayers] = useState<Layer[] | null>(null);
  /** True for a real-time recognition note (getLayers answered 804): no layers, drawn on like a PDF (TASK-0104). */
  const [recognition, setRecognition] = useState(false);
  /** The layer row: the id of a layer the page has, or 'new' with the name typed in `newName`. */
  const [layerPick, setLayerPick] = useState<number | 'new'>('new');
  const [newName, setNewName] = useState(GUIDES_LAYER_NAME);
  const [horizon, setHorizonState] = useState<HorizonChoice>(horizonMemory);
  const setHorizon = (v: HorizonChoice) => {
    horizonMemory = v;
    setHorizonState(v);
  };
  const [lineWidth, setLineWidthState] = useState(lineWidthMemory);
  const setLineWidth = (v: number) => {
    lineWidthMemory = v;
    setLineWidthState(v);
  };
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>('');
  /** The draw step running now, from the device code, and when it started; it sets how full the one bar of the draw is. */
  const [step, setStep] = useState<{stage: DrawStage; label: string; fraction?: number; expected?: number; since: number} | null>(null);
  /** Whether this draw reads the template, so the bar counts its share; and the fullest the bar has been, so it never goes back. */
  const drawRun = useRef({withTemplate: false, templateSeconds: TEMPLATE_SECONDS_NATIVE, peak: 0, full: false});
  const [, setTick] = useState(0);
  /**
   * The panel the page read found when the guides screen opened (TASK-0116), with the key of the settings it was read for: the
   * opening, the page and the "Panel edges" ticks. A result for other settings is not used.
   */
  const [panelRead, setPanelRead] = useState<{key: string; found: PanelFound} | null>(null);
  useEffect(() => {
    setProgressListener((stage, label, fraction, expected) =>
      setStep(prev => ({stage, label, fraction, expected, since: prev && prev.label === label ? prev.since : Date.now()})),
    );
    return () => setProgressListener(null);
  }, []);
  const [marks, setMarks] = useState<MarksResult | null>(null);
  const [lasso, setLasso] = useState<MarkShape[]>([]);
  /** True once the page's layers are read for this opening, so the "Panel edges" ticks are known and the page can be read. */
  const [layersKnown, setLayersKnown] = useState(false);
  /** How many times the screen was opened; part of the page read's key, so a new opening reads again. */
  const openings = useRef(0);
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

  /** The opening code of the screen, for the button pressed. */
  const open = (id: number) => {
    setSubPage('main');
    setMessage('');
    setMarks(null);
    // Each opening reads the page for the panel afresh (TASK-0116).
    openings.current += 1;
    const opening = openings.current;
    /** An answer that comes for an earlier opening, or after the screen has gone, changes nothing. */
    const stale = () => opening !== openings.current;
    setPanelRead(null);
    setLayersKnown(false);
    if (id === BUTTON_GUIDES) {
      setMode('guides');
      setPage(null);
      setLayers(null);
      setRecognition(false);
      setLayerPick('new');
      setNewName(GUIDES_LAYER_NAME);
      Promise.all([readCurrentPage(), readLassoShapes()]).then(
        ([p, shapes]) => {
          if (stale()) {
            return;
          }
          setPage(p);
          setLasso(shapes);
          setMarks(readMarks(shapes));
          // The layer row starts on "Guides" every time the screen opens.
          readLayers(p).then(
            ({layers: found, recognition: isRecognition}) => {
              if (stale()) {
                return;
              }
              setLayers(found);
              setRecognition(isRecognition);
              const first = defaultLayerChoice(found ?? []);
              setLayerPick(first.kind === 'existing' ? first.layerId : 'new');
              setNewName(freshLayerName(found ?? []));
              setLayersKnown(true);
            },
            (e: Error) => (stale() ? undefined : setMessage(e.message)),
          );
        },
        (e: Error) => (stale() ? undefined : setMessage(e.message)),
      );
    } else {
      setMode('draw');
      setLayers(null);
      setRecognition(false);
      // Read the layers at once, so a real-time recognition note is known before Draw fan is tapped.
      readCurrentPage().then(
        p => {
          if (stale()) {
            return;
          }
          setPage(p);
          readLayers(p).then(
            ({layers: found, recognition: isRecognition}) => {
              if (stale()) {
                return;
              }
              setLayers(found);
              setRecognition(isRecognition);
              // On a full page with no "Guides" layer the fan's Layer row starts on the layer being drawn on.
              const first = defaultLayerChoice(found ?? []);
              setLayerPick(fanPicksLayer(found) && first.kind === 'existing' ? first.layerId : 'new');
            },
            (e: Error) => (stale() ? undefined : setMessage(e.message)),
          );
        },
        (e: Error) => (stale() ? undefined : setMessage(e.message)),
      );
    }
  };

  // Runs when the screen first shows for a press and on every press after that, also of the same button.
  useLayoutEffect(() => {
    if (press) {
      open(press.id);
    }
    // open reads only refs and state setters, which do not change between renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [press?.n]);

  /**
   * A draw whose guides reached the page closes the screen, and what the screen used to say about it goes to the device log
   * (`readNotes`: a page read that went wrong). A failure, or a note that could not be reloaded, keeps the screen open with
   * one plain sentence (TASK-0117).
   */
  const finishDraw = useCallback(async (drawn: DrawReport, opening: number, readNotes: string[] = []) => {
    if (closesAfterDraw(drawn)) {
      const logged = afterDrawLog(drawn, readNotes);
      if (logged) {
        console.log(logged);
      }
      // A draw of an earlier opening, or of a screen that has gone, leaves the screen and the plugin as they are.
      if (opening !== openings.current) {
        return;
      }
      // Show the bar full for a moment, so the draw visibly ends before the screen closes (Edwin: "the last block never filled").
      drawRun.current.full = true;
      setTick(t => t + 1);
      await new Promise<void>(resolve => setTimeout(resolve, 700));
      if (opening === openings.current) {
        closeScreen();
      }
      return;
    }
    if (opening === openings.current) {
      setMessage(afterDrawMessage(drawn));
    }
  }, []);

  const draw = useCallback(async () => {
    if (!page) {
      return;
    }
    const opening = openings.current;
    setBusy(true);
    setMessage('Drawing…');
    try {
      const vp = {x: page.size.width * VP_FRACTION.x, y: page.size.height * VP_FRACTION.y};
      const lines = fanWithHorizon(
        {left: 0, top: 0, right: page.size.width, bottom: page.size.height},
        vp,
        fanTowardHorizon(pageRect(page.size), vp, count),
      );
      const painted = paintGuides(lines, shade.penColor, horizonColour(shade.penColor), horizonWidth(horizon, lineWidth), lineWidth);
      // The tablet is held awake from before the first device call (TASK-0070); the fan's length is known, so is its time.
      // On a full page with no "Guides" layer the fan goes on the layer picked, and Replace removes only the plugin's own
      // guides on it over the whole page, never the whole layer (TASK-0095, RISK-0005).
      const onPicked = fanPicksLayer(layers) && typeof layerPick === 'number';
      const straightLines = !isNoteFile(page.filePath) || recognition;
      const drawn = await whileAwake(holdMs(fanDrawSeconds(painted.length, straightLines)), () =>
        drawSegments(
          painted.map(p => p.segment),
          page,
          onPicked ? [pageRect(page.size)] : null,
          {penColor: shade.penColor, penWidth: lineWidth},
          painted.map(p => p.penColor),
          {widths: painted.map(p => p.penWidth), parts: painted.map(p => p.part), oldGuides, ...(onPicked ? {layer: {kind: 'existing' as const, layerId: layerPick as number}} : {})},
        ),
      );
      await finishDraw(drawn, opening);
    } catch (e) {
      if (opening === openings.current) {
        setMessage((e as Error).message);
      }
    } finally {
      setBusy(false);
    }
  }, [page, count, shade, horizon, lineWidth, oldGuides, layers, layerPick, finishDraw, recognition]);

  /** The layer the guides screen draws on, as chosen in the layer row. */
  const layerChoice: LayerChoice = useMemo(
    () => (layerPick === 'new' ? {kind: 'new', name: newName} : {kind: 'existing', layerId: layerPick}),
    [layerPick, newName],
  );
  // A recognition note has no layers and draws like a PDF, so it counts as "not a note" for rows and for the draw.
  const isNote = page ? isNoteFile(page.filePath) && !recognition : true;
  const layerTarget = layers ? resolveLayerChoice(layers, layerChoice) : null;
  const layerVerdict = layersVerdict(layers, isNote, recognition);
  /** "Panel edges": each layer except the one the guides go on (top first), "Template only" and "None". */
  const stopChoices = useMemo(
    () => panelChoices(layers ?? [], hiddenPanelLayers(layerTarget?.exists ? layerTarget.layerId : null)),
    [layers, layerTarget?.exists, layerTarget?.layerId],
  );
  // A recognition note has no template to read: the guides cover the page, as in a PDF.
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
        setPanelRead({key, found: result});
      }
    });
  }, [readKey, onMainGuides, busy]);
  // The screen is gone: a read not yet started is skipped, and a read or draw still running changes nothing.
  useEffect(
    () => () => {
      openings.current += 1;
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
  useEffect(() => {
    drawRun.current = {withTemplate: false, templateSeconds: TEMPLATE_SECONDS_NATIVE, peak: 0, full: false};
    if (phase === null) {
      setStep(null);
      return;
    }
    // Redraw each second, so the bar of a slow device call keeps filling and never looks stuck.
    const id = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);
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
    setBusy(true);
    setMessage('Drawing…');
    try {
      // The tablet is held awake from before the first device call (TASK-0070). The panel was found when the screen opened, so
      // the draw starts with its first drawing step.
      await whileAwake(holdMs(null), async () => {
        const look = [shade.penColor, horizonColour(shade.penColor), horizonWidth(horizon, lineWidth), lineWidth] as const;
        const painted: {shape: Drawable; penColor: number; penWidth: number; part: string}[] = plan.curved
          ? paintCurves(plan.lines as CurvedLines, ...look).map(c => ({shape: c.points, penColor: c.penColor, penWidth: c.penWidth, part: c.part}))
          : paintGuides(plan.lines as GuideLines, ...look).map(g => ({shape: g.segment, penColor: g.penColor, penWidth: g.penWidth, part: g.part}));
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
      if (opening === openings.current) {
        setMessage((e as Error).message);
      }
    } finally {
      // The page changed: a next draw from this screen lists the page's elements again (the panel stays as it was).
      pageChanged.current = true;
      setBusy(false);
    }
  }, [page, plan, found, shade, horizon, lineWidth, layerChoice, oldGuides, finishDraw]);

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

  const choiceButton = (key: string, label: string, on: boolean, onPress: () => void) => (
    <Pressable key={key} style={[styles.choice, on && styles.choiceOn]} onPress={onPress}>
      <Text style={[styles.choiceText, on && styles.choiceOnText]}>{label}</Text>
    </Pressable>
  );

  /** A choice row of the form: the name left, the control right-aligned, the description under the name. */
  const described = (key: RowKey, name: string, control: React.ReactNode, onPress?: () => void) => (
    <SettingRow key={key} name={name} description={ROW_DESCRIPTIONS[key]} onPress={onPress}>
      {control}
    </SettingRow>
  );

  // The line count, colour and horizon rows, shared by the fan and the guides screens.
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
  const colourRow = described(
    'colour',
    'Line colour',
    <View style={styles.spread}>
      {LINE_COLOURS.map(c => (
        <Pressable
          key={c.label}
          accessibilityLabel={c.label}
          style={[styles.swatchFrame, c.penColor === shade.penColor && styles.swatchFrameOn]}
          onPress={() => setShade(c)}>
          <View style={[styles.swatch, {backgroundColor: c.swatch}]} />
        </Pressable>
      ))}
    </View>,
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
  const fanShown = page ? fanRows({isNote, noLayers, layerRow: fanLayerRow}) : [];
  const layerValue = layerPick === 'new' ? (newName.trim() === '' ? 'New layer' : newName.trim()) : (layerTarget?.name ?? '');
  const onLayerPage = subPage === 'layer' && (mode === 'guides' || fanLayerRow);
  const onEdgesPage = mode === 'guides' && subPage === 'edges';
  const edgesValue = sourcesSummary(stopAt);

  /** How full the draw's one bar is: never less than it has been during this draw. */
  const drawBar = () => {
    if (drawRun.current.full) {
      return progressBar(1);
    }
    if (step?.stage === 'template') {
      drawRun.current.withTemplate = true;
      // The step says how long it expects: 1 s in the native module, 26 s once the JavaScript decode has taken over.
      drawRun.current.templateSeconds = step.expected ?? drawRun.current.templateSeconds;
    }
    // The page read when the screen opens has its own bar, and the draw after it starts on an empty one (TASK-0116).
    const part = phase === 'read' ? 'read' : 'draw';
    const share = step
      ? drawShare(step.stage, step.fraction, (Date.now() - step.since) / 1000, step.expected ?? 1, drawRun.current.withTemplate, oldGuides !== 'keep', drawRun.current.templateSeconds, part)
      : 0;
    drawRun.current.peak = Math.max(drawRun.current.peak, share);
    return progressBar(drawRun.current.peak);
  };

  /**
   * The pinned bottom of the screen: while the page is read for the panel or a draw runs, the step's name at the left and one bar
   * at the right; otherwise a message from the last draw, or `notice` (the guides screen's "no guide line fits" sentence or a
   * failed page read, TASK-0116). Then the full-width black button.
   */
  const footer = (label: string, enabled: boolean, onPress: () => void, notice: string = '') => (
    <View style={styles.footer}>
      {phase !== null ? (
        <View style={styles.progressRow}>
          <Text style={styles.progressLabel} numberOfLines={1}>
            {step ? step.label : phase === 'draw' ? message : FINDING_PANEL_STEP}
          </Text>
          <Text style={styles.progressBar}>{drawBar()}</Text>
        </View>
      ) : (
        (message !== '' || notice !== '') && <Text style={styles.footerMessage}>{message !== '' ? message : notice}</Text>
      )}
      <Pressable style={[styles.drawButton, !enabled && styles.disabled]} disabled={!enabled} onPress={onPress}>
        <Text style={styles.drawButtonText}>{label}</Text>
      </Pressable>
    </View>
  );

  const title = onLayerPage ? 'Layer' : mode === 'guides' ? (onEdgesPage ? 'Panel edges' : 'Perspective guides') : 'One-point perspective';

  return (
    <View style={styles.container}>
      {/* The host lets the Line width drop-down open its list over the whole screen, list and footer included (TASK-0113). */}
      <DropDownHost>
        <TitleBar title={title} onBack={onLayerPage || onEdgesPage ? () => setSubPage('main') : undefined} />

        {mode === 'guides' && onEdgesPage ? (
          <ListWindow>
            {stopChoices.map(c => (
              <SettingRow key={choiceKey(c)} name={choiceLabel(c)} bold onPress={() => setStopAt(toggleChoice(stopAt, c, stopChoices))}>
                {isTicked(stopAt, c) && <Tick />}
              </SettingRow>
            ))}
          </ListWindow>
        ) : onLayerPage ? (
          <ListWindow>
            {layersTopFirst(layers ?? []).map(l => (
              <SettingRow
                key={l.layerId}
                name={l.name}
                bold
                onPress={() => {
                  setLayerPick(l.layerId);
                  setSubPage('main');
                }}>
                {layerPick === l.layerId && <Tick />}
              </SettingRow>
            ))}
            <SettingRow name="+ New layer" bold disabled={!canMakeLayer(layers ?? [])} onPress={() => setLayerPick('new')}>
              {layerPick === 'new' && <Tick />}
            </SettingRow>
            {!canMakeLayer(layers ?? []) && <Text style={styles.found}>{PAGE_FULL_MESSAGE}</Text>}
            {layerPick === 'new' && (
              <View style={styles.nameBox}>
                <TextInput
                  style={styles.nameInput}
                  value={newName}
                  onChangeText={setNewName}
                  placeholder="Layer name"
                  placeholderTextColor="#777777"
                  autoCorrect={false}
                />
              </View>
            )}
          </ListWindow>
        ) : mode === 'guides' ? (
          <>
            <ListWindow>
              <Text style={styles.found}>
                {marks ? describeMarks(marks, page?.size) : message !== '' ? '' : 'Reading the selection…'}
              </Text>

              {marks && marks.kind === 'error' && input && (
                <Text style={styles.found}>
                  {`A large circle: radius ${Math.round(input.circle?.radius ?? 0)} px. Curved guides use it as the fish-eye circle.`}
                </Text>
              )}

              {settingsShown && showRow('oldGuides') && oldGuidesRow}
              {settingsShown && countRow}
              {settingsShown && colourRow}
              {settingsShown && widthRow}
              {settingsShown && horizonRow}

              {settingsShown &&
                described(
                  'lines',
                  'Lines',
                  <View style={styles.choiceGroup}>
                    {LINES_CHOICES.map(c => choiceButton(c.value, c.label, c.value === linesChoice, () => setLinesChoice(c.value)))}
                  </View>,
                )}

              {input &&
                showRow('spokes') &&
                described(
                  'spokes',
                  'Spokes',
                  <View style={styles.choiceGroup}>
                    {SPOKES_CHOICES.map(c => choiceButton(c.value, c.label, c.value === spokes, () => setSpokes(c.value)))}
                  </View>,
                )}

              {input &&
                showRow('bend') &&
                described(
                  'bend',
                  'Bend',
                  <View style={styles.choiceGroup}>
                    {BEND_CHOICES.map(c => choiceButton(c.value, c.label, c.value === bend, () => setBend(c.value)))}
                  </View>,
                )}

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

              {input &&
                showRow('verticals') &&
                described('verticals', 'Vertical lines', <Toggle on={verticals} onPress={() => setVerticals(!verticals)} />, () => setVerticals(!verticals))}

              {input &&
                showRow('grid') &&
                described('grid', 'Floor grid', <Toggle on={grid} onPress={() => setGrid(!grid)} />, () => setGrid(!grid))}

              {input &&
                showRow('stopAt') &&
                described(
                  'stopAt',
                  'Panel edges',
                  <View style={styles.controls}>
                    <Text style={[styles.value, styles.valueOneLine]} numberOfLines={1}>
                      {edgesValue}
                    </Text>
                    <Text style={styles.chevron}>›</Text>
                  </View>,
                  () => setSubPage('edges'),
                )}

              {input &&
                layers &&
                showRow('layer') &&
                described(
                  'layer',
                  'Layer',
                  <View style={styles.controls}>
                    <Text style={styles.value}>{layerValue}</Text>
                    <Text style={styles.chevron}>›</Text>
                  </View>,
                  () => setSubPage('layer'),
                )}
              {layerVerdict.message && (input || (page && (isNote || recognition))) && <Text style={styles.found}>{layerVerdict.message}</Text>}

            </ListWindow>
            {footer('Draw', canDraw, drawGuides, planNotice)}
          </>
        ) : (
          <>
            <ListWindow>
              <Text style={styles.found}>
                {page ? `Page ${page.page + 1}: ${page.size.width} × ${page.size.height} px` : 'Reading the current page…'}
              </Text>
              {fanShown.includes('oldGuides') && oldGuidesRow}
              {!noLayers && countRow}
              {!noLayers && colourRow}
              {!noLayers && widthRow}
              {!noLayers && horizonRow}
              {fanLayerRow &&
                described(
                  'layer',
                  'Layer',
                  <View style={styles.controls}>
                    <Text style={styles.value}>{layerValue}</Text>
                    <Text style={styles.chevron}>›</Text>
                  </View>,
                  () => setSubPage('layer'),
                )}
              {(noLayers || recognition) && <Text style={styles.found}>{layerVerdict.message}</Text>}
            </ListWindow>
            {footer('Draw fan', !!page && !busy && !noLayers, draw)}
          </>
        )}
      </DropDownHost>
    </View>
  );
}

/** The width of the button column at the right of every row, so every description wraps at the same place (TASK-0049). */
const CONTROL_WIDTH = 260;

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#ffffff'},
  titleBar: {height: 72, backgroundColor: '#000000', flexDirection: 'row', alignItems: 'center'},
  titleText: {position: 'absolute', left: 0, right: 0, textAlign: 'center', fontSize: 26, color: '#ffffff'},
  barButton: {paddingHorizontal: 20, height: 72, justifyContent: 'center'},
  barIcon: {fontSize: 34, color: '#ffffff'},
  /** The ‹ of a sub-page: a square's left and bottom borders turned 45 degrees, about as big as the ✕. */
  backChevron: {width: 22, height: 22, marginLeft: 8, borderLeftWidth: 2, borderBottomWidth: 2, borderColor: '#ffffff', transform: [{rotate: '45deg'}]},
  found: {fontSize: 20, color: '#000000', marginHorizontal: 28, marginTop: 16},
  setting: {marginHorizontal: 28, paddingVertical: 16, borderBottomWidth: 2, borderBottomColor: '#000000', flexDirection: 'row', alignItems: 'flex-start'},
  settingText: {flex: 1, marginRight: 24, minHeight: 44, justifyContent: 'center'},
  settingControl: {alignSelf: 'center', width: CONTROL_WIDTH, alignItems: 'flex-end'},
  choiceGroup: {flexDirection: 'row', alignSelf: 'stretch', gap: 10},
  spread: {flexDirection: 'row', alignSelf: 'stretch', alignItems: 'center', justifyContent: 'space-between'},
  settingName: {fontSize: 24, color: '#000000'},
  settingNameBold: {fontWeight: '600'},
  settingDescription: {fontSize: 19, lineHeight: 26, color: '#000000', marginTop: 6},
  controls: {flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', flexShrink: 1, flexWrap: 'wrap', gap: 10},
  value: {fontSize: 22, color: '#000000'},
  /** The "Panel edges" summary stays on one line in the control column; a long one ends in "…" (TASK-0076). */
  valueOneLine: {flexShrink: 1},
  chevron: {fontSize: 40, color: '#000000', marginTop: -6},
  stepButton: {width: 60, height: 52, borderWidth: 2, borderColor: '#000000', alignItems: 'center', justifyContent: 'center'},
  stepText: {fontSize: 30, fontWeight: '700', color: '#000000'},
  countText: {minWidth: 56, textAlign: 'center', fontSize: 26, fontWeight: '700', color: '#000000'},
  swatchFrame: {padding: 4, borderWidth: 4, borderColor: '#ffffff'},
  swatchFrameOn: {borderColor: '#000000'},
  swatch: {width: 44, height: 44, borderWidth: 1, borderColor: '#000000'},
  track: {width: 76, height: 40, borderRadius: 20, borderWidth: 3, borderColor: '#000000', justifyContent: 'center'},
  trackOn: {backgroundColor: '#000000'},
  knob: {width: 26, height: 26, borderRadius: 13},
  knobOn: {backgroundColor: '#ffffff', alignSelf: 'flex-end', marginRight: 6},
  knobOff: {backgroundColor: '#000000', alignSelf: 'flex-start', marginLeft: 6},
  toggleText: {fontSize: 20, color: '#000000'},
  tick: {width: 36, height: 36, borderRadius: 18, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center'},
  tickText: {fontSize: 22, fontWeight: '700', color: '#ffffff'},
  nameBox: {marginHorizontal: 28, marginTop: 16},
  nameInput: {borderWidth: 2, borderColor: '#000000', paddingVertical: 10, paddingHorizontal: 14, fontSize: 24, color: '#000000'},
  choice: {flex: 1, minHeight: 52, borderWidth: 2, borderColor: '#000000', paddingVertical: 8, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center'},
  choiceOn: {backgroundColor: '#000000'},
  choiceText: {fontSize: 22, color: '#000000'},
  choiceOnText: {color: '#ffffff'},
  footer: {paddingHorizontal: 28, paddingTop: 12, paddingBottom: 28, backgroundColor: '#ffffff'},
  footerMessage: {fontSize: 20, color: '#000000', marginBottom: 12},
  progressRow: {flexDirection: 'row', alignItems: 'center', marginBottom: 12},
  progressBar: {fontSize: 22, color: '#000000', marginLeft: 16},
  progressLabel: {flex: 1, fontSize: 20, color: '#000000'},
  drawButton: {backgroundColor: '#000000', paddingVertical: 24, alignItems: 'center'},
  drawButtonText: {fontSize: 26, color: '#ffffff'},
  disabled: {opacity: 0.4},
});

export default PerspectiveScreen;
