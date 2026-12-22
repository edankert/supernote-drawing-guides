/**
 * The picker screen of a plugin that picks panels on a page: a picture of the page with the picked panels shaded, the
 * "Panel layers" list, and one full-width button. A caller may draw its own lines over the picture, put its own row
 * directly under the picture and its own rows under the "Panel layers" row, and ask for a tighter footer; without them
 * the screen is the plain picker. It also holds the parts every settings screen of the plugins uses: the
 * title bar, the setting row, the scrolling list and the tick. It has no device calls and no plugin words; the texts come
 * from the caller.
 * @format
 */

import React, {useRef, useState} from 'react';
import {Image, Pressable, ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent} from 'react-native';
import {MORE_BELOW_HEIGHT, fitSize, showsMoreBelow, viewToPage, type Point, type Rect, type Size} from './geometry';

/**
 * The black bar across the top: ✕ closes at the left on a main page, ‹ goes back at the left on a sub-page. The ‹ is
 * drawn as a shape (`styles.backIcon`), because a ‹ character is only as tall as a small letter and looks much smaller than ✕.
 */
export function TitleBar({title, onBack, onClose}: {title: string; onBack?: () => void; onClose?: () => void}): React.JSX.Element {
  return (
    <View style={styles.titleBar}>
      <Text style={styles.titleText} pointerEvents="none">
        {title}
      </Text>
      {onBack ? (
        <Pressable accessibilityLabel="Back" style={styles.barButton} onPress={onBack}>
          <View testID="back-icon" style={styles.backIcon} />
        </Pressable>
      ) : (
        <Pressable accessibilityLabel="Close" style={styles.barButton} onPress={onClose}>
          <Text style={styles.barIcon}>✕</Text>
        </Pressable>
      )}
    </View>
  );
}

/**
 * One full-width row: on the left the name with its description under it, on the right the control, centred on the row.
 * The control column is CONTROL_WIDTH wide unless `controlWidth` says otherwise: a row whose control is only a tick
 * passes TICK_SIZE, so its description can run up to the tick.
 */
export function SettingRow({
  name,
  description,
  bold,
  controlWidth,
  onPress,
  children,
}: {
  name: string;
  description?: string;
  bold?: boolean;
  /** The width of the control column; CONTROL_WIDTH when not given. */
  controlWidth?: number;
  onPress?: () => void;
  children?: React.ReactNode;
}): React.JSX.Element {
  const inner = (
    <>
      <View style={styles.settingText}>
        <Text style={[styles.settingName, bold && styles.settingNameBold]}>{name}</Text>
        {description ? <Text style={styles.settingDescription}>{description}</Text> : null}
      </View>
      {children ? <View style={[styles.settingControl, controlWidth !== undefined && {width: controlWidth}]}>{children}</View> : null}
    </>
  );
  return onPress ? (
    <Pressable style={styles.setting} onPress={onPress}>
      {inner}
    </Pressable>
  ) : (
    <View style={styles.setting}>{inner}</View>
  );
}

/**
 * A scrolling list that fills the space above the footer. While part of a row lies below its lower edge, the bar
 * "▼ More below" shows at its foot, under a line across the screen, so the bar reads as the edge of the list and not as a
 * label on a row. The list has empty room as high as the bar under its last row: at the end nothing lies in the bar's place.
 */
export function ListWindow({children}: {children: React.ReactNode}): React.JSX.Element {
  const sizes = useRef({content: 0, window: 0, y: 0});
  const [more, setMore] = useState(false);
  const update = () => setMore(showsMoreBelow(sizes.current.content, sizes.current.window, sizes.current.y));
  /** The end of a drag or of a glide. Android sends no last scroll event when a list stops, so the position is read here too. */
  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    sizes.current.y = e.nativeEvent.contentOffset.y;
    update();
  };
  return (
    <View style={styles.scroll}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.listEnd}
        scrollEventThrottle={100}
        onScrollEndDrag={settle}
        onMomentumScrollEnd={settle}
        onLayout={e => {
          sizes.current.window = e.nativeEvent.layout.height;
          update();
        }}
        onContentSizeChange={(_w, h) => {
          sizes.current.content = h;
          update();
        }}
        onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
          sizes.current.y = e.nativeEvent.contentOffset.y;
          update();
        }}>
        {children}
      </ScrollView>
      {more && (
        <View style={styles.moreBelow} pointerEvents="none">
          <Text style={styles.moreBelowText}>▼ More below</Text>
        </View>
      )}
    </View>
  );
}

/** The round black ✓ that marks the chosen row of a choice list. */
export function Tick(): React.JSX.Element {
  return (
    <View style={styles.tick}>
      <Text style={styles.tickText}>✓</Text>
    </View>
  );
}

