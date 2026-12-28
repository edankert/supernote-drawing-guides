/**
 * Settings for each panel (TASK-0018): the settings of one panel, a new panel's copy, the spiral's Draw and Fit, Show for
 * each guide, the rows of the guide page and the main page, and which panel holds which settings.
 */
import {elementPoints} from '../../src/elementPoints';
import {
  CORNERS,
  PLUS_PX,
  cornerNearest,
  SPIRAL_DIRECTIONS,
  spiralFrame,
  spiralLines,
  type GuideLine,
  type SpiralChoice,
  type SpiralShape,
} from '../../src/composition/guides';
import type {Point, Rect} from '../../src/geometry';
import {emptyGrid} from '../../src/pixels';
import {
  CLEAR_ALL_BUTTON_LABEL,
  CLEAR_BUTTON_LABEL,
  DRAW_BUTTON_LABEL,
  GUIDES_BUTTON_LABEL,
  SEVERAL_PANELS_SENTENCE,
  GUIDE_CHOICES,
  GUIDE_PAGE_TITLE,
  GUIDE_ROW_DESCRIPTIONS,
  LINE_COLOURS,
  LINE_WIDTHS,
  MAIN_PAGE_ROWS,
  BUTTONS_ROW_DESCRIPTION_MAX,
  PANEL_LAYERS_DESCRIPTION,
  ROW_DESCRIPTION_MAX,
  SPIRAL_DRAW_CHOICES,
  WHITE_PEN,
  copyPanelSettings,
  defaultPanelSettings,
  drawSentence,
  drawState,
  fitChoices,
  guidePanelOf,
  guideRowChoices,
  guideRows,
  hasGuides,
  insideRect,
  leaveGuidePage,
  newPanelBook,
  newPanelSettings,
  panelSpiral,
  panelsGuideLines,
  roundGuideLines,
  settingsForTap,
  setupsByPanel,
  withSpiral,
  clearAll,
  clearSelected,
  CLEAR_FAILED_MESSAGE,
  NO_DRAWN_GUIDES,
  REMOVING_GUIDES_LABEL,
  clearOutcomeLine,
  drawFailedLine,
  drawnGuides,
  drawnGuidePoints,
  drawnNotCleared,
  clearedPanels,
  guidesToPaint,
  isCleared,
  paintThickness,
  previewThickness,
  PAINT_EXTRA,
  clipPaint,
  ownGuides,
  panelsOfGuides,
  stepShare,
  selectAt,
  PAGE_POINT,
  isPagePoint,
  oldGuideGroups,
  type ClearReport,
  type LayerElement,
  fitInUse,
  guidePageTitle,
  leaveGuidePageForSelection,
  selectionButtons,
  selectionHasCross,
  selectionInPanels,
  selectionText,
  settingsForSelection,
  toggleSelection,
  type PanelBook,
  type PanelSettings,
} from '../../src/composition/plan';
import type {Cross} from '../../src/panels';

/** A wide strip of a panel, about three times as wide as it is high, so True shape differs from Fill panel. */
const strip: Rect = {left: 168, top: 1299, right: 1826, bottom: 1854};
const whole = (bounds: Rect) => ({bounds, region: null});
const cross = (x: number, y: number): Cross => ({centre: {x, y}, refs: [1, 2]});
const settings = (change: Partial<PanelSettings> = {}): PanelSettings => ({...defaultPanelSettings(), ...change});
const spiralOnly = (spiral: Partial<PanelSettings['spiral']> = {}): PanelSettings => {
  const s = settings({guides: ['spiral']});
  s.spiral = {...s.spiral, ...spiral};
  return s;
};
/** The lines one panel puts down with its own settings, as the draw and the previews get them. */
const linesOf = (bounds: Rect, s: PanelSettings, crosses: Cross[] | null = null): GuideLine[] => panelsGuideLines([guidePanelOf(whole(bounds), s, crosses, null)]);
const eight: SpiralChoice[] = SPIRAL_DIRECTIONS.flatMap(direction => CORNERS.map(corner => ({corner, direction})));

describe('the settings of one panel', () => {
  it('start with Rule of thirds ticked and the options the plugin has always started with', () => {
    expect(defaultPanelSettings()).toEqual({
      guides: ['thirds'],
      show: {thirds: 'lines', golden: 'lines', grid: 'lines', triangles: 'lines'},
      flip: 'oneWay',
      grid: {across: 4, down: 4},
      ends: 'both',
      spiral: {draw: 'both', corner: 'bottomLeft', direction: 'long', fit: 'fill', size: 1, cornerByHand: false, directionByHand: false},
    });
  });
  it('give a fresh object each time, so one panel never changes another', () => {
    const a = defaultPanelSettings();
    a.grid.across = 9;
    a.guides.push('grid');
    expect(defaultPanelSettings().grid.across).toBe(4);
    expect(defaultPanelSettings().guides).toEqual(['thirds']);
  });
  it('mark Corner and Direction as set by hand when the user changes them', () => {
    const s = defaultPanelSettings();
    expect(withSpiral(s, {draw: 'squares'}).spiral).toMatchObject({draw: 'squares', cornerByHand: false, directionByHand: false});
    expect(withSpiral(s, {corner: 'topRight'}).spiral).toMatchObject({corner: 'topRight', cornerByHand: true, directionByHand: false});
    expect(withSpiral(s, {direction: 'short'}).spiral).toMatchObject({direction: 'short', cornerByHand: false, directionByHand: true});
    expect(s.spiral.cornerByHand).toBe(false);
  });
});

describe('a new panel starts with the settings of the panel set up last', () => {
  it("is the first panel's settings when no panel was set up yet", () => {
    expect(newPanelSettings(null, false)).toEqual(defaultPanelSettings());
    expect(newPanelSettings(null, true)).toEqual(defaultPanelSettings());
  });
  it('copies every tick and option, and leaves out the marks for Corner and Direction set by hand', () => {
    const last = withSpiral(settings({guides: ['spiral', 'grid'], grid: {across: 7, down: 3}, flip: 'both', ends: 'end'}), {corner: 'topRight', direction: 'short', draw: 'squares'});
    last.show.grid = 'points';
    const copy = newPanelSettings(last, false);
    expect(copy).toEqual({...last, spiral: {...last.spiral, cornerByHand: false, directionByHand: false}});
    expect(last.spiral.cornerByHand).toBe(true);
  });
  it('is a copy: changing it does not change the original, and the other way round', () => {
    const last = settings({guides: ['thirds', 'grid'], grid: {across: 5, down: 5}});
    const copy = newPanelSettings(last, false);
    copy.guides.push('spiral');
    copy.grid.across = 11;
    copy.show.thirds = 'points';
    copy.spiral.corner = 'topLeft';
    expect(last).toEqual(settings({guides: ['thirds', 'grid'], grid: {across: 5, down: 5}}));
    last.grid.down = 2;
    expect(copy.grid.down).toBe(5);
    expect(copyPanelSettings(last)).not.toBe(last);
  });
  it('turns On the cross into True shape in a panel with no cross to use, and keeps Size', () => {
    const last = spiralOnly({fit: 'onCross', size: 0.5});
    expect(newPanelSettings(last, false).spiral).toMatchObject({fit: 'true', size: 0.5});
    expect(newPanelSettings(last, true).spiral).toMatchObject({fit: 'onCross', size: 0.5});
  });
});

