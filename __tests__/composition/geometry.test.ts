import {MORE_BELOW_HEIGHT, fitSize, showsMoreBelow, viewToPage} from '../../src/geometry';

describe('the picture of the page', () => {
  const page = {width: 1920, height: 2560};
  it('fits in its box and keeps its shape', () => {
    expect(fitSize(page, {width: 1000, height: 1000})).toEqual({width: 750, height: 1000});
    expect(fitSize(page, {width: 600, height: 1000})).toEqual({width: 600, height: 800});
    expect(fitSize(page, {width: 0, height: 1000})).toEqual({width: 0, height: 0});
  });
  it('a tap on it is a point on the page', () => {
    expect(viewToPage({x: 375, y: 500}, {width: 750, height: 1000}, page)).toEqual({x: 960, y: 1280});
    expect(viewToPage({x: 0, y: 0}, {width: 750, height: 1000}, page)).toEqual({x: 0, y: 0});
  });
  it('More below shows only while rows lie under the window', () => {
    expect(showsMoreBelow(1000, 500, 0)).toBe(true);
    expect(showsMoreBelow(1000, 500, 498)).toBe(false);
    expect(showsMoreBelow(400, 500, 0)).toBe(false);
  });
  it('the empty room under the last row does not count as a row', () => {
    // 960 px of rows and 40 px of room in a window of 500: the last row is in view at 460.
    expect(showsMoreBelow(1000, 500, 455)).toBe(true);
    expect(showsMoreBelow(1000, 500, 456)).toBe(false);
    expect(showsMoreBelow(1000, 500, 460)).toBe(false);
    expect(showsMoreBelow(1000, 500, 500)).toBe(false);
    // Rows that end exactly at the window's edge, or up to the tolerance below it, show no bar.
    expect(showsMoreBelow(500 + MORE_BELOW_HEIGHT, 500, 0)).toBe(false);
    expect(showsMoreBelow(504 + MORE_BELOW_HEIGHT, 500, 0)).toBe(false);
    expect(showsMoreBelow(505 + MORE_BELOW_HEIGHT, 500, 0)).toBe(true);
    // Without the room the whole list counts.
    expect(showsMoreBelow(1000, 500, 490, 0)).toBe(true);
    expect(showsMoreBelow(1000, 500, 496, 0)).toBe(false);
  });
  it('More below is off before the heights are known, and a pull past the top counts as the top', () => {
    expect(showsMoreBelow(0, 500, 0)).toBe(false);
    expect(showsMoreBelow(1000, 0, 0)).toBe(false);
    expect(showsMoreBelow(1000, 500, -30)).toBe(true);
  });
});
