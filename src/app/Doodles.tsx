// The two little drawings on the frame of the site: the logo and the
// light/dark button.
import { ACCENT_BLUE, ACCENT_BLUE_DARK, INK, WHITE } from "./theme";

// The light/dark button: a moon or a sun doodled in the margin, coloured in a
// little off the lines.
export function ThemeDoodle({ isDark }: { isDark: boolean }) {
  const blue = isDark ? ACCENT_BLUE_DARK : ACCENT_BLUE;
  return (
    <svg width="54" height="54" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {isDark ? (
        <>
          <circle cx="26" cy="26" r="9" fill={blue} stroke="none" />
          <path d="M24 14.5C31 13.5 35 19 34 25C33 31 27 35 21 33C15 31 13 24 16 19C18 16 22 14.5 27 15.5" />
          <path d="M24 3.5L24.5 8M38 9L34.5 13M45 24L39.5 24.5M39 39L35 35M24 45L23.5 40M9 38.5L13 35M3 23.5L8.5 24M10 9.5L13.5 13" />
        </>
      ) : (
        <>
          <path d="M29 9C20 9 13 17 14 26C15 35 24 41 33 38C37 36 40 33 41 30C32 33 24 27 23 20C23 15 25 11 29 9Z" fill={blue} stroke="none" />
          <path d="M26 6C16 6 8 14 8.5 24C9 34 17 41 27 41C33 41 38 37 40.5 31.5C31 34.5 21.5 29 20 20.5C19 14.5 21.5 9 26 6C27 5.5 28 5.5 29 6" />
          <path d="M38 5C38.5 11 40 12.5 45 13C40 13.5 38.5 15 38 21C37.5 15 36 13.5 31 13C36 12.5 37.5 11 38 5Z" strokeWidth="1.8" />
        </>
      )}
    </svg>
  );
}

// The logo: an S written by hand over a dot scribbled in blue colored pencil.
export function LogoMark({ isDark }: { isDark: boolean }) {
  const ink = isDark ? WHITE : INK;
  return (
    <svg width="48" height="48" viewBox="9 9 32 32" fill="none" strokeLinecap="round" strokeLinejoin="round" className="block" aria-hidden>
      <path
        d="M28 11.4C34.4 11 39.2 16 38.8 22.4C38.5 28.6 33.6 33.4 27.4 32.8C21.2 32.4 16.8 27.6 17.2 21.4C17.6 15.6 22 11.6 28 11.4Z"
        fill={isDark ? ACCENT_BLUE_DARK : ACCENT_BLUE}
        opacity="0.75"
      />
      <path
        d="M18.5 19.5L24.5 12.5M17.5 24.5L30.5 11.5M19.5 28L34 13M22 31.5L37.5 15.5M26 33L39 19.5M31.5 32.5L38 26"
        stroke={isDark ? "#8cc4e8" : "#8fc3ea"}
        strokeWidth="1.7"
      />
      <path
        className="logo-stroke"
        d="M31.2 14C29 11.4 25.6 10.3 22.5 11.2C18.6 12.3 16.3 15.4 17.1 19.1C18 22.6 22 23.3 25.2 24.6C28.8 26 31.4 27.8 30.9 31.6C30.3 36 26.2 38.4 21.8 38.3C18 38.2 14.6 36.9 12.7 34.6C10.6 31.8 12.4 28.7 15.1 28.9C16.4 29 17.3 29.9 18 31.2"
        pathLength={1}
        stroke={ink}
        strokeWidth="2.3"
      />
      {/* Where the pen went over it again. */}
      <path d="M29.6 12.2C25.4 9.6 19.2 11 17.3 15.4M19.4 21.8C22.4 24.4 29 24.6 31.5 29.6M27.6 36.9C22.8 39.4 16.6 38.2 13.6 35.4" stroke={ink} strokeWidth="0.8" opacity="0.6" />
    </svg>
  );
}