describe('a panel with no guide ticked', () => {
  it('gives no lines and does not count as having guides', () => {
    const none = settings({guides: []});
    expect(hasGuides(none)).toBe(false);
    expect(linesOf(strip, none)).toEqual([]);
    expect(hasGuides(settings())).toBe(true);
  });
  it('keeps Draw off, with no sentence, until a panel has a guide', () => {
    expect(drawState([])).toEqual({canDraw: false});
    expect(drawState([settings({guides: []})])).toEqual({canDraw: false});
    expect(drawState([settings({guides: []}), settings()])).toEqual({canDraw: true});
  });
});

describe('one function for the draw and every preview, with settings for each panel', () => {
  it('gives each panel only its own lines and pluses: thirds as points in one, Grid as lines in the other', () => {
    const left: Rect = {left: 100, top: 100, right: 700, bottom: 900};
    const right: Rect = {left: 800, top: 100, right: 1400, bottom: 900};
    const a = settings({guides: ['thirds']});
    a.show.thirds = 'points';
    const b = settings({guides: ['grid'], grid: {across: 3, down: 3}});
    const lines = panelsGuideLines([guidePanelOf(whole(left), a, null, null), guidePanelOf(whole(right), b, null, null)]);
    const inside = (r: Rect) => (l: GuideLine) => l.points.every(p => insideRect(p, r));
    const ofA = lines.filter(inside(left));
    const ofB = lines.filter(inside(right));
    expect(ofA.length + ofB.length).toBe(lines.length);
    // Thirds as points: 4 crossings, a plus of two lines at each.
    expect(ofA).toHaveLength(8);
    expect(ofA.every(l => l.part === 'thirds' && Math.hypot(l.points[1].x - l.points[0].x, l.points[1].y - l.points[0].y) <= PLUS_PX + 1)).toBe(true);
    // Grid 3 by 3 as lines: two lines down and two across, each the panel's full width or height.
    expect(ofB).toHaveLength(4);
    expect(ofB.every(l => l.part === 'grid')).toBe(true);
    expect(ofB.map(l => Math.hypot(l.points[1].x - l.points[0].x, l.points[1].y - l.points[0].y)).sort((x, y) => x - y)).toEqual([600, 600, 800, 800]);
  });
  it('shows each guide that has points as its own Show row says', () => {
    const s = settings({guides: ['thirds', 'golden']});
    s.show.golden = 'points';
    const lines = linesOf({left: 0, top: 0, right: 900, bottom: 900}, s);
    expect(lines.filter(l => l.part === 'thirds')).toHaveLength(4);
    expect(lines.filter(l => l.part === 'golden')).toHaveLength(8);
  });
});

describe("the spiral's Draw row", () => {
  const today = (rect: Rect, c: SpiralChoice, squares: boolean, shape: SpiralShape) => roundGuideLines(spiralLines(rect, c, {squares, shape}));
  it('has three choices, Spiral and squares first', () => {
    expect(SPIRAL_DRAW_CHOICES.map(c => c.label)).toEqual(['Spiral and squares', 'Spiral only', 'Squares only']);
    expect(defaultPanelSettings().spiral.draw).toBe('both');
  });
  it.each(['fill', 'true'] as const)('Spiral and squares and Spiral only give the lines of Squares on and off, for all 8 ways (%s)', shape => {
    const fit = shape === 'fill' ? 'fill' : 'true';
    for (const c of eight) {
      for (const rect of [strip, {left: 100, top: 100, right: 700, bottom: 1500}]) {
        expect(linesOf(rect, spiralOnly({...c, fit, draw: 'both'}))).toEqual(today(rect, c, true, shape));
        expect(linesOf(rect, spiralOnly({...c, fit, draw: 'spiral'}))).toEqual(today(rect, c, false, shape));
      }
    }
  });
  it('Squares only with Fill panel gives the 8 lines that cut the squares off, and no curve', () => {
    for (const c of eight) {
      const lines = linesOf(strip, spiralOnly({...c, draw: 'squares'}));
      expect(lines).toHaveLength(8);
      expect(lines.every(l => l.part === 'boxes' && l.points.length === 2)).toBe(true);
      expect(lines).toEqual(today(strip, c, true, 'fill').slice(1));
    }
  });
  it('Squares only with True shape adds the two free sides of the golden rectangle', () => {
    for (const c of eight) {
      const lines = linesOf(strip, spiralOnly({...c, draw: 'squares', fit: 'true'}));
      expect(lines).toHaveLength(8 + 2);
      expect(lines.some(l => l.part === 'spiral')).toBe(false);
      expect(lines).toEqual(today(strip, c, true, 'true').slice(1));
    }
  });
  it('Squares only with On the cross gives the squares and every side of the golden rectangle off the panel edge', () => {
    // A cross well inside the strip: the spiral on it touches no edge of the panel or only some.
    const at = {x: 700, y: 1500};
    const s = withSpiral(spiralOnly({draw: 'squares', fit: 'onCross', size: 0.5}), {corner: 'bottomLeft', direction: 'long'});
    const lines = linesOf(strip, s, [cross(at.x, at.y)]);
    const frame = spiralFrame(strip, {corner: 'bottomLeft', direction: 'long', eye: at, size: 0.5});
    const free = [frame.left - strip.left, strip.right - frame.right, frame.top - strip.top, strip.bottom - frame.bottom].filter(d => d >= 1).length;
    expect(free).toBe(4);
    expect(lines).toHaveLength(8 + 4);
    expect(lines.every(l => l.part === 'boxes')).toBe(true);
    const withCurve = linesOf(strip, {...s, spiral: {...s.spiral, draw: 'both'}}, [cross(at.x, at.y)]);
    expect(withCurve.slice(1)).toEqual(lines);
    expect(withCurve[0].part).toBe('spiral');
  });
});

