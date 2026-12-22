/** The black bar across the top of a page: ‹ drawn as a shape about as tall as ✕, and ✕ as before. */
import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {TitleBar} from '../../src/PanelPicker';

describe('the title bar', () => {
  let tree: TestRenderer.ReactTestRenderer;
  const button = (label: string) => tree.root.findAllByType(Pressable).find(p => p.props.accessibilityLabel === label);
  const textsIn = (node: TestRenderer.ReactTestInstance) => node.findAllByType(Text).map(t => [t.props.children].flat().join(''));
  const show = (bar: React.JSX.Element) =>
    act(() => {
      tree = TestRenderer.create(bar);
    });
  afterEach(() => act(() => tree.unmount()));

  it('the back icon is a drawn shape: no ‹ character, a 22 by 22 view with a 2-wide white left and bottom side, turned 45 degrees', () => {
    show(<TitleBar title="A page" onBack={() => {}} />);
    const back = button('Back')!;
    expect(textsIn(tree.root).join('')).not.toContain('‹');
    expect(textsIn(back)).toEqual([]);
    const icons = back.findAll(n => n.type === View && n.props.testID === 'back-icon');
    expect(icons).toHaveLength(1);
    const style = StyleSheet.flatten(icons[0].props.style);
    expect(style).toMatchObject({width: 22, height: 22, marginLeft: 8, borderLeftWidth: 2, borderBottomWidth: 2, borderColor: '#ffffff', transform: [{rotate: '45deg'}]});
    // Only the left and bottom sides are drawn.
    expect(style.borderTopWidth ?? 0).toBe(0);
    expect(style.borderRightWidth ?? 0).toBe(0);
    expect(style.borderWidth ?? 0).toBe(0);
  });

  it('the back button keeps the label Back and the 72-high tap area, and a tap calls onBack', () => {
    const onBack = jest.fn();
    show(<TitleBar title="A page" onBack={onBack} />);
    const back = button('Back')!;
    expect(button('Close')).toBeUndefined();
    expect(StyleSheet.flatten(back.props.style)).toMatchObject({height: 72, paddingHorizontal: 20});
    act(() => back.props.onPress());
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('✕ is unchanged and a tap calls onClose', () => {
    const onClose = jest.fn();
    show(<TitleBar title="A page" onClose={onClose} />);
    const close = button('Close')!;
    expect(button('Back')).toBeUndefined();
    expect(StyleSheet.flatten(close.props.style)).toMatchObject({height: 72, paddingHorizontal: 20});
    const x = close.findAllByType(Text);
    expect(x.map(t => t.props.children)).toEqual(['✕']);
    expect(StyleSheet.flatten(x[0].props.style)).toMatchObject({fontSize: 34, color: '#ffffff'});
    act(() => close.props.onPress());
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows the title in the middle of the bar', () => {
    show(<TitleBar title="A page" onClose={() => {}} />);
    const title = tree.root.findAllByType(Text).find(t => t.props.children === 'A page')!;
    expect(StyleSheet.flatten(title.props.style)).toMatchObject({textAlign: 'center', color: '#ffffff'});
  });
});
