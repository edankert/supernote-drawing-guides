/**
 * Works out where everything on a page lies in a window of a given size, without a tablet (TASK-0169).
 * @format
 */

export type HostNode = {type: string; props: Record<string, unknown>; children: (HostNode | string)[] | null};
export type Place = {left: number; top: number; width: number; height: number};
/** A view or a text with its place. `scrolls` is true for one inside a list that scrolls, so it can be reached below the window. */
export type Named = {name: string; at: Place; scrolls: boolean};
/** A control, with the controls it sits inside: a switch in a row that also takes a tap lies over that row on purpose. */
export type Tap = Named & {within: Tap[]};
export type Measured = {places: Record<string, Place>; cut: string[]; taps: Tap[]; texts: Named[]; ids: Named[]};
/** What a test calls a view: by default its testID. */
export type NameOfView = (view: HostNode, textOf: (view: HostNode) => string) => string | undefined;

/**
 * The page laid out in a window, for the tests about places: jest has no layout engine, so this works out the few rules the
 * pages use, which are rows, columns, flex, gap, padding, margin, border, fixed and smallest sizes, and absolute places.
 * A letter counts as 0.55 of the font size. `places` holds each view `nameOfView` gives a name. `cut` names what does not
 * fit: a text without room, or a view past the end of the one it is in. `taps` are the areas that take a tap: every
 * Pressable and text box, by its label or its text. `texts` holds every text, and `ids` every named view, each with its
 * place. A list that scrolls may be longer than its window, so its rows are measured below the window too. A row that wraps
 * puts a view that does not fit on the next line.
 *
 * Copied from `__tests__/screen.test.tsx` of supernote-comic-panels (TASK-0169).
 */