/** One row of the "Panel layers" list. */
export type PickerRow = {key: string; label: string; ticked: boolean};

export type PickerProps = {
  /** The page's size in page pixels; null while the page is read. */
  page: Size | null;
  /** The file address of the picture, or null when there is none (the page is then drawn as an outline on white). */
  pictureUri: string | null;
  /** The picked panels' rectangles, in page pixels, shaded on the picture. */
  shades: Rect[];
  /** Where the panel lines are, in page pixels: drawn when there is no picture, so there is still something to tap in. */
  outlines: Rect[];
  /** The sentence above the Next button. */
  message: string;
  /** True while the page is read; the picture stays and taps are queued by the caller. */
  busy: boolean;
  /** The text shown on the busy line. */
  progress: string;
  /** True while the panel under a tap is looked for: the sentence `texts.searching` is shown above the Next button. */
  searching: boolean;
  /** The summary of the ticks, shown on the "Panel layers" row. */
  layersValue: string;
  rows: PickerRow[];
  /** `layersDescription`, when given, is the line under the name of the "Panel layers" row. */
  texts: {title: string; layersTitle: string; layersRow: string; next: string; searching: string; layersDescription?: string};
  onToggleRow: (key: string) => void;
  /** A tap on the picture: its page point, and the time the finger was lifted (the touch event's `timestamp`, in ms), when the event has one. */
  onTap: (p: Point, time?: number) => void;
  onPictureShown: (ok: boolean) => void;
  onClose: () => void;
  onNext: () => void;
  nextEnabled: boolean;
  /** Optional: drawn over the picture, given how many screen units one page pixel takes. Taps go through it. */
  renderOverPicture?: (scale: number) => React.ReactNode;
  /** Optional: rows under the "Panel layers" row, above the sentence and the button. */
  below?: React.ReactNode;
  /** Optional: a row directly under the picture, above the "Panel layers" row. */
  underPicture?: React.ReactNode;
  /**
   * Optional: a tighter footer, so the picture keeps more room. The sentence is one line high and grows to a second line
   * only when it needs one, and the button and the space under it are lower.
   */
  compactFooter?: boolean;
};

/** The picture of the page with the picked panels shaded, a row to open the layer ticks, a line of text and Next. */
export function PanelPicker(props: PickerProps): React.JSX.Element {
  const [layersOpen, setLayersOpen] = useState(false);
  const [box, setBox] = useState<Size | null>(null);
  const {page, pictureUri, shades, texts} = props;
  const shown = page && box ? fitSize(page, box) : null;
  const scale = page && shown && page.width > 0 ? shown.width / page.width : 1;
  const place = (r: Rect) => ({left: r.left * scale, top: r.top * scale, width: (r.right - r.left) * scale, height: (r.bottom - r.top) * scale});

  if (layersOpen) {
    return (
      <>
        <TitleBar title={texts.layersTitle} onBack={() => setLayersOpen(false)} />
        <ListWindow>
          {props.rows.map(r => (
            <SettingRow key={r.key} name={r.label} bold onPress={() => props.onToggleRow(r.key)}>
              {r.ticked && <Tick />}
            </SettingRow>
          ))}
        </ListWindow>
      </>
    );
  }

  return (
    <>
      <TitleBar title={texts.title} onClose={props.onClose} />
      <View style={styles.pictureArea} onLayout={e => setBox({width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height})}>
        {page && shown ? (
          <Pressable
            style={{width: shown.width, height: shown.height}}
            onPress={e => {
              if (page) {
                props.onTap(viewToPage({x: e.nativeEvent.locationX, y: e.nativeEvent.locationY}, shown, page), e.nativeEvent.timestamp);
              }
            }}>
            {pictureUri ? (
              <Image
                source={{uri: pictureUri}}
                style={{width: shown.width, height: shown.height}}
                resizeMode="contain"
                onLoad={() => props.onPictureShown(true)}
                onError={() => props.onPictureShown(false)}
              />
            ) : (
              <View pointerEvents="none" style={[styles.outline, {width: shown.width, height: shown.height}]} />
            )}
            {pictureUri ? null : props.outlines.map((r, i) => <View key={'o' + i} pointerEvents="none" style={[styles.ink, place(r)]} />)}
            {shades.map((r, i) => (
              <View key={i} pointerEvents="none" style={[styles.shade, place(r)]} />
            ))}
            {props.renderOverPicture ? (
              <View pointerEvents="none" style={[styles.over, {width: shown.width, height: shown.height}]}>
                {props.renderOverPicture(scale)}
              </View>
            ) : null}
          </Pressable>
        ) : (
          <Text style={styles.found}>{props.progress}</Text>
        )}
      </View>
      {props.underPicture}
      <View>
        <SettingRow name={texts.layersRow} description={texts.layersDescription} bold={false} onPress={() => setLayersOpen(true)}>
          <View style={styles.valueRow}>
            <Text style={styles.value}>{props.layersValue}</Text>
            <Text style={styles.chevron}>›</Text>
          </View>
        </SettingRow>
        {props.below}
      </View>
      <View style={[styles.footer, props.compactFooter && styles.footerCompact]}>
        <Text style={[styles.footerMessage, props.compactFooter ? styles.oneLine : styles.twoLines]} numberOfLines={2}>
          {props.busy ? props.progress : props.searching ? texts.searching : props.message}
        </Text>
        <Pressable style={[styles.button, props.compactFooter && styles.buttonCompact, !props.nextEnabled && styles.disabled]} disabled={!props.nextEnabled} onPress={props.onNext}>
          <Text style={styles.buttonText}>{texts.next}</Text>
        </Pressable>
      </View>
    </>
  );
}

