/**
 * The buttons the plugin registers when it starts (TASK-0115): the lasso menu item is "Perspective guides", so it can be
 * told apart from the Composition Guides plugin's item, and it keeps id 400, because the Supernote remembers buttons by id.
 */
import {BUTTON_DRAW, BUTTON_GUIDES} from '../../src/buttons';
import {sdk} from '../../test-support/sdk';

beforeEach(() => sdk.reset());

/** Loads the plugin entry, `index.js`, afresh and returns the options of each `registerButton` call by button type. */
function registeredButtons(): Map<number, {id: number; name: string; editDataTypes?: number[]; showType: number}> {
  jest.isolateModules(() => {
    require('../../index');
  });
  const found = new Map();
  for (const call of sdk.callsTo('registerButton')) {
    const [type, , options] = call.args as [number, string[], {id: number; name: string; editDataTypes?: number[]; showType: number}];
    found.set(type, options);
  }
  return found;
}

describe('the buttons the plugin registers', () => {
  it('the lasso button keeps id 400 and is named "Perspective guides"', () => {
    const lasso = registeredButtons().get(2);
    expect(lasso).toBeDefined();
    expect(lasso?.id).toBe(BUTTON_GUIDES);
    expect(lasso?.id).toBe(400);
    expect(lasso?.name).toBe('Perspective guides');
    expect(lasso?.editDataTypes).toEqual([0, 5]);
  });

  it('the toolbar button keeps id 100 and is named "Perspective"', () => {
    const toolbar = registeredButtons().get(1);
    expect(toolbar?.id).toBe(BUTTON_DRAW);
    expect(toolbar?.name).toBe('Perspective');
  });
});
