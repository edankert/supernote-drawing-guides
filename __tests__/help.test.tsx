/**
 * The "?" of the status band and the help pages on the three main screens (TASK-0135), with the device modules replaced.
 */
import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {StatusBand} from '../src/Look';

const flat = (n: TestRenderer.ReactTestInstance) => (StyleSheet.flatten(n.props.style) ?? {}) as Record<string, number | string>;

describe('the "?" of the status band', () => {
  let tree: TestRenderer.ReactTestRenderer;
  const show = (el: React.ReactElement) => act(() => {
    tree = TestRenderer.create(el);
  });
  const help = () => tree.root.findAllByType(Pressable).filter(q => q.props.accessibilityLabel === 'Help');
  const band = () => tree.root.findAll(n => n.type === View && n.props.testID === 'status-band')[0];
  afterEach(() => act(() => tree.unmount()));

  it('is a ring of 28 with a border of 2.5 and a "?" that does not follow the tablet\'s font size', () => {
    const pressed = jest.fn();
    show(<StatusBand text="Tap a panel." onHelp={pressed} />);
    const ring = help()[0].findAll(n => n.type === View && flat(n)?.borderRadius === 14)[0];
    expect(flat(ring)).toMatchObject({width: 28, height: 28, borderRadius: 14, borderWidth: 2.5, borderColor: '#000000'});
    const mark = help()[0].findByType(Text);
    expect([mark.props.children, mark.props.allowFontScaling, flat(mark).fontSize, flat(mark).fontWeight]).toEqual(['?', false, 22, '700']);
    act(() => help()[0].props.onPress());
    expect(pressed).toHaveBeenCalledTimes(1);
  });

  it('takes taps over the whole band, at least 57 wide from the right edge, and leaves the band as high as without it', () => {
    show(<StatusBand text="Tap a panel." onHelp={() => {}} />);
    const area = flat(help()[0]);
    const b = flat(band());
    // It reaches over the band's padding to the top, the bottom and the right edge.
    expect([area.marginTop, area.marginBottom, area.marginRight]).toEqual([-b.paddingVertical, -b.paddingVertical, -b.paddingHorizontal]);
    expect((area.paddingLeft as number) + 28 + (area.paddingRight as number)).toBeGreaterThanOrEqual(57);
    expect(area.paddingRight).toBe(30);
    expect([b.minHeight, b.flexDirection, b.alignItems]).toEqual([73, 'row', 'stretch']);
    // The ring's middle is level with the middle of the first line.
    expect((area.paddingTop as number) + 14).toBe((b.paddingVertical as number) + 13);
    // A long message wraps beside it.
    const message = band().findAllByType(Text)[0];
    expect([flat(message).flex, message.props.numberOfLines]).toEqual([1, undefined]);
  });

  it('is not there without onHelp, nor while the progress squares show', () => {
    show(<StatusBand text="Drawing…" />);
    expect(help()).toHaveLength(0);
    act(() => tree.update(<StatusBand text="Drawing 24 guides" squares="■□" onHelp={() => {}} />));
    expect(help()).toHaveLength(0);
  });
});
