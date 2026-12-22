/** Button ids. Keep them stable: the device remembers buttons by id. */
export const BUTTON_DRAW = 100;
export const BUTTON_GUIDES = 400;
/** The "Composition guides" toolbar button, which opens the picker with nothing picked. */
export const BUTTON_PICK_PANEL = 110;
/** The "Composition" lasso button. */
export const BUTTON_COMPOSITION = 410;

/** One press of a button: its id, and a number that rises with every press. */
export type Press = {id: number; n: number};
