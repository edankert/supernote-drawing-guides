/**
 * The guide page of the panels selected on the main page: a small preview with the guides at the top, then the eight
 * guides with a tick box each. With one panel the preview shows that panel cut out of the picture of the page; with several it
 * shows the first panel plain, with a sentence under it, because each panel gets the guides in its own shape. A ticked guide's own rows sit directly under it, indented, with a line down the left side, so it is clear which
 * guide they belong to. A row with three or more named choices is a drop-down, a two-way choice is two buttons, and Across
 * and Down have − and +. The title bar has ‹ alone: it goes back to the main page and keeps what was set.
 * @format
 */

import React, {useMemo, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import type {Rect, Size} from '../geometry';
import type {GuideId, GuideLine} from './guides';
import type {Cross} from '../panels';
import type {CellGrid} from '../pixels';
import {
  GUIDE_PREVIEW_HEIGHT,
  GUIDE_ROW_DESCRIPTIONS,
  GUIDE_ROW_NAMES,
  LOG_PREFIX,
  crossSentence,
  guideDescription,
  guidePanelOf,
  guideRowChoices,
  guideRowValue,
  guidePageTitle,
  guideRows,
  panelPreview,
  paintThickness,
  panelSpiral,
  plainPanelPreview,
  previewLines,
  previewThickness,
  rectsInFrame,
  SEVERAL_PANELS_SENTENCE,
  setGuideRow,
  stepperLimits,
  toggleGuide,
  type GuideRow,
  type PanelSettings,
} from './plan';
import {BLACK, BOX_SIZE, INDENT_SENTENCE_SIZE, LINE, MARGIN, OFF_OPACITY, SENTENCE_SIZE, TEXT_SIZE, TickBox, TitleBar, WHITE} from '../Look';
import {ListWindow, SettingRow} from '../PanelPicker';
import {DropDown, DropDownHost} from '../DropDown';
import {PREVIEW_SIDE, Preview} from './Preview';

export type GuidePageProps = {
  /** The page's size in page pixels. */
  page: Size;
  /** The picture of the page, or null: the preview then shows the panel lines on white. */
  pictureUri: string | null;
  /** The panel lines in page pixels, drawn in the preview when there is no picture. */
  outlines: Rect[];
  /** The first selected panel: its bounds, its cells (null for the whole page) and the rectangles that cover it. */
  panel: {bounds: Rect; region: CellGrid | null; rects: Rect[]};
  /** How many panels are selected: the title says so, and with more than one the preview is plain. */
  count: number;
  /** True when at least one selected panel has a cross the spiral can use: Fit then offers On the cross. */
  hasCross: boolean;
  /** The crosses on the page and the lasso box, which the spiral uses. */
  crosses: Cross[] | null;
  lasso: Rect | null;
  settings: PanelSettings;
  /** The width and colour of the lines, as the draw puts them down. */
  penUnits: number;
  colour: string;
  /**
   * The guides drawn in a cleared panel, which Draw takes away, and the pen width to paint them with: with one panel the
   * preview paints them over in white, as the main page does. Null or empty for a panel that is not cleared.
   */
  paint?: {lines: GuideLine[]; penUnits: number} | null;
  onChange: (settings: PanelSettings) => void;
  onBack: () => void;
};

/** The width the preview is fitted to before the page has been laid out, in screen units. */
const FALLBACK_WIDTH = 956;
/** The width of the control column of a row under a guide. */
const OPTION_CONTROL_WIDTH = 340;

/** One row under a guide: the name and its description at the left, the control at the right. */
function OptionRow({name, description, children}: {name: string; description: string; children: React.ReactNode}): React.JSX.Element {
  return (
    <View style={styles.option}>
      <View style={styles.optionText}>
        <Text style={styles.optionName}>{name}</Text>
        <Text style={styles.optionDescription}>{description}</Text>
      </View>
      <View style={styles.optionControl}>{children}</View>
    </View>
  );
}

/** Two buttons side by side; the chosen one is black. */
function TwoButtons({choices, value, onPick}: {choices: {value: string | number; label: string}[]; value: string | number; onPick: (v: string | number) => void}): React.JSX.Element {
  return (
    <View style={styles.choiceGroup}>
      {choices.map(c => (
        <Pressable key={String(c.value)} accessibilityState={{selected: c.value === value}} style={[styles.choice, c.value === value && styles.choiceOn]} onPress={() => onPick(c.value)}>
          <Text style={[styles.choiceText, c.value === value && styles.choiceOnText]}>{c.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** − the count +, each button off at its end. */
function Stepper({name, count, onPick}: {name: string; count: number; onPick: (v: number) => void}): React.JSX.Element {
  const limits = stepperLimits(count);
  return (
    <View style={styles.stepper}>
      <Pressable accessibilityLabel={name + ' −'} disabled={!limits.less} style={[styles.step, !limits.less && styles.off]} onPress={() => onPick(count - 1)}>
        <Text style={styles.stepText}>−</Text>
      </Pressable>
      <Text style={styles.count}>{count}</Text>
      <Pressable accessibilityLabel={name + ' +'} disabled={!limits.more} style={[styles.step, !limits.more && styles.off]} onPress={() => onPick(count + 1)}>
        <Text style={styles.stepText}>+</Text>
      </Pressable>
    </View>
  );
}

/** The guide page of one panel. */
export function GuidePage(props: GuidePageProps): React.JSX.Element {
  const {page, pictureUri, outlines, panel, count, hasCross, crosses, lasso, settings, penUnits, colour, paint, onChange, onBack} = props;
  const plain = count > 1;
  const [width, setWidth] = useState(0);
  const boxWidth = Math.max(1, (width > 0 ? width : FALLBACK_WIDTH) - 2 * PREVIEW_SIDE);

  /** The spiral as the draw makes it in this panel: the Corner and Direction rows show its corner and direction. */
  const spiral = useMemo(() => panelSpiral(panel, settings, crosses, lasso), [panel, settings, crosses, lasso]);
  const preview = useMemo(() => {
    const t0 = Date.now();
    const box = {width: boxWidth, height: GUIDE_PREVIEW_HEIGHT};
    const guidePanel = guidePanelOf(panel, settings, crosses, lasso);
    const shown = plain ? plainPanelPreview(guidePanel, panel.rects, page, box) : {...panelPreview(guidePanel, page, box), shape: undefined};
    console.log(LOG_PREFIX + ' preview: ' + (Date.now() - t0) + ' ms');
    return shown;
  }, [panel, settings, crosses, lasso, page, boxWidth, plain]);

  /** The white paint over a cleared panel's drawn guides, on the preview of one panel only: a plain preview has no picture. */
  const paintOver = useMemo(
    () =>
      !plain && paint && paint.lines.length > 0
        ? {segments: previewLines(paint.lines, preview.frame, preview.scale), thickness: paintThickness(paint.penUnits, preview.scale), rects: panel.rects}
        : undefined,
    [plain, paint, preview, panel],
  );

  const control = (guide: GuideId, row: GuideRow) => {
    const name = GUIDE_ROW_NAMES[row.key];
    const value = guideRowValue(settings, guide, row.key, spiral, hasCross);
    const set = (v: string | number) => onChange(setGuideRow(settings, guide, row.key, v, spiral));
    if (row.kind === 'stepper') {
      return <Stepper name={name} count={value as number} onPick={set} />;
    }
    const choices = guideRowChoices(row.key, hasCross) ?? [];
    return row.kind === 'dropDown' ? <DropDown name={name} value={value} choices={choices} onChange={set} /> : <TwoButtons choices={choices} value={value} onPick={set} />;
  };

  const sentence = settings.guides.includes('spiral') ? crossSentence(spiral) : null;

  return (
    <DropDownHost>
      <TitleBar title={guidePageTitle(count, panel.region === null)} onBack={onBack} />
      <View testID="guide-preview" onLayout={e => setWidth(e.nativeEvent.layout.width)}>
        <Preview
          page={page}
          pictureUri={pictureUri}
          colour={colour}
          panels={[
            {
              frame: preview.frame,
              scale: preview.scale,
              segments: preview.segments,
              thickness: previewThickness(penUnits, preview.scale),
              outlines: pictureUri || plain ? [] : rectsInFrame(outlines, preview.frame),
              shape: preview.shape,
              paint: paintOver,
            },
          ]}
        />
        {plain ? (
          <Text testID="several-sentence" style={styles.several}>
            {SEVERAL_PANELS_SENTENCE}
          </Text>
        ) : null}
      </View>
      <ListWindow>
        {guideRows(settings, hasCross).map(g => {
          const note = g.guide === 'spiral' ? sentence : null;
          return (
            <View key={g.guide}>
              <SettingRow name={g.label} description={guideDescription(g.guide)} controlWidth={BOX_SIZE} onPress={() => onChange({...settings, guides: toggleGuide(settings.guides, g.guide)})}>
                <TickBox ticked={g.ticked} />
              </SettingRow>
              {g.ticked && (g.rows.length > 0 || note) ? (
                <View testID={'options-' + g.guide} style={styles.options}>
                  {g.rows.map(row => (
                    <OptionRow key={row.key} name={GUIDE_ROW_NAMES[row.key]} description={GUIDE_ROW_DESCRIPTIONS[row.key]}>
                      {control(g.guide, row)}
                    </OptionRow>
                  ))}
                  {note ? (
                    <Text testID="cross-sentence" style={styles.note}>
                      {note}
                    </Text>
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        })}
      </ListWindow>
    </DropDownHost>
  );
}

const styles = StyleSheet.create({
  // Indented under the guide's own row, with a line down the left side. 24 further in than the rows.
  options: {marginLeft: MARGIN + 24, marginRight: MARGIN, paddingLeft: 20, borderLeftWidth: LINE, borderLeftColor: BLACK, borderBottomWidth: LINE, borderBottomColor: BLACK},
  // A grey line, lighter than the lines between guides.
  option: {paddingVertical: 12, flexDirection: 'row', alignItems: 'center', borderBottomWidth: LINE, borderBottomColor: '#bbbbbb'},
  optionText: {flex: 1, marginRight: 16},
  optionName: {fontSize: TEXT_SIZE, fontWeight: '600', color: BLACK},
  optionDescription: {fontSize: INDENT_SENTENCE_SIZE, lineHeight: 24, color: BLACK, marginTop: 4},
  optionControl: {width: OPTION_CONTROL_WIDTH, alignItems: 'flex-end'},
  note: {fontSize: INDENT_SENTENCE_SIZE, lineHeight: 24, color: BLACK, paddingVertical: 12},
  several: {fontSize: SENTENCE_SIZE, lineHeight: 26, color: BLACK, textAlign: 'center', marginHorizontal: MARGIN, marginTop: 10},
  choiceGroup: {flexDirection: 'row', alignSelf: 'stretch', gap: 10},
  choice: {flex: 1, minHeight: 52, borderWidth: LINE, borderColor: BLACK, paddingVertical: 8, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center'},
  choiceOn: {backgroundColor: BLACK},
  choiceText: {fontSize: TEXT_SIZE, color: BLACK},
  choiceOnText: {color: WHITE},
  stepper: {flexDirection: 'row', alignItems: 'center', gap: 16},
  step: {width: 64, height: 52, borderWidth: LINE, borderColor: BLACK, alignItems: 'center', justifyContent: 'center'},
  stepText: {fontSize: TEXT_SIZE, color: BLACK},
  count: {fontSize: TEXT_SIZE, color: BLACK, minWidth: 40, textAlign: 'center'},
  off: {opacity: OFF_OPACITY},
});
