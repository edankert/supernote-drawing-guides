/**
 * The oval screen (FEAT-0024), behind the lasso button "Oval" (TASK-0171). A lasso of drawn shapes gets an oval in each.
 * A lasso of a rough oval, on a page with straight guides, gets that oval put right.
 * @format
 */

import React, {useMemo, useRef, useState} from 'react';
import {StyleSheet, Text, View, useWindowDimensions} from 'react-native';
import type {Press} from './buttons';
import {GuideLinesView} from './composition/Preview';
import {previewLines} from './composition/plan';
import {DropDown, DropDownHost} from './DropDown';
import {ColourSquares, LINE_WIDTH_CHOICES, LayerList, LayerValue, SettingRow, Toggle, styles} from './FormRows';
import {clipCurve} from './guides';
import {HelpPage} from './HelpPage';
import {OVAL_HELP, PERSPECTIVE_HELP_TITLE} from './helpTopics';
import {ListWindow} from './ListWindow';
import {LINE, MARGIN, StatusBand, TitleBar} from './Look';
import {drawnFigures} from './marks';
import {ovalIn, ovalsApart, type Oval} from './ovals';
import {pageRect, type Point, type Rect} from './perspective';
import {ROW_DESCRIPTIONS, cutOval, holdMs} from './plan';
import {correctedOvals, fitEllipse, storedEllipse, type Ellipse, type Side} from './roughOval';
import {useDrawBar, useDrawEnd, useLayerRow, useLinePen, useOpenOnPress, useOpenings, useSteps} from './screenState';
import {closeScreen, drawSegments, readCurrentPage, readOvalSources, whileAwake, type OvalSources, type PageInfo} from './supernote';
import {guideView, type GuideElement, type GuideView} from './vanishingPoints';

export const NO_GUIDES_MESSAGE = 'A rough oval needs guides on the page first. Or draw a square with four straight lines and lasso that.';
export const CURVED_MESSAGE = 'The guides on this page are curved. An oval needs straight guides.';
export const POINTS_MESSAGE = 'These guides need one or two points on the horizon, and at most one above or below.';
export const NO_POINTS_MESSAGE = 'No vanishing point was found in the guides on this page.';
export const NOT_OVAL_MESSAGE = 'The strokes are not oval enough. Draw one oval and lasso it again.';
export const NO_SIDE_MESSAGE = 'No floor, ceiling or wall can hold this oval. Draw it smaller, or further from the horizon.';
export const READY_MESSAGE = 'Draw adds the oval. Your rough oval stays.';
/** For a lasso with neither a drawn shape nor anything that may be a rough oval. */
export const NOTHING_MESSAGE = 'Lasso a shape of four straight lines, or a rough oval drawn by hand.';
const adds = (ovals: number): string => 'Draw adds ' + (ovals === 1 ? 'an oval' : ovals + ' ovals') + '.';
export const shapesMessage = (ovals: number): string => adds(ovals) + ' Your lines stay.';
/** For sides that share an edge and do not fit together, so their ovals touch it at different points (TASK-0174). */
export const offMessage = (ovals: number): string => 'Your lines are not in correct perspective, so the ovals can look a little strange. ' + adds(ovals);
const READING_SELECTION = 'Reading your selection';
const READING_GUIDES = 'Reading the guides';

const REFUSALS: Record<Exclude<GuideView['kind'], 'ok'>, string> = {
  noGuides: NO_GUIDES_MESSAGE,
  curved: CURVED_MESSAGE,
  noPoints: NO_POINTS_MESSAGE,
  manyLevel: POINTS_MESSAGE,
  onlyVertical: POINTS_MESSAGE,
  manyVertical: POINTS_MESSAGE,
};
const SIDE_NAMES: Record<Side, string> = {floor: 'Floor', wall: 'Wall', wallLeft: 'Wall to the left', wallRight: 'Wall to the right'};
const LIES_ON_DESCRIPTION = 'The side the circle lies on. Only sides that can hold your oval are listed.';
const CENTRE_DESCRIPTION = 'Two lines through the middle of the circle, for spokes or clock hands.';

/** The greys of the preview: the rough oval or the drawn shapes, and behind them the guides near. The ovals added are black. */
const ROUGH_GREY = '#999999';
const GUIDE_GREY = '#cccccc';
/** How much of the window's height the preview takes at most, so the rows under it stay in reach. */
const PREVIEW_SHARE = 0.36;
/** The preview shows this much of the ovals' size around them. */
const AROUND = 0.35;

