/**
 * The words and pictures of the two help pages, "Perspective Help" and "Composition Help" (FEAT-0022). A word in quotes is a
 * word of the screens, taken from the code where the code has it as a constant. Guides in a picture come from the plugin's
 * own maths, and the marks (`mark: true`) are lines `marks.ts` reads as the text says. All of it is worked out once, when
 * the plugin loads. Coordinates are screen units from a picture's top left.
 * @format
 */

import {OVAL_BUTTON_NAME, PERSPECTIVE_BUTTON_NAME} from './buttons';
import {spiralLines, largestOnCross, SPIRAL_DEFAULT} from './composition/guides';
import {CLEAR_BUTTON_LABEL, DRAW_BUTTON_LABEL, FIT_CHOICES, GUIDE_CHOICES, GUIDE_ROW_NAMES, GUIDES_BUTTON_LABEL, PANEL_LAYERS_ROW, selectionText} from './composition/plan';
import {curvedGuides, guideLines} from './guides';
import type {HelpLine, HelpPicture, HelpPoint, HelpTopic} from './HelpPage';
import {ovalIn} from './ovals';
import {GUIDES_LAYER_NAME, LINES_CHOICES, OLD_GUIDES_CHOICES, TWO_POINTS_CHOICES} from './plan';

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

/** Curves as straight pieces. A curve has many points, far more than a small picture shows: at most `most` pieces of each are kept. */
const curves = (lines: HelpPoint[][], most: number): MarkedLine[] =>
  lines.flatMap(points => {
    const step = Math.max(1, Math.ceil((points.length - 1) / most));
    const kept = points.filter((_, i) => i % step === 0 || i === points.length - 1);
    return kept.slice(1).map((end, i) => guide(kept[i], end));
  });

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

/** The curved guides of these points inside the panel, as the draw works them out: fish-eye for one, the 4-point grid for two. */
const bent = (points: HelpPoint[]): MarkedLine[] => {
  const {horizons, others} = curvedGuides(points, PANEL, CURVED_COUNT, {twoPoints: 'ends'})!;
  return curves([...horizons, ...others], CURVED_PIECES);
};
/** "Number of lines" in the curved pictures, and the most pieces of one curve: few enough for a small picture. */
const CURVED_COUNT = 10;
const CURVED_PIECES = 12;
const FISH_EYE_POINT = at(150, 100);
const FOUR_POINT_PAIR = [at(54, 100), at(246, 100)];
const LINES_ROW = 'Lines';
const TYPE_ROW = 'Type';
const [, CURVED] = LINES_CHOICES;
const [, FOUR_POINT] = TWO_POINTS_CHOICES;

const [REPLACE] = OLD_GUIDES_CHOICES;

// ---- Ovals -------------------------------------------------------------------------------------------------------------

/** The most pieces of an oval in a picture: the help page keeps the number of views it draws modest. */
const OVAL_PIECES = 16;
/** The four lines of a square tile seen in one-point perspective: the slanted sides meet at (150, 10). */
const TILE = [at(110, 70), at(190, 70), at(260, 175), at(40, 175)];
const TILE_LINES: MarkedLine[] = TILE.map((p, i) => mark(p.x, p.y, TILE[(i + 1) % 4].x, TILE[(i + 1) % 4].y));
/** The oval of the tile with its two centre lines, as the draw works them out. */
const tileOval = ovalIn(TILE)!;
const OVAL_ON_TILE = [...curves([tileOval.points], OVAL_PIECES), ...tileOval.centreLines.map(([a, b]) => guide(a, b))];

/** Guides of one point, the floor square an oval lies in, and a hand's rough try at that oval. */
const OVAL_POINT = at(150, 40);
const OVAL_GUIDES = fan(OVAL_POINT, PANEL, 6);
const floorOval = ovalIn([at(108, 120), at(192, 120), at(215, 170), at(85, 170)])!;
const ROUGH_LINES: MarkedLine[] = curves(
  [floorOval.points.map((p, i) => {
    const wobble = 1.1 + 0.13 * Math.sin((3 * 2 * Math.PI * i) / (floorOval.points.length - 1) + 1);
    return at(floorOval.centre.x + 4 + wobble * (p.x - floorOval.centre.x), floorOval.centre.y - 2 + wobble * (p.y - floorOval.centre.y));
  })],
  OVAL_PIECES,
).map(l => ({...l, tone: 'ink'}));