/** The width of the control column at the right of every row. */
export const CONTROL_WIDTH = 420;
/** The width and height of the round ✓. */
export const TICK_SIZE = 36;

const styles = StyleSheet.create({
  titleBar: {height: 72, backgroundColor: '#000000', flexDirection: 'row', alignItems: 'center'},
  titleText: {position: 'absolute', left: 0, right: 0, textAlign: 'center', fontSize: 26, color: '#ffffff'},
  barButton: {paddingHorizontal: 20, height: 72, justifyContent: 'center'},
  barIcon: {fontSize: 34, color: '#ffffff'},
  // ‹ as a square's left and bottom sides, turned 45 degrees, so it is about as tall as ✕.
  backIcon: {width: 22, height: 22, marginLeft: 8, borderLeftWidth: 2, borderBottomWidth: 2, borderColor: '#ffffff', transform: [{rotate: '45deg'}]},
  scroll: {flex: 1},
  // The bar "▼ More below" and the empty room under a list's last row have the same height.
  moreBelow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: MORE_BELOW_HEIGHT,
    justifyContent: 'center',
    paddingHorizontal: 28,
    backgroundColor: '#ffffff',
    borderTopWidth: 2,
    borderTopColor: '#000000',
  },
  listEnd: {paddingBottom: MORE_BELOW_HEIGHT},
  moreBelowText: {fontSize: 20, color: '#000000'},
  found: {fontSize: 20, color: '#000000', marginHorizontal: 28, marginTop: 16},
  setting: {marginHorizontal: 28, paddingVertical: 16, borderBottomWidth: 2, borderBottomColor: '#000000', flexDirection: 'row', alignItems: 'flex-start'},
  settingText: {flex: 1, marginRight: 24, minHeight: 44, justifyContent: 'center'},
  settingControl: {alignSelf: 'center', width: CONTROL_WIDTH, alignItems: 'flex-end'},
  settingName: {fontSize: 24, color: '#000000'},
  settingNameBold: {fontWeight: '600'},
  settingDescription: {fontSize: 19, lineHeight: 26, color: '#000000', marginTop: 6},
  value: {fontSize: 22, color: '#000000'},
  valueRow: {flexDirection: 'row', alignItems: 'center', gap: 14},
  chevron: {fontSize: 40, color: '#000000', marginTop: -6},
  tick: {width: TICK_SIZE, height: TICK_SIZE, borderRadius: TICK_SIZE / 2, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center'},
  tickText: {fontSize: 22, fontWeight: '700', color: '#ffffff'},
  pictureArea: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff', marginHorizontal: 28, marginTop: 12},
  outline: {borderWidth: 2, borderColor: '#000000', backgroundColor: '#ffffff'},
  // No border: a slanted panel is shaded by hundreds of thin rectangles, and their borders would fill it with black.
  shade: {position: 'absolute', backgroundColor: 'rgba(0, 0, 0, 0.3)'},
  ink: {position: 'absolute', backgroundColor: '#000000'},
  over: {position: 'absolute', left: 0, top: 0, overflow: 'hidden'},
  // Always two lines high, so the picture keeps its size when the message changes.
  twoLines: {minHeight: 56, lineHeight: 28},
  // The tighter footer: one line high unless the sentence needs a second.
  oneLine: {minHeight: 28, lineHeight: 28, marginBottom: 8},
  footer: {paddingHorizontal: 28, paddingTop: 12, paddingBottom: 28, backgroundColor: '#ffffff'},
  footerCompact: {paddingTop: 8, paddingBottom: 20},
  footerMessage: {fontSize: 20, color: '#000000', marginBottom: 12},
  button: {backgroundColor: '#000000', paddingVertical: 24, alignItems: 'center'},
  buttonCompact: {paddingVertical: 18},
  buttonText: {fontSize: 26, color: '#ffffff'},
  disabled: {opacity: 0.4},
});
