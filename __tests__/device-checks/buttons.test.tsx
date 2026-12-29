/**
 * The buttons the plugin registers when it starts: the four older buttons keep their ids and places,
 * because the Supernote remembers buttons by id, and each half has one name in both places (TASK-0150).
 */
import {BUTTON_COMPOSITION, BUTTON_DRAW, BUTTON_GUIDES, BUTTON_OVAL, BUTTON_PICK_PANEL} from '../../src/buttons';
import {sdk} from '../../test-support/sdk';

beforeEach(() => sdk.reset());

type Options = {id: number; name: string; icon: string; editDataTypes?: number[]; showType: number};

/**
 * Loads the plugin entry, `index.js`, afresh and returns the type, note types and options of each `registerButton` call by button id.
 * Under jest `Image.resolveAssetSource` answers `{testUri}` (the file's path) and no `uri`, so every icon would be `undefined`; the
 * spy hands that path on as the `uri`, so each button's icon names its file.
 */
function registeredButtons(): Map<number, Options & {type: number; in: string[]}> {
  jest.isolateModules(() => {
    const {Image} = require('react-native');
    jest.spyOn(Image, 'resolveAssetSource').mockImplementation((source: any) => ({uri: source.testUri}) as any);
    require('../../index');
  });
  const found = new Map();
  for (const call of sdk.callsTo('registerButton')) {
    const [type, notes, options] = call.args as [number, string[], Options];
    found.set(options.id, {...options, type, in: notes});
  }
  return found;
}

describe('the buttons the plugin registers', () => {
  it('registers the two perspective buttons, then the two composition buttons, then "Oval"', () => {
    expect([...registeredButtons().keys()]).toEqual([BUTTON_DRAW, BUTTON_GUIDES, BUTTON_PICK_PANEL, BUTTON_COMPOSITION, BUTTON_OVAL]);
    expect([BUTTON_DRAW, BUTTON_GUIDES, BUTTON_PICK_PANEL, BUTTON_COMPOSITION, BUTTON_OVAL]).toEqual([100, 400, 110, 410, 420]);
  });

  it('the oval lasso button is 420, in notes and documents, with its own icon', () => {
    const lasso = registeredButtons().get(420)!;
    expect(lasso).toMatchObject({type: 2, in: ['NOTE', 'DOC'], name: 'Oval', editDataTypes: [0, 5], showType: 1});
    expect(lasso.icon.split('/').slice(-2).join('/')).toBe('assets/oval-icon.png');
  });

  it('the lasso button keeps id 400 and is named "Perspective"', () => {
    const lasso = registeredButtons().get(400);
    expect(lasso).toMatchObject({type: 2, in: ['NOTE', 'DOC'], name: 'Perspective', editDataTypes: [0, 5], showType: 1});
  });

  it('the toolbar button keeps id 100 and is named "Perspective"', () => {
    expect(registeredButtons().get(100)).toMatchObject({type: 1, in: ['NOTE', 'DOC'], name: 'Perspective', showType: 1});
  });

  it('the composition toolbar button is 110, in notes only', () => {
    const toolbar = registeredButtons().get(110);
    expect(toolbar).toMatchObject({type: 1, in: ['NOTE'], name: 'Composition', showType: 1});
    expect(toolbar?.editDataTypes).toBeUndefined();
  });

  it('the composition lasso button is 410, in notes only', () => {
    expect(registeredButtons().get(410)).toMatchObject({type: 2, in: ['NOTE'], name: 'Composition', editDataTypes: [0, 2, 5], showType: 1});
  });

  it('gives the perspective buttons the box icon and the composition buttons the grid icon', () => {
    const icons = [...registeredButtons().values()].map(button => [button.id, button.icon.split('/').slice(-2).join('/')]);
    expect(icons).toEqual([
      [BUTTON_DRAW, 'assets/perspective-icon.png'],
      [BUTTON_GUIDES, 'assets/perspective-icon.png'],
      [BUTTON_PICK_PANEL, 'assets/composition-icon.png'],
      [BUTTON_COMPOSITION, 'assets/composition-icon.png'],
      [BUTTON_OVAL, 'assets/oval-icon.png'],
    ]);
  });
});
