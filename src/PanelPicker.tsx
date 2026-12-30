/**
 * The picker screen of a plugin that picks panels on a page: "Cancel" and the word that goes on in the title bar, the
 * status band under it, a picture of the page with the picked panels shaded, the "Panel layers" list. A caller may draw
 * its own lines over the picture, put its own row directly under the picture and its own rows under the "Panel layers"
 * row; without them the screen is the plain picker. It also holds the parts every settings screen of the plugins uses:
 * the setting row and the scrolling list; the title bar, the status band and the ticks come from `Look.tsx`. It has no
 * device calls and no plugin words apart from "Cancel"; the texts come from the caller. In a low window, as on a Nomad,
 * everything under the status band scrolls, so the picture can keep a size that is large enough to tap on.
 * @format
 */

import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Image, PixelRatio, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent} from 'react-native';
import {BLACK, BOTTOM_ROOM, LINE, MARGIN, SENTENCE_SIZE, StatusBand, TEXT_SIZE, TickBox, TitleBar, WHITE} from './Look';
import {MORE_BELOW_HEIGHT, fitSize, showsMoreBelow, viewToPage, type Point, type Rect, type Size} from './geometry';

export {TICK_SIZE, Tick, TitleBar} from './Look';

/** How long a list waits after a new height before it takes the window's and the content's height as both in. */
const SIZES_IN_MS = 100;

/**
 * One full-width row: on the left the name with its description under it, on the right the control, centred on the row.
 * A name with a description is bold. A row without one is a line of a list to pick from: its name is regular and the line
 * under it is dotted. The control column is CONTROL_WIDTH wide unless `controlWidth` says otherwise: a row whose control is
 * only a tick passes the tick's width, so its description can run up to the tick.
 */
export function SettingRow({
  name,
  description,
  controlWidth,
  onPress,
  children,
}: {
  name: string;
  description?: string;
  /** The width of the control column; CONTROL_WIDTH when not given. */
  controlWidth?: number;
  onPress?: () => void;
  children?: React.ReactNode;
}): React.JSX.Element {
  const inner = (
    <>
      <View style={styles.settingText}>
        <Text style={[styles.settingName, !!description && styles.settingNameBold]}>{name}</Text>
        {description ? <Text style={styles.settingDescription}>{description}</Text> : null}
      </View>
      {children ? <View style={[styles.settingControl, controlWidth !== undefined && {width: controlWidth}]}>{children}</View> : null}
    </>
  );
  return onPress ? (
    <Pressable style={[styles.setting, !description && styles.pickLine]} onPress={onPress}>
      {inner}
    </Pressable>
  ) : (
    <View style={[styles.setting, !description && styles.pickLine]}>{inner}</View>
  );
}

/**
 * A scrolling list that fills the space it is given. While part of a row lies below its lower edge, the bar
 * "▼ More below" shows at its foot, under a line across the screen, so the bar reads as the edge of the list and not as a
 * label on a row. The list has empty room as high as the bar under its last row: at the end nothing lies in the bar's place.
 *
 * A list forgets its offset when it leaves the screen. A caller that wants it back keeps a number in `place`: the list
 * writes its offset there, and a list mounted with it goes back there without a glide, once. That is at the first moment
 * the window's height and the height of rows are both known, or at the new end when the kept offset is past it. So give
 * such a list all its rows at once: rows that come in a later step cannot be gone back to.
 */