/** The last "Centre lines" choice, kept for as long as the plugin runs. */
let centreMemory = true;

const storedShape = (sources: OvalSources) => sources.shapes.find(s => s.type === 'GEO_circle' || s.type === 'GEO_ellipse');
const roughEllipse = (sources: OvalSources): Ellipse | null => {
  const shape = storedShape(sources);
  return sources.strokes.length > 0 ? fitEllipse(sources.strokes) : shape ? storedEllipse(shape) : null;
};
const middleOf = (points: Point[]): Point => ({x: points.reduce((s, p) => s + p.x, 0) / points.length, y: points.reduce((s, p) => s + p.y, 0) / points.length});
/** The place the drawing of guides is chosen by: the middle of the oval meant, or of what was lassoed. */
const aroundOf = (sources: OvalSources, ellipse: Ellipse | null): Point => ellipse?.centre ?? (sources.strokes.length > 0 ? middleOf(sources.strokes.flat()) : {x: 0, y: 0});

/** Whether this place lies above the horizon, measured across its lean. */
const aboveHorizon = (at: Point, {level, horizon}: Extract<GuideView, {kind: 'ok'}>): boolean => (at.y - level[0].y) * Math.cos(horizon) - (at.x - level[0].x) * Math.sin(horizon) < 0;

/** The corrected ovals for each side that can hold the rough one, or the sentence that says why there is none. */
function work(sources: OvalSources) {
  const start = Date.now();
  const ellipse = roughEllipse(sources);
  const view = guideView(sources.guides ?? [], aroundOf(sources, ellipse));
  const ovals = view.kind === 'ok' && ellipse ? correctedOvals(ellipse, view) : [];
  const problem = view.kind !== 'ok' ? REFUSALS[view.kind] : !ellipse ? NOT_OVAL_MESSAGE : ovals.length === 0 ? NO_SIDE_MESSAGE : null;
  const guides: GuideElement[] = (sources.guides ?? []).filter(g => view.kind !== 'ok' || g.drawingId === view.drawingId);
  // A stored circle has no strokes of its own to show.
  const rough =
    sources.strokes.length > 0
      ? sources.strokes
      : ellipse
        ? [
            Array.from({length: 73}, (_, i) => {
              const t = (i / 72) * 2 * Math.PI;
              const [cos, sin] = [Math.cos(ellipse.angle), Math.sin(ellipse.angle)];
              return {x: ellipse.centre.x + ellipse.a * Math.cos(t) * cos - ellipse.b * Math.sin(t) * sin, y: ellipse.centre.y + ellipse.a * Math.cos(t) * sin + ellipse.b * Math.sin(t) * cos};
            }),
          ]
        : [];
  // The side under the horizon is the floor; for an oval above the horizon the same side is a ceiling.
  const ceiling = view.kind === 'ok' && ellipse !== null && aboveHorizon(ellipse.centre, view);
  console.log('PGTIME oval: sums for ' + (sources.guides?.length ?? 0) + ' guide lines, ' + ovals.length + ' sides ' + (Date.now() - start) + ' ms');
  return {ovals, ceiling, problem, guides, rough};
}

/** The part of the page around the ovals, and its size on the screen in a box. */
function frameOf(lines: Point[][], page: Rect, box: {width: number; height: number}) {
  const points = lines.flat();
  const xs = points.map(p => p.x);
  const ys = points.map(p => p.y);
  const [left, right, top, bottom] = points.length > 0 ? [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)] : [page.left, page.right, page.top, page.bottom];
  const more = AROUND * Math.max(right - left, bottom - top);
  const frame: Rect = {left: Math.max(page.left, left - more), top: Math.max(page.top, top - more), right: Math.min(page.right, right + more), bottom: Math.min(page.bottom, bottom + more)};
  const scale = Math.min(box.width / Math.max(1, frame.right - frame.left), box.height / Math.max(1, frame.bottom - frame.top));
  return {frame, scale, width: (frame.right - frame.left) * scale, height: (frame.bottom - frame.top) * scale};
}

/** What the lasso read makes: an oval in each drawn shape, the rough oval put right, or nothing. */
type Made =
  | {kind: 'shapes'; ovals: Oval[]; shapes: Point[][]; off: boolean}
  | ({kind: 'rough'} & ReturnType<typeof work>)
  | {kind: 'nothing'};

