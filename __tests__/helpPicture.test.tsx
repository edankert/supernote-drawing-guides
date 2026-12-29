/**
 * TASK-0170: a figure of the shared help page may carry pictures, beside its lines and grey areas; a figure without one is
 * drawn as before.
 * @format
 */
import React from 'react';
import {Image, View} from 'react-native';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';
import {HelpPage, type HelpPicture} from '../src/HelpPage';

const source = {uri: 'file:///icon.png'};
const show = (picture: HelpPicture): ReactTestRenderer => {
  let tree!: ReactTestRenderer;
  act(() => {
    tree = create(<HelpPage title="Help" topics={[{name: 'Topic', figures: [{picture}]}]} onBack={() => {}} />);
  });
  return tree;
};
const frame = (tree: ReactTestRenderer) => tree.root.findAllByType(View).find(v => v.props.testID === 'help-picture')!;
const flat = (s: unknown): Record<string, unknown> => Object.assign({}, ...[s].flat(3).filter(Boolean));
const plain: HelpPicture = {width: 60, height: 60, lines: [{a: {x: 0, y: 0}, b: {x: 60, y: 0}, tone: 'ink'}], greys: [{left: 1, top: 2, width: 3, height: 4}]};

describe('a picture in a help figure', () => {
  it('is drawn at its place and size in its colour, over the grey areas and lines, without fading in', () => {
    const tree = show({...plain, images: [{source, left: 8, top: 9, width: 41, height: 41, tint: '#c8c8c8'}, {source, left: 8, top: 9, width: 41, height: 41}]});
    const images = tree.root.findAllByType(Image);
    expect(images.map(i => i.props.source)).toEqual([source, source]);
    expect(images.map(i => flat(i.props.style))).toEqual([
      {position: 'absolute', left: 8, top: 9, width: 41, height: 41, tintColor: '#c8c8c8'},
      {position: 'absolute', left: 8, top: 9, width: 41, height: 41},
    ]);
    expect(images.map(i => i.props.fadeDuration)).toEqual([0, 0]);
    const inside = frame(tree).findAll(n => n !== frame(tree) && (n.type === View || n.type === Image));
    expect(inside.map(n => (n.type === Image ? 'picture' : 'view'))).toEqual(['view', 'view', 'picture', 'picture']);
  });

  it('a figure without one holds only its grey areas and lines', () => {
    const tree = show(plain);
    expect(tree.root.findAllByType(Image)).toHaveLength(0);
    expect(frame(tree).findAll(n => n !== frame(tree) && n.type === View)).toHaveLength(2);
  });
});
