/**
 * The plugin's view. It holds the only button listener and shows the screen of the button pressed: the perspective screen for
 * the "Perspective" buttons, the composition screen for the "Composition" buttons and the oval screen for "Oval". Each press is
 * passed on as the button's id and a number that rises with every press, so the screen opens afresh each time.
 * @format
 */

import React, {useLayoutEffect, useState} from 'react';
import {PluginManager} from 'sn-plugin-lib';
import {BUTTON_COMPOSITION, BUTTON_DRAW, BUTTON_GUIDES, BUTTON_OVAL, BUTTON_PICK_PANEL, type Press} from './src/buttons';
import CompositionScreen from './src/composition/CompositionScreen';
import {OvalScreen} from './src/OvalScreen';
import PerspectiveScreen from './src/PerspectiveScreen';

const PERSPECTIVE_BUTTONS = [BUTTON_DRAW, BUTTON_GUIDES];
const COMPOSITION_BUTTONS = [BUTTON_PICK_PANEL, BUTTON_COMPOSITION];

function App(): React.JSX.Element {
  /** The last press of a button the plugin has; null until there is one. */
  const [press, setPress] = useState<Press | null>(null);

  // A press made before this listener was added is handed to it while it is added; as a layout effect the screen of that
  // button is on the view before anything is painted.
  useLayoutEffect(() => {
    const sub = PluginManager.registerButtonListener({
      onButtonPress: (event: {id: number}) => {
        if (PERSPECTIVE_BUTTONS.includes(event.id) || COMPOSITION_BUTTONS.includes(event.id) || event.id === BUTTON_OVAL) {
          setPress(last => ({id: event.id, n: (last?.n ?? 0) + 1}));
        }
      },
    });
    return () => sub.remove();
  }, []);

  if (press && COMPOSITION_BUTTONS.includes(press.id)) {
    return <CompositionScreen press={press} />;
  }
  if (press?.id === BUTTON_OVAL) {
    return <OvalScreen press={press} />;
  }
  return <PerspectiveScreen press={press} />;
}

export default App;
