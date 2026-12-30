/**
 * The "▼ More below" bar of a page in a window (TASK-0176). Jest has no layout engine, so the sizes the list would report
 * on the tablet are worked out with `measure` and handed to it.
 */
import {act as usualAct, type ReactTestInstance} from 'react-test-renderer';
import {MORE_BELOW_HEIGHT} from '../src/geometry';
import type {Measured} from './measure';

/** Whether a row is hidden, whether the bar shows before the list is scrolled and at its end, and where the list and its first row lie. */
export type ListSeen = {hidden: boolean; bar: boolean; barAtEnd: boolean; windowFoot: number; firstRowTop: number};

/** Gives the list of the page its sizes, then scrolls it to its end and back. Null for a page with no list. */
export function moreBelow(root: ReactTestInstance, seen: Measured, act: typeof usualAct = usualAct): ListSeen | null {
  // Found by what it is told, so it works for a page loaded with its own copy of react-native too.
  const list = root.findAll(n => typeof n.type !== 'string' && typeof n.props.onContentSizeChange === 'function' && typeof n.props.onScroll === 'function')[0];
  if (!list) {
    return null;
  }
  const at = seen.ids.find(i => i.name === 'scroll')!.at;
  const inside = [...seen.texts, ...seen.taps].filter(t => t.scrolls);
  const content = Math.max(0, ...inside.map(t => t.at.top + t.at.height)) - at.top;
  const end = Math.max(0, content + MORE_BELOW_HEIGHT - at.height);
  const bar = () => root.findAll(n => n.props.children === '▼ More below').length > 0;
  const scroll = (y: number) => {
    act(() => {
      list.props.onScroll({nativeEvent: {contentOffset: {y}}});
    });
  };
  act(() => {
    list.props.onLayout({nativeEvent: {layout: {width: at.width, height: at.height}}});
    list.props.onContentSizeChange(at.width, content + MORE_BELOW_HEIGHT);
  });
  scroll(0);
  const before = bar();
  scroll(end);
  const atEnd = bar();
  scroll(0);
  return {hidden: content > at.height + 4, bar: before, barAtEnd: atEnd, windowFoot: at.top + at.height, firstRowTop: Math.min(...inside.map(t => t.at.top))};
}

/** What is wrong with the bar, each as a line; none when it shows while a row is hidden and goes at the end. */
export function barFaults(list: ListSeen | null): string[] {
  if (!list) {
    return [];
  }
  return [
    ...(list.hidden && !list.bar ? ['a row is hidden and no "More below" shows'] : []),
    ...(list.barAtEnd ? ['"More below" shows at the end of the list'] : []),
    ...(list.hidden && list.firstRowTop >= list.windowFoot ? ['no part of a row shows without scrolling'] : []),
  ];
}
