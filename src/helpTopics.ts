/**
 * The words and pictures of the two help pages, "Perspective Help" and "Composition Help" (FEAT-0022). A word in quotes is a
 * word of the screens, taken from the code where the code has it as a constant. Guides in a picture come from the plugin's
 * own maths, and the marks (`mark: true`) are lines `marks.ts` reads as the text says. All of it is worked out once, when
 * the plugin loads. Coordinates are screen units from a picture's top left.
 * @format
 */

import {spiralLines, largestOnCross, SPIRAL_DEFAULT} from './composition/guides';
import {CLEAR_BUTTON_LABEL, DRAW_BUTTON_LABEL, FIT_CHOICES, GUIDE_CHOICES, GUIDE_ROW_NAMES, GUIDES_BUTTON_LABEL, PANEL_LAYERS_ROW} from './composition/plan';
import {guideLines} from './guides';
import type {HelpLine, HelpPicture, HelpPoint, HelpTopic} from './HelpPage';
import {GUIDES_LAYER_NAME, OLD_GUIDES_CHOICES} from './plan';

export const PERSPECTIVE_HELP_TITLE = 'Perspective Help';
export const COMPOSITION_HELP_TITLE = 'Composition Help';

export type MarkedLine = HelpLine & {mark?: true};

type Box = {left: number; top: number; right: number; bottom: number};

const at = (x: number, y: number): HelpPoint => ({x, y});
const ink = (x0: number, y0: number, x1: number, y1: number): MarkedLine => ({a: at(x0, y0), b: at(x1, y1), tone: 'ink'});
const mark = (x0: number, y0: number, x1: number, y1: number): MarkedLine => ({...ink(x0, y0, x1, y1), mark: true});
const guide = (a: HelpPoint, b: HelpPoint): MarkedLine => ({a, b, tone: 'guide'});

/** The four sides of a rectangle, as `side` draws each. */
const sides = (r: Box, side: typeof ink): MarkedLine[] => [
  side(r.left, r.top, r.right, r.top),
  side(r.right, r.top, r.right, r.bottom),
  side(r.right, r.bottom, r.left, r.bottom),
  side(r.left, r.bottom, r.left, r.top),
];

/** A small cross of two straight lines. */
const cross = (p: HelpPoint): MarkedLine[] => [mark(p.x - 14, p.y - 14, p.x + 14, p.y + 14), mark(p.x - 14, p.y + 14, p.x + 14, p.y - 14)];

/** A lasso around a cross, dashed. */
const lasso = (p: HelpPoint): MarkedLine[] => {
  const ring = [at(p.x - 32, p.y - 18), at(p.x - 6, p.y - 30), at(p.x + 30, p.y - 22), at(p.x + 34, p.y + 14), at(p.x + 8, p.y + 30), at(p.x - 28, p.y + 22)];
  return ring.map((a, i): MarkedLine => ({a, b: ring[(i + 1) % ring.length], tone: 'lasso'}));
};

/** The perspective guides of one point inside a rectangle, as the draw works them out. */
const fan = (p: HelpPoint, r: Box, count: number): MarkedLine[] => {
  const {horizons, others} = guideLines([p], r, count);
  return [...horizons, ...others].map(s => guide(s.a, s.b));
};

const picture = (width: number, height: number, lines: MarkedLine[]): HelpPicture => ({width, height, lines});

const PANEL: Box = {left: 2, top: 2, right: 298, bottom: 198};
const POINT = at(120, 80);
const FRAME: Box = {left: 20, top: 15, right: 200, bottom: 135};
const FRAME_POINT = at(90, 65);
/** A box seen from a corner: its sides run to a point at each side of the picture. */
const BOX_LINES: MarkedLine[] = [
  mark(110, 60, 110, 140),
  mark(50, 51, 50, 107),
  mark(170, 51, 170, 107),
  mark(110, 60, 50, 51),
  mark(110, 140, 50, 107),
  mark(110, 60, 170, 51),
  mark(110, 140, 170, 107),
  mark(50, 51, 110, 46.15),
  mark(170, 51, 110, 46.15),
];

const PERSPECTIVE_GUIDES_BUTTON = 'Perspective guides';
const [REPLACE] = OLD_GUIDES_CHOICES;

