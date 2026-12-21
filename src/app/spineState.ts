// What the line (Spine) tells the background (Background): where it is on
// screen right now, and how strongly it's rippling. They read the same clock,
// so the rings drawn by the line and the waves that bend the dots line up.

export const spineState = {
  // False when there's no line on screen (a phone), so the background stays still.
  active: false,
  // The line's x position on screen, in px.
  x: 0,
  // 1 is the resting ripple; it swells while the line slides or first appears.
  amp: 1,
};

// Distance between two rings, how fast they travel outward, and how far they reach.
export const RIPPLE_WAVELENGTH = 96;
export const RIPPLE_SPEED = 64; // px per second
export const RIPPLE_REACH = 190; // px; the waves fade out over about this distance
