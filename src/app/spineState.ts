// What the line (Spine) tells the background (Background): where it is on
// screen right now, and how strongly it's rippling. The ripple is the dots in
// the background moving; nothing is drawn for it.

export const spineState = {
  // False when there's no line on screen (a phone), so the background stays still.
  active: false,
  // The line's x position on screen, in px.
  x: 0,
  // How strong the ripple is, 0 to 1: 0 while the line is still, swelling when it
  // slides between the menu and the strip and dying away after.
  amp: 0,
};

// Distance between two crests, how fast they travel outward, and how far they reach.
export const RIPPLE_WAVELENGTH = 120;
export const RIPPLE_SPEED = 300; // px per second
export const RIPPLE_REACH = 380; // px; the waves fade out over about this distance
