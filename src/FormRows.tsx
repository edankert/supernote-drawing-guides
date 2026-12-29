/**
 * The rows and controls of the perspective screens: the guides screen, the fan screen and the oval screen (TASK-0166).
 * @format
 */

import React from 'react';
import {Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import type {DropDownChoice} from './DropDown';
import {ListWindow} from './ListWindow';
import {BLACK, FRAME, LINE, MARGIN, OFF_OPACITY, SENTENCE_SIZE, TEXT_SIZE, Tick, WHITE} from './Look';
import {LINE_COLOURS, PAGE_FULL_MESSAGE, PEN_SIZES, canMakeLayer, layersTopFirst, type Layer} from './plan';

/** The "Line width" drop-down's choices: every pen size, its pen units as the value and its size as the label. */
export const LINE_WIDTH_CHOICES: DropDownChoice<number>[] = PEN_SIZES.map(s => ({value: s.units, label: s.label}));

/**
 * One full-width row, as on the Supernote's Settings pages: on the left the name with its description under it, on the
 * right the control, centred on the row. The name always sits the same distance below the line above, however tall the
 * control is (TASK-0048). A name with a description is bold; a row without one is a line of a list to pick from, regular with a
 * dotted line under it.
 */
export function SettingRow({
  name,
  description,
  disabled,
  onPress,
  children,
}: {
  name: string;
  description?: string;
  disabled?: boolean;
  onPress?: () => void;
  children?: React.ReactNode;
}): React.JSX.Element {
  const inner = (
    <>
      <View style={styles.settingText}>
        <Text style={[styles.settingName, !!description && styles.settingNameBold]}>{name}</Text>
        {description ? <Text style={styles.settingDescription}>{description}</Text> : null}
      </View>
      {children ? <View style={styles.settingControl}>{children}</View> : null}
    </>
  );
  return disabled ? (
    <Pressable style={[styles.setting, !description && styles.pickLine, styles.disabled]} disabled onPress={onPress}>
      {inner}
    </Pressable>
  ) : onPress ? (
    <Pressable style={[styles.setting, !description && styles.pickLine]} onPress={onPress}>
      {inner}
    </Pressable>
  ) : (
    <View style={[styles.setting, !description && styles.pickLine]}>{inner}</View>
  );
}

/** The control of the "Layer" row: the layer's name and the mark that a page lies behind the row. */
export function LayerValue({value}: {value: string}): React.JSX.Element {
  return (
    <View style={styles.valueRow}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.chevron}>›</Text>
    </View>
  );
}

/** An ON/OFF switch like the Settings pages'. */
export function Toggle({on, onPress}: {on: boolean; onPress: () => void}): React.JSX.Element {
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{checked: on}} style={styles.controls} onPress={onPress}>
      <Text style={styles.toggleText}>{on ? 'ON' : 'OFF'}</Text>
      <View style={[styles.track, on && styles.trackOn]}>
        <View style={[styles.knob, on ? styles.knobOn : styles.knobOff]} />
      </View>
    </Pressable>
  );
}

/** One of the buttons of a row that has two or three choices; the chosen one is black. */
export function choiceButton(key: string, label: string, on: boolean, onPress: () => void): React.JSX.Element {
  return (
    <Pressable key={key} style={[styles.choice, on && styles.choiceOn]} onPress={onPress}>
      <Text style={[styles.choiceText, on && styles.choiceOnText]}>{label}</Text>
    </Pressable>
  );
}

/** The squares of "Line colour"; the chosen one has a black frame. */
export function ColourSquares({shade, onPick}: {shade: (typeof LINE_COLOURS)[number]; onPick: (colour: (typeof LINE_COLOURS)[number]) => void}): React.JSX.Element {
  return (
    <View style={styles.spread}>
      {LINE_COLOURS.map(c => (
        <Pressable key={c.label} accessibilityLabel={c.label} style={[styles.swatchFrame, c.penColor === shade.penColor && styles.swatchFrameOn]} onPress={() => onPick(c)}>
          <View style={[styles.swatch, {backgroundColor: c.swatch}]} />
        </Pressable>
      ))}
    </View>
  );
}