export function ListWindow({children, place}: {children: React.ReactNode; place?: React.MutableRefObject<number>}): React.JSX.Element {
  const list = useRef<ScrollView>(null);
  const sizes = useRef({content: 0, window: 0, y: 0});
  /** False while a kept offset waits to be gone back to. Until then the scroll events say nothing about the user. */
  const back = useRef(!place || place.current <= 0);
  const calm = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(calm.current), []);
  const [more, setMore] = useState(false);
  const update = () => setMore(showsMoreBelow(sizes.current.content, sizes.current.window, sizes.current.y));
  const moveTo = (y: number) => {
    sizes.current.y = y;
    if (place) {
      place.current = y;
    }
    update();
  };
  /** The furthest the list can be scrolled; the content height holds the empty room under the last row. */
  const end = () => Math.max(0, sizes.current.content - sizes.current.window);
  /** After a new height of the window or of the content. */
  const resized = () => {
    const {content, window} = sizes.current;
    update();
    if (window <= 0 || content <= 0) {
      return;
    }
    if (!back.current) {
      // Only the empty room: the rows are not laid out yet.
      if (content <= MORE_BELOW_HEIGHT) {
        return;
      }
      back.current = true;
      const y = Math.min(place!.current, end());
      list.current?.scrollTo({x: 0, y, animated: false});
      // Android may send no scroll event for this.
      moveTo(y);
      return;
    }
    // A list that got shorter stands at its new end, which Android sees to itself. The two heights come one after the
    // other after a turn of the tablet, in either order, so the offset is lowered only when no more heights come in:
    // the end worked out from an old and a new height could be too low.
    clearTimeout(calm.current);
    calm.current = setTimeout(() => {
      if (sizes.current.y > end()) {
        moveTo(end());
      }
    }, SIZES_IN_MS);
  };
  /**
   * A scroll event, and the end of a drag or of a glide: Android sends no last scroll event when a list stops, so the
   * position is read there too.
   */
  const scrolled = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (back.current) {
      moveTo(e.nativeEvent.contentOffset.y);
    }
  };
  return (
    <View style={styles.scroll}>
      <ScrollView
        ref={list}
        style={styles.scroll}
        contentContainerStyle={styles.listEnd}
        scrollEventThrottle={100}
        onScrollEndDrag={scrolled}
        onMomentumScrollEnd={scrolled}
        onLayout={e => {
          sizes.current.window = e.nativeEvent.layout.height;
          resized();
        }}
        onContentSizeChange={(_w, h) => {
          sizes.current.content = h;
          resized();
        }}
        onScroll={scrolled}>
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
  /** The sentence in the status band, when no work runs. */
  message: string;
  /** Optional: what the next run does that the user may not expect, above `message` in the band; not shown while `busy` or `searching`. */
  warning?: string;
  /** Optional: with it the status band of the main page has a "?" that calls it, except while `working` is set. */
  onHelp?: () => void;
  /** True while the page is read; the picture stays and taps are queued by the caller. */
  busy: boolean;
  /** The running step, shown in the status band while `busy`. */
  progress: string;
  /** Optional: the progress bar as text, shown at the right of the step. */
  squares?: string;
  /** True while the panel under a tap is looked for: the sentence `texts.searching` is shown in the status band. */
  searching: boolean;
  /** The summary of the ticks, shown on the "Panel layers" row. */
  layersValue: string;
  rows: PickerRow[];
  /** `next` is the word at the right of the title bar. `layersDescription`, when given, is the line under the name of the "Panel layers" row. */
  texts: {title: string; layersTitle: string; layersRow: string; next: string; searching: string; layersDescription?: string};
  onToggleRow: (key: string) => void;
  /** A tap on the picture: its page point, and the time the finger was lifted (the touch event's `timestamp`, in ms), when the event has one. */
  onTap: (p: Point, time?: number) => void;
  onPictureShown: (ok: boolean) => void;
  onClose: () => void;
  onNext: () => void;
  nextEnabled: boolean;
  /** Optional: drawn over the picture and under the shades of the picked panels, as `renderOverPicture` is over them. */
  renderUnderShades?: (scale: number) => React.ReactNode;
  /** Optional: drawn over the picture, given how many screen units one page pixel takes. Taps go through it. */
  renderOverPicture?: (scale: number) => React.ReactNode;
  /** Optional: rows under the "Panel layers" row. */
  below?: React.ReactNode;
  /** Optional: a row directly under the picture, above the "Panel layers" row. */
  underPicture?: React.ReactNode;
  /** Optional: the title while the work runs, such as "Drawing…". While it is set both words are grey and take no tap, and the "Panel layers" row opens nothing. */
  working?: string;
  /** Optional: keeps where the main list was scrolled, for a caller that shows a page of its own in the picker's place. */
  place?: React.MutableRefObject<number>;
};

/**
 * A panel is shaded and painted by rectangles that lie one above the other, and rounding to screen pixels can leave a gap of
 * one pixel between two of them. So a rectangle with another one starting at its lower edge, sharing a column with it, is
 * made one screen pixel longer. `rects` are in screen units and `pixel` is one screen pixel in them. They come back in the
 * same order.
 */
