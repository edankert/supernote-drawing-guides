/**
 * The list of every page (TASK-0112): the bar "▼ More below" at its foot, and the empty room under its last row. Adapted
 * from supernote-composition-guides' __tests__/listWindow.test.tsx.
 */
import React from 'react';
import {ScrollView, StyleSheet, Text} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {MORE_BELOW_HEIGHT} from '../src/geometry';
import {LINE} from '../src/Look';
import {ListWindow} from '../src/ListWindow';

const MORE = '▼ More below';

describe('the list of a page', () => {
  let tree: TestRenderer.ReactTestRenderer;
  const list = () => tree.root.findByType(ScrollView);
  const bars = () => tree.root.findAllByType(Text).filter(t => t.props.children === MORE);
  const scrollTo = (y: number) => ({nativeEvent: {contentOffset: {x: 0, y}}});
  /** A window of 500 over 960 of rows and the empty room under them. */
  const lay = () =>
    act(() => {
      list().props.onLayout({nativeEvent: {layout: {x: 0, y: 0, width: 800, height: 500}}});
      list().props.onContentSizeChange(800, 960 + MORE_BELOW_HEIGHT);
    });

  beforeEach(() => {
    act(() => {
      tree = TestRenderer.create(
        <ListWindow>
          <Text>A row</Text>
        </ListWindow>,
      );
    });
  });
  afterEach(() => act(() => tree.unmount()));

  it('shows no bar before its sizes are known, or when its rows fit and only the empty room lies below', () => {
    expect(bars()).toHaveLength(0);
    act(() => {
      list().props.onLayout({nativeEvent: {layout: {x: 0, y: 0, width: 800, height: 500}}});
      list().props.onContentSizeChange(800, 500 + MORE_BELOW_HEIGHT);
    });
    expect(bars()).toHaveLength(0);
  });

  it('shows the bar while a row lies below, and takes it away when the last row is in view', () => {
    lay();
    expect(bars()).toHaveLength(1);
    act(() => list().props.onScroll(scrollTo(300)));
    expect(bars()).toHaveLength(1);
    act(() => list().props.onScroll(scrollTo(460)));
    expect(bars()).toHaveLength(0);
    act(() => list().props.onScroll(scrollTo(200)));
    expect(bars()).toHaveLength(1);
  });

  it('reads its place when a drag ends and when a glide stops', () => {
    lay();
    act(() => list().props.onScroll(scrollTo(300)));
    expect(bars()).toHaveLength(1);
    act(() => list().props.onMomentumScrollEnd(scrollTo(460)));
    expect(bars()).toHaveLength(0);
    act(() => list().props.onScrollEndDrag(scrollTo(100)));
    expect(bars()).toHaveLength(1);
  });

  it('keeps empty room as high as the bar under its last row', () => {
    expect(StyleSheet.flatten(list().props.contentContainerStyle).paddingBottom).toBe(MORE_BELOW_HEIGHT);
    lay();
    const bar = StyleSheet.flatten(bars()[0].parent!.props.style);
    expect(bar.height).toBe(MORE_BELOW_HEIGHT);
    expect(bar.position).toBe('absolute');
    expect(bar.bottom).toBe(0);
  });

  it('draws the bar white with a black line twice as thick as a row\'s across its top, so it reads as the edge of the list', () => {
    lay();
    const bar = StyleSheet.flatten(bars()[0].parent!.props.style);
    expect(bar.backgroundColor).toBe('#ffffff');
    // TASK-0177: the words in bold in the middle, under the thicker line.
    expect(bar.borderTopWidth).toBe(2 * LINE);
    expect(bar.alignItems).toBe('center');
    expect(StyleSheet.flatten(bars()[0].props.style)).toMatchObject({fontWeight: '600', fontSize: 20});
    expect(bar.borderTopColor).toBe('#000000');
    expect(bar.left).toBe(0);
    expect(bar.right).toBe(0);
  });
});