/** The page behind the "Layer" row: the layers top first, then "+ New layer" with its name. */
export function LayerList({layers, pick, newName, onPick, onName}: {layers: Layer[]; pick: number | 'new'; newName: string; onPick: (pick: number | 'new') => void; onName: (name: string) => void}): React.JSX.Element {
  return (
    <ListWindow>
      {layersTopFirst(layers).map(l => (
        <SettingRow key={l.layerId} name={l.name} onPress={() => onPick(l.layerId)}>
          {pick === l.layerId && <Tick />}
        </SettingRow>
      ))}
      <SettingRow name="+ New layer" disabled={!canMakeLayer(layers)} onPress={() => onPick('new')}>
        {pick === 'new' && <Tick />}
      </SettingRow>
      {!canMakeLayer(layers) && <Text style={styles.found}>{PAGE_FULL_MESSAGE}</Text>}
      {pick === 'new' && (
        <View style={styles.nameBox}>
          <TextInput style={styles.nameInput} value={newName} onChangeText={onName} placeholder="Layer name" placeholderTextColor="#777777" autoCorrect={false} />
        </View>
      )}
    </ListWindow>
  );
}

/** The width of the button column at the right of every row, so every description wraps at the same place (TASK-0049). */
const CONTROL_WIDTH = 260;

export const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: WHITE},
  found: {fontSize: SENTENCE_SIZE, color: BLACK, marginHorizontal: MARGIN, marginTop: 16},
  setting: {marginHorizontal: MARGIN, paddingVertical: 16, borderBottomWidth: LINE, borderBottomColor: BLACK, flexDirection: 'row', alignItems: 'flex-start'},
  pickLine: {borderStyle: 'dotted'},
  settingText: {flex: 1, marginRight: 24, minHeight: 44, justifyContent: 'center'},
  settingControl: {alignSelf: 'center', width: CONTROL_WIDTH, alignItems: 'flex-end'},
  choiceGroup: {flexDirection: 'row', alignSelf: 'stretch', gap: 10},
  spread: {flexDirection: 'row', alignSelf: 'stretch', alignItems: 'center', justifyContent: 'space-between'},
  settingName: {fontSize: TEXT_SIZE, color: BLACK},
  settingNameBold: {fontWeight: '600'},
  settingDescription: {fontSize: SENTENCE_SIZE, lineHeight: 26, color: BLACK, marginTop: 6},
  controls: {flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', flexShrink: 1, flexWrap: 'wrap', gap: 10},
  value: {fontSize: TEXT_SIZE, color: BLACK, flexShrink: 1},
  // A row that opens a page: its value and ›. A long value wraps or is cut beside ›, which keeps its place.
  valueRow: {flexDirection: 'row', alignItems: 'center', gap: 14, maxWidth: '100%'},
  // › is a mark that says the row opens a page, not text.
  chevron: {fontSize: 40, color: BLACK, marginTop: -6},
  stepButton: {width: 60, height: 52, borderWidth: LINE, borderColor: BLACK, alignItems: 'center', justifyContent: 'center'},
  stepText: {fontSize: TEXT_SIZE, fontWeight: '700', color: BLACK},
  countText: {minWidth: 56, textAlign: 'center', fontSize: TEXT_SIZE, fontWeight: '700', color: BLACK},
  swatchFrame: {padding: 4, borderWidth: FRAME, borderColor: WHITE},
  swatchFrameOn: {borderColor: BLACK},
  swatch: {width: 44, height: 44, borderWidth: LINE, borderColor: BLACK},
  // The ON/OFF switch is as it was (FEAT-0021, "Not changed"), its outline and words included.
  track: {width: 76, height: 40, borderRadius: 20, borderWidth: 3, borderColor: BLACK, justifyContent: 'center'},
  trackOn: {backgroundColor: BLACK},
  knob: {width: 26, height: 26, borderRadius: 13},
  knobOn: {backgroundColor: WHITE, alignSelf: 'flex-end', marginRight: 6},
  knobOff: {backgroundColor: BLACK, alignSelf: 'flex-start', marginLeft: 6},
  toggleText: {fontSize: 20, color: BLACK},
  nameBox: {marginHorizontal: MARGIN, marginTop: 16},
  nameInput: {borderWidth: LINE, borderColor: BLACK, paddingVertical: 10, paddingHorizontal: 14, fontSize: TEXT_SIZE, color: BLACK},
  choice: {flex: 1, minHeight: 52, borderWidth: LINE, borderColor: BLACK, paddingVertical: 8, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center'},
  choiceOn: {backgroundColor: BLACK},
  choiceText: {fontSize: TEXT_SIZE, color: BLACK},
  choiceOnText: {color: WHITE},
  disabled: {opacity: OFF_OPACITY},
});