export function joinRects(rects: Rect[], pixel: number): Rect[] {
  // The rectangles by the screen pixel they start at, so hundreds of them are not each compared with all the others.
  const starts = new Map<number, Rect[]>();
  for (const r of rects) {
    const row = Math.round(r.top / pixel);
    const found = starts.get(row);
    if (found) {
      found.push(r);
    } else {
      starts.set(row, [r]);
    }
  }
  return rects.map(r => {
    const row = Math.round(r.bottom / pixel);
    // The rows next to it too: two equal edges worked out in two ways may round apart.
    const joined = [row - 1, row, row + 1].some(k =>
      (starts.get(k) ?? []).some(s => Math.abs(s.top - r.bottom) < pixel / 2 && s.left < r.right && s.right > r.left),
    );
    return joined ? {...r, bottom: r.bottom + pixel} : r;
  });
}

/**
 * A window lower than this many units cannot hold the rows and a picture large enough to tap on. A Nomad's is 998 high, an
 * A5 X's 1325 and an A5 X2's 1365.
 */
const LOW_WINDOW_HEIGHT = 1150;
/** The part of a low window's height that the picture gets. */
const LOW_PICTURE_SHARE = 0.45;

/**
 * The status band, then the picture of the page with the picked panels shaded, then a row to open the layer ticks. While
 * `working` is set the row opens nothing, so the title and the band stay in view. In a window lower than
 * LOW_WINDOW_HEIGHT, all that is under the band is one scrolling list, and the picture has a fixed height.
 */
export function PanelPicker(props: PickerProps): React.JSX.Element {
  const [layersOpen, setLayersOpen] = useState(false);
  const [box, setBox] = useState<Size | null>(null);
  const ownPlace = useRef(0);
  const mainPlace = props.place ?? ownPlace;
  const windowHeight = useWindowDimensions().height;
  const low = windowHeight < LOW_WINDOW_HEIGHT;
  const {page, pictureUri, shades, texts} = props;
  const shown = page && box ? fitSize(page, box) : null;
  const scale = page && shown && page.width > 0 ? shown.width / page.width : 1;
  const place = (r: Rect) => ({left: r.left * scale, top: r.top * scale, width: (r.right - r.left) * scale, height: (r.bottom - r.top) * scale});

  const grey = useMemo(
    () => joinRects(shades.map(r => ({left: r.left * scale, top: r.top * scale, right: r.right * scale, bottom: r.bottom * scale})), 1 / PixelRatio.get()),
    [shades, scale],
  );

  /** With `onHelp` the band of the main page has its "?"; a page behind a row and a running draw have none. */
  const band = (onHelp?: () => void, lines?: number) =>
    props.busy ? <StatusBand text={props.progress} squares={props.squares} onHelp={onHelp} lines={lines} /> : <StatusBand text={props.searching ? texts.searching : props.message} warning={props.searching ? undefined : props.warning} onHelp={onHelp} lines={lines} />;

  if (layersOpen) {
    return (
      <>
        <TitleBar title={texts.layersTitle} onBack={() => setLayersOpen(false)} />
        {/* A page behind a row has the band only while there is something going on. */}
        {props.busy || props.searching ? band(undefined, 1) : null}
        {/* A key of its own, so it starts at its top and is not the main page's list scrolled on. */}
        <ListWindow key="layers">
          {props.rows.map(r => (
            <SettingRow key={r.key} name={r.label} onPress={() => props.onToggleRow(r.key)}>
              <TickBox ticked={r.ticked} />
            </SettingRow>
          ))}
        </ListWindow>
      </>
    );
  }

  /** Everything under the band. */
  const under = (
    <>
      <View testID="picture-area" style={low ? [styles.pictureArea, {flex: 0, height: Math.round(windowHeight * LOW_PICTURE_SHARE)}] : styles.pictureArea} onLayout={e => setBox({width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height})}>
        {page && shown ? (
          <Pressable
            testID="picture"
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
            {props.renderUnderShades ? (
              <View pointerEvents="none" style={[styles.over, {width: shown.width, height: shown.height}]}>
                {props.renderUnderShades(scale)}
              </View>
            ) : null}
            {grey.length > 0 ? (
              // Black rectangles made grey as one picture, so where two overlap is no darker. Android only does that when
              // the view is composited off screen; without it each rectangle gets the opacity by itself.
              <View testID="shades" pointerEvents="none" needsOffscreenAlphaCompositing style={[styles.over, styles.grey, {width: shown.width, height: shown.height}]}>
                {grey.map((r, i) => (
                  <View key={i} testID="shade" style={[styles.shade, {left: r.left, top: r.top, width: r.right - r.left, height: r.bottom - r.top}]} />
                ))}
              </View>
            ) : null}
            {props.renderOverPicture ? (
              <View pointerEvents="none" style={[styles.over, {width: shown.width, height: shown.height}]}>
                {props.renderOverPicture(scale)}
              </View>
            ) : null}
          </Pressable>
        ) : null}
      </View>
      {props.underPicture}
      <View style={styles.rows}>
        <SettingRow name={texts.layersRow} description={texts.layersDescription} onPress={() => (props.working ? undefined : setLayersOpen(true))}>
          <View style={styles.valueRow}>
            <Text style={styles.value}>{props.layersValue}</Text>
            <Text style={styles.chevron}>›</Text>
          </View>
        </SettingRow>
        {props.below}
      </View>
    </>
  );

  return (
    <>
      <TitleBar
        title={props.working ?? texts.title}
        leave={{label: 'Cancel', on: !props.working, onPress: props.onClose}}
        action={{label: texts.next, on: props.nextEnabled && !props.working, onPress: props.onNext}}
      />
      {band(props.working ? undefined : props.onHelp)}
      {low ? (
        <ListWindow key="main" place={mainPlace}>
          {under}
        </ListWindow>
      ) : (
        under
      )}
    </>
  );
}