describe("the spiral's Fit row", () => {
  const at = {x: 230, y: 1330};
  it('offers On the cross only in a panel with a cross the spiral can use', () => {
    expect(fitChoices(false).map(c => c.label)).toEqual(['Fill panel', 'True shape']);
    expect(fitChoices(true).map(c => c.label)).toEqual(['Fill panel', 'True shape', 'On the cross']);
    expect(defaultPanelSettings().spiral.fit).toBe('fill');
  });
  it('in a panel with no cross, On the cross draws as True shape', () => {
    expect(linesOf(strip, spiralOnly({fit: 'onCross'}), [])).toEqual(linesOf(strip, spiralOnly({fit: 'true'}), []));
    expect(panelSpiral(whole(strip), spiralOnly({fit: 'onCross'}), [], null)).toMatchObject({corner: 'bottomLeft', direction: 'long', cross: false, hasCross: false});
  });
  it('in a panel with a cross, the starting corner is the one nearest the cross, unless Corner was set by hand', () => {
    const near = panelSpiral(whole(strip), spiralOnly(), [cross(at.x, at.y)], null);
    expect(near).toMatchObject({cross: true, hasCross: true});
    expect(near.corner).toBe(cornerNearest(strip, 'long', at));
    expect(near.corner).not.toBe('bottomLeft');
    const byHand = panelSpiral(whole(strip), withSpiral(spiralOnly(), {corner: 'bottomRight'}), [cross(at.x, at.y)], null);
    expect(byHand.corner).toBe('bottomRight');
  });
  it('On the cross puts the eye on the cross and takes the largest spiral, unless Corner or Direction was set by hand', () => {
    const s = spiralOnly({fit: 'onCross', size: 0.75});
    const largest = panelSpiral(whole(strip), s, [cross(at.x, at.y)], null);
    expect(largest.spiral).toMatchObject({eye: at, size: 0.75});
    expect({corner: largest.corner, direction: largest.direction}).not.toEqual({corner: 'bottomLeft', direction: 'long'});
    const byCorner = panelSpiral(whole(strip), withSpiral(s, {corner: 'bottomLeft'}), [cross(at.x, at.y)], null);
    expect(byCorner).toMatchObject({corner: 'bottomLeft', direction: 'long'});
    const byDirection = panelSpiral(whole(strip), withSpiral(s, {direction: 'long'}), [cross(at.x, at.y)], null);
    expect(byDirection).toMatchObject({corner: 'bottomLeft', direction: 'long'});
  });
  it('Size changes the spiral only with On the cross', () => {
    const c = [cross(700, 1500)];
    expect(linesOf(strip, spiralOnly({fit: 'true', size: 0.5}), c)).toEqual(linesOf(strip, spiralOnly({fit: 'true', size: 1}), c));
    expect(linesOf(strip, spiralOnly({fit: 'onCross', size: 0.5}), c)).not.toEqual(linesOf(strip, spiralOnly({fit: 'onCross', size: 1}), c));
  });
});

describe("the guide page's rows", () => {
  const all = settings({guides: GUIDE_CHOICES.map(g => g.value)});
  const rowsOf = (s: PanelSettings, hasCross: boolean) => Object.fromEntries(guideRows(s, hasCross).map(g => [g.guide, g.rows.map(r => r.key + ':' + r.kind)]));
  it('lists the eight guides in order, each ticked guide with the rows that sit under it', () => {
    expect(guideRows(all, false).map(g => g.label)).toEqual(GUIDE_CHOICES.map(g => g.label));
    expect(rowsOf(all, false)).toEqual({
      thirds: ['show:buttons'],
      golden: ['show:buttons'],
      spiral: ['draw:dropDown', 'corner:dropDown', 'direction:buttons', 'fit:dropDown'],
      squares: ['ends:dropDown'],
      centre: [],
      triangles: ['flip:dropDown', 'show:buttons'],
      armature: [],
      grid: ['across:stepper', 'down:stepper', 'show:buttons'],
    });
  });
  it('gives an unticked guide no rows', () => {
    const rows = guideRows(settings({guides: ['grid']}), false);
    expect(rows.filter(g => g.ticked).map(g => g.guide)).toEqual(['grid']);
    expect(rows.filter(g => !g.ticked).every(g => g.rows.length === 0)).toBe(true);
  });
  it('shows Size only with On the cross in a panel with a cross; Fit is a drop-down also with two choices', () => {
    const onCross = spiralOnly({fit: 'onCross'});
    const spiralRows = (s: PanelSettings, hasCross: boolean) => guideRows(s, hasCross).find(g => g.guide === 'spiral')?.rows.map(r => r.key);
    expect(spiralRows(onCross, true)).toEqual(['draw', 'corner', 'direction', 'fit', 'size']);
    expect(spiralRows(onCross, false)).toEqual(['draw', 'corner', 'direction', 'fit']);
    expect(spiralRows(spiralOnly({fit: 'true'}), true)).toEqual(['draw', 'corner', 'direction', 'fit']);
    expect(guideRowChoices('fit', false)).toHaveLength(2);
    expect(guideRows(onCross, false).find(g => g.guide === 'spiral')?.rows.find(r => r.key === 'fit')?.kind).toBe('dropDown');
  });
  it('gives every drop-down three or more named choices, and every two-button row two', () => {
    for (const g of guideRows(all, true)) {
      for (const r of g.rows) {
        const choices = guideRowChoices(r.key, true);
        if (r.kind === 'dropDown') {
          expect(choices?.length).toBeGreaterThanOrEqual(3);
        } else if (r.kind === 'buttons') {
          expect(choices).toHaveLength(2);
        } else {
          expect(choices).toBeNull();
        }
      }
    }
  });
  it('keeps every row description to one line', () => {
    for (const text of Object.values(GUIDE_ROW_DESCRIPTIONS)) {
      expect(text.length).toBeLessThanOrEqual(ROW_DESCRIPTION_MAX);
    }
  });
  it('has its title, and the main page its Draw button', () => {
    expect(GUIDE_PAGE_TITLE).toBe('Guides For This Panel');
    expect(DRAW_BUTTON_LABEL).toBe('Draw');
  });
});

describe("the main page's rows", () => {
  it('are Layer, Old guides, Line width and Line colour', () => {
    expect(MAIN_PAGE_ROWS.map(r => [r.name, r.kind])).toEqual([
      ['Layer', 'page'],
      ['Old guides', 'buttons'],
      ['Line width', 'dropDown'],
      ['Line colour', 'swatches'],
    ]);
    expect(MAIN_PAGE_ROWS[1].choices.map(c => c.label)).toEqual(['Replace', 'Keep']);
  });
  it('each of the five main page rows has a description of 1 to 85 characters', () => {
    const descriptions = [PANEL_LAYERS_DESCRIPTION, ...MAIN_PAGE_ROWS.map(r => r.description)];
    expect(descriptions).toHaveLength(5);
    for (const text of descriptions) {
      expect(text.length).toBeGreaterThanOrEqual(1);
      expect(text.length).toBeLessThanOrEqual(ROW_DESCRIPTION_MAX);
      expect(text).not.toContain('\n');
    }
  });
  it('the Old guides description fits on one line beside its two buttons', () => {
    expect(MAIN_PAGE_ROWS[1].description).toBe('Replace removes the old guides in panels that get new ones.');
    const withButtons = MAIN_PAGE_ROWS.filter(r => r.kind === 'buttons');
    expect(withButtons.map(r => r.name)).toEqual(['Old guides']);
    expect(BUTTONS_ROW_DESCRIPTION_MAX).toBe(60);
    for (const row of withButtons) {
      expect([row.name, row.description.length <= BUTTONS_ROW_DESCRIPTION_MAX]).toEqual([row.name, true]);
    }
  });
  it('offer every line width in the drop-down, thinnest first', () => {
    expect(MAIN_PAGE_ROWS[2].choices).toEqual(LINE_WIDTHS.map(w => ({value: w.size, label: w.label})));
  });
  it('offer four colours, White last as pen colour 254 with an outline on its swatch', () => {
    expect(LINE_COLOURS.map(c => [c.label, c.penColor, c.outline])).toEqual([
      ['Black', 0, false],
      ['Dark grey', 157, false],
      ['Light grey', 201, false],
      ['White', 254, true],
    ]);
    expect(WHITE_PEN).toBe(254);
    expect(MAIN_PAGE_ROWS[3].choices.map(c => c.label)).toEqual(['Black', 'Dark grey', 'Light grey', 'White']);
  });
});

