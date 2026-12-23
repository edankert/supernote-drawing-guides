/**
 * The look the plugins share with Supernote's own Sticker plugin (FEAT-0021): the sizes and colours, the title bar, the round
 * ✓, the square tick box and the status band under the title bar. It imports only `react` and `react-native`, so any plugin can copy it unchanged; the rules are in
 * supernote-plugins-common, docs/reference/REF-0008-Screens-Shared-By-The-Plugins.md. All sizes are React Native style units.
 * @format
 */

import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';

export const BLACK = '#000000';
export const WHITE = '#ffffff';
/** A word that can't be used now. */
export const GREY = '#999999';
/** The opacity of anything else that can't be used now. */
export const OFF_OPACITY = 0.4;

/** The space between the screen's sides and what is on it. */
export const MARGIN = 30;
/** How thick lines and borders are. */
export const LINE = 1;
/** The black frame of a chosen colour square. */
export const FRAME = 4;

/** Titles, names, values, buttons and text boxes. */
export const TEXT_SIZE = 21;
/** The sentence under a name, and messages. */
export const SENTENCE_SIZE = 19;
/** The sentence of an indented row. */
export const INDENT_SENTENCE_SIZE = 18;
/** The words at the two ends of the title bar. */
export const WORD_SIZE = 18.6;

export const BAR_HEIGHT = 72;
/** The room under the last row of a page that does not scroll. */
export const BOTTOM_ROOM = 28;
/** The height of one line of the status band, and the least height of the band: two lines, so nothing below it moves for a text that fits. */
export const BAND_LINE = 26;
export const BAND_HEIGHT = 2 * BAND_LINE + 16;
/** The progress squares keep the size they had (FEAT-0021, "Not changed"). */
const SQUARES_SIZE = 22;
/** The width and height of the round ✓. */
export const TICK_SIZE = 36;
/** The width and height of the square tick box. */
export const BOX_SIZE = 25;

/** The side of the square that draws ‹; two of its sides show, turned 45 degrees. */
const BACK_SIZE = 18;
const BACK_SIDE = 2;
/** How far the turned square's corner, the tip of ‹, reaches left of the square's own box. */
const BACK_OVERHANG = Math.round((BACK_SIZE * (Math.SQRT2 - 1)) / 2);

/** A word at one end of the title bar. While `on` is false it is grey and takes no tap. */
export type BarWord = {label: string; on: boolean; onPress: () => void};

function Word({word}: {word: BarWord}): React.JSX.Element {
  return (
    <Pressable accessibilityLabel={word.label} accessibilityState={{disabled: !word.on}} disabled={!word.on} style={styles.word} onPress={word.onPress}>
      <Text style={[styles.wordText, !word.on && styles.wordOff]}>{word.label}</Text>
    </Pressable>
  );
}

/**
 * The bar across the top of a page. Without `onBack` the page does the work: the bar is black, with `leave` at the left and
 * `action` at the right. With `onBack` the page only offers something to choose from: the bar is white, with ‹ and nothing
 * at the right. ‹ is drawn as a shape, because the text character is much smaller.
 */
export function TitleBar({title, onBack, leave, action}: {title: string; onBack?: () => void; leave?: BarWord; action?: BarWord}): React.JSX.Element {
  return (
    <View style={[styles.bar, onBack ? styles.barWhite : styles.barBlack]}>
      <View style={styles.titleArea} pointerEvents="none">
        <Text style={[styles.title, onBack ? styles.titleOnWhite : styles.titleOnBlack]} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {onBack ? (
        <Pressable accessibilityLabel="Back" style={styles.back} onPress={onBack}>
          <View testID="back-icon" style={styles.backIcon} />
        </Pressable>
      ) : (
        <>
          {leave ? <Word word={leave} /> : null}
          {action ? (
            <View style={styles.right}>
              <Word word={action} />
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}

/**
 * The band directly under the title bar, where every message stands. It is two lines high and grows only for a longer
 * message, so none is cut off. With `squares`, the progress bar as text, `text` is the running step: one line at the
 * left, and the squares at the right.
 */
export function StatusBand({text, squares}: {text: string; squares?: string}): React.JSX.Element {
  return (
    <View testID="status-band" style={styles.band}>
      {squares === undefined ? (
        <Text style={styles.bandText}>{text}</Text>
      ) : (
        <View style={styles.bandRow}>
          <Text style={[styles.bandText, styles.bandStep]} numberOfLines={1}>
            {text}
          </Text>
          <Text style={styles.bandSquares}>{squares}</Text>
        </View>
      )}
    </View>
  );
}

/** The round black ✓ that marks the chosen row where one is picked. */
export function Tick(): React.JSX.Element {
  return (
    <View style={styles.tick}>
      <Text style={styles.tickText}>✓</Text>
    </View>
  );
}

/** The square box of a row where several can be ticked: black with a white ✓ when ticked, empty when not. */
export function TickBox({ticked}: {ticked: boolean}): React.JSX.Element {
  return (
    <View testID="tick-box" style={[styles.box, ticked && styles.boxOn]}>
      {ticked ? <Text style={styles.boxText}>✓</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {height: BAR_HEIGHT, flexDirection: 'row', alignItems: 'center'},
  barBlack: {backgroundColor: BLACK},
  barWhite: {backgroundColor: WHITE, borderBottomWidth: LINE, borderBottomColor: BLACK},
  titleArea: {position: 'absolute', left: 0, right: 0, alignItems: 'center'},
  title: {maxWidth: '45%', fontSize: TEXT_SIZE, fontWeight: '700'},
  titleOnBlack: {color: WHITE},
  titleOnWhite: {color: BLACK},
  // The whole height of the bar around a word takes the tap.
  word: {height: BAR_HEIGHT, paddingHorizontal: MARGIN, justifyContent: 'center'},
  wordText: {fontSize: WORD_SIZE, color: WHITE},
  wordOff: {color: GREY},
  right: {marginLeft: 'auto'},
  // The tip of ‹ stands at the margin.
  back: {height: BAR_HEIGHT, paddingLeft: MARGIN + BACK_OVERHANG, paddingRight: MARGIN, justifyContent: 'center'},
  backIcon: {width: BACK_SIZE, height: BACK_SIZE, borderLeftWidth: BACK_SIDE, borderBottomWidth: BACK_SIDE, borderColor: BLACK, transform: [{rotate: '45deg'}]},
  band: {minHeight: BAND_HEIGHT, paddingHorizontal: MARGIN, paddingVertical: 8, backgroundColor: WHITE},
  bandRow: {flexDirection: 'row', alignItems: 'center'},
  bandText: {fontSize: SENTENCE_SIZE, lineHeight: BAND_LINE, color: BLACK},
  bandStep: {flex: 1},
  bandSquares: {fontSize: SQUARES_SIZE, lineHeight: BAND_LINE, color: BLACK, marginLeft: 16},
  tick: {width: TICK_SIZE, height: TICK_SIZE, borderRadius: TICK_SIZE / 2, backgroundColor: BLACK, alignItems: 'center', justifyContent: 'center'},
  // The ✓ is a mark sized to its circle or box, not text.
  tickText: {fontSize: 22, fontWeight: '700', color: WHITE},
  box: {width: BOX_SIZE, height: BOX_SIZE, borderWidth: LINE, borderColor: BLACK, backgroundColor: WHITE, alignItems: 'center', justifyContent: 'center'},
  boxOn: {backgroundColor: BLACK},
  boxText: {fontSize: 18, lineHeight: 22, fontWeight: '700', color: WHITE},
});
