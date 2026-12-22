// The line that the menu and the progress strip share lives in the background
// layer, on the grid paper. This is where it rests in each state, and where the
// menu (which owns the open / closed state) tells the background it should be.

// Beside the progress strip when the menu is folded away.
export const STRIP_LINE_X = 100;
// Beside the open menu.
export const MENU_LINE_X = 320;

// Written by the menu, read by the background every frame. null means there's
// no line (a phone-sized screen), so the background stays plain.
export const spineTarget: { x: number | null } = { x: null };
// Where the line is right now, mid-slide included. Written by the background,
// read by anything that has to stay to the right of it.
export const spineLive: { x: number | null } = { x: null };