const SQUARE_OVAL_TOPIC: HelpTopic = {
  name: 'An oval in a drawn square',
  figures: [{picture: picture(300, 200, [...OVAL_ON_TILE, ...TILE_LINES]), text: 'The square you draw, and the oval the plugin adds.'}],
  steps: [
    'Draw a square as it looks in perspective, from four straight lines joined into one shape.',
    'The four lines must stand for a square. A longer tile gives a stretched circle.',
    `Select the shape with the lasso, and tap "${OVAL_BUTTON_NAME}" in the lasso menu.`,
    `Tap "${DRAW_BUTTON_LABEL}". Each shape gets an oval and two centre lines. Your lines stay.`,
    'Beside tiles or a box, a level rectangle is the panel border and gets no oval.',
  ],
};

const ROUGH_OVAL_TOPIC: HelpTopic = {
  name: 'An oval from a rough one',
  figures: [{picture: picture(300, 200, [...OVAL_GUIDES, ...curves([floorOval.points], OVAL_PIECES), ...ROUGH_LINES]), text: 'Your rough oval in black, and the corrected oval in grey.'}],
  steps: [
    'Draw the guides first. A rough oval can only be put right on a page with straight guides.',
    'Draw one rough oval as a freehand pen stroke. Put all of it inside the lasso.',
    `Tap "${OVAL_BUTTON_NAME}" in the lasso menu. "Oval Guides" shows the corrected oval.`,
    `Check "Lies on", then tap "${DRAW_BUTTON_LABEL}". Your rough oval stays.`,
    "To remove an oval, tap the Supernote's undo right after the draw, or use the eraser.",
  ],
};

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
      `Tap "${PERSPECTIVE_BUTTON_NAME}" in the lasso menu. It can be behind "⋯".`,
      `Change the settings if you like, then tap "${DRAW_BUTTON_LABEL}".`,
    ],
  },
  {
    name: 'Marks you can use',
    figures: [
      {picture: picture(220, 160, cross(at(110, 80))), text: 'One cross: one vanishing point, the point where the guides meet.'},
      {picture: picture(220, 160, [...cross(at(45, 70)), ...cross(at(175, 70))]), text: 'Two crosses: two vanishing points.'},
      {
        picture: picture(220, 160, [...cross(at(40, 45)), ...cross(at(180, 45)), ...cross(at(110, 135))]),
        text: 'Three crosses: three vanishing points. A box seen from above or below can give three too.',
      },
      {picture: picture(220, 160, BOX_LINES), text: 'A box in perspective: the plugin finds its vanishing points.'},
      {
        picture: picture(220, 160, [...fan(FRAME_POINT, FRAME, 12), ...sides(FRAME, mark), ...cross(FRAME_POINT)]),
        text: 'A frame around the marks: the guides stay inside it.',
      },
    ],
    steps: ['Draw every mark with straight lines.'],
  },
  {
    name: 'Fish-eye and 4-point guides',
    figures: [
      {picture: picture(300, 200, [...bent([FISH_EYE_POINT]), ...sides(PANEL, ink), ...cross(FISH_EYE_POINT)]), text: 'One cross: fish-eye guides.'},
      {
        picture: picture(300, 200, [...bent(FOUR_POINT_PAIR), ...sides(PANEL, ink), ...FOUR_POINT_PAIR.flatMap(cross)]),
        text: 'Two crosses at the same height: a 4-point grid.',
      },
    ],
    steps: [
      `Select one cross, or two crosses at the same height, and tap "${PERSPECTIVE_BUTTON_NAME}" in the lasso menu.`,
      `Set "${LINES_ROW}" to "${CURVED.label}". The guides bend, as through a fish-eye lens.`,
      `With two crosses, set "${TYPE_ROW}" to "${FOUR_POINT.label}". Two more points are added, above and below.`,
    ],
  },
  {
    name: 'A quick fan without marks',
    steps: [`Tap "${PERSPECTIVE_BUTTON_NAME}" in the toolbar.`, 'Choose "Lines". "Curved" bends the guides as a fish-eye lens does.', '"Spokes" shows for "Curved", and "Bend" for bent spokes.', '"Vertical lines" (for "Straight") and "Floor grid" add lines.', 'Tap "Draw Fan". The guides meet near the middle of the page.'],
  },
  {
    name: 'Keep the guides inside a panel',
    steps: [
      'In a standard note, the plugin looks for the panel around your marks.',
      'Tap "Panel edges" and tick the layers that hold the panel\'s border.',
      'A closed shape of straight lines stops the guides too. Untick its layer to let them through.',
      'Lines drawn with pen size 0.1 or 0.2 are never a border.',
      'With nothing ticked, the guides cover the whole page.',
    ],
  },
  SQUARE_OVAL_TOPIC,
  ROUGH_OVAL_TOPIC,
  {
    name: 'Change or remove guides',
    steps: [
      `To change them, select the same marks and draw again. In a standard note, "${REPLACE.label}" removes the old guides.`,
      'To remove them in a note, tap the Supernote\'s undo right after the draw.',
      'Tap until the guides are gone. The first tap may change nothing.',
      `Then look in the Layers panel which layer is open: it can be "${GUIDES_LAYER_NAME}".`,
      `If undo does not remove them, hide the layer "${GUIDES_LAYER_NAME}" in the Layers panel of a standard note.`,
    ],
  },
];