describe('which panel holds which settings', () => {
  // Three panels side by side; after a change of Panel layers the first two are one panel and the third is gone.
  const A: Rect = {left: 0, top: 0, right: 100, bottom: 100};
  const B: Rect = {left: 100, top: 0, right: 200, bottom: 100};
  const C: Rect = {left: 200, top: 0, right: 300, bottom: 100};
  const AB: Rect = {left: 0, top: 0, right: 200, bottom: 100};
  const keyIn = (rects: Rect[]) => (p: Point) => rects.find(r => insideRect(p, r)) ?? null;
  const before = keyIn([A, B, C]);
  const after = keyIn([AB]);
  const pa = {x: 50, y: 50};
  const pb = {x: 150, y: 50};
  const pc = {x: 250, y: 50};
  const thirds = settings({guides: ['thirds']});
  const grid = settings({guides: ['grid']});

  it('opens the first panel with Rule of thirds and each later new panel with the panel set up last', () => {
    let book = newPanelBook();
    expect(settingsForTap(book, pa, before, false)).toEqual(defaultPanelSettings());
    book = leaveGuidePage(book, pa, grid, before);
    expect(settingsForTap(book, pb, before, false)).toEqual(grid);
    book = leaveGuidePage(book, pb, thirds, before);
    expect(settingsForTap(book, pc, before, false)).toEqual(thirds);
    // A tap on a panel that has settings opens its own.
    expect(settingsForTap(book, {x: 60, y: 40}, before, false)).toEqual(grid);
  });
  it('does not count a panel left with nothing ticked as set up last, and keeps its own empty settings', () => {
    let book = leaveGuidePage(newPanelBook(), pa, grid, before);
    book = leaveGuidePage(book, pb, settings({guides: []}), before);
    expect(book.last).toEqual(grid);
    expect(settingsForTap(book, pc, before, false)).toEqual(grid);
    expect(settingsForTap(book, pb, before, false).guides).toEqual([]);
  });
  it('keeps the panel set up last into a later opening, with no panel holding settings', () => {
    const book = newPanelBook(leaveGuidePage(newPanelBook(), pa, grid, before).last);
    expect(book.setups).toEqual([]);
    expect(settingsForTap(book, pa, before, false)).toEqual(grid);
  });
  it("replaces a panel's settings when its page is left again, and keeps a copy that later changes do not reach", () => {
    const mine = settings({guides: ['grid']});
    let book = leaveGuidePage(newPanelBook(), pa, mine, before);
    book = leaveGuidePage(book, {x: 20, y: 20}, thirds, before);
    expect(book.setups).toHaveLength(1);
    mine.grid.across = 9;
    expect(settingsForTap(book, pa, before, false)).toEqual(thirds);
    const opened = settingsForTap(book, pa, before, false);
    opened.guides.push('spiral');
    expect(book.setups[0].settings.guides).toEqual(['thirds']);
  });
  it('gives two points that land in one panel the settings of the one set up last', () => {
    let book = leaveGuidePage(newPanelBook(), pb, grid, before);
    book = leaveGuidePage(book, pa, thirds, before);
    const {panels, outside} = setupsByPanel(book.setups, after);
    expect(panels).toHaveLength(1);
    expect(panels[0].key).toBe(AB);
    expect(panels[0].setup.settings).toEqual(thirds);
    expect(panels[0].setup.point).toEqual(pa);
    expect(outside.map(s => s.point)).toEqual([]);
    // The other order: the grid was set up last.
    const other = leaveGuidePage(leaveGuidePage(newPanelBook(), pa, thirds, before), pb, grid, before);
    expect(setupsByPanel(other.setups, after).panels[0].setup.settings).toEqual(grid);
    expect(settingsForTap(other, {x: 10, y: 10}, after, false)).toEqual(grid);
  });
  it('lets a merged panel with guides win over one left later with nothing ticked', () => {
    const book = leaveGuidePage(leaveGuidePage(newPanelBook(), pa, grid, before), pb, settings({guides: []}), before);
    expect(setupsByPanel(book.setups, after).panels[0].setup.settings).toEqual(grid);
  });
  it('keeps the settings of a point that is in no panel, and gives it no lines', () => {
    let book = leaveGuidePage(newPanelBook(), pa, thirds, before);
    book = leaveGuidePage(book, pc, grid, before);
    const {panels, outside} = setupsByPanel(book.setups, after);
    expect(panels.map(p => p.key)).toEqual([AB]);
    expect(outside).toHaveLength(1);
    expect(outside[0]).toMatchObject({point: pc, settings: grid});
    const lines = panelsGuideLines(panels.map(p => guidePanelOf(whole(p.key), p.setup.settings, null, null)));
    expect(lines.every(l => l.part === 'thirds' && l.points.every(q => insideRect(q, AB)))).toBe(true);
    // Back with the old ticks, the point is in a panel again and its settings are there.
    expect(setupsByPanel(book.setups, before).panels.map(p => p.setup.settings)).toEqual([thirds, grid]);
  });
});