function make(sources: OvalSources): Made {
  const {shapes, shared} = drawnFigures(sources.shapes);
  const ovals = shapes.map(ovalIn).filter((o): o is Oval => o !== null);
  if (ovals.length > 0) {
    return {kind: 'shapes', ovals, shapes, off: ovalsApart(shapes, shared)};
  }
  return sources.guides ? {kind: 'rough', ...work(sources)} : {kind: 'nothing'};
}

/** `press` is the press of the "Oval" button; each press reads the lasso afresh. */
export function OvalScreen({press}: {press: Press}): React.JSX.Element {
  const window = useWindowDimensions();
  const [subPage, setSubPage] = useState<'main' | 'layer' | 'help'>('main');
  const [page, setPage] = useState<PageInfo | null>(null);
  const [sources, setSources] = useState<OvalSources | null>(null);
  const [reading, setReading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [side, setSide] = useState<Side | null>(null);
  const [centre, setCentreState] = useState(centreMemory);
  const setCentre = (v: boolean) => {
    centreMemory = v;
    setCentreState(v);
  };
  const {shade, setShade, lineWidth, setLineWidth} = useLinePen();
  const steps = useSteps();
  const {step, setStep} = steps;
  const {openings, begin} = useOpenings();
  const layerRow = useLayerRow(page, setMessage);
  const {layers, recognition, layerPick, setLayerPick, newName, setNewName, isNote, layerChoice, layerTarget, layerVerdict, layerValue} = layerRow;
  const {closeAfterDraw, finishDraw} = useDrawEnd(openings, steps);
  const drawBar = useDrawBar(steps, busy ? 'draw' : reading ? 'read' : null, false);

  /** Where the main list was scrolled, so the "Layer" page and the help go back there. */
  const mainPlace = useRef(0);

  const open = () => {
    const stale = begin();
    mainPlace.current = 0;
    setSubPage('main');
    setMessage('');
    setSide(null);
    setPage(null);
    setSources(null);
    setStep(null);
    setReading(true);
    layerRow.reset();
    /** Only a rough oval has the page read: the band then says so. */
    const onPageRead = () => {
      if (!stale()) {
        setStep({stage: 'panel', label: READING_GUIDES, expected: 6, since: Date.now()});
      }
    };
    readCurrentPage()
      .then(async p => ({p, found: await readOvalSources(p, onPageRead)}))
      .then(
        ({p, found}) => {
          if (stale()) {
            return;
          }
          setReading(false);
          setPage(p);
          setSources(found);
          layerRow.read(p, stale, layerRow.startOnGuides);
        },
        (e: Error) => {
          if (!stale()) {
            setReading(false);
            setMessage(e.message);
          }
        },
      );
  };
  useOpenOnPress(press, open);

  const made = useMemo(() => (sources ? make(sources) : null), [sources]);
  /** The side picked, else the one whose oval lies closest to the rough one, which is the first. */
  const chosen = made?.kind === 'rough' ? (made.ovals.find(o => o.side === side) ?? made.ovals[0]) : undefined;
  /** The lines Draw adds, those of each oval together, cut to the page. */
  const perOval = useMemo(() => {
    const ovals = made?.kind === 'shapes' ? made.ovals : chosen ? [chosen.oval] : [];
    return ovals.map(oval => (page ? cutOval(centre ? oval : {points: oval.points, centreLines: [] as never}, [pageRect(page.size)]) : []));
  }, [made, chosen, centre, page]);
  const lines = useMemo(() => perOval.flat(), [perOval]);

  const noLayers = isNote && layers !== null && !layerVerdict.canDraw;
  const canDraw = !busy && lines.length > 0 && layerVerdict.canDraw && (!isNote || layerTarget !== null);

  const draw = async () => {
    if (!page) {
      return;
    }
    const opening = openings.current;
    setBusy(true);
    try {
      await whileAwake(holdMs(null), async () => {
        const drawn = await drawSegments(
          lines,
          page,
          null,
          {penColor: shade.penColor, penWidth: lineWidth},
          lines.map(() => shade.penColor),
          {widths: lines.map(() => lineWidth), parts: lines.map(() => 'oval'), layer: layerChoice, oldGuides: 'keep'},
        );
        await finishDraw(drawn, opening);
      });
    } catch (e) {
      console.log('PGLOG draw: failed: ' + (e as Error).message);
      await closeAfterDraw(opening);
    } finally {
      setBusy(false);
    }
  };

  if (subPage === 'help') {
    return <HelpPage title={PERSPECTIVE_HELP_TITLE} topics={OVAL_HELP} onBack={() => setSubPage('main')} />;
  }

  const onLayerPage = subPage === 'layer';
  const drawnOvals = perOval.filter(o => o.length > 0).length;
  const said =
    made?.kind === 'rough' ? (made.problem ?? READY_MESSAGE) : made?.kind === 'shapes' && drawnOvals > 0 ? (made.off ? offMessage : shapesMessage)(drawnOvals) : made ? NOTHING_MESSAGE : '';
  const band =
    busy || reading ? (
      <StatusBand text={step ? step.label : busy ? 'Drawing…' : READING_SELECTION} squares={drawBar()} lines={onLayerPage ? 1 : undefined} />
    ) : (
      <StatusBand text={message !== '' ? message : said} onHelp={() => setSubPage('help')} />
    );

  const box = {width: window.width - 2 * MARGIN, height: Math.round(window.height * PREVIEW_SHARE)};
  let preview: React.ReactNode = null;
  if (page && made && made.kind !== 'nothing') {
    const given = made.kind === 'rough' ? made.rough : made.shapes.map(s => [...s, s[0]]);
    const view = frameOf([...given, ...lines], pageRect(page.size), box);
    const seen = (from: Point[][]) => previewLines(from.map(points => ({points})) as Parameters<typeof previewLines>[0], view.frame, view.scale);
    preview = (
      <View testID="oval-preview" pointerEvents="none" style={[own.preview, {width: view.width, height: view.height}]}>
        {made.kind === 'rough' && <GuideLinesView segments={seen(made.guides.flatMap(g => clipCurve(g.points, view.frame)))} thickness={1} colour={GUIDE_GREY} testID="oval-guide" />}
        <GuideLinesView segments={seen(given)} thickness={2} colour={ROUGH_GREY} testID={made.kind === 'rough' ? 'oval-rough' : 'oval-shape'} />
        <GuideLinesView segments={seen(lines)} thickness={3} colour="#000000" testID="oval-corrected" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <DropDownHost>
        <TitleBar
          title={onLayerPage ? 'Layer' : busy ? 'Drawing…' : 'Oval Guides'}
          onBack={onLayerPage ? () => setSubPage('main') : undefined}
          leave={{label: 'Cancel', on: !busy, onPress: () => closeScreen()}}
          action={{label: 'Draw', on: canDraw, onPress: draw}}
        />
        {!onLayerPage || busy ? band : null}
        {onLayerPage ? (
          <LayerList
            layers={layers ?? []}
            pick={layerPick}
            newName={newName}
            onName={setNewName}
            onPick={picked => {
              setLayerPick(picked);
              if (picked !== 'new') {
                setSubPage('main');
              }
            }}
          />
        ) : (
          <ListWindow key={openings.current} place={mainPlace}>
            {preview}
            {lines.length > 0 && !noLayers && (
              <>
                {made?.kind === 'rough' && chosen && (
                  <SettingRow name="Lies on" description={LIES_ON_DESCRIPTION}>
                    <DropDown name="Lies on" value={chosen.side} choices={made.ovals.map(o => ({value: o.side, label: o.side === 'floor' && made.ceiling ? 'Ceiling' : SIDE_NAMES[o.side]}))} onChange={setSide} />
                  </SettingRow>
                )}
                <SettingRow name="Centre lines" description={CENTRE_DESCRIPTION} onPress={() => setCentre(!centre)}>
                  <Toggle on={centre} onPress={() => setCentre(!centre)} />
                </SettingRow>
                <SettingRow name="Line colour" description={ROW_DESCRIPTIONS.colour}>
                  <ColourSquares shade={shade} onPick={setShade} />
                </SettingRow>
                <SettingRow name="Line width" description={ROW_DESCRIPTIONS.width}>
                  <DropDown name="Line width" value={lineWidth} choices={LINE_WIDTH_CHOICES} onChange={setLineWidth} />
                </SettingRow>
                {isNote && layers && (
                  <SettingRow
                    name="Layer"
                    description={ROW_DESCRIPTIONS.layer}
                    onPress={() => {
                      if (!busy) {
                        setSubPage('layer');
                      }
                    }}>
                    <LayerValue value={layerValue} />
                  </SettingRow>
                )}
              </>
            )}
            {page && layerVerdict.message && (isNote || recognition) && <Text style={styles.found}>{layerVerdict.message}</Text>}
          </ListWindow>
        )}
      </DropDownHost>
    </View>
  );
}

const own = StyleSheet.create({
  preview: {alignSelf: 'center', marginTop: 16, overflow: 'hidden', borderWidth: LINE, borderColor: '#000000'},
});
