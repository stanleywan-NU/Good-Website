"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import Background from "./Background";
import Doodle from "./Doodle";
import { MENU_LINE_X, spineTarget, STRIP_LINE_X } from "./spineLayout";
import { PROJECTS } from "./projects";
import { BG_DARK, BG_LIGHT, BLACK, INK, ACCENT_BLUE, ACCENT_BLUE_DARK, PROGRESS_TRACK, WHITE, TAB_COLORS } from "./theme";

// The frame around every page: the logo (top left), the light/dark button
// (bottom left), the left sidebar that shrinks into a progress strip once you
// scroll, the custom cursor, and the fade between pages.

const REVEAL_DURATION = 1550;
const REVEAL_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
const CURTAIN_MS = 260;
const LOGO_SIZE = 48;
// Anything you can click gets circled by hand, unless it's bigger than this.
const LOOP_MAX = { width: 420, height: 120 };
const LOOP_SECONDS = 0.28; // to draw the circle
type Site = {
  isDark: boolean;
  fg: string;
  bg: string;
  border: string;
  // Go to another page of the site with a fade. "/#limitus" on the Work page
  // scrolls to that project instead of leaving.
  go: (href: string) => void;
};

const SiteContext = createContext<Site | null>(null);

export function useSite(): Site {
  const site = useContext(SiteContext);
  if (!site) throw new Error("useSite must be used inside <Shell>");
  return site;
}

type Shape = "squiggle" | "bars" | "steps" | "line";

function shapeFor(pathname: string): Shape {
  if (pathname === "/") return "squiggle";
  if (pathname === "/about") return "bars";
  if (pathname === "/and") return "steps";
  return "line";
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [leaving, setLeaving] = useState(false);
  const [progress, setProgress] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  // The scene a stage page (Work, About, And?) is showing, if it has one.
  const [stage, setStage] = useState<{ id: string; index: number; count: number } | null>(null);
  // The color a page asks for behind everything (a project's color).
  const [backdrop, setBackdrop] = useState<string | null>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  const activeTransitionRef = useRef<ViewTransition | null>(null);

  const isDark = theme === "dark";
  const bg = isDark ? BG_DARK : BG_LIGHT;
  const fg = isDark ? WHITE : INK;
  const border = isDark ? WHITE : BLACK;

  const go = useCallback(
    (href: string) => {
      const url = new URL(href, window.location.href);
      if (url.pathname === window.location.pathname) {
        window.dispatchEvent(new CustomEvent("stage-jump", { detail: url.hash.replace("#", "") }));
        return;
      }
      setLeaving(true);
      window.setTimeout(() => router.push(href), CURTAIN_MS);
    },
    [router],
  );

  const site = useMemo<Site>(() => ({ isDark, fg, bg, border, go }), [isDark, fg, bg, border, go]);

  // The new page is in: fade the curtain back out.
  const [arriving, setArriving] = useState(false);
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    if (leaving) setArriving(true);
    setLeaving(false);
    setStage(null);
    setBackdrop(null);
  }

  useEffect(() => {
    if (!arriving) return;
    const done = window.setTimeout(() => setArriving(false), CURTAIN_MS);
    return () => window.clearTimeout(done);
  }, [arriving]);

  // While one page is turning into the next, nothing responds. The curtain
  // takes the pointer, and this stops the things that listen to the whole
  // window (scrolling, keys, the menu, doodling) before they hear anything.
  const turning = leaving || arriving;
  useEffect(() => {
    if (!turning) return;
    const swallow = (e: Event) => {
      // Browser shortcuts, such as reload, still work.
      if (e instanceof KeyboardEvent && (e.metaKey || e.ctrlKey)) return;
      e.stopPropagation();
      if (e.cancelable) e.preventDefault();
    };
    const kinds = ["wheel", "keydown", "touchstart", "touchmove", "pointerdown", "mousedown", "mousemove", "click"];
    const options = { capture: true, passive: false };
    for (const kind of kinds) window.addEventListener(kind, swallow, options);
    return () => {
      for (const kind of kinds) window.removeEventListener(kind, swallow, options);
    };
  }, [turning]);

  // How far down the page you are (0 to 1), and whether you've left the top.
  useEffect(() => {
    const read = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
      setScrolled(window.scrollY > 32);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    const ro = new ResizeObserver(read);
    ro.observe(document.body);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
      ro.disconnect();
    };
  }, [pathname]);

  // What the current page tells the frame: which scene it's on, and which
  // color it wants behind it.
  useEffect(() => {
    const onScene = (e: Event) => setStage((e as CustomEvent<{ id: string; index: number; count: number } | null>).detail);
    const onBackdrop = (e: Event) => setBackdrop((e as CustomEvent<string | null>).detail);
    window.addEventListener("stage-scene", onScene);
    window.addEventListener("backdrop", onBackdrop);
    return () => {
      window.removeEventListener("stage-scene", onScene);
      window.removeEventListener("backdrop", onBackdrop);
    };
  }, []);

  // A stage page has no scrolling; its progress is how many scenes in you are.
  const scene = stage?.id ?? null;
  const shownProgress = stage ? (stage.count > 1 ? stage.index / (stage.count - 1) : 0) : progress;
  const shownScrolled = stage ? stage.index > 0 : scrolled;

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
    <SiteContext.Provider value={site}>
      <div
        className="relative min-h-screen"
        style={
          {
            backgroundColor: backdrop ?? bg,
            color: fg,
            "--pen-line": penStroke(UNDER_PATH, "0 0 200 10", isDark ? WHITE : INK, 2),
            "--pen-rule": penStroke(RULE_PATH, "0 0 400 7", isDark ? WHITE : INK, 1.6, 0.4),
            "--pen-down": penStroke(DOWN_PATH, "0 0 10 400", isDark ? WHITE : INK, 2.6, 0.65),
          } as React.CSSProperties
        }
      >
        <Background color={backdrop ?? bg} fg={fg} isDark={isDark} />
        <Doodle key={pathname} isDark={isDark} />
        <div className="relative z-10">{children}</div>

        <button
          type="button"
          data-cursor-melt
          aria-label="Home"
          onClick={() => go("/")}
          className="group fixed top-5 left-6 z-50 rounded-full"
        >
          <LogoMark isDark={isDark} />
        </button>

        <button
          ref={toggleBtnRef}
          type="button"
          data-cursor-melt
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          onClick={toggleTheme}
          className="fixed bottom-5 left-5 z-50 flex h-14 w-14 items-center justify-center p-0 transition-transform duration-200 hover:scale-[1.12]"
          style={{ color: fg }}
        >
          <ThemeDoodle isDark={isDark} />
        </button>

        <Sidebar pathname={pathname} progress={shownProgress} scrolled={shownScrolled} scene={scene} site={site} />

        {/* The fade between pages. */}
        <div
          aria-hidden
          className="fixed inset-0 z-[60]"
          style={{ backgroundColor: bg, opacity: leaving ? 1 : 0, pointerEvents: turning ? "auto" : "none", transition: `opacity ${CURTAIN_MS}ms ease-out` }}
        />

        <Cursor color={fg} />
      </div>
    </SiteContext.Provider>
  );
}

