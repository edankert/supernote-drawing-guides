/**
 * Where a page's list was left and where it is put again (TASK-0179). Jest has no layout engine, so a test gives the list its
 * sizes and its scroll events, and reads what the list was asked to scroll to.
 */
import {act as usualAct, type ReactTestInstance} from 'react-test-renderer';

/** The heights a list is given: a window of 500 over 2000 of rows and the empty room under them. */
export const WINDOW = 500;
export const CONTENT = 2000;

/** The scrolling lists under `root`, found by what they are told, so it works with any copy of react-native. */
export const lists = (root: ReactTestInstance): ReactTestInstance[] =>
  root.findAll(n => !!n.instance && typeof n.instance.scrollTo === 'function' && typeof n.props.onContentSizeChange === 'function');

const only = (root: ReactTestInstance): ReactTestInstance => {
  const found = lists(root);
  if (found.length !== 1) {
    throw new Error('Expected one list on the page, found ' + found.length);
  }
  return found[0];
};

/** Lays the page's one list out and gives back every place it was asked to scroll to while that happened. */
export function layOut(root: ReactTestInstance, act: typeof usualAct = usualAct): number[] {
  const list = only(root);
  list.instance.scrollTo.mockClear();
  act(() => {
    list.props.onLayout({nativeEvent: {layout: {width: 700, height: WINDOW}}});
    list.props.onContentSizeChange(700, CONTENT);
  });
  return list.instance.scrollTo.mock.calls.map((c: {y: number}[]) => c[0].y);
}

/** Scrolls the page's list to `y`, as a finger would. */
export function scrollPage(root: ReactTestInstance, y: number, act: typeof usualAct = usualAct): void {
  layOut(root, act);
  const list = only(root);
  act(() => {
    list.props.onScroll({nativeEvent: {contentOffset: {x: 0, y}}});
  });
}
