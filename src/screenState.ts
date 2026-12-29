/**
 * What the guides screen, the fan screen and the oval screen do alike (TASK-0171): an opening for each press, the page's
 * layers and the one chosen, the squares of a read or a draw, the end of a draw, and the one line colour and width.
 * @format
 */

import {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import type {Press} from './buttons';
import {
  GUIDES_LAYER_NAME,
  LINE_COLOURS,
  LINE_WIDTH_DEFAULT,
  TEMPLATE_SECONDS_NATIVE,
  afterDrawLog,
  defaultLayerChoice,
  drawShare,
  freshLayerName,
  isNoteFile,
  layersVerdict,
  progressBar,
  resolveLayerChoice,
  type DrawStage,
  type Layer,
  type LayerChoice,
} from './plan';
import {PEN_COLOR, closeScreen, readLayers, setProgressListener, type DrawReport, type PageInfo} from './supernote';

/** Dark grey is the colour a screen opens with, since the first device run (light grey was too faint). */
const DEFAULT_SHADE = LINE_COLOURS.find(c => c.penColor === PEN_COLOR.darkGray) ?? LINE_COLOURS[0];
/** The last "Line colour", kept for as long as the plugin runs; dark grey until the user chooses another (TASK-0153). */
let shadeMemory = DEFAULT_SHADE;
/** The last "Line width" choice, in pen units, kept the same way; 0.05 until the user chooses another. */
let lineWidthMemory = LINE_WIDTH_DEFAULT;

/** The rows "Line colour" and "Line width", one memory for every screen that has them. */
export function useLinePen() {
  const [shade, setShadeState] = useState(shadeMemory);
  const setShade = (v: typeof DEFAULT_SHADE) => {
    shadeMemory = v;
    setShadeState(v);
  };
  const [lineWidth, setLineWidthState] = useState(lineWidthMemory);
  const setLineWidth = (v: number) => {
    lineWidthMemory = v;
    setLineWidthState(v);
  };
  return {shade, setShade, lineWidth, setLineWidth};
}

/**
 * Counts how many times the screen was opened. `begin` starts an opening and returns `stale`, true for an answer that comes
 * for an earlier opening or after the screen has gone; such an answer changes nothing.
 */
export function useOpenings() {
  const openings = useRef(0);
  useEffect(
    () => () => {
      openings.current += 1;
    },
    [],
  );
  const begin = useCallback(() => {
    openings.current += 1;
    const opening = openings.current;
    return () => opening !== openings.current;
  }, []);
  return {openings, begin};
}

/** Runs `open` when the screen first shows for a press and on every press after that, also of the same button. */
export function useOpenOnPress(press: Press | null, open: (id: number) => void): void {
  useLayoutEffect(() => {
    if (press) {
      open(press.id);
    }
    // open reads only refs and state setters, which do not change between renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [press?.n]);
}

/** The draw step running now, from the device code, and what the one bar of a read or a draw is worked out from. */
export function useSteps() {
  const [step, setStep] = useState<{stage: DrawStage; label: string; fraction?: number; expected?: number; since: number} | null>(null);
  /** Whether this draw reads the template, so the bar counts its share; and the fullest the bar has been, so it never goes back. */
  const drawRun = useRef({withTemplate: false, templateSeconds: TEMPLATE_SECONDS_NATIVE, peak: 0, full: false});
  const [, setTick] = useState(0);
  const redraw = useCallback(() => setTick(t => t + 1), []);
  useEffect(() => {
    setProgressListener((stage, label, fraction, expected) =>
      setStep(prev => ({stage, label, fraction, expected, since: prev && prev.label === label ? prev.since : Date.now()})),
    );
    return () => setProgressListener(null);
  }, []);
  return {step, setStep, drawRun, redraw};
}

/**
 * The squares for what is running now (`phase`): a read when the screen opens, a draw, or nothing. `withRemove` counts the
 * share of the step that takes old guides away. Returns the function that gives the bar.
 */
export function useDrawBar({step, setStep, drawRun, redraw}: ReturnType<typeof useSteps>, phase: 'read' | 'draw' | null, withRemove: boolean): () => string {
  useEffect(() => {
    drawRun.current = {withTemplate: false, templateSeconds: TEMPLATE_SECONDS_NATIVE, peak: 0, full: false};
    if (phase === null) {
      setStep(null);
      return;
    }
    // Redraw each second, so the bar of a slow device call keeps filling and never looks stuck.
    const id = setInterval(redraw, 1000);
    return () => clearInterval(id);
    // Only a change of phase starts the bar afresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);
  /** The one bar, filled for the whole of the read or the draw, not one bar per step (TASK-0046, TASK-0116). */
  return () => {
    if (drawRun.current.full) {
      return progressBar(1);
    }
    if (step?.stage === 'template') {
      drawRun.current.withTemplate = true;
      // The step says how long it expects: 1 s in the native module, 26 s once the JavaScript decode has taken over.
      drawRun.current.templateSeconds = step.expected ?? drawRun.current.templateSeconds;
    }
    // The read when the screen opens has its own bar, and the draw after it starts on an empty one (TASK-0116).
    const part = phase === 'read' ? 'read' : 'draw';
    const share = step
      ? drawShare(step.stage, step.fraction, (Date.now() - step.since) / 1000, step.expected ?? 1, drawRun.current.withTemplate, withRemove, drawRun.current.templateSeconds, part)
      : 0;
    drawRun.current.peak = Math.max(drawRun.current.peak, share);
    return progressBar(drawRun.current.peak);
  };
}

/** How every draw ends: the screen closes, unless it was opened again or has gone since the draw began. */
export function useDrawEnd(openings: {current: number}, {drawRun, redraw}: ReturnType<typeof useSteps>) {
  /** Fills the bar, waits a moment so it can be seen, and closes the plugin. */
  const closeAfterDraw = useCallback(
    async (opening: number) => {
      if (opening !== openings.current) {
        return;
      }
      // Show the bar full for a moment, so the draw visibly ends before the screen closes (Edwin: "the last block never filled").
      drawRun.current.full = true;
      redraw();
      await new Promise<void>(resolve => setTimeout(resolve, 700));
      if (opening === openings.current) {
        closeScreen();
      }
    },
    [openings, drawRun, redraw],
  );
  /**
   * Every draw closes the screen, whatever it reports (TASK-0149). What there is to say about it goes to the device log, also
   * a page read that went wrong (`readNotes`).
   */
  const finishDraw = useCallback(
    async (drawn: DrawReport, opening: number, readNotes: string[] = []) => {
      const logged = afterDrawLog(drawn, readNotes);
      if (logged) {
        console.log(logged);
      }
      await closeAfterDraw(opening);
    },
    [closeAfterDraw],
  );
  return {closeAfterDraw, finishDraw};
}

/** The page's layers, the one the "Layer" row has, and what that says about the draw. */
export function useLayerRow(page: PageInfo | null, onError: (message: string) => void) {
  const [layers, setLayers] = useState<Layer[] | null>(null);
  /** True for a real-time recognition note (getLayers answered 804): no layers, drawn on like a PDF (TASK-0104). */
  const [recognition, setRecognition] = useState(false);
  /** The layer row: the id of a layer the page has, or 'new' with the name typed in `newName`. */
  const [layerPick, setLayerPick] = useState<number | 'new'>('new');
  const [newName, setNewName] = useState(GUIDES_LAYER_NAME);
  /** Forgets the layers of the last opening. */
  const forget = () => {
    setLayers(null);
    setRecognition(false);
  };
  /** Reads the layers of the page; `onLayers` chooses the row's layer. */
  const read = (p: PageInfo, stale: () => boolean, onLayers: (found: Layer[] | null) => void) => {
    readLayers(p).then(
      ({layers: found, recognition: isRecognition}) => {
        if (stale()) {
          return;
        }
        setLayers(found);
        setRecognition(isRecognition);
        onLayers(found);
      },
      (e: Error) => (stale() ? undefined : onError(e.message)),
    );
  };
  /** The row starts on "Guides" every time the guides screen or the oval screen opens. */
  const startOnGuides = (found: Layer[] | null) => {
    const first = defaultLayerChoice(found ?? []);
    setLayerPick(first.kind === 'existing' ? first.layerId : 'new');
    setNewName(freshLayerName(found ?? []));
  };
  /** Forgets the layers and the row's choice too. */
  const reset = () => {
    forget();
    setLayerPick('new');
    setNewName(GUIDES_LAYER_NAME);
  };
  // A recognition note has no layers and draws like a PDF, so it counts as "not a note" for rows and for the draw.
  const isNote = page ? isNoteFile(page.filePath) && !recognition : true;
  const layerChoice: LayerChoice = layerPick === 'new' ? {kind: 'new', name: newName} : {kind: 'existing', layerId: layerPick};
  const layerTarget = layers ? resolveLayerChoice(layers, layerChoice) : null;
  const layerVerdict = layersVerdict(layers, isNote, recognition);
  const layerValue = layerPick === 'new' ? (newName.trim() === '' ? 'New layer' : newName.trim()) : (layerTarget?.name ?? '');
  return {layers, recognition, layerPick, setLayerPick, newName, setNewName, forget, reset, read, startOnGuides, isNote, layerChoice, layerTarget, layerVerdict, layerValue};
}
