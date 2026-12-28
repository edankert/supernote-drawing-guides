/** The `warning` of the status band in `src/PanelPicker.tsx` (TASK-0156). */
import React from 'react';
import {Text, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {PanelPicker, type PickerProps} from '../../src/PanelPicker';

const WARNING = 'Undo will not bring the removed guides back.';
const PROPS: PickerProps = {
  page: null,
  pictureUri: null,
  shades: [],
  outlines: [],
  message: 'No panel is under that tap.',
  busy: false,
  progress: 'Drawing 24 lines',
  searching: false,
  layersValue: 'Main Layer',
  rows: [],
  texts: {title: 'A Page', layersTitle: 'Panel Layers', layersRow: 'Panel layers', next: 'Draw', searching: 'Looking for the panel…'},
  onToggleRow: () => {},
  onTap: () => {},
  onPictureShown: () => {},
  onClose: () => {},
  onNext: () => {},
  nextEnabled: true,
};

/** The texts of the band of a page with these props. */
function band(props: Partial<PickerProps>): string[] {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(<PanelPicker {...PROPS} {...props} />);
  });
  const found = tree.root.findAll(n => n.type === View && n.props.testID === 'status-band')[0];
  const texts = found.findAllByType(Text).map(t => [t.props.children].flat().join(''));
  act(() => tree.unmount());
  return texts;
}

describe('the warning in the band of the picker', () => {
  it('is not there without one', () => {
    expect(band({})).toEqual(['No panel is under that tap.']);
    expect(band({warning: ''})).toEqual(['No panel is under that tap.']);
  });

  it('stands above the message', () => {
    expect(band({warning: WARNING})).toEqual(['!', WARNING, 'No panel is under that tap.']);
  });

  it('is left out while a panel is searched for, and while the page is read or drawn', () => {
    expect(band({warning: WARNING, searching: true})).toEqual(['Looking for the panel…']);
    expect(band({warning: WARNING, busy: true, squares: '■□'})).toEqual(['Drawing 24 lines', '■□']);
    expect(band({warning: WARNING, busy: true})).toEqual(['Drawing 24 lines']);
  });
});