// The logo: an S written in one pen stroke, like the progress squiggle, over a
// small baby blue circle. Pointing at it writes the S again.
// A pen stroke as a picture that stretches to any length without the pen
// getting thicker.
function penStroke(d: string, box: string, color: string, width: number, opacity = 1) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${box}' preserveAspectRatio='none'><path d='${d}' fill='none' stroke='${color}' stroke-width='${width}' stroke-opacity='${opacity}' stroke-linecap='round' vector-effect='non-scaling-stroke'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
const UNDER_PATH = "M2 6C40 3 70 7 110 4.5S170 3 198 5M30 8C80 6.5 120 8.5 160 7";
const RULE_PATH = "M2 4C50 2 90 6 140 3.5S240 5 300 3S370 5 398 3.5";
const DOWN_PATH = "M5 2C3 50 7 90 4.5 140S3 240 5 300S3 370 4.5 398";

// A patch of that color, scribbled behind the tab's number.
const PATCH_PATH = "M3 13L8 5M4 17L14 3M10 17L20 3M16 17L26 4M22 17L27 10";

// The light/dark button: a moon or a sun doodled in the margin, coloured in a
// little off the lines.
function ThemeDoodle({ isDark }: { isDark: boolean }) {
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
function LogoMark({ isDark }: { isDark: boolean }) {
  const ink = isDark ? WHITE : INK;
  return (
    <svg width={LOGO_SIZE} height={LOGO_SIZE} viewBox="9 9 32 32" fill="none" strokeLinecap="round" strokeLinejoin="round" className="block" aria-hidden>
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

// ---------------------------------------------------------------------------
// The sidebar. Open at the top of a page; once you scroll it shrinks into a
// thin strip on the left edge that fills as you go (a different shape on
// each page). Pointing at the strip (or tapping it) opens the sidebar again.

// Tall enough to be the main thing on the left edge; a phone gets a slimmer one.
const STRIP_HEIGHT = "min(68vh, 680px)";
const STRIP_HEIGHT_NARROW = "min(40vh, 340px)";
const EASE_SLIDE = "cubic-bezier(0.65, 0, 0.35, 1)";
// The menu opens when the cursor is left of the line or touching it; this is
// how many px past the line's middle still counts as touching.
const LINE_TOUCH = 4;

// On a phone-sized screen the sidebar opens by tap instead of by pointing.
function subscribeNarrow(onChange: () => void) {
  const mq = window.matchMedia("(max-width: 767px)");
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
function readNarrow() {
  return window.matchMedia("(max-width: 767px)").matches;
}

// A tab's number, on its patch of color.
function TabNumber({ n, color }: { n: string; color: string }) {
  return (
    <span
      className="flex h-[29px] w-[36px] shrink-0 items-center justify-center self-center text-[14px] font-bold"
      style={{ background: `${penStroke(PATCH_PATH, "0 0 30 20", color, 6)} no-repeat center / 100% 100%` }}
    >
      {n}
    </span>
  );
}

// Three pen lines: the usual sign for a menu, drawn by hand.
function MenuLines() {
  return (
    <svg aria-hidden width="30" height="26" viewBox="0 0 30 26" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
      <path d="M3 5C10 3.5 19 6 27 4M4 13C12 14.5 18 11.5 26 13M3 21C11 19.5 20 22.5 27 20.5" />
    </svg>
  );
}

function Sidebar({
  pathname,
  progress,
  scrolled,
  scene,
  site,
}: {
  pathname: string;
  progress: number;
  scrolled: boolean;
  scene: string | null;
  site: Site;
}) {
  const { fg, go, isDark } = site;
  const [hover, setHover] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [workOpen, setWorkOpen] = useState(false);
  const narrow = useSyncExternalStore(subscribeNarrow, readNarrow, () => false);
  const leaveTimer = useRef<number | null>(null);

  // A new page starts with the sidebar in its resting state.
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setPinned(false);
    setHover(false);
    setWorkOpen(false);
  }

  // About has no progress strip: its menu stays put, and on a phone a small
  // menu button stands where the strip would be.
  const noStrip = pathname === "/about";
  // On a phone the sidebar would cover the page, so it only opens on a tap.
  const open = narrow ? pinned : noStrip || !scrolled || hover || pinned;

  // Tell the background (the layer the line lives in) where the line should be:
  // beside the menu while it's open, beside the strip when it's folded away.
  useEffect(() => {
    spineTarget.x = narrow ? null : open ? MENU_LINE_X : STRIP_LINE_X;
  }, [narrow, open]);
  useEffect(() => {
    return () => {
      spineTarget.x = null;
    };
  }, []);

  const enter = () => {
    if (leaveTimer.current) window.clearTimeout(leaveTimer.current);
    leaveTimer.current = null;
    setHover(true);
  };
  const leave = () => {
    if (leaveTimer.current) window.clearTimeout(leaveTimer.current);
    leaveTimer.current = window.setTimeout(() => {
      leaveTimer.current = null;
      setHover(false);
      setWorkOpen(false);
    }, 260);
  };

  // Pointing opens the menu only on the line's side of the screen: left of the
  // line wherever it currently rests, or touching it.
  useEffect(() => {
    if (narrow) return;
    const onMove = (e: MouseEvent) => {
      // A doodle that wanders into the margin shouldn't pull the menu out.
      if ("drawing" in document.documentElement.dataset) return;
      if (spineTarget.x !== null && e.clientX <= spineTarget.x + LINE_TOUCH) enter();
      else if (leaveTimer.current === null) leave();
    };
    // Leaving the window closes it, unless the cursor went off the left edge.
    const onExit = (e: MouseEvent) => {
      if (e.clientX > 0) leave();
    };
    window.addEventListener("mousemove", onMove);
    document.documentElement.addEventListener("mouseleave", onExit);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.documentElement.removeEventListener("mouseleave", onExit);
    };
  }, [narrow]);

  const tabColor = (label: string) => TAB_COLORS[label as keyof typeof TAB_COLORS][isDark ? "dark" : "light"];
  const shape = shapeFor(pathname);
  const onWork = pathname === "/";
  const pageGo = (href: string) => {
    setPinned(false);
    setHover(false);
    go(href);
  };

  const rows: { n: string; label: string; href: string; current: boolean }[] = [
    { n: "01", label: "Work", href: "/", current: onWork },
    { n: "02", label: "About", href: "/about", current: pathname === "/about" },
    { n: "03", label: "And?", href: "/and", current: pathname === "/and" },
  ];

  return (
    <>
      {/* A tap outside closes a sidebar that was opened by tapping. */}
      {pinned && <div aria-hidden className="fixed inset-0 z-40" onClick={() => setPinned(false)} />}

      {/* The strip. When the menu folds away it slides out of the line; when
          the menu opens it slides back in. */}
      {(!noStrip || narrow) && (
      <button
        type="button"
        data-cursor-melt
        aria-label="Open the menu"
        onFocus={enter}
        onBlur={leave}
        onClick={() => setPinned((p) => !p)}
        className="fixed top-1/2 z-50 flex -translate-y-1/2 items-center justify-center"
        style={{
          left: 8,
          padding: narrow ? "10px 8px" : "16px 0",
          opacity: open ? 0 : 1,
          transform: open ? "translateX(36px)" : "translateX(0)",
          pointerEvents: open ? "none" : "auto",
          transition: open
            ? `opacity 200ms ease-out, transform 350ms ${EASE_SLIDE}`
            : `opacity 450ms ease-out 300ms, transform 650ms ${EASE_SLIDE} 300ms`,
        }}
      >
        {noStrip ? <MenuLines /> : <ProgressShape shape={shape} progress={progress} fg={fg} narrow={narrow} />}
      </button>
      )}

      {/* The sidebar. */}
      <nav
        aria-label="Pages"
        onFocus={enter}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) leave();
        }}
        className="fixed left-10 z-50 w-[260px]"
        style={{
          // Centered, but moved up on a short window so that, with the projects
          // listed, it stays clear of the light/dark button below it.
          top: "min(max(104px, calc(50% - 190px)), max(76px, calc(100% - 560px)))",
          // On a phone it opens over the page, so it gets its own background.
          ...(narrow
            ? { backgroundColor: site.bg, border: `3px solid ${site.border}`, borderRadius: 18, padding: 10, left: 16, width: 230 }
            : {}),
          opacity: open ? 1 : 0,
          transform: open ? "translateX(0)" : "translateX(-48px)",
          visibility: open ? "visible" : "hidden",
          pointerEvents: open ? "auto" : "none",
          // Folding away: slips left as the line follows. Opening: waits a
          // beat for the line, then slides in from the left.
          transition: open
            ? `opacity 420ms ease-out 250ms, transform 600ms ${EASE_SLIDE} 200ms, visibility 0s`
            : `opacity 300ms ease-in, transform 500ms ${EASE_SLIDE}, visibility 0s linear 500ms`,
        }}
      >
        <ul className="m-0 flex list-none flex-col p-0">
          {rows.map((row) => (
            <li
              key={row.label}
              onMouseEnter={row.label === "Work" ? () => setWorkOpen(true) : undefined}
              onMouseLeave={row.label === "Work" ? () => setWorkOpen(false) : undefined}
            >
              <a
                href={row.href}
                data-cursor-melt
                aria-current={row.current ? "page" : undefined}
                onClick={(e) => {
                  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  if (row.label === "Work" && narrow && !workOpen && !row.current) {
                    setWorkOpen(true);
                    return;
                  }
                  pageGo(row.href);
                }}
                className="group flex items-baseline gap-3 rounded-xl px-3 py-2.5 text-[23px] md:gap-4 md:py-3 md:text-[29px] font-semibold opacity-70 transition-opacity hover:opacity-100 aria-[current=page]:opacity-100"
              >
                <TabNumber n={row.n} color={tabColor(row.label)} />
                <span
                  className={row.current ? "pen-underline" : undefined}
                  style={{ "--pen-line": penStroke(UNDER_PATH, "0 0 200 10", tabColor(row.label), 3.5) } as React.CSSProperties}
                >
                  {row.label}
                </span>
              </a>
              {row.label === "Work" && (
                <ul
                  className="m-0 flex list-none flex-col overflow-hidden p-0 pl-[52px]"
                  style={{
                    maxHeight: workOpen ? 290 : 0,
                    opacity: workOpen ? 1 : 0,
                    transition: "max-height 260ms ease-out, opacity 200ms ease-out",
                  }}
                >
                  {PROJECTS.map((p) => (
                    <li key={p.slug}>
                      <a
                        href={`/#${p.slug}`}
                        data-cursor-melt
                        tabIndex={workOpen ? 0 : -1}
                        onClick={(e) => {
                          if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                          e.preventDefault();
                          pageGo(`/#${p.slug}`);
                        }}
                        className="flex items-center gap-3 rounded-md px-2 py-2 text-[17px] font-semibold opacity-65 transition-opacity hover:opacity-100"
                        style={{ opacity: onWork && scene === p.slug ? 1 : undefined, fontWeight: onWork && scene === p.slug ? 700 : undefined }}
                      >
                        <Image src={isDark ? p.logo.dark : p.logo.light} alt="" width={20} height={20} unoptimized className="h-5 w-5 shrink-0 object-contain" />
                        {p.title}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
          <li>
            <a
              href="/resume.pdf"
              target="_blank"
              rel="noopener noreferrer"
              data-cursor-melt
              className="group flex items-baseline gap-3 rounded-xl px-3 py-2.5 text-[23px] md:gap-4 md:py-3 md:text-[29px] font-semibold opacity-70 transition-opacity hover:opacity-100"
            >
              <TabNumber n="04" color={tabColor("Resume")} />
              <span>Resume ↗</span>
            </a>
          </li>
        </ul>
      </nav>
    </>
  );
}

// ---------------------------------------------------------------------------
// The strip's shapes. Each is drawn in a 48 x 400 box and fills in as you go:
// a cursive line that draws itself (Work), music bars (About), footsteps
// (And?), and a plain line everywhere else.

// The progress a page reports moves in steps (one per scene). This eases a
// number toward it every frame, so everything drawn from it glides instead of
// jumping, and `energy` says how fast it's moving right now (0 = at rest).
function useSmoothed(target: number) {
  const cur = useRef(target);
  const [state, setState] = useState({ p: target, energy: 0, t: 0 });
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const diff = target - cur.current;
      cur.current += diff * (1 - Math.exp(-dt * 4.2));
      if (Math.abs(target - cur.current) < 0.0004) {
        cur.current = target;
        setState({ p: target, energy: 0, t: now / 1000 });
        return;
      }
      setState({ p: cur.current, energy: Math.min(1, Math.abs(diff) * 7), t: now / 1000 });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return state;
}

// One long pen scribble, not a repeating pattern. It's a single curve whose
// shape keeps changing as it goes down: a big loop, a lazy wave, tight little
// coils, a wide swoop, a small curl, another big loop, and a flourish at the
// end. Each row is where (in turns of the pen) the shape reaches that
// setting: how wide it swings, how tall its loops are, and how fast it
// travels down. Loops form whenever "tall" beats "down".
const SQUIGGLE_KEYS: { turn: number; wide: number; tall: number; down: number }[] = [
  { turn: 0, wide: 14, tall: 25, down: 5.6 }, // a big loop
  { turn: 1.4, wide: 14, tall: 25, down: 5.6 },
  { turn: 2.1, wide: 8, tall: 0.5, down: 6.5 }, // settles into a wave
  { turn: 3.4, wide: 16, tall: 0.5, down: 9 }, // a wider, lazier wave
  { turn: 4.1, wide: 9, tall: 12, down: 3.6 }, // tight little coils
  { turn: 5.8, wide: 9, tall: 12, down: 3.6 },
  { turn: 6.5, wide: 17, tall: 2, down: 10 }, // a wide swoop
  { turn: 7.4, wide: 17, tall: 2, down: 10 },
  { turn: 8.1, wide: 5, tall: 9, down: 3 }, // a tiny curl
  { turn: 8.9, wide: 5, tall: 9, down: 3 },
  { turn: 9.6, wide: 16, tall: 30, down: 6.2 }, // another big loop, bigger
  { turn: 10.6, wide: 16, tall: 30, down: 6.2 },
  { turn: 11.3, wide: 11, tall: 17, down: 5 }, // and a flourish
  { turn: 12.2, wide: 7, tall: 10, down: 4 },
];
const SQUIGGLE_POINTS = (() => {
  const smooth = (x: number) => x * x * (3 - 2 * x);
  const at = (turn: number) => {
    let i = 0;
    while (i < SQUIGGLE_KEYS.length - 2 && turn > SQUIGGLE_KEYS[i + 1].turn) i++;
    const a = SQUIGGLE_KEYS[i];
    const b = SQUIGGLE_KEYS[i + 1];
    const k = smooth(Math.min(1, Math.max(0, (turn - a.turn) / (b.turn - a.turn))));
    return { wide: a.wide + (b.wide - a.wide) * k, tall: a.tall + (b.tall - a.tall) * k, down: a.down + (b.down - a.down) * k };
  };
  const total = SQUIGGLE_KEYS[SQUIGGLE_KEYS.length - 1].turn;
  const count = Math.round(total * 56);
  const raw: { x: number; y: number }[] = [];
  let drift = 0;
  for (let i = 0; i <= count; i++) {
    const turn = (i / count) * total;
    const th = Math.PI / 2 + turn * Math.PI * 2;
    const m = at(turn);
    if (i > 0) drift += m.down * ((Math.PI * 2 * total) / count);
    raw.push({ x: 24 + m.wide * Math.sin(th), y: drift - m.tall * Math.cos(th) });
  }
  // Fit the whole scribble between near the top and near the bottom.
  const ys = raw.map((q) => q.y);
  const lo = Math.min(...ys);
  const hi = Math.max(...ys);
  return raw.map((q) => ({ x: q.x, y: 14 + ((q.y - lo) / (hi - lo)) * 372 }));
})();
const SQUIGGLE = SQUIGGLE_POINTS.map((q, i) => `${i === 0 ? "M" : "L"}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join("");

const PEAKS = [10, 16, 13, 20, 26, 18, 13, 11, 14, 22, 28, 34, 29, 23, 16, 12, 15, 10];
const BAR_COUNT = 24;
const STEP_COUNT = 12;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

function ProgressShape({ shape, progress, fg, narrow }: { shape: Shape; progress: number; fg: string; narrow: boolean }) {
  const { p, energy, t } = useSmoothed(clamp01(progress));
  return (
    <svg
      aria-hidden
      viewBox="0 0 48 400"
      fill="none"
      style={{ height: narrow ? STRIP_HEIGHT_NARROW : STRIP_HEIGHT, width: "auto", aspectRatio: "48 / 400", overflow: "visible" }}
    >
      {shape === "squiggle" && (
        <>
          <path d={SQUIGGLE} stroke={PROGRESS_TRACK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.5" />
          <path
            d={SQUIGGLE}
            pathLength={1}
            stroke={fg}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="1 1"
            strokeDashoffset={1 - p}
          />
        </>
      )}
      {shape === "bars" &&
        Array.from({ length: BAR_COUNT }).map((_, i) => {
          const base = 8 + PEAKS[i % PEAKS.length] * 1.05; // up to ~44
          const pos = p * BAR_COUNT;
          const level = clamp01(pos - i); // how much of this bar has filled
          // The bars near the head swell and dance while you move.
          const near = Math.exp(-(((i + 0.5 - pos) / 2.1) ** 2));
          const dance = near * energy * (2.5 + 2.5 * Math.sin(t * 14 + i * 1.7));
          const w = Math.max(5, Math.min(46, base + near * 3 + dance));
          const y = 6 + i * 16.3;
          return (
            <g key={i}>
              <rect x={1} y={y} width={w} height={7} rx={3.5} fill={PROGRESS_TRACK} opacity={0.45} />
              <rect x={1} y={y} width={Math.max(0, w * level)} height={7} rx={3.5} fill={fg} />
            </g>
          );
        })}
      {shape === "steps" &&
        Array.from({ length: STEP_COUNT }).map((_, i) => {
          const left = i % 2 === 0;
          const level = clamp01(p * STEP_COUNT - i + 0.35);
          // A shoe print pointing down the page: a heel block on top and a
          // rounded sole below it, with a gap between, and no toes.
          const foot = (
            <>
              <rect x="-3.5" y="-12.5" width="7" height="6.4" rx="3" />
              <path d="M-3.8 -3 C-5.5 2 -5.8 6 -4.8 9.5 C-4 12.6 4 12.6 4.8 9.5 C5.8 6 5.5 2 3.8 -3 C2 -4.3 -2 -4.3 -3.8 -3 Z" />
            </>
          );
          const tf = `translate(${left ? 13 : 35} ${24 + i * 31.5}) rotate(${left ? 7 : -7}) scale(1.3)`;
          return (
            <g key={i}>
              <g transform={tf} fill={PROGRESS_TRACK} opacity={0.45}>
                {foot}
              </g>
              <g transform={tf} fill={fg} opacity={level}>
                {foot}
              </g>
            </g>
          );
        })}
      {shape === "line" && (
        <>
          <line x1="24" y1="10" x2="24" y2="390" stroke={PROGRESS_TRACK} strokeWidth="4" strokeLinecap="round" opacity="0.5" />
          <line x1="24" y1="10" x2="24" y2={10 + 380 * p} stroke={fg} strokeWidth="4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

// A hand-drawn loop around a box: one pen stroke that starts near the top,
// goes all the way around and runs a little past where it began.
function loopPath(x: number, y: number, w: number, h: number) {
  const at = (u: number, v: number) => `${(x + u * w).toFixed(1)} ${(y + v * h).toFixed(1)}`;
  return `M${at(0.18, 0.18)}C${at(0.45, -0.02)} ${at(0.93, 0.07)} ${at(0.98, 0.47)}C${at(1.01, 0.85)} ${at(0.61, 1)} ${at(0.34, 0.91)}C${at(0.07, 0.84)} ${at(-0.02, 0.58)} ${at(0.06, 0.36)}C${at(0.13, 0.16)} ${at(0.38, 0.04)} ${at(0.66, 0.13)}`;
}

// What to draw the loop around, and how far out from it: the whole of a button
// that has a border (with room to clear the border), but only the words or icon
// of a plain link, whose box is often wider than them.
function loopTarget(el: Element) {
  if (parseFloat(getComputedStyle(el).borderTopWidth) > 0) return { box: el.getBoundingClientRect(), x: 24, y: 17 };
  const range = document.createRange();
  range.selectNodeContents(el);
  return { box: range.getBoundingClientRect(), x: 18, y: 11 };
}

// The custom cursor. Most of the time it's a pencil, with its point exactly on
// the pointer. Over something you can drag it's an open hand, which closes while
// you hold on. Links and buttons get circled. A touch screen has no cursor.
function Cursor({ color }: { color: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const pencilRef = useRef<SVGGElement>(null);
  const openRef = useRef<SVGSVGElement>(null);
  const fistRef = useRef<SVGSVGElement>(null);
  const loopRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const pencil = pencilRef.current;
    const open = openRef.current;
    const fist = fistRef.current;
    const loop = loopRef.current;
    if (!root || !pencil || !open || !fist || !loop) return;
    const at = { x: -100, y: -100 };
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    let outside = false;
    let down = false;
    let holding = false;
    let circled: Element | null = null;
    // Set by a click: what was clicked, and where. No circle for that thing
    // until the pointer has left it, nor for anything until the pointer moves.
    let clicked: { el: Element; x: number; y: number } | null = null;
    let drawn = 0; // 0 to 1, how much of the loop is on the page
    let fade = 0;
    let last = performance.now();
    let raf = 0;

    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      at.x = e.clientX;
      at.y = e.clientY;
      seen = true;
      outside = false;
    };
    const onDown = (e: PointerEvent) => {
      move(e);
      down = true;
      holding = e.target instanceof Element && !!e.target.closest('[data-cursor="grab"]');
      const hit = e.target instanceof Element ? e.target.closest("[data-cursor-melt], a, button") : null;
      clicked = hit ? { el: hit, x: e.clientX, y: e.clientY } : null;
    };
    const onUp = () => {
      down = false;
      holding = false;
    };
    const onLeave = () => (outside = true);
    const onEnter = () => (outside = false);

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // Looked up every frame, since things slide and fade under a still pointer.
      const under = seen && !outside ? document.elementFromPoint(at.x, at.y) : null;
      const grab = holding || !!under?.closest('[data-cursor="grab"]');
      let link = grab || "drawing" in document.documentElement.dataset ? null : (under?.closest("[data-cursor-melt], a, button") ?? null);
      if (clicked) {
        const moved = Math.hypot(at.x - clicked.x, at.y - clicked.y) > 6;
        if (moved && under && !clicked.el.contains(under)) clicked = null;
        else link = null;
      }

      root.style.opacity = seen && !outside ? "1" : "0";
      root.style.transform = `translate(${at.x}px, ${at.y}px) scale(${down && !grab ? 0.88 : 1})`;
      pencil.style.display = grab ? "none" : "";
      open.style.display = grab && !holding ? "" : "none";
      fist.style.display = holding ? "" : "none";

      if (link && link !== circled) {
        circled = link;
        drawn = 0;
      }
      let showing = false;
      if (circled && circled === link) {
        const { box, x, y } = loopTarget(circled);
        if (box.width > 0 && box.width <= LOOP_MAX.width && box.height <= LOOP_MAX.height) {
          loop.setAttribute("d", loopPath(box.left - x, box.top - y, box.width + x * 2, box.height + y * 2));
          showing = true;
        }
      }
      drawn = showing ? (still ? 1 : Math.min(1, drawn + dt / LOOP_SECONDS)) : drawn;
      fade = showing ? 1 : Math.max(0, fade - dt * 8);
      if (!showing && fade === 0) circled = null;
      loop.style.strokeDashoffset = String(1 - drawn);
      loop.style.opacity = String(drawn > 0 ? fade : 0);
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    document.addEventListener("mouseleave", onLeave);
    document.addEventListener("mouseenter", onEnter);
    raf = requestAnimationFrame(frame);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("mouseenter", onEnter);
      cancelAnimationFrame(raf);
    };
  }, []);

  // A cream edge goes down first, so the drawing stays visible on anything.
  const inked = (d: string) => (
    <>
      <path d={d} fill="#fffaf0" stroke="#fffaf0" strokeWidth="5" />
      <path d={d} fill="#fffaf0" stroke={INK} strokeWidth="1.8" />
    </>
  );

  return (
    <>
      <svg aria-hidden className="pointer-events-none fixed inset-0 z-[9998] h-full w-full" style={{ color }}>
        <path
          ref={loopRef}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="1 1"
          style={{ opacity: 0 }}
        />
      </svg>
      <div ref={rootRef} aria-hidden className="pointer-events-none fixed top-0 left-0 z-[9999]" style={{ opacity: 0, transformOrigin: "0 0" }}>
        <svg width="1" height="1" className="absolute top-0 left-0 overflow-visible" strokeLinejoin="round" strokeLinecap="round">
          {/* An ordinary yellow pencil, its point on the pointer. */}
          <g ref={pencilRef}>
            <g transform="rotate(45)">
              <path d="M0 0L-7 -15V-50Q-7 -54 -3 -54H3Q7 -54 7 -50V-15Z" fill="none" stroke="#fffaf0" strokeWidth="5" />
              <g stroke={INK} strokeWidth="1.6">
                <path d="M0 0L-7 -15Q-4.7 -12.5 -2.3 -15Q0 -12.5 2.3 -15Q4.7 -12.5 7 -15Z" fill="#f4d9ae" />
                <path d="M0 0L-2.6 -5.6H2.6Z" fill={INK} />
                <path d="M-7 -15Q-4.7 -12.5 -2.3 -15Q0 -12.5 2.3 -15Q4.7 -12.5 7 -15V-40H-7Z" fill="#f8c630" />
                {/* The lines down its flat sides. */}
                <path d="M-2.3 -15V-40M2.3 -15V-40" strokeWidth="0.9" opacity="0.7" />
                <path d="M-7 -40H7V-46H-7Z" fill="#cfd2d6" />
                <path d="M-7 -42H7M-7 -44H7" strokeWidth="0.8" opacity="0.7" />
                <path d="M-7 -46V-50Q-7 -54 -3 -54H3Q7 -54 7 -50V-46Z" fill="#f29bb0" />
              </g>
            </g>
          </g>
        </svg>
        {/* The hands, centered on the pointer. */}
        <svg ref={openRef} width="56" height="56" viewBox="0 0 32 32" className="absolute -top-[28px] -left-[28px] overflow-visible" strokeLinejoin="round" strokeLinecap="round" style={{ display: "none" }}>
          {inked("M10 17V8.5a2 2 0 0 1 4 0V15V6a2 2 0 0 1 4 0V15V7a2 2 0 0 1 4 0V16V10.5a2 2 0 0 1 4 0V20c0 6-3.5 9-8.5 9c-4 0-6-1.5-8-4.5L4.5 19.5c-1-1.8 1.2-3.5 2.8-2L10 20Z")}
        </svg>
        <svg ref={fistRef} width="56" height="56" viewBox="0 0 32 32" className="absolute -top-[28px] -left-[28px] overflow-visible" strokeLinejoin="round" strokeLinecap="round" style={{ display: "none" }}>
          {inked("M10 19V14a2 2 0 0 1 4 0V16V12.5a2 2 0 0 1 4 0V16V13a2 2 0 0 1 4 0V16V14.5a2 2 0 0 1 4 0V21c0 5-3.5 8-8.5 8c-4 0-6-1.5-8-4.5L6 21c-1-2 .5-4 2.5-3.5L10 19Z")}
        </svg>
      </div>
    </>
  );
}