/** The help of the oval screen: the same topics, with the two about ovals at the top. */
export const OVAL_HELP: HelpTopic[] = [ROUGH_OVAL_TOPIC, SQUARE_OVAL_TOPIC, ...PERSPECTIVE_HELP.filter(t => t !== ROUGH_OVAL_TOPIC && t !== SQUARE_OVAL_TOPIC)];

// ---- Composition guides -------------------------------------------------------------------------------------------------

const PAGE: Box = {left: 2, top: 2, right: 198, bottom: 258};
const TOP: Box = {left: 14, top: 14, right: 186, bottom: 100};
const LEFT: Box = {left: 14, top: 112, right: 94, bottom: 246};
const RIGHT: Box = {left: 106, top: 112, right: 186, bottom: 246};
const PAGE_LINES: MarkedLine[] = [PAGE, TOP, LEFT, RIGHT].flatMap(r => sides(r, ink));

const CROSS_PANEL: Box = {left: 2, top: 2, right: 298, bottom: 198};
const EYE = at(200, 130);

const SPIRAL = GUIDE_CHOICES.find(g => g.value === 'spiral')!.label;
const ON_CROSS = FIT_CHOICES.find(c => c.value === 'onCross')!.label;

export const COMPOSITION_HELP: HelpTopic[] = [
  {
    name: 'Put guides in a panel',
    figures: [
      {picture: {...picture(200, 260, PAGE_LINES), greys: [{left: LEFT.left, top: LEFT.top, width: LEFT.right - LEFT.left, height: LEFT.bottom - LEFT.top}]}},
      {picture: picture(200, 260, [...curves(spiralLines(LEFT).map(l => l.points), 40), ...PAGE_LINES])},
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
          ...curves(spiralLines(CROSS_PANEL, {...largestOnCross(CROSS_PANEL, EYE, SPIRAL_DEFAULT), eye: EYE}, {squares: true, shape: 'true'}).map(l => l.points), 40),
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
    steps: ['A panel is an area closed in by straight lines.', `Tap "${PANEL_LAYERS_ROW}" and tick the layers that hold those lines.`, 'Lines drawn with pen size 0.1 or 0.2 do not count.', `When most of the page is outside the panels, tap there until the row says "${selectionText(1, true)}".`, `Then tap "${GUIDES_BUTTON_LABEL}".`],
  },
];
