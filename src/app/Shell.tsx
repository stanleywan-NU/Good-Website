"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import Cursor from "./Cursor";
import { ThemeDoodle } from "./Doodles";
import Notebook from "./Notebook";
import { INK, WHITE } from "./theme";

// The frame around the whole site: the notebook on its desk, the light/dark
// button (bottom left) and the pencil cursor.

const REVEAL_DURATION = 1550;
const REVEAL_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

export default function Shell({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  const activeTransitionRef = useRef<ViewTransition | null>(null);

  const isDark = theme === "dark";

  function toggleTheme() {
    // A previous reveal is skipped to its end so a new click can start at once.
    if (activeTransitionRef.current) activeTransitionRef.current.skipTransition();
    // The snapshot the transition takes must see the button at rest size.
    if (toggleBtnRef.current) for (const a of toggleBtnRef.current.getAnimations()) a.cancel();

    const btnRect = toggleBtnRef.current?.getBoundingClientRect();
    const x = btnRect ? btnRect.left + btnRect.width / 2 : window.innerWidth / 2;
    const y = btnRect ? btnRect.top + btnRect.height / 2 : 0;

    const root = document.documentElement;
    root.style.setProperty("--reveal-x", `${x}px`);
    root.style.setProperty("--reveal-y", `${y}px`);
    root.style.setProperty("--reveal-radius", "0px");

    // Updater form so rapid clicks alternate instead of reusing a stale value.
    const flipTheme = () => setTheme((prev) => (prev === "light" ? "dark" : "light"));

    if (typeof document.startViewTransition !== "function") {
      flipTheme();
      return;
    }

    const maxRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const transition = document.startViewTransition(() => {
      flushSync(flipTheme);
    });
    activeTransitionRef.current = transition;
    transition.finished.finally(() => {
      if (activeTransitionRef.current === transition) activeTransitionRef.current = null;
      root.style.removeProperty("--reveal-x");
      root.style.removeProperty("--reveal-y");
      root.style.removeProperty("--reveal-radius");
    });
    transition.ready
      .then(() => {
        root.animate([{ "--reveal-radius": "0px" }, { "--reveal-radius": `${maxRadius}px` }], {
          duration: REVEAL_DURATION,
          easing: REVEAL_EASING,
          pseudoElement: "::view-transition-new(root)",
          fill: "forwards",
        });
      })
      .catch(() => {});
  }

  return (
    <>
      <Notebook isDark={isDark}>{children}</Notebook>
      <button
        ref={toggleBtnRef}
        type="button"
        data-cursor-melt
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        onClick={toggleTheme}
        className={`nb-theme ${isDark ? "nb-dark" : ""}`}
        style={{ color: isDark ? WHITE : INK }}
      >
        <ThemeDoodle isDark={isDark} />
      </button>
      <Cursor color={isDark ? WHITE : INK} />
    </>
  );
}