export const PERSPECTIVE_HELP: HelpTopic[] = [
  {
    name: 'Draw guides from a cross',
    figures: [
      {picture: picture(300, 200, [...sides(PANEL, ink), ...cross(POINT), ...lasso(POINT)])},
      {picture: picture(300, 200, [...fan(POINT, PANEL, 16), ...sides(PANEL, ink), ...cross(POINT)])},
    ],
    steps: [
      'Draw a small cross with two straight lines, where the guides should meet.',
      'Select the cross with the lasso.',
      `Tap "${PERSPECTIVE_GUIDES_BUTTON}" in the lasso menu. It can be behind "⋯".`,
      `Change the settings if you like, then tap "${DRAW_BUTTON_LABEL}".`,
    ],
  },
  {
    name: 'Marks you can use',
    figures: [
      {picture: picture(220, 160, cross(at(110, 80))), text: 'One cross: one vanishing point, the point where the guides meet.'},
      {picture: picture(220, 160, [...cross(at(45, 70)), ...cross(at(175, 70))]), text: 'Two crosses: two vanishing points.'},
      {picture: picture(220, 160, BOX_LINES), text: 'A box in perspective: the plugin finds its vanishing points.'},
      {
        picture: picture(220, 160, [...fan(FRAME_POINT, FRAME, 12), ...sides(FRAME, mark), ...cross(FRAME_POINT)]),
        text: 'A frame around the marks: the guides stay inside it.',
      },
    ],
  },
  {
    name: 'A quick fan without marks',
    steps: ['Tap "Perspective" in the toolbar.', 'Tap "Draw Fan". The guides meet near the middle of the page.'],
  },
  {
    name: 'Keep the guides inside a panel',
    steps: [
      'In a note, the plugin looks for the panel around your marks.',
      'Tap "Panel edges" and tick the layers that hold the panel\'s border.',
      'A closed shape of straight lines stops the guides too. Untick its layer to let them through.',
      'Lines drawn with pen size 0.1 or 0.2 are never a border.',
      'With nothing ticked, the guides cover the whole page.',
    ],
  },
  {
    name: 'Change or remove guides',
    steps: [
      `To change them, select the same marks and draw again. In a note, "${REPLACE.label}" removes the old guides.`,
      'To remove them in a note, tap the Supernote\'s undo until they are gone.',
      `Then look in the Layers panel which layer is open: it can be "${GUIDES_LAYER_NAME}".`,
      `To hide them in a note, hide the layer "${GUIDES_LAYER_NAME}" in the Layers panel.`,
    ],
  },
];

// ---- Composition guides -------------------------------------------------------------------------------------------------

const PAGE: Box = {left: 2, top: 2, right: 198, bottom: 258};
const TOP: Box = {left: 14, top: 14, right: 186, bottom: 100};
const LEFT: Box = {left: 14, top: 112, right: 94, bottom: 246};
const RIGHT: Box = {left: 106, top: 112, right: 186, bottom: 246};
const PAGE_LINES: MarkedLine[] = [PAGE, TOP, LEFT, RIGHT].flatMap(r => sides(r, ink));

/** A spiral's lines as pieces. Its curve has hundreds of points, far more than a small picture shows: every few are kept. */
const spiral = (lines: {points: HelpPoint[]}[]): MarkedLine[] =>
  lines.flatMap(line => {
    const step = Math.max(1, Math.ceil((line.points.length - 1) / 40));
    const kept = line.points.filter((_, i) => i % step === 0 || i === line.points.length - 1);
    return kept.slice(1).map((b, i) => guide(kept[i], b));
  });

const CROSS_PANEL: Box = {left: 2, top: 2, right: 298, bottom: 198};
const EYE = at(200, 130);

const SPIRAL = GUIDE_CHOICES.find(g => g.value === 'spiral')!.label;
const ON_CROSS = FIT_CHOICES.find(c => c.value === 'onCross')!.label;

export const COMPOSITION_HELP: HelpTopic[] = [
  {
    name: 'Put guides in a panel',
    figures: [
      {picture: {...picture(200, 260, PAGE_LINES), greys: [{left: LEFT.left, top: LEFT.top, width: LEFT.right - LEFT.left, height: LEFT.bottom - LEFT.top}]}},
      {picture: picture(200, 260, [...spiral(spiralLines(LEFT)), ...PAGE_LINES])},
    ],
    steps: [
      'Tap a panel on the picture of the page. It turns grey.',
      `Tap "${GUIDES_BUTTON_LABEL}" and tick the guides you want.`,
      'Tap ‹ to go back.',
      `Tap "${DRAW_BUTTON_LABEL}".`,
    ],
  },
  {
    name: 'Several panels at once',
    steps: ['Tap each panel. A second tap takes a panel out again.', `Tap "${GUIDES_BUTTON_LABEL}". All selected panels get the guides you tick.`],
  },
  {
    name: 'A spiral that ends at your cross',
    figures: [
      {
        picture: picture(300, 200, [
          ...spiral(spiralLines(CROSS_PANEL, {...largestOnCross(CROSS_PANEL, EYE, SPIRAL_DEFAULT), eye: EYE}, {squares: true, shape: 'true'})),
          ...sides(CROSS_PANEL, ink),
          ...cross(EYE),
        ]),
      },
    ],
    steps: ['Draw a small cross in the panel with two straight lines.', `Tick "${SPIRAL}" for that panel.`, `Set "${GUIDE_ROW_NAMES.fit}" to "${ON_CROSS}".`],
  },
  {
    name: 'Change or remove guides',
    steps: [
      `Tap the panel, then "${GUIDES_BUTTON_LABEL}", to change them.`,
      `Tap the panel, then "${CLEAR_BUTTON_LABEL}", to remove them.`,
      `The page changes only when you tap "${DRAW_BUTTON_LABEL}".`,
    ],
  },
  {
    name: 'When a tap finds no panel',
    steps: ['A panel is an area closed in by straight lines.', `Tap "${PANEL_LAYERS_ROW}" and tick the layers that hold those lines.`, 'Lines drawn with pen size 0.1 or 0.2 do not count.', `When most of the page is outside the panels, tap "${GUIDES_BUTTON_LABEL}" for the whole page.`],
  },
];