/** The width of the control column at the right of every row. */
export const CONTROL_WIDTH = 420;

const styles = StyleSheet.create({
  scroll: {flex: 1},
  // The bar "▼ More below" and the empty room under a list's last row have the same height.
  moreBelow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: MORE_BELOW_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: MARGIN,
    backgroundColor: WHITE,
    borderTopWidth: 2 * LINE,
    borderTopColor: BLACK,
  },
  listEnd: {paddingBottom: MORE_BELOW_HEIGHT},
  moreBelowText: {fontSize: 20, fontWeight: '600', color: BLACK},
  setting: {marginHorizontal: MARGIN, paddingVertical: 16, borderBottomWidth: LINE, borderBottomColor: BLACK, flexDirection: 'row', alignItems: 'flex-start'},
  pickLine: {borderStyle: 'dotted'},
  settingText: {flex: 1, marginRight: 24, minHeight: 44, justifyContent: 'center'},
  settingControl: {alignSelf: 'center', width: CONTROL_WIDTH, alignItems: 'flex-end'},
  settingName: {fontSize: TEXT_SIZE, color: BLACK},
  settingNameBold: {fontWeight: '600'},
  settingDescription: {fontSize: SENTENCE_SIZE, lineHeight: 26, color: BLACK, marginTop: 6},
  value: {fontSize: TEXT_SIZE, color: BLACK, flexShrink: 1},
  // A row that opens a page: its value and ›. A long value wraps or is cut beside ›, which keeps its place.
  valueRow: {flexDirection: 'row', alignItems: 'center', gap: 14, maxWidth: '100%'},
  // › is a mark that says the row opens a page, not text.
  chevron: {fontSize: 40, color: BLACK, marginTop: -6},
  pictureArea: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: WHITE, marginHorizontal: MARGIN, marginTop: 12},
  outline: {borderWidth: LINE, borderColor: BLACK, backgroundColor: WHITE},
  // No border: a slanted panel is shaded by hundreds of thin rectangles, and their borders would fill it with black.
  grey: {opacity: 0.3},
  shade: {position: 'absolute', backgroundColor: BLACK},
  ink: {position: 'absolute', backgroundColor: BLACK},
  over: {position: 'absolute', left: 0, top: 0, overflow: 'hidden'},
  // The rows are the lowest thing on the page, so they keep room under the last one.
  rows: {paddingBottom: BOTTOM_ROOM},
});
