/**
 * The preview on the settings screen: each picked panel cut out of the picture of the page, with the guides over it. Each
 * line is a thin view, turned to its angle; no drawing package is needed. It has no device calls; the caller works out
 * the lines with the same function the draw uses.
 * @format
 */

import React from 'react';
import {Image, PixelRatio, StyleSheet, View} from 'react-native';
import type {Rect, Size} from '../geometry';
import {LINE, MARGIN} from '../Look';
import {joinRects} from '../PanelPicker';
import {clipPaint, segmentBox, type PaintClip, type PreviewSegment} from './plan';

/** How far the preview stays from the sides of the screen, as the rows do, and the most height one panel takes. */
export const PREVIEW_SIDE = MARGIN;
export const PREVIEW_MAX_HEIGHT = 560;

/**
 * One panel of the preview: the part of the page it shows, its scale, its lines and how thick they are, in screen units,
 * and the panel lines drawn when there is no picture. With `shape` the panel is plain: no picture of the page, a grey
 * frame, and the panel's own rectangles in white, so only its shape and the guides show.
 */
export type PreviewPanel = {
  frame: Rect;
  scale: number;
  segments: PreviewSegment[];
  thickness: number;
  outlines: Rect[];
  shape?: Rect[];
  /** White paint over guides already drawn that Draw will take away (a cleared panel), under the guide lines. */
  paint?: {segments: PreviewSegment[]; thickness: number; rects: Rect[]};
};

export type PreviewProps = {
  page: Size;
  /** The picture of the page, or null: then the panel lines are drawn on white, as the picker does. */
  pictureUri: string | null;
  panels: PreviewPanel[];
  /** The colour of the guide lines. */
  colour: string;
};

/**
 * Guide lines as thin views, each turned to its angle: the pieces of `previewLines`, in screen units from the top left of
 * the view they are put in. The preview and the lines over the page picture on the main page both use it.
 */
export function GuideLinesView({segments, thickness, colour, testID = 'preview-line'}: {segments: PreviewSegment[]; thickness: number; colour: string; testID?: string}): React.JSX.Element {
  return (
    <>
      {segments.map((s, k) => {
        const b = segmentBox(s, thickness);
        return (
          <View
            key={k}
            testID={testID}
            style={[styles.at, {left: b.left, top: b.top, width: b.width, height: b.height, backgroundColor: colour, transform: [{rotate: b.angle + 'rad'}]}]}
          />
        );
      })}
    </>
  );
}

/** White paint inside its clips: each clip is a view that cuts its pieces off at one of the cleared panel's rectangles. */
export function PaintClipsView({clips, thickness, testID}: {clips: PaintClip[]; thickness: number; testID: string}): React.JSX.Element {
  return (
    <>
      {clips.map((c, k) => (
        <View key={k} testID={testID + '-clip'} style={[styles.at, styles.clip, {left: c.left, top: c.top, width: c.width, height: c.height}]}>
          <GuideLinesView segments={c.segments} thickness={thickness} colour="#ffffff" testID={testID} />
        </View>
      ))}
    </>
  );
}

/** The picked panels one under the other, each as wide as the screen allows. */
export function Preview({page, pictureUri, panels, colour}: PreviewProps): React.JSX.Element {
  return (
    <View testID="preview" style={styles.preview} pointerEvents="none">
      {panels.map((p, i) => {
        const width = (p.frame.right - p.frame.left) * p.scale;
        const height = (p.frame.bottom - p.frame.top) * p.scale;
        const place = (r: Rect) => ({
          left: (r.left - p.frame.left) * p.scale,
          top: (r.top - p.frame.top) * p.scale,
          width: (r.right - r.left) * p.scale,
          height: (r.bottom - r.top) * p.scale,
        });
        const onFrame = (r: Rect) => {
          const at = place(r);
          return {left: at.left, top: at.top, right: at.left + at.width, bottom: at.top + at.height};
        };
        return (
          <View key={i} testID="preview-panel" style={[styles.panel, {width, height}, (!pictureUri || p.shape) && styles.outline, p.shape && styles.plain]}>
            {p.shape ? (
              p.shape.map((r, k) => <View key={'s' + k} testID="preview-shape" style={[styles.at, styles.paper, place(r)]} />)
            ) : pictureUri ? (
              <Image
                source={{uri: pictureUri}}
                resizeMode="stretch"
                style={[styles.at, {left: -p.frame.left * p.scale, top: -p.frame.top * p.scale, width: page.width * p.scale, height: page.height * p.scale}]}
              />
            ) : (
              p.outlines.map((r, k) => <View key={'o' + k} testID="preview-outline" style={[styles.at, styles.ink, place(r)]} />)
            )}
            {p.paint ? <PaintClipsView clips={clipPaint(p.paint.segments, p.paint.thickness, joinRects(p.paint.rects.map(onFrame), 1 / PixelRatio.get()))} thickness={p.paint.thickness} testID="preview-paint" /> : null}
            <GuideLinesView segments={p.segments} thickness={p.thickness} colour={colour} />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  preview: {marginHorizontal: PREVIEW_SIDE, marginTop: 16, alignItems: 'center', gap: 16},
  panel: {overflow: 'hidden', backgroundColor: '#ffffff'},
  outline: {borderWidth: LINE, borderColor: '#000000'},
  at: {position: 'absolute'},
  clip: {overflow: 'hidden'},
  ink: {backgroundColor: '#000000'},
  // A plain panel: grey around the panel's shape, which is white.
  plain: {backgroundColor: '#c8c8c8'},
  paper: {backgroundColor: '#ffffff'},
});
