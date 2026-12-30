/**
 * An open drop-down list on a tablet held sideways (TASK-0176): it lies inside the window, and one that is open while the
 * tablet is turned does not stay at the place its control had before. One that is longer than its space shows
 * "▼ More below" while a choice is hidden (TASK-0178).
 * @format
 */
import React from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {CHOICE_HEIGHT, DropDown, DropDownHost, listPlace} from '../src/DropDown';
import {LINE_WIDTH_CHOICES} from '../src/FormRows';
import {MORE_BELOW_HEIGHT} from '../src/geometry';
import {LINE} from '../src/Look';

/** The three windows of a tablet held sideways: the Manta, the A5X and the Nomad. */
const SIDEWAYS = [
  [1365, 1024],
  [1325, 994],
  [998, 749],
];

describe.each(SIDEWAYS)('in a window of %i x %i', (width, height) => {
  it.each([
    ['at the top', 90],
    ['in the middle', height / 2 - 26],
    ['at the foot', height - 52],
  ])('an open list lies inside it, for a row %s', (_name, y) => {
    for (const count of [2, 5, 20]) {
      const place = listPlace({x: width - 190, y, width: 160, height: 52}, {width, height}, count);
      const tall = Math.min(place.maxHeight, count * CHOICE_HEIGHT + 2);
      const top = place.top ?? height - place.bottom! - tall;
      expect(top).toBeGreaterThanOrEqual(0);
      expect(top + tall).toBeLessThanOrEqual(height);
      expect(width - place.right - place.width).toBeGreaterThanOrEqual(0);
    }
  });
});

it('closes an open list when the tablet is turned, and keeps the choice', async () => {
  const onChange = jest.fn();
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(
      <DropDownHost>
        <DropDown name="Line width" value={2} choices={[{value: 1, label: '0.1'}, {value: 2, label: '0.2'}]} onChange={onChange} />
        <Text>row</Text>
      </DropDownHost>,
    );
  });
  const host = () => tree.root.findAllByType(View)[0];
  const size = (width: number, height: number) => act(() => host().props.onLayout({nativeEvent: {layout: {width, height}}}));
  const lists = () => tree.root.findAll(n => n.type === View && n.props.testID === 'dropDown-list').length;
  size(1024, 1365);
  await act(async () => {
    await tree.root.findAll(n => n.props.accessibilityLabel === 'Line width')[0].props.onPress();
  });
  expect(lists()).toBe(1);
  // The same size again, or a lower window for a keyboard, leaves it open.
  size(1024, 1365);
  size(1024, 900);
  expect(lists()).toBe(1);
  size(1365, 1024);
  expect(lists()).toBe(0);
  expect(onChange).not.toHaveBeenCalled();
  act(() => tree.unmount());
});