describe('selecting panels on the main page (TASK-0024)', () => {
  // Three panels side by side; after a change of Panel layers the first two are one panel and the third is gone.
  const A: Rect = {left: 0, top: 0, right: 100, bottom: 100};
  const B: Rect = {left: 100, top: 0, right: 200, bottom: 100};
  const C: Rect = {left: 200, top: 0, right: 300, bottom: 100};
  const AB: Rect = {left: 0, top: 0, right: 200, bottom: 100};
  const keyIn = (rects: Rect[]) => (p: Point) => rects.find(r => insideRect(p, r)) ?? null;
  const before = keyIn([A, B, C]);
  const after = keyIn([AB]);
  const pa = {x: 50, y: 50};
  const pb = {x: 150, y: 50};
  const pc = {x: 250, y: 50};
  const outside = {x: 50, y: 500};
  const thirds = settings({guides: ['thirds']});
  const grid = settings({guides: ['grid']});
  const tapAll = (book: PanelBook, points: Point[], panelOf = before) => points.reduce((b, p) => toggleSelection(b, p, panelOf), book);
  /** A panel's cells on a page 300 by 100, so a cross counts only in the panel it lies in. */
  const cells = (r: Rect) => {
    const g = {cols: 75, rows: 25, cell: 4, cells: new Uint8Array(75 * 25)};
    for (let y = 0; y < 25; y++) {
      for (let x = 0; x < 75; x++) {
        g.cells[y * 75 + x] = insideRect({x: x * 4 + 2, y: y * 4 + 2}, r) ? 1 : 0;
      }
    }
    return g;
  };

  it('a tap on an unselected panel selects it; a second tap anywhere in the same panel takes it away', () => {
    let book = toggleSelection(newPanelBook(), pa, before);
    expect(book.selected).toEqual([pa]);
    book = toggleSelection(book, {x: 90, y: 10}, before);
    expect(book.selected).toEqual([]);
  });
  it('any number of panels can be selected, earliest first', () => {
    const book = tapAll(newPanelBook(), [pc, pa, pb]);
    expect(book.selected).toEqual([pc, pa, pb]);
    expect(toggleSelection(book, {x: 20, y: 20}, before).selected).toEqual([pc, pb]);
  });
  it('a tap outside every panel changes no selection', () => {
    const book = tapAll(newPanelBook(), [pa]);
    expect(toggleSelection(book, outside, before)).toBe(book);
  });
  it('with no layer ticked the whole page is one panel and a tap selects it', () => {
    const page = () => 'page';
    const book = toggleSelection(newPanelBook(), outside, page);
    expect(book.selected).toEqual([outside]);
    expect(toggleSelection(book, pc, page).selected).toEqual([]);
  });
  it('after a Panel layers change, a selected point in no panel leaves the selection and two points in one panel count once', () => {
    const book = tapAll(newPanelBook(), [pb, pa, pc]);
    expect(selectionInPanels(book, after).selected).toEqual([pb]);
    // Nothing changes when every point is still in its own panel.
    expect(selectionInPanels(book, before)).toBe(book);
  });
  it('a new opening starts with nothing selected; the panels\' guides are kept as today', () => {
    let book = leaveGuidePage(newPanelBook(), pa, grid, before);
    book = tapAll(book, [pa, pb]);
    const next = newPanelBook(book.last);
    expect(next.selected).toEqual([]);
    expect(next.setups).toEqual([]);
    expect(next.last).toEqual(grid);
  });
  it("the selection text is 'No panel selected', '1 panel selected', '3 panels selected'", () => {
    expect([0, 1, 3].map(n => selectionText(n))).toEqual(['No panel selected', '1 panel selected', '3 panels selected']);
  });
  it('Guides is off with nothing selected', () => {
    expect(selectionButtons(newPanelBook(), before).guides).toBe(false);
    expect(selectionButtons(tapAll(newPanelBook(), [pa]), before).guides).toBe(true);
  });
  it('the second button reads Clear with a selection and Clear all without', () => {
    expect(selectionButtons(newPanelBook(), before).second.label).toBe(CLEAR_ALL_BUTTON_LABEL);
    expect(selectionButtons(tapAll(newPanelBook(), [pa]), before).second.label).toBe(CLEAR_BUTTON_LABEL);
    expect([GUIDES_BUTTON_LABEL, CLEAR_BUTTON_LABEL, CLEAR_ALL_BUTTON_LABEL]).toEqual(['Guides', 'Clear', 'Clear All']);
  });
  it('Clear is off when no selected panel has a guide; Clear all is off when no panel has a guide', () => {
    let book = leaveGuidePage(newPanelBook(), pa, thirds, before);
    book = leaveGuidePage(book, pb, settings({guides: []}), before);
    expect(selectionButtons(book, before).second).toEqual({label: CLEAR_ALL_BUTTON_LABEL, on: true});
    expect(selectionButtons(tapAll(book, [pb, pc]), before).second).toEqual({label: CLEAR_BUTTON_LABEL, on: false});
    expect(selectionButtons(tapAll(book, [pb, pa]), before).second).toEqual({label: CLEAR_BUTTON_LABEL, on: true});
    expect(selectionButtons(newPanelBook(thirds), before).second).toEqual({label: CLEAR_ALL_BUTTON_LABEL, on: false});
    expect(selectionButtons(clearAll(book), before).second).toEqual({label: CLEAR_ALL_BUTTON_LABEL, on: false});
  });
  it('Clear sets the selected panels to nothing ticked, clears the selection and leaves other panels alone', () => {
    let book = leaveGuidePage(newPanelBook(), pa, thirds, before);
    book = leaveGuidePage(book, pb, grid, before);
    book = leaveGuidePage(book, pc, grid, before);
    // A tap anywhere in A selects it; its setup at another point is cleared.
    const cleared = clearSelected(tapAll(book, [{x: 10, y: 90}, pc]), before);
    expect(cleared.selected).toEqual([]);
    expect(cleared.setups.map(s => s.settings.guides)).toEqual([[], ['grid'], []]);
    // The other options stay, so only the ticks are gone.
    expect(cleared.setups[2].settings).toEqual({...grid, guides: []});
  });
  it('Clear all sets every panel to nothing ticked', () => {
    let book = leaveGuidePage(newPanelBook(), pa, thirds, before);
    book = leaveGuidePage(book, pb, grid, before);
    const cleared = clearAll(book);
    expect(cleared.setups.every(s => !hasGuides(s.settings))).toBe(true);
    expect(cleared.setups).toHaveLength(2);
  });
  it('Clear and Clear all leave the panel set up last unchanged', () => {
    let book = leaveGuidePage(newPanelBook(), pa, thirds, before);
    book = leaveGuidePage(book, pb, grid, before);
    expect(clearSelected(tapAll(book, [pb]), before).last).toEqual(grid);
    expect(clearAll(book).last).toEqual(grid);
    // A panel cleared opens with the panel set up last, as a panel never set up does.
    expect(settingsForSelection(tapAll(clearAll(book), [pa]), before, false)).toEqual(grid);
  });
  describe.each(['straight lines', 'pen strokes'])('with drawn guides that are %s', kind => {
    // ---- Clear and the guides already drawn on the note (TASK-0028) -----------------------------------------------------

    /** An element at these points as the plugin reads it: a straight line's in `geometry`, a pen stroke's in `guidePoints`. */
    const lies = (points: Point[]): LayerElement => (kind === 'straight lines' ? {geometry: {points}} : {geometry: null, guidePoints: points});
    /** A guide this plugin drew: tagged, across the middle of a rectangle, on a layer. */
    const drawnIn = (num: number, r: Rect, layerNum = 3, userData = 'cg1|aaaaaa|thirds'): LayerElement => ({
      numInPage: num,
      layerNum,
      userData,
      ...lies([{x: r.left + 10, y: (r.top + r.bottom) / 2}, {x: r.right - 10, y: (r.top + r.bottom) / 2}]),
    });
    const targetOf = (r: Rect) => ({rect: r, region: null});
    /** The targets of the selected points, as the page gives them: each point's panel. */
    const targetsOf = (book: PanelBook) => book.selected.map(p => before(p)).flatMap(r => (r ? [targetOf(r)] : []));

    it('Clear is on for a selected panel with guides drawn on the note and nothing set up; off for a panel with neither', () => {
      const guides = [drawnIn(1, A)];
      const onA = tapAll(newPanelBook(), [pa]);
      expect(selectionButtons(onA, before, drawnGuides(guides, 3, targetsOf(onA))).second).toEqual({label: CLEAR_BUTTON_LABEL, on: true});
      const onB = tapAll(newPanelBook(), [pb]);
      expect(selectionButtons(onB, before, drawnGuides(guides, 3, targetsOf(onB))).second).toEqual({label: CLEAR_BUTTON_LABEL, on: false});
      // Both selected: one with drawn guides is enough.
      const both = tapAll(newPanelBook(), [pb, pa]);
      expect(selectionButtons(both, before, drawnGuides(guides, 3, targetsOf(both))).second.on).toBe(true);
      // Without the drawn guides the rule is the one from before.
      expect(selectionButtons(onA, before).second.on).toBe(false);
    });
    it('Clear all is on when only drawn guides exist, with nothing set up in this opening', () => {
      const book = newPanelBook();
      expect(selectionButtons(book, before, drawnGuides([drawnIn(1, B)], 3, [])).second).toEqual({label: CLEAR_ALL_BUTTON_LABEL, on: true});
      expect(selectionButtons(book, before, drawnGuides([], 3, [])).second).toEqual({label: CLEAR_ALL_BUTTON_LABEL, on: false});
      expect(selectionButtons(book, before, NO_DRAWN_GUIDES).second.on).toBe(false);
    });
    it('guides on another layer than the picked one do not count, nor do lines without this plugin\'s tag', () => {
      const onA = tapAll(newPanelBook(), [pa]);
      const elsewhere = [drawnIn(1, A, 0), drawnIn(2, A, 3, ''), drawnIn(3, A, 3, 'cp1|aaaaaa|border')];
      expect(drawnGuides(elsewhere, 3, targetsOf(onA))).toEqual({inSelected: false, onLayer: false});
      expect(selectionButtons(onA, before, drawnGuides(elsewhere, 3, targetsOf(onA))).second.on).toBe(false);
      expect(selectionButtons(newPanelBook(), before, drawnGuides(elsewhere, 3, [])).second.on).toBe(false);
      // On layer 0 the first one counts; a layer not made yet holds none.
      expect(drawnGuides(elsewhere, 0, targetsOf(onA))).toEqual({inSelected: true, onLayer: true});
      expect(drawnGuides([drawnIn(1, A)], null, targetsOf(onA))).toEqual(NO_DRAWN_GUIDES);
    });
    it('a drawn guide that only partly lies in the selected panel does not count for it', () => {
      const across: LayerElement = {numInPage: 1, layerNum: 3, userData: 'cg1|aaaaaa|thirds', ...lies([{x: 50, y: 50}, {x: 150, y: 50}])};
      const onA = tapAll(newPanelBook(), [pa]);
      expect(drawnGuides([across], 3, targetsOf(onA))).toEqual({inSelected: false, onLayer: true});
    });
    it("ownGuides keeps only this plugin's tagged lines with a number and two points", () => {
      const els: LayerElement[] = [drawnIn(1, A), drawnIn(2, A, 3, ''), drawnIn(3, A, 3, 'cp1|aaaaaa|border'), {numInPage: 4, layerNum: 3, userData: 'cg1|aaaaaa|thirds', ...lies([{x: 1, y: 1}])}, {layerNum: 3, userData: 'cg1|aaaaaa|thirds', ...lies(elementPoints(drawnIn(5, A)) as Point[])}];
      expect(ownGuides(els).map(e => e.numInPage)).toEqual([1]);
    });
    it('Clear all finds one target for each panel that holds drawn guides on the picked layer, and none for a guide in no panel', () => {
      const guides = [drawnIn(1, A), drawnIn(2, A), drawnIn(3, C), drawnIn(4, B, 0), drawnIn(5, {left: 0, top: 400, right: 100, bottom: 500})];
      const panelAt = (p: Point) => {
        const r = before(p);
        return r ? {key: r, target: targetOf(r)} : null;
      };
      expect(panelsOfGuides(guides, 3, panelAt)).toEqual([targetOf(A), targetOf(C)]);
      expect(panelsOfGuides(guides, 0, panelAt)).toEqual([targetOf(B)]);
      expect(panelsOfGuides(guides, null, panelAt)).toEqual([]);
    });
    it("the bar of a Clear fills by time and stops at 90 % until the step's own progress is known", () => {
      expect(stepShare(undefined, 0, 3)).toBe(0);
      expect(stepShare(undefined, 1.5, 3)).toBeCloseTo(0.5);
      expect(stepShare(undefined, 30, 3)).toBe(0.9);
      expect(stepShare(0.95, 0, 3)).toBe(0.95);
    });

    // ---- Clear marks the panels; their drawn guides go at Draw (TASK-0029) ----------------------------------------------

    /** The buttons as the page works them out: a cleared panel's drawn guides no longer count. */
    const buttonsOf = (book: PanelBook, guides: LayerElement[]) =>
      selectionButtons(
        book,
        before,
        drawnNotCleared(guides, 3, book, before, p => {
          const r = before(p);
          return r ? targetOf(r) : null;
        }),
      );

    it('Clear marks a selected panel with drawn guides as cleared, and not one without; nothing else changes on the note', () => {
      const guides = [drawnIn(1, A)];
      const holds = (p: Point) => drawnGuides(guides, 3, [targetOf(before(p) as Rect)]).inSelected;
      const book = clearSelected(tapAll(newPanelBook(), [pa, pb]), before, holds);
      expect(book.selected).toEqual([]);
      expect(book.cleared).toEqual([pa]);
      expect(isCleared(book, {x: 10, y: 10}, before)).toBe(true);
      expect(isCleared(book, pb, before)).toBe(false);
      // Without the check (as before TASK-0029) nothing is marked.
      expect(clearSelected(tapAll(newPanelBook(), [pa]), before).cleared).toEqual([]);
    });
    it('Clear is off for a selected panel that is already cleared and has no set-up; on again once it has one', () => {
      const guides = [drawnIn(1, A)];
      const holds = () => true;
      const cleared = clearSelected(tapAll(newPanelBook(), [pa]), before, holds);
      expect(buttonsOf(tapAll(cleared, [pa]), guides).second).toEqual({label: CLEAR_BUTTON_LABEL, on: false});
      // A cleared panel given guides has a set-up, so Clear is on for it, and it stays cleared.
      const setUp = leaveGuidePage(cleared, pa, thirds, before);
      expect(isCleared(setUp, pa, before)).toBe(true);
      expect(buttonsOf(tapAll(setUp, [pa]), guides).second.on).toBe(true);
      // A panel with drawn guides that is not cleared still turns Clear on.
      expect(buttonsOf(tapAll(cleared, [pb]), [...guides, drawnIn(2, B)]).second.on).toBe(true);
    });
    it('Clear all marks every panel with drawn guides on the picked layer, and is then off', () => {
      const guides = [drawnIn(1, A), drawnIn(2, A), drawnIn(3, C), drawnIn(4, B, 0), drawnIn(5, {left: 0, top: 400, right: 100, bottom: 500})];
      expect(drawnGuidePoints(guides, 3, before).map(before)).toEqual([A, C]);
      expect(drawnGuidePoints(guides, null, before)).toEqual([]);
      const book = clearAll(leaveGuidePage(newPanelBook(), pb, thirds, before), before, drawnGuidePoints(guides, 3, before));
      expect(book.cleared.map(before)).toEqual([A, C]);
      expect(book.setups.every(s => !hasGuides(s.settings))).toBe(true);
      expect(buttonsOf(book, guides).second).toEqual({label: CLEAR_ALL_BUTTON_LABEL, on: false});
      // Before the Clear all it was on, for the drawn guides alone.
      expect(buttonsOf(newPanelBook(), guides).second).toEqual({label: CLEAR_ALL_BUTTON_LABEL, on: true});
    });
    it('Draw is on with only a cleared panel', () => {
      expect(drawState([], 1)).toEqual({canDraw: true});
      expect(drawState([settings({guides: []})], 1)).toEqual({canDraw: true});
      expect(drawState([settings({guides: []})], 0)).toEqual({canDraw: false});
    });
    it('the cleared panels count once each, and a point in no panel now is left out', () => {
      const book: PanelBook = {...newPanelBook(), cleared: [pa, pb, pc]};
      expect(clearedPanels(book, after)).toEqual([pa]);
      expect(clearedPanels(book, before)).toEqual([pa, pb, pc]);
    });
    it("the white paint covers exactly the cleared panels' drawn guides on the picked layer, a little wider than the line", () => {
      const wide: LayerElement = {...drawnIn(2, A), thickness: 576};
      const guides = [drawnIn(1, A), wide, drawnIn(3, B), drawnIn(4, A, 0), drawnIn(5, A, 3, '')];
      const paint = guidesToPaint(guides, 3, [targetOf(A)], 192);
      expect(paint.lines.map(l => l.points)).toEqual([elementPoints(drawnIn(1, A)), elementPoints(wide)]);
      expect(paint.penUnits).toBe(576);
      expect(guidesToPaint([drawnIn(1, A)], 3, [targetOf(A)], 192).penUnits).toBe(192);
      expect(guidesToPaint(guides, null, [targetOf(A)], 192).lines).toEqual([]);
      expect(guidesToPaint(guides, 3, [], 192).lines).toEqual([]);
      expect(paintThickness(576, 0.5)).toBe(previewThickness(576, 0.5) + PAINT_EXTRA);
    });
  });

  it('the whole page and a panel are not selected together, and a waiting tap only selects', () => {
    const key = (q: Point) => (isPagePoint(q) ? 'page' : q.x < 1000 ? 'a' : 'b');
    const one = {x: 500, y: 500};
    const two = {x: 1500, y: 500};
    const picked = [one, two].reduce((b, q) => selectAt(b, q, key), newPanelBook());
    expect(picked.selected).toEqual([one, two]);
    const page = selectAt(picked, PAGE_POINT, key);
    expect(page.selected).toEqual([PAGE_POINT]);
    expect(selectAt(page, one, key).selected).toEqual([one]);
    expect(selectAt(page, PAGE_POINT, key, true)).toBe(page);
    expect(selectAt(page, PAGE_POINT, key).selected).toEqual([]);
    expect(selectAt(page, one, () => null)).toBe(page);
  });

  it("a whole page's target takes a box's guides into its own group, so one lasso holds them all", () => {
    const guide = (num: number, x: number): LayerElement => ({layerNum: 3, numInPage: num, userData: 'cg1|aaaaaa|thirds', geometry: {points: [{x, y: 300}, {x, y: 600}]}});
    const box = {rect: {left: 200, top: 200, right: 800, bottom: 800}, region: null};
    const page = {rect: {left: 0, top: 0, right: 1920, bottom: 2560}, region: null};
    const region = emptyGrid({width: 1920, height: 2560});
    region.cells.fill(1);
    const groups = oldGuideGroups([guide(1, 400), guide(2, 1200)], 3, [{...box, region}, page], null);
    expect(groups.map(g => g.nums)).toEqual([[1, 2]]);
  });

  it('a Draw with only cleared panels writes its outcome to the log, as the page closes after it', () => {
    const ok: ClearReport = {removed: 4, failed: false, undo: 'works', reloaded: true, leftOnLayer: false, layerName: 'Guides'};
    expect(clearOutcomeLine(ok)).toBe('CGTIME draw: outcome: drew 0 lines, removed 4 old guides, undo works, reloaded yes, left on the guides layer no');
    expect(clearOutcomeLine({...ok, removed: 1, failed: true, undo: 'refused', reloaded: false, leftOnLayer: true})).toBe(
      'CGTIME draw: outcome: drew 0 lines, removed 1 old guides, some could not be removed, undo refused, reloaded no, left on the guides layer yes',
    );
    expect(drawFailedLine(CLEAR_FAILED_MESSAGE)).toBe('CGTIME draw: failed: ' + CLEAR_FAILED_MESSAGE);
  });

  it("the guide page title is 'Guides for this panel' for one panel and 'Guides for 3 panels' for three", () => {
    expect(guidePageTitle(1)).toBe('Guides For This Panel');
    expect(guidePageTitle(1)).toBe(GUIDE_PAGE_TITLE);
    expect(guidePageTitle(3)).toBe('Guides For 3 Panels');
    expect(guidePageTitle(1, true)).toBe('Guides For The Whole Page');
    expect([selectionText(1, true), selectionText(0, true)]).toEqual(['Whole page selected', 'Nothing selected']);
    expect([drawSentence(0, 0, 0, {drawn: true}), drawSentence(0, 0, 0, {cleared: true})]).toEqual(['Draws guides on the whole page.', 'Removes the guides from the whole page.']);
    expect([drawSentence(1, 0, 0, {drawn: true}), drawSentence(2, 1, 0, {drawn: true})]).toEqual([
      'Draws guides on the whole page and in 1 panel.',
      'Draws guides on the whole page and in 2 panels. Removes the guides from 1 panel.',
    ]);
    expect([drawSentence(0, 0, 0, {tap: 'page'}), drawSentence(0, 0, 0, {tap: 'either'}), drawSentence(0, 0, 1, {tap: 'page'})]).toEqual([
      'Tap the page to choose its guides.',
      'Tap the page or a panel to choose its guides.',
      'Tap "Guides" to choose its guides.',
    ]);
  });
  it('starting settings: the same settings when all selected panels share them; else the selected panel set up last with a guide; else a copy of the panel set up last anywhere, or the default', () => {
    // Nothing set up: the default.
    expect(settingsForSelection(tapAll(newPanelBook(), [pa, pb]), before, false)).toEqual(defaultPanelSettings());
    // The same settings, marks for Corner by hand included.
    const byHand = withSpiral(settings({guides: ['spiral']}), {corner: 'topRight'});
    let book = leaveGuidePage(newPanelBook(), pa, byHand, before);
    book = leaveGuidePage(book, pb, byHand, before);
    expect(settingsForSelection(tapAll(book, [pa, pb]), before, false)).toEqual(byHand);
    // Different settings: the one set up last with a guide, copied as for a new panel (no marks).
    book = leaveGuidePage(book, pc, grid, before);
    book = leaveGuidePage(book, pa, byHand, before);
    const started = settingsForSelection(tapAll(book, [pc, pa]), before, false);
    expect(started.guides).toEqual(['spiral']);
    expect(started.spiral.cornerByHand).toBe(false);
    expect(started.spiral.corner).toBe('topRight');
    // A selected panel with nothing ticked makes the settings differ, and never gives them.
    book = leaveGuidePage(book, pb, settings({guides: []}), before);
    expect(settingsForSelection(tapAll(book, [pb, pc]), before, false)).toEqual(grid);
    // No selected panel has a guide: a copy of the panel set up last anywhere.
    const none = clearSelected(tapAll(book, [pc]), before);
    expect(settingsForSelection(tapAll(none, [pb, pc]), before, false)).toEqual(newPanelSettings(book.last, false));
  });
  it('On the cross is offered when at least one selected panel has a usable cross', () => {
    // Two panels as cells of a grid: a cross only in the first.
    const withCross = {region: cells(A)};
    const without = {region: cells(B)};
    const crosses = [cross(50, 50)];
    expect(selectionHasCross([without], crosses, null)).toBe(false);
    expect(selectionHasCross([without, withCross], crosses, null)).toBe(true);
    expect(fitChoices(selectionHasCross([without, withCross], crosses, null)).map(c => c.value)).toContain('onCross');
    // The page opens with On the cross kept, and the panel without a cross draws it as True shape.
    const onCross = settings({guides: ['spiral']});
    onCross.spiral.fit = 'onCross';
    const opened = settingsForSelection(tapAll(newPanelBook(onCross), [pb, pa]), before, true);
    expect(opened.spiral.fit).toBe('onCross');
    expect(fitInUse(opened.spiral.fit, false)).toBe('true');
  });
  it('‹ gives each selected panel its own copy; Corner and Direction not set by hand stay each panel\'s own', () => {
    const book = tapAll(newPanelBook(), [pa, pc]);
    const s = settingsForSelection(book, before, true);
    s.guides = ['spiral'];
    const left = leaveGuidePageForSelection(book, s, before);
    expect(left.selected).toEqual([]);
    expect(left.setups.map(x => x.point)).toEqual([pa, pc]);
    expect(left.last).toEqual(s);
    left.setups[0].settings.grid.across = 9;
    expect(left.setups[1].settings.grid.across).toBe(s.grid.across);
    // Not set by hand: a cross in C sets its corner whatever corner was copied; A, with no cross, keeps the copied corner.
    const crosses = [cross(260, 70)];
    const shownIn = (r: Rect, x: PanelSettings) => panelSpiral({bounds: r, region: cells(r)}, x, crosses, null).corner;
    const copiedAs = (corner: PanelSettings['spiral']['corner']) => ({...s, spiral: {...s.spiral, corner}});
    const fromCross = shownIn(C, copiedAs('topLeft'));
    expect(shownIn(C, copiedAs('bottomRight'))).toBe(fromCross);
    expect(shownIn(C, left.setups[1].settings)).toBe(fromCross);
    expect(shownIn(A, left.setups[0].settings)).toBe(s.spiral.corner);
    expect(shownIn(A, copiedAs('topRight'))).toBe('topRight');
    // Set by hand on the page: every selected panel takes it.
    const hand = withSpiral(s, {corner: 'topLeft'});
    const both = leaveGuidePageForSelection(book, hand, before);
    expect(both.setups.map(x => shownIn(x.point === pa ? A : C, x.settings))).toEqual(['topLeft', 'topLeft']);
  });
  it('‹ with nothing ticked leaves the selected panels without guides', () => {
    let book = leaveGuidePage(newPanelBook(), pa, thirds, before);
    book = tapAll(book, [pa, pb]);
    const left = leaveGuidePageForSelection(book, settings({guides: []}), before);
    expect(setupsByPanel(left.setups, before).panels.every(p => !hasGuides(p.setup.settings))).toBe(true);
    expect(left.last).toEqual(thirds);
  });
  it('Draw draws every panel with guides, selected or not', () => {
    let book = leaveGuidePage(newPanelBook(), pa, thirds, before);
    book = leaveGuidePage(book, pb, grid, before);
    book = tapAll(book, [pa]);
    const drawn = setupsByPanel(book.setups, before).panels.filter(p => hasGuides(p.setup.settings));
    expect(drawn.map(p => p.key)).toEqual([A, B]);
    expect(drawState(drawn.map(p => p.setup.settings)).canDraw).toBe(true);
  });
  it('every new screen text is at most 85 characters', () => {
    const texts = [
      SEVERAL_PANELS_SENTENCE,
      GUIDES_BUTTON_LABEL,
      CLEAR_BUTTON_LABEL,
      CLEAR_ALL_BUTTON_LABEL,
      selectionText(0),
      selectionText(1),
      selectionText(99),
      guidePageTitle(1),
      guidePageTitle(99),
      REMOVING_GUIDES_LABEL,
    ];
    for (const text of texts) {
      expect(text.length).toBeLessThanOrEqual(ROW_DESCRIPTION_MAX);
    }
  });
});

