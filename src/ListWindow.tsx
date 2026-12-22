/**
 * The scrolling list of every page of the plugin, with its "▼ More below" bar (TASK-0065, TASK-0112). The shape is copied
 * from `ListWindow` in supernote-composition-guides' src/PanelPicker.tsx; the rule is REF-0009 in supernote-plugins-common,
 * "The rule: on a smaller screen a page may scroll".
 */
import React, {useRef, useState} from 'react';
import {ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent} from 'react-native';
import {MORE_BELOW_HEIGHT, showsMoreBelow} from './plan';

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

const styles = StyleSheet.create({
  scroll: {flex: 1},
  /** The bar at the foot of the list. Its line runs across the whole screen; the rows' own lines stop 28 from each side. */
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
  /** Empty room under the last row, as high as the bar, so at the end of the list the bar never lies over a row. */
  listEnd: {paddingBottom: MORE_BELOW_HEIGHT},
  moreBelowText: {fontSize: 20, color: '#000000'},
});
