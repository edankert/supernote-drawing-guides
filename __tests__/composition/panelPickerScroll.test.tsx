/**
 * The picker screen on a smaller Supernote (TASK-0169): in a low window everything under the status band scrolls, and the
 * picture keeps a size that can be tapped. In a taller window nothing changed.
 * @format
 */
import React from 'react';
import {Dimensions, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {DropDown, DropDownHost} from '../../src/DropDown';
import {PanelPicker, SettingRow, type PickerProps} from '../../src/PanelPicker';
import {faults, measure, type HostNode, type Measured} from '../../test-support/measure';

const PAGE = {width: 1404, height: 1872};
const LONG = 'Draw puts guides in 12 panels and takes the old guides of 3 cleared panels away. Tap a panel to select it, or tap Guides to choose the guides for the selected panels before you draw.';
const WARNING = 'Undo will not work for this Draw, because old guides are removed through the file of the note.';

const onTap = jest.fn();
const picker = (more: Partial<PickerProps> = {}) => (
  <DropDownHost>
    <PanelPicker
      page={PAGE}
      pictureUri="file:///page.png"
      shades={[]}
      outlines={[]}
      message="Tap a panel to select it."
      onHelp={() => {}}
      busy={false}
      progress=""
      searching={false}
      layersValue="Template"
      rows={[]}
      texts={{title: 'Composition Guides', layersTitle: 'Panel Layers', layersRow: 'Panel Layers', next: 'Draw', searching: 'Looking for the panel…', layersDescription: 'The layers whose lines mark the edges of the panels.'}}
      onToggleRow={() => {}}
      onTap={onTap}
      onPictureShown={() => {}}
      onClose={() => {}}
      onNext={() => {}}
      nextEnabled
      underPicture={
        <View testID="selection-row" style={{marginHorizontal: 30, paddingVertical: 8, minHeight: 64}}>
          <Text style={{fontSize: 21}}>2 panels selected</Text>
        </View>
      }
      below={['Layer', 'Old guides', 'Line colour', 'Line width'].map(name => (
        <SettingRow key={name} name={name} description="The guide lines. White shows on dark areas.">
          {name === 'Line width' ? <DropDown name={name} value={1} choices={[{value: 1, label: '0.5'}, {value: 2, label: '1.0'}]} onChange={() => {}} /> : <Text>value</Text>}
        </SettingRow>
      ))}
      {...more}
    />
  </DropDownHost>
);

let tree: TestRenderer.ReactTestRenderer;
/** How far the list has been scrolled. */
let scrolled = 0;
let usual: ReturnType<typeof Dimensions.get>;
const windowOf = (width: number, height: number) => {
  const win = {width, height, scale: 1, fontScale: 1};
  Dimensions.set({window: win, screen: win});
};
beforeAll(() => {
  usual = Dimensions.get('window');
});
afterEach(() => {
  act(() => tree.unmount());
  Dimensions.set({window: usual, screen: usual});
  onTap.mockClear();
  scrolled = 0;
});

const seen = (width: number, height: number): Measured => measure(tree.toJSON() as unknown as HostNode, width, height);
const area = () => tree.root.findAll(n => n.type === View && n.props.testID === 'picture-area')[0];
const lists = () => tree.root.findAllByType(ScrollView).length;
/** Mounts the picker in a window and gives the picture the room worked out for it. */
const show = (width: number, height: number, more: Partial<PickerProps> = {}) => {
  windowOf(width, height);
  act(() => {
    tree = TestRenderer.create(picker(more));
  });
  const space = seen(width, height).places['picture-area'];
  act(() => area().props.onLayout({nativeEvent: {layout: {width: space.width, height: space.height}}}));
  return seen(width, height);
};
const scrollTo = (y: number) => {
  scrolled = y;
  act(() => tree.root.findAllByType(ScrollView)[0].props.onScroll({nativeEvent: {contentOffset: {y}}}));
};

describe('the picker in a low window', () => {
  it.each([
    ['as usual', {}],
    ['with a warning and a long message', {warning: WARNING, message: LONG}],
  ])('at 749 x 998, %s, scrolls everything under the band and keeps a picture of 337 x 449', (_, more) => {
    const page = show(749, 998, more);
    expect(lists()).toBe(1);
    expect(faults(page, 749, 998)).toEqual([]);
    const {width, height} = page.places.picture;
    expect([Math.round(width), Math.round(height)]).toEqual([337, 449]);
    expect(height).toBeGreaterThanOrEqual(0.4 * 998);
    // The title bar and the band stay where they are; the picture, the selection row and the rows scroll.
    const scrolls = (name: string) => page.texts.find(t => t.name === name)!.scrolls;
    expect(['Composition Guides', '2 panels selected', 'Line width'].map(scrolls)).toEqual([false, true, true]);
    expect(page.ids.find(i => i.name === 'status-band')!.scrolls).toBe(false);
    expect(page.ids.find(i => i.name === 'picture')!.scrolls).toBe(true);
  });

  it('takes a tap on the picture at the same page point after the page was scrolled', () => {
    show(749, 998);
    const tap = () => act(() => tree.root.findAll(n => n.type === Pressable && n.props.testID === 'picture')[0].props.onPress({nativeEvent: {locationX: 100, locationY: 200, timestamp: 5}}));
    tap();
    scrollTo(300);
    tap();
    expect(onTap.mock.calls[0]).toEqual(onTap.mock.calls[1]);
    const [point] = onTap.mock.calls[0];
    expect([Math.round(point.x), Math.round(point.y)]).toEqual([417, 834]);
  });

  it('opens a drop-down where its control is now, after the page was scrolled', async () => {
    show(749, 998);
    scrollTo(300);
    // On the tablet each view says where it is now; here the control has moved up by what was scrolled.
    const answer = (view: TestRenderer.ReactTestInstance, x: number, y: number, w: number, h: number) =>
      (view.instance.measureInWindow = (done: (...a: number[]) => void) => done(x, y - (y ? scrolled : 0), w, h));
    const control = tree.root.findAll(n => n.props.accessibilityLabel === 'Line width' && !!n.instance?.measureInWindow)[0];
    const host = tree.root.findAll(n => n.type === View && !!n.props.onLayout && n.props.testID === undefined)[0];
    answer(control, 500, 900, 160, 52);
    answer(host, 0, 0, 749, 998);
    act(() => host.props.onLayout({nativeEvent: {layout: {width: 749, height: 998}}}));
    await act(async () => {
      await tree.root.findAll(n => n.type === Pressable && n.props.accessibilityLabel === 'Line width')[0].props.onPress();
    });
    const list = tree.root.findAll(n => n.type === View && n.props.testID === 'dropDown-list')[0];
    const place = Object.assign({}, ...[list.props.style].flat(3).filter(Boolean)) as {top?: number};
    expect(place.top).toBe(900 - 300 + 52);
  });
});

/** Each control and text as name, left, top, width and height, rounded; measured on the layout before TASK-0169. */
const BEFORE: Record<number, (string | number)[][]> = {
  994: [['Cancel',0,0,121,72],['Draw',121,0,101,72],['Help',906,72,88,150],['',303,235,388,517],['Panel LayersTh',30,816,934,117],['Line width',544,1225,420,52],['Cancel',30,25,61,23],['Draw',151,25,41,23],['Composition Gu',393,0,208,26],['!',30,88,26,18],['Undo will not ',66,82,840,52],['Draw puts guid',30,134,876,78],['?',944,84,12,23],['2 panels selec',30,760,934,26],['Panel Layers',30,832,490,26],['The layers who',30,864,490,52],['Template',544,861,92,26],['›',650,850,22,48],['The guide line',30,981,490,26],['Old guides',30,1040,490,26],['The guide line',30,1072,490,26],['Line colour',30,1131,490,26],['The guide line',30,1163,490,26],['Line width',30,1222,490,26],['The guide line',30,1254,490,26],['0.5',559,1238,35,26],['▾',937,1238,12,26]],
  1024: [['Cancel',0,0,121,72],['Draw',121,0,101,72],['Help',936,72,88,150],['',303,235,418,557],['Panel LayersTh',30,856,964,117],['Line width',574,1265,420,52],['Cancel',30,25,61,23],['Draw',151,25,41,23],['Composition Gu',408,0,208,26],['!',30,88,26,18],['Undo will not ',66,82,870,52],['Draw puts guid',30,134,906,78],['?',974,84,12,23],['2 panels selec',30,800,964,26],['Panel Layers',30,872,520,26],['The layers who',30,904,520,52],['Template',574,901,92,26],['›',680,890,22,48],['The guide line',30,1021,520,26],['Old guides',30,1080,520,26],['The guide line',30,1112,520,26],['Line colour',30,1171,520,26],['The guide line',30,1203,520,26],['Line width',30,1262,520,26],['The guide line',30,1294,520,26],['0.5',589,1278,35,26],['▾',967,1278,12,26]],
};
const placesOf = (page: Measured) => [...page.taps, ...page.texts.filter(t => !['Layer', 'value'].includes(t.name))].map(t => [t.name.slice(0, 14), Math.round(t.at.left), Math.round(t.at.top), Math.round(t.at.width), Math.round(t.at.height)]);

describe('the band of the picker (TASK-0161)', () => {
  it.each([
    ['while the panel is searched', {searching: true}],
    ['while something runs', {busy: true, progress: 'Drawing…', squares: '■□'}],
  ])('is one line on "Panel Layers" %s, and two on the main page', (_, more) => {
    show(994, 1325);
    const height = () => StyleSheet.flatten(tree.root.findAll(n => n.type === View && n.props.testID === 'status-band')[0].props.style).minHeight;
    act(() => tree.root.findAllByType(SettingRow).find(r => r.props.name === 'Panel Layers')!.props.onPress());
    act(() => tree.update(picker(more)));
    expect(height()).toBe(47);
    act(() => tree.root.findAll(n => n.props.accessibilityLabel === 'Back' && !!n.props.onPress)[0].props.onPress());
    expect(height()).toBe(73);
  });
});

describe('the picker on a tablet held sideways, with a landscape page (TASK-0176)', () => {
  const WIDE = {width: 2560, height: 1920};
  it.each([
    [1365, 1024],
    [1325, 994],
    [998, 749],
  ])('at %i x %i shows the page whole, takes a tap at the right page point and leaves part of the rows in view', (width, height) => {
    const page = show(width, height, {page: WIDE, warning: WARNING, message: LONG});
    expect(faults(page, width, height)).toEqual([]);
    const picture = page.places.picture;
    const room = page.places['picture-area'];
    expect(picture.width / picture.height).toBeCloseTo(WIDE.width / WIDE.height, 2);
    expect(picture.left).toBeGreaterThanOrEqual(room.left);
    expect(picture.left + picture.width).toBeLessThanOrEqual(room.left + room.width);
    expect(picture.top + picture.height).toBeLessThanOrEqual(room.top + room.height);
    expect(page.texts.find(t => t.name === '2 panels selected')!.at.top).toBeLessThan(height);
    act(() => tree.root.findAll(n => n.type === Pressable && n.props.testID === 'picture')[0].props.onPress({nativeEvent: {locationX: picture.width * 0.75, locationY: picture.height * 0.25, timestamp: 5}}));
    const [point] = onTap.mock.calls[0];
    expect([Math.round(point.x), Math.round(point.y)]).toEqual([1920, 480]);
  });
});

describe('the picker in a taller window', () => {
  it.each([[994, 1325], [1024, 1365]])('at %i x %i has no scrolling list, also with a warning and a long message', (width, height) => {
    const page = show(width, height, {warning: WARNING, message: LONG});
    expect(lists()).toBe(0);
    expect(faults(page, width, height)).toEqual([]);
    expect(placesOf(page)).toEqual(BEFORE[width]);
  });
});
