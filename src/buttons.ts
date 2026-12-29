/** The name of each half's two buttons, the same in the toolbar and in the lasso menu (TASK-0150). */
export const PERSPECTIVE_BUTTON_NAME = 'Perspective';
export const COMPOSITION_BUTTON_NAME = 'Composition';
/** The lasso button that does everything with ovals (TASK-0171); it has no toolbar button. */
export const OVAL_BUTTON_NAME = 'Oval';

/** Button ids. Keep them stable: the device remembers buttons by id. */
export const BUTTON_DRAW = 100;
export const BUTTON_GUIDES = 400;
/** The "Composition" toolbar button, which opens the picker with nothing picked. */
export const BUTTON_PICK_PANEL = 110;
/** The "Composition" lasso button. */
export const BUTTON_COMPOSITION = 410;
/** The "Oval" lasso button. */
export const BUTTON_OVAL = 420;

/** One press of a button: its id, and a number that rises with every press. */
export type Press = {id: number; n: number};