describe('an open list that is longer than its space (TASK-0178)', () => {
  const MORE = '▼ More below';
  const count = LINE_WIDTH_CHOICES.length;
  /** The three upright and the three sideways windows. */
  const WINDOWS = [[1024, 1365], [994, 1325], [749, 998], ...SIDEWAYS];
  let tree: TestRenderer.ReactTestRenderer;
  afterEach(() => act(() => tree.unmount()));

  const bars = () => tree.root.findAll(n => n.type === Text && n.props.children === MORE);
  const list = () => tree.root.findByType(ScrollView);
  const room = () => StyleSheet.flatten(list().props.contentContainerStyle)?.paddingBottom ?? 0;
  const scrollTo = (y: number) => ({nativeEvent: {contentOffset: {x: 0, y}}});
  const maxHeight = () => StyleSheet.flatten(tree.root.findAll(n => n.type === View && n.props.testID === 'dropDown-list')[0].props.style).maxHeight as number;

  /** Opens "Line width" with its box `y` from the top of a window of this size. */
  const openAt = async (width: number, height: number, y: number, value: number = LINE_WIDTH_CHOICES[0].value) => {
    act(() => {
      tree = TestRenderer.create(
        <DropDownHost>
          <DropDown name="Line width" value={value} choices={LINE_WIDTH_CHOICES} onChange={() => {}} />
        </DropDownHost>,
      );
    });
    // On the tablet each view says where it is.
    const answer = (view: TestRenderer.ReactTestInstance, x: number, top: number, w: number, h: number) =>
      (view.instance.measureInWindow = (done: (...a: number[]) => void) => done(x, top, w, h));
    const host = tree.root.findAllByType(View)[0];
    answer(host, 0, 0, width, height);
    answer(tree.root.findAll(n => n.props.accessibilityLabel === 'Line width' && !!n.instance?.measureInWindow)[0], width - 190, y, 160, 52);
    act(() => host.props.onLayout({nativeEvent: {layout: {width, height}}}));
    await act(async () => {
      await tree.root.findAll(n => n.props.accessibilityLabel === 'Line width')[0].props.onPress();
    });
  };

  it.each(WINDOWS)('in a window of %i x %i shows the bar at once when the list is cut, and takes it away at the end', async (width, height) => {
    let cut = 0;
    for (const y of [90, Math.round(height / 2) - 26, height - 90]) {
      await openAt(width, height, y);
      const space = maxHeight();
      // By more than the 4 units that showsMoreBelow lets pass.
      const longer = count * CHOICE_HEIGHT - (space - 2 * LINE) > 4;
      // Before anything is measured.
      expect([y, bars().length, room()]).toEqual([y, longer ? 1 : 0, longer ? MORE_BELOW_HEIGHT : 0]);
      if (longer) {
        cut++;
        const window = space - 2 * LINE;
        const content = count * CHOICE_HEIGHT + MORE_BELOW_HEIGHT;
        act(() => {
          list().props.onLayout({nativeEvent: {layout: {width: 240, height: window}}});
          list().props.onContentSizeChange(240, content);
        });
        expect(bars()).toHaveLength(1);
        act(() => list().props.onScroll(scrollTo(content - window)));
        expect(bars()).toHaveLength(0);
        // At the end the last choice lies whole above where the bar was.
        expect(count * CHOICE_HEIGHT - (content - window)).toBeLessThanOrEqual(window - MORE_BELOW_HEIGHT);
      }
      act(() => tree.unmount());
    }
    // Sideways the list is longer than its space somewhere, or the test says nothing.
    if (width > height) {
      expect(cut).toBeGreaterThan(0);
    }
    await openAt(width, height, 90);
  });

  it.each(WINDOWS)('in a window of %i x %i opens with the chosen width in sight, each width in turn (TASK-0179)', async (width, height) => {
    for (const y of [90, Math.round(height / 2) - 26, height - 90]) {
      for (const [chosen, choice] of LINE_WIDTH_CHOICES.entries()) {
        await openAt(width, height, y, choice.value);
        const window = maxHeight() - 2 * LINE;
        const long = count * CHOICE_HEIGHT - window > 4;
        const start = list().props.contentOffset.y;
        const bar = long && count * CHOICE_HEIGHT - start - window > 4;
        const top = chosen * CHOICE_HEIGHT - start;
        // Whole, and above the bar when one shows.
        expect(top).toBeGreaterThanOrEqual(0);
        expect(top + CHOICE_HEIGHT).toBeLessThanOrEqual(window - (bar ? MORE_BELOW_HEIGHT : 0) + (long ? 0 : 4));
        // Never past the end, and no further down than the chosen one needs.
        expect(start).toBeLessThanOrEqual(long ? count * CHOICE_HEIGHT + MORE_BELOW_HEIGHT - window : 0);
        if (start > 0) {
          expect(top + CHOICE_HEIGHT).toBeGreaterThanOrEqual(window - MORE_BELOW_HEIGHT);
        }
        // The bar is right before anything is measured.
        expect(bars()).toHaveLength(bar ? 1 : 0);
        act(() => tree.unmount());
      }
    }
    await openAt(width, height, 90);
  });

  it('puts the list there once when its choices are laid out, should Android not have, and not again', async () => {
    const last = LINE_WIDTH_CHOICES[count - 1].value;
    await openAt(998, 749, 90, last);
    const start = list().props.contentOffset.y;
    expect(start).toBeGreaterThan(0);
    const view = tree.root.findAll(n => !!n.instance && typeof n.instance.scrollTo === 'function')[0];
    view.instance.scrollTo.mockClear();
    act(() => list().props.onScroll(scrollTo(0)));
    act(() => list().props.onContentSizeChange(240, count * CHOICE_HEIGHT + MORE_BELOW_HEIGHT));
    expect(view.instance.scrollTo.mock.calls).toEqual([[{y: start, animated: false}]]);
    // At the last choice the list is at its end.
    expect(bars()).toHaveLength(0);
    act(() => list().props.onContentSizeChange(240, count * CHOICE_HEIGHT + MORE_BELOW_HEIGHT));
    expect(view.instance.scrollTo).toHaveBeenCalledTimes(1);
  });

  it('reads its place when a drag ends and when a glide stops', async () => {
    await openAt(998, 749, 90);
    const end = count * CHOICE_HEIGHT + MORE_BELOW_HEIGHT - (maxHeight() - 2 * LINE);
    act(() => list().props.onMomentumScrollEnd(scrollTo(end)));
    expect(bars()).toHaveLength(0);
    act(() => list().props.onScrollEndDrag(scrollTo(0)));
    expect(bars()).toHaveLength(1);
  });

  it('draws the bar as the other lists do, inside the list, and it takes no taps', async () => {
    await openAt(998, 749, 90);
    const bar = tree.root.findAll(n => n.type === View && n.props.pointerEvents === 'none')[0];
    expect(StyleSheet.flatten(bar.props.style)).toMatchObject({position: 'absolute', left: 0, right: 0, bottom: 0, height: MORE_BELOW_HEIGHT, alignItems: 'center', borderTopWidth: 2 * LINE});
    expect(StyleSheet.flatten(bars()[0].props.style)).toMatchObject({fontSize: 20, fontWeight: '600'});
    let up = bar.parent;
    while (up && up.props.testID !== 'dropDown-list') {
      up = up.parent;
    }
    expect(up).not.toBeNull();
  });

  it('adds no bar and no room to a list that fits, or to one with no host', async () => {
    await openAt(1024, 1365, 90);
    expect([bars().length, room()]).toEqual([0, 0]);
    act(() => tree.unmount());
    act(() => {
      tree = TestRenderer.create(<DropDown name="Line width" value={LINE_WIDTH_CHOICES[0].value} choices={LINE_WIDTH_CHOICES} onChange={() => {}} />);
    });
    await act(async () => {
      await tree.root.findAll(n => n.props.accessibilityLabel === 'Line width')[0].props.onPress();
    });
    expect([bars().length, room()]).toEqual([0, 0]);
  });
});