describe('what the status band says when there is nothing to report (drawSentence)', () => {
  it.each([
    [0, 0, 0, 'Tap a panel to choose its guides.'],
    [0, 0, 1, 'Tap "Guides" to choose its guides.'],
    [0, 0, 3, 'Tap "Guides" to choose their guides.'],
    [1, 0, 0, 'Draws guides in 1 panel.'],
    [2, 0, 1, 'Draws guides in 2 panels.'],
    [0, 1, 0, 'Removes the guides from 1 panel.'],
    [0, 2, 2, 'Removes the guides from 2 panels.'],
    [2, 1, 0, 'Draws guides in 2 panels. Removes the guides from 1 panel.'],
  ])('%i drawn, %i cleared, %i selected: %s', (drawn, cleared, selected, sentence) => {
    expect(drawSentence(drawn, cleared, selected)).toBe(sentence);
  });
});

describe('the white paint cut off at a cleared panel (clipPaint)', () => {
  const piece = (ax: number, ay: number, bx: number, by: number) => ({line: 0, a: {x: ax, y: ay}, b: {x: bx, y: by}});

  it('counts each piece from its clip\'s top left, and gives no clip to a rectangle no piece reaches', () => {
    const rects = [{left: 100, top: 100, right: 200, bottom: 200}, {left: 500, top: 100, right: 600, bottom: 200}];
    expect(clipPaint([piece(50, 150, 250, 150)], 4, rects)).toEqual([{left: 100, top: 100, width: 100, height: 100, segments: [piece(-50, 50, 150, 50)]}]);
  });

  it('keeps the views few for a slanted panel of hundreds of rectangles: each holds only the pieces that reach it', () => {
    // 400 strips of 1 unit, each 2 to the right of the one above, and one short piece near the top and one upright line.
    const strips = Array.from({length: 400}, (_, i) => ({left: 2 * i, top: i, right: 2 * i + 300, bottom: i + 1}));
    const clips = clipPaint([piece(10, 10, 60, 10), piece(250, 0, 250, 400)], 3, strips);
    const views = clips.length + clips.reduce((n, c) => n + c.segments.length, 0);
    // The short piece reaches the strips within 3 of it, the upright line the 127 strips it can cross.
    expect(clips).toHaveLength(127);
    expect(views).toBeLessThan(300);
  });
});
