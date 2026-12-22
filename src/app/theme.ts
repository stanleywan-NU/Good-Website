import type { PastelName } from "./projects";

// Page background: a warm cream in light mode, a warm near-black in dark.
export const BG_LIGHT = "#f9f1de";
export const BG_DARK = "#211d1a";
// Text/icon color and outline color, per mode.
export const WHITE = "#ffffff";
export const BLACK = "#000000";
export const INK = "#2b2420";
// Unfilled part of the progress strip: a fixed neutral gray so it stays
// visible on both the cream and the dark background.
export const PROGRESS_TRACK = "#a39c8e";

// One pastel per project. Dark mode uses a deeper version of the same hue so
// the fill doesn't look washed out against the dark page.
const PASTELS: Record<PastelName, { light: string; dark: string }> = {
  red: { light: "#e57373", dark: "#c14f4f" },
  pink: { light: "#f4bcd3", dark: "#b9628a" },
  green: { light: "#a8e0b8", dark: "#5fa878" },
  orange: { light: "#ffcfa0", dark: "#d99a4e" },
  periwinkle: { light: "#b7b0e8", dark: "#5546b9" },
};

export function pastel(name: PastelName, isDark: boolean) {
  return isDark ? PASTELS[name].dark : PASTELS[name].light;
}

// The baby blue circle that runs through the site (the logo, the name scene).
export const ACCENT_BLUE = "#bddff5";
export const ACCENT_BLUE_DARK = "#5f9cc4";

// Each of the big tabs has its own colored pencil.
export const TAB_COLORS = {
  Work: { light: "#6fb1e4", dark: "#4f93c7" },
  About: { light: "#f5c542", dark: "#b98d1c" },
  "And?": { light: "#c58fdb", dark: "#8f5aa8" },
  Resume: { light: "#5cc2a6", dark: "#2f8a72" },
};
