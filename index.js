/**
 * Plugin entry: registers the UI and the five buttons.
 * @format
 */

import {AppRegistry, Image} from 'react-native';
import App from './App';
import {name as appName} from './app.json';
import {PluginManager} from 'sn-plugin-lib';
import {BUTTON_COMPOSITION, BUTTON_DRAW, BUTTON_GUIDES, BUTTON_OVAL, BUTTON_PICK_PANEL, COMPOSITION_BUTTON_NAME, OVAL_BUTTON_NAME, PERSPECTIVE_BUTTON_NAME} from './src/buttons';

AppRegistry.registerComponent(appName, () => App);

PluginManager.init();

const perspectiveIcon = Image.resolveAssetSource(require('./assets/perspective-icon.png')).uri;
const compositionIcon = Image.resolveAssetSource(require('./assets/composition-icon.png')).uri;
const ovalIcon = Image.resolveAssetSource(require('./assets/oval-icon.png')).uri;

// Toolbar button in NOTE and DOC: opens the screen that draws a one-point fan.
PluginManager.registerButton(1, ['NOTE', 'DOC'], {
  id: BUTTON_DRAW,
  name: PERSPECTIVE_BUTTON_NAME,
  icon: perspectiveIcon,
  showType: 1,
});

// Lasso toolbar button, enabled when the selection holds geometric shapes (type 5), with or without handwriting
// (type 0): it reads only the shapes as marks and draws perspective guides. Handwriting is allowed because a lasso
// around the marks on a busy page often catches a stray sketch stroke (ISS-0002, TASK-0047).
PluginManager.registerButton(2, ['NOTE', 'DOC'], {
  id: BUTTON_GUIDES,
  name: PERSPECTIVE_BUTTON_NAME,
  icon: perspectiveIcon,
  editDataTypes: [0, 5],
  showType: 1,
});

// Button in the toolbar, in notes only: opens the composition guides screen with no panel picked.
PluginManager.registerButton(1, ['NOTE'], {
  id: BUTTON_PICK_PANEL,
  name: COMPOSITION_BUTTON_NAME,
  icon: compositionIcon,
  showType: 1,
});

// Lasso toolbar button in notes, enabled when the selection holds handwriting (0), pictures (2) or straight lines and
// shapes (5): opens the composition guides screen with the panel under the selection picked.
PluginManager.registerButton(2, ['NOTE'], {
  id: BUTTON_COMPOSITION,
  name: COMPOSITION_BUTTON_NAME,
  icon: compositionIcon,
  editDataTypes: [0, 2, 5],
  showType: 1,
});

// Lasso toolbar button in NOTE and DOC, enabled as the "Perspective" one: what is lassoed, drawn shapes or a rough oval,
// gets ovals (TASK-0171).
PluginManager.registerButton(2, ['NOTE', 'DOC'], {
  id: BUTTON_OVAL,
  name: OVAL_BUTTON_NAME,
  icon: ovalIcon,
  editDataTypes: [0, 5],
  showType: 1,
});