export function measure(root: HostNode, width: number, height: number, nameOfView: NameOfView = view => view.props.testID as string | undefined): Measured {
  type Style = Record<string, number | string | undefined>;
  // Each view is asked for its style and its size many times in one measuring, so they are worked out once (TASK-0164).
  const styles_ = new Map<HostNode, Style>();
  const widths_ = new Map<HostNode, number>();
  const heights_ = new Map<HostNode, Map<number, number>>();
  const styleOf = (n: HostNode): Style => {
    let s = styles_.get(n);
    if (!s) {
      s = Object.assign({}, ...[n.props.style].flat(5).filter(Boolean)) as Style;
      styles_.set(n, s);
    }
    return s;
  };
  const num = (v: unknown) => (typeof v === 'number' ? v : undefined);
  const side = (s: Style, kind: 'padding' | 'margin' | 'border', edge: 'Top' | 'Bottom' | 'Left' | 'Right') => {
    const axis = edge === 'Top' || edge === 'Bottom' ? 'Vertical' : 'Horizontal';
    const w = kind === 'border' ? 'Width' : '';
    return num(s[kind + edge + w]) ?? num(s[kind + axis + w]) ?? num(s[kind + w]) ?? 0;
  };
  const inset = (s: Style, edge: 'Top' | 'Bottom' | 'Left' | 'Right') => side(s, 'padding', edge) + side(s, 'border', edge);
  const textOf = (n: HostNode): string => (n.children ?? []).map(c => (typeof c === 'string' ? c : textOf(c))).join('');
  const kids = (n: HostNode) => (n.children ?? []).filter((c): c is HostNode => typeof c !== 'string');
  const inFlow = (n: HostNode) => styleOf(n).position !== 'absolute';
  const grows = (s: Style) => num(s.flex) ?? num(s.flexGrow) ?? 0;
  const across = (s: Style, edges: ['Left', 'Right'] | ['Top', 'Bottom']) => side(s, 'margin', edges[0]) + side(s, 'margin', edges[1]);
  const lineOf = (s: Style) => num(s.lineHeight) ?? Math.ceil((num(s.fontSize) ?? 14) * 1.2);
  const lettersOf = (n: HostNode) => textOf(n).length * (num(styleOf(n).fontSize) ?? 14) * 0.55;

  /** The width a view asks for by itself. */
  const ownWidth = (n: HostNode): number => {
    let w = widths_.get(n);
    if (w === undefined) {
      w = askedWidth(n);
      widths_.set(n, w);
    }
    return w;
  };
  const askedWidth = (n: HostNode): number => {
    const s = styleOf(n);
    const pad = inset(s, 'Left') + inset(s, 'Right');
    const list = kids(n).filter(inFlow);
    const widths = list.map(k => ownWidth(k) + across(styleOf(k), ['Left', 'Right']));
    const inside = n.type === 'Text' ? lettersOf(n) : s.flexDirection === 'row' ? widths.reduce((a, b) => a + b, 0) + (num(s.gap) ?? 0) * Math.max(0, list.length - 1) : Math.max(0, ...widths);
    return num(s.width) !== undefined ? Math.max(num(s.width)!, pad) : Math.max(num(s.minWidth) ?? 0, inside + pad);
  };
  /** The widths of the views in a row, after flex has shared out what is left. */
  const rowWidths = (s: Style, list: HostNode[], room: number): number[] => {
    const styles = list.map(styleOf);
    const base = list.map((k, i) => (num(styles[i].flex) ? 0 : ownWidth(k)));
    const margins = styles.reduce((a, k) => a + across(k, ['Left', 'Right']), 0);
    const left = room - margins - (num(s.gap) ?? 0) * Math.max(0, list.length - 1) - base.reduce((a, b) => a + b, 0);
    const all = styles.reduce((a, k) => a + grows(k), 0);
    const shrink = styles.reduce((a, k, i) => a + (num(k.flexShrink) ?? 0) * base[i], 0);
    return base.map((b, i) => (left >= 0 ? b + (all ? (left * grows(styles[i])) / all : 0) : b + (shrink ? (left * (num(styles[i].flexShrink) ?? 0) * b) / shrink : 0)));
  };
  /** The lines of a row that wraps: the views on each, with the width each asks for. */
  const wrapped = (s: Style, list: HostNode[], room: number): {view: HostNode; width: number}[][] => {
    const lines: {view: HostNode; width: number}[][] = [];
    let used = Infinity;
    for (const view of list) {
      const w = ownWidth(view);
      if (used + (num(s.gap) ?? 0) + w > room + 0.01) {
        lines.push([]);
        used = -(num(s.gap) ?? 0);
      }
      lines[lines.length - 1].push({view, width: w});
      used += (num(s.gap) ?? 0) + w;
    }
    return lines;
  };
  /** The height a view asks for at a width. */
  const ownHeight = (n: HostNode, w: number): number => {
    let at = heights_.get(n);
    if (!at) {
      at = new Map();
      heights_.set(n, at);
    }
    let h = at.get(w);
    if (h === undefined) {
      h = askedHeight(n, w);
      at.set(w, h);
    }
    return h;
  };
  const askedHeight = (n: HostNode, w: number): number => {
    const s = styleOf(n);
    const pad = inset(s, 'Top') + inset(s, 'Bottom');
    // A view is never lower than its border and padding, as in Yoga: the warning triangle is drawn from borders alone.
    if (num(s.height) !== undefined) {
      return Math.max(num(s.height)!, pad);
    }
    const room = w - inset(s, 'Left') - inset(s, 'Right');
    if (n.type === 'Text') {
      const lines = Math.min(num(n.props.numberOfLines) ?? 99, Math.max(1, Math.ceil(lettersOf(n) / Math.max(1, room))));
      return Math.max(num(s.minHeight) ?? 0, lines * lineOf(s) + pad);
    }
    const list = kids(n).filter(inFlow);
    if (s.flexWrap === 'wrap') {
      const lines = wrapped(s, list, room).map(l => Math.max(...l.map(v => ownHeight(v.view, v.width))));
      return lines.reduce((a, b) => a + b, 0) + (num(s.gap) ?? 0) * Math.max(0, lines.length - 1) + pad;
    }
    const isRow = s.flexDirection === 'row';
    const widths = isRow ? rowWidths(s, list, room) : list.map(k => num(styleOf(k).width) ?? room - across(styleOf(k), ['Left', 'Right']));
    const heights = list.map((k, i) => ownHeight(k, widths[i]) + across(styleOf(k), ['Top', 'Bottom']));
    const inside = isRow ? Math.max(0, ...heights) : heights.reduce((a, b) => a + b, 0) + (num(s.gap) ?? 0) * Math.max(0, list.length - 1);
    return Math.max(num(s.minHeight) ?? 0, inside + pad);
  };

  const places: Record<string, Place> = {};
  const cut: string[] = [];
  const taps: Tap[] = [];
  const texts: Named[] = [];
  const ids: Named[] = [];
  const nameOf = (n: HostNode) => nameOfView(n, textOf);
  const put = (n: HostNode, at: Place, scrolls = false, within: Tap[] = []) => {
    const s = styleOf(n);
    const name = nameOf(n);
    if (name !== undefined && !places[name]) {
      places[name] = at;
    }
    if (name !== undefined) {
      ids.push({name, at, scrolls});
    }
    if (n.type === 'Text') {
      texts.push({name: textOf(n), at, scrolls});
    }
    if (typeof n.props.onClick === 'function' && n.type !== 'Text') {
      const tap = {name: (n.props.accessibilityLabel as string | undefined) ?? textOf(n), at, scrolls, within};
      taps.push(tap);
      within = [...within, tap];
    }
    if (n.type.includes('TextInput')) {
      taps.push({name: n.props.accessibilityLabel as string, at, scrolls, within});
      return;
    }
    if (n.type === 'RCTScrollView') {
      ids.push({name: 'scroll', at, scrolls});
      kids(n).forEach(k => put(k, {...at, height: ownHeight(k, at.width)}, true, within));
      return;
    }
    if (n.type === 'Text') {
      // A text with an ellipsis mode is meant to be cut when a name is very long.
      if (n.props.ellipsizeMode !== undefined) {
        return;
      }
      const limit = Math.min(num(n.props.numberOfLines) ?? 99, Math.floor((at.height - inset(s, 'Top') - inset(s, 'Bottom') + 0.01) / lineOf(s)));
      const room = at.width - inset(s, 'Left') - inset(s, 'Right');
      if (lettersOf(n) > limit * room + 0.01) {
        cut.push('text "' + textOf(n) + '"');
      }
      return;
    }
    const inner = {left: at.left + inset(s, 'Left'), top: at.top + inset(s, 'Top'), width: at.width - inset(s, 'Left') - inset(s, 'Right'), height: at.height - inset(s, 'Top') - inset(s, 'Bottom')};
    const list = kids(n).filter(inFlow);
    if (s.flexWrap === 'wrap') {
      let top = inner.top;
      for (const l of wrapped(s, list, inner.width)) {
        let left = inner.left;
        const high = Math.max(...l.map(v => ownHeight(v.view, v.width)));
        for (const v of l) {
          if (v.width > inner.width + 0.01) {
            cut.push(textOf(v.view) + ' is wider than its row');
          }
          put(v.view, {left, top, width: v.width, height: high}, scrolls, within);
          left += v.width + (num(s.gap) ?? 0);
        }
        top += high + (num(s.gap) ?? 0);
      }
      return;
    }
    const styles = list.map(styleOf);
    const isRow = s.flexDirection === 'row';
    const gap = num(s.gap) ?? 0;
    const centred = (k: Style) => (k.alignSelf ?? s.alignItems) === 'center';
    const widths = isRow ? rowWidths(s, list, inner.width) : list.map((k, i) => num(styles[i].width) ?? (centred(styles[i]) ? Math.min(ownWidth(k), inner.width) : inner.width - across(styles[i], ['Left', 'Right'])));
    let heights = list.map((k, i) => ownHeight(k, widths[i]));
    if (isRow) {
      heights = heights.map((h, i) => (centred(styles[i]) || num(styles[i].height) !== undefined ? h : inner.height - across(styles[i], ['Top', 'Bottom'])));
    } else {
      heights = heights.map((h, i) => (num(styles[i].flex) ? 0 : h));
      const used = heights.reduce((a, b, i) => a + b + across(styles[i], ['Top', 'Bottom']), 0) + gap * Math.max(0, list.length - 1);
      const all = styles.reduce((a, k) => a + grows(k), 0);
      heights = heights.map((h, i) => h + (all ? (Math.max(0, inner.height - used) * grows(styles[i])) / all : 0));
    }
    const used = (isRow ? widths : heights).reduce((a, b, i) => a + b + across(styles[i], isRow ? ['Left', 'Right'] : ['Top', 'Bottom']), 0) + gap * Math.max(0, list.length - 1);
    const spare = (isRow ? inner.width : inner.height) - used;
    if (spare < -0.01) {
      cut.push((name ?? textOf(n)) + ' is ' + Math.round(-spare) + ' too ' + (isRow ? 'narrow' : 'low'));
    }
    let next = (isRow ? inner.left : inner.top) + (s.justifyContent === 'center' ? spare / 2 : 0);
    const between = gap + (s.justifyContent === 'space-between' && list.length > 1 ? spare / (list.length - 1) : 0);
    list.forEach((k, i) => {
      const m = styles[i];
      if (isRow) {
        const top = centred(m) ? inner.top + (inner.height - heights[i]) / 2 : inner.top + side(m, 'margin', 'Top');
        put(k, {left: next + side(m, 'margin', 'Left'), top, width: widths[i], height: heights[i]}, scrolls, within);
        next += widths[i] + across(m, ['Left', 'Right']) + between;
      } else {
        const left = centred(m) ? inner.left + (inner.width - widths[i]) / 2 : inner.left + side(m, 'margin', 'Left');
        put(k, {left, top: next + side(m, 'margin', 'Top'), width: widths[i], height: heights[i]}, scrolls, within);
        next += heights[i] + across(m, ['Top', 'Bottom']) + between;
      }
    });
    for (const k of kids(n).filter(c => !inFlow(c))) {
      const m = styleOf(k);
      const left = num(m.left) ?? 0;
      const top = num(m.top) ?? 0;
      const w = num(m.width) ?? (m.right !== undefined ? at.width - left - (num(m.right) ?? 0) : ownWidth(k));
      const h = num(m.height) ?? (m.bottom !== undefined ? at.height - top - (num(m.bottom) ?? 0) : ownHeight(k, w));
      put(k, {left: at.left + left, top: at.top + top, width: w, height: h}, scrolls, within);
    }
  };
  put(root, {left: 0, top: 0, width, height});
  return {places, cut, taps, texts, ids};
}

const lies = (a: Place, b: Place) => a.left + a.width > b.left + 0.01 && b.left + b.width > a.left + 0.01 && a.top + a.height > b.top + 0.01 && b.top + b.height > a.top + 0.01;

/**
 * What is wrong with a measured page in a window, each as a line; none for a page that is right: something does not fit its
 * place, a control or a text passes a side of the window, a control or a text outside a list that scrolls ends below the
 * window, or one control lies over another.
 */
export function faults(seen: Measured, width: number, height: number): string[] {
  const all = [...seen.taps, ...seen.texts];
  return [
    ...seen.cut,
    ...all.filter(t => t.at.left < -0.01 || t.at.left + t.at.width > width + 0.01).map(t => t.name + ' passes a side'),
    ...all.filter(t => !t.scrolls && t.at.top + t.at.height > height + 0.01).map(t => t.name + ' is below the window'),
    ...seen.taps.flatMap((a, i) => seen.taps.slice(i + 1).filter(b => lies(a.at, b.at) && !b.within.includes(a) && !a.within.includes(b)).map(b => a.name + ' lies over ' + b.name)),
  ];
}
