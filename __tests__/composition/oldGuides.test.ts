import {oldGuidesAction, oldGuideNumbers, type GuideTarget, type LayerElement} from '../../src/composition/plan';
import {pointInRegion} from '../../src/pixels';

describe('what a draw does about old guides', () => {
  it('makes the layer when it is new, and otherwise keeps or replaces', () => {
    expect(oldGuidesAction(false, 'replace')).toBe('make-layer');
    expect(oldGuidesAction(true, 'keep')).toBe('keep');
    expect(oldGuidesAction(true, 'replace')).toBe('replace');
  });
});

describe('old guides inside each target', () => {
  const pts = [{x: 110, y: 110}, {x: 190, y: 190}];
  const el = (num: number, userData: unknown): LayerElement => ({numInPage: num, layerNum: 1, userData, geometry: {points: pts}});
  const box: GuideTarget = {rect: {left: 100, top: 100, right: 200, bottom: 200}, region: null};
  it('removes an old guide that lies inside a target and belongs to this plugin', () => {
    expect(oldGuideNumbers([el(1, 'cg1|aaaaaa|thirds')], 1, [box], 'newnew')).toEqual([1]);
  });
  it('removes pen strokes and straight lines alike, and leaves a stroke whose points were not read', () => {
    const penStroke = (num: number, guidePoints?: typeof pts): LayerElement => ({numInPage: num, layerNum: 1, userData: 'cg1|aaaaaa|thirds', geometry: null, guidePoints});
    expect(oldGuideNumbers([el(1, 'cg1|aaaaaa|thirds'), penStroke(2, pts), penStroke(3), penStroke(4, [])], 1, [box], 'newnew')).toEqual([1, 2]);
    expect(oldGuideNumbers([penStroke(2, [pts[0], {x: 300, y: 190}])], 1, [box], 'newnew')).toEqual([]);
  });
  it('removes nothing of a drawing that was just made', () => {
    expect(oldGuideNumbers([el(1, 'cg1|newnew|thirds')], 1, [box], 'newnew')).toEqual([]);
  });
  it('a guide outside every target is kept, even when another target holds it', () => {
    const far: GuideTarget = {rect: {left: 500, top: 500, right: 600, bottom: 600}, region: null};
    expect(oldGuideNumbers([el(1, 'cg1|aaaaaa|thirds')], 1, [far], 'newnew')).toEqual([]);
    expect(oldGuideNumbers([el(1, 'cg1|aaaaaa|thirds')], 1, [far, box], 'newnew')).toEqual([1]);
  });
  it('keeps a guide that is inside the box but outside the panel cells of its target', () => {
    const cells = {cols: 0, rows: 0, cell: 4, cells: new Uint8Array(0)};
    const notInCells: GuideTarget = {rect: box.rect, region: cells};
    expect(pointInRegion(cells, {x: 110, y: 110})).toBe(false);
    expect(oldGuideNumbers([el(1, 'cg1|aaaaaa|thirds')], 1, [notInCells], 'newnew')).toEqual([]);
  });
});
