"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import AboutPage from "./AboutPage";
import AndPage from "./AndPage";
import { bowed, curl, hold, straight, type Point } from "./curl";
import Doodle from "./Doodle";
import HomePage from "./HomePage";
import ProjectView from "./ProjectView";
import { PROJECTS, projectBySlug } from "./projects";
import { SiteContext, type Site } from "./site";
import { BLACK, INK, TAB_COLORS, WHITE } from "./theme";
import WorkPage from "./WorkPage";

// The notebook: a spiral binding on the left, divider tabs on the right, and
// one page open at a time. Pages only turn when you ask: by a tab, the folded
// corner (click it, or drag it as fast or slow as you like) or the arrow keys.
// Scrolling just scrolls the page you're on.

// Every page in the order it sits in the notebook.
const PAGES = ["/", "/work", ...PROJECTS.map((p) => `/${p.slug}`), "/about", "/and"];
const TABS = [
  { label: "Home", href: "/" },
  { label: "Work", href: "/work" },
  { label: "About", href: "/about" },
  { label: "And?", href: "/and" },
  { label: "Resume ↗", href: "/resume.pdf" },
] as const;

const EAR = { x: 34, y: 30 }; // how far the corner is folded at rest
const EAR_HOVER = { x: 58, y: 50 };
const TURN_MS = 950;
const RINGS = 15;

type Turn = {
  target: string; // where this turn is headed
  from: string; // the page it started on
  dir: 1 | -1;
};

type Drag = { id: number; at: Point; start: Point; moved: boolean; lastX: number; lastT: number; speed: number };

const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const stillPlease = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// A hand-drawn line as a picture that stretches without the pen getting fatter.
function penStroke(d: string, box: string, color: string, width: number, opacity = 1) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${box}' preserveAspectRatio='none'><path d='${d}' fill='none' stroke='${color}' stroke-width='${width}' stroke-opacity='${opacity}' stroke-linecap='round' vector-effect='non-scaling-stroke'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
const UNDER_PATH = "M2 6C40 3 70 7 110 4.5S170 3 198 5M30 8C80 6.5 120 8.5 160 7";
const RULE_PATH = "M2 4C50 2 90 6 140 3.5S240 5 300 3S370 5 398 3.5";
const DOWN_PATH = "M5 2C3 50 7 90 4.5 140S3 240 5 300S3 370 4.5 398";

function render(path: string, fallback: React.ReactNode) {
  if (path === "/") return <HomePage />;
  if (path === "/work") return <WorkPage />;
  if (path === "/about") return <AboutPage />;
  if (path === "/and") return <AndPage />;
  const project = projectBySlug(path.slice(1));
  return project ? <ProjectView slug={project.slug} /> : fallback;
}

// One turn of the wire binding.
function Ring() {
  return (
    <svg width="46" height="22" viewBox="0 0 46 22" fill="none" strokeLinecap="round">
      <path d="M36 9C30 2 8 1 5 8C3 14 12 17 34 15" stroke="rgba(0,0,0,0.28)" strokeWidth="4" transform="translate(1.5 3)" />
      <path d="M36 9C30 2 8 1 5 8C3 14 12 17 34 15" stroke="#6d7177" strokeWidth="4.2" />
      <path d="M36 9C30 2 8 1 5 8C3 14 12 17 34 15" stroke="#c9cdd3" strokeWidth="2.4" />
      <path d="M31 6.5C22 3 11 3.5 7.5 7" stroke="#ffffff" strokeWidth="1" />
    </svg>
  );
}

export default function Notebook({ isDark, children }: { isDark: boolean; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [shown, setShown] = useState(pathname);
  const [turn, setTurn] = useState<Turn | null>(null);

  const bookRef = useRef<HTMLDivElement>(null);
  const sheets = useRef(new Map<string, HTMLDivElement>());
  const svgRef = useRef<SVGSVGElement>(null);
  const corner = useRef<Point | null>(null); // where the turning corner is
  const raf = useRef(0);
  const drag = useRef<Drag | null>(null);
  const live = useRef({ shown, turn });

  const index = PAGES.indexOf(shown);
  const next = index >= 0 ? PAGES[index + 1] : undefined;
  const previous = index > 0 ? PAGES[index - 1] : undefined;
  // Which page is being folded, and what lies under it.
  const over = turn ? (turn.dir === 1 ? turn.from : turn.target) : shown;
  const under = turn ? (turn.dir === 1 ? turn.target : turn.from) : null;

  const size = useCallback(() => {
    const book = bookRef.current;
    return { w: book?.clientWidth ?? 0, h: book?.clientHeight ?? 0 };
  }, []);

  // Draws the fold for wherever the corner is now.
  const draw = useCallback(() => {
    const svg = svgRef.current;
    const { shown: page, turn: turning } = live.current;
    if (!svg) return;
    const folding = turning ? (turning.dir === 1 ? turning.from : turning.target) : page;
    sheets.current.forEach((el, path) => {
      if (path !== folding) el.style.clipPath = "";
    });
    const el = sheets.current.get(folding);
    const { w, h } = size();
    const shape = corner.current && w ? curl(w, h, corner.current) : null;
    svg.style.display = shape ? "" : "none";
    if (!el) return;
    if (!shape) {
      el.style.clipPath = "";
      return;
    }
    el.style.clipPath = `polygon(${shape.flat.map((p) => `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`).join(",") || "0 0"})`;

    const part = (name: string) => svg.querySelector<SVGElement>(`[data-part="${name}"]`)!;
    const { middle: m, normal: n, reach } = shape;
    // It curls most in the middle of a turn, and lies flatter at either end.
    const bend = Math.min(1, reach / 120) * Math.max(0, Math.min(1, (corner.current!.x + w) / (w * 0.5)));
    const flap = bowed(shape.flap, shape.onFold, 30 * bend);
    const lifted = straight(shape.lifted);
    part("stub").setAttribute("d", turning ? "" : lifted);
    part("shade").setAttribute("d", lifted);
    part("lip").setAttribute("d", straight(shape.flat));
    part("cast").setAttribute("d", flap);
    part("flap").setAttribute("d", flap);
    part("ruled").setAttribute("d", flap);
    const gradient = (name: string, to: number) => {
      const g = part(name);
      g.setAttribute("x1", String(m.x));
      g.setAttribute("y1", String(m.y));
      g.setAttribute("x2", String(m.x + n.x * to));
      g.setAttribute("y2", String(m.y + n.y * to));
    };
    gradient("g-shade", Math.min(90, reach + 8));
    gradient("g-lip", -Math.min(60, reach));
    gradient("g-flap", -reach);
    // The page leaves the notebook as the turn finishes.
    svg.style.opacity = String(Math.max(0, Math.min(1, (corner.current!.x + w) / (w * 0.35))));
  }, [size]);

  const rest = useCallback(
    (by: Point = EAR): Point => {
      const { w, h } = size();
      return { x: w - by.x, y: h - by.y };
    },
    [size],
  );

  // Moves the corner smoothly to a point, lifting it in an arc on the way.
  const glide = useCallback(
    (to: Point, ms: number, lift: number, done?: () => void) => {
      cancelAnimationFrame(raf.current);
      const from = corner.current ?? rest({ x: 0, y: 0 });
      const began = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, Math.max(0, (now - began) / ms));
        const e = ease(k);
        const { w, h } = size();
        corner.current = hold(
          { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e - Math.sin(Math.PI * e) * lift },
          w,
          h,
        );
        draw();
        if (k < 1) raf.current = requestAnimationFrame(step);
        else done?.();
      };
      raf.current = requestAnimationFrame(step);
    },
    [draw, rest, size],
  );

  // The turn is over: either the new page is open, or it fell back.
  const settle = useCallback(
    (arrived: boolean) => {
      const turning = live.current.turn;
      if (!turning) return;
      const page = arrived ? turning.target : turning.from;
      live.current = { shown: page, turn: null };
      drag.current = null;
      setShown(page);
      setTurn(null);
      if (page !== window.location.pathname) router.push(page, { scroll: false });
    },
    [router],
  );

  // Carries a turn through to the end, or lets it fall back where it came from.
  const finish = useCallback(
    (arrive: boolean) => {
      const turning = live.current.turn;
      if (!turning) return;
      const { w, h } = size();
      const flipped = { x: -w, y: h };
      const flat = { x: w, y: h };
      // Forwards ends flipped over to the left; backwards ends lying flat.
      const to = (turning.dir === 1) === arrive ? flipped : turning.dir === 1 ? rest() : flat;
      const left = Math.abs(to.x - (corner.current?.x ?? w)) / (2 * w);
      glide(to, Math.max(220, TURN_MS * Math.sqrt(left)), h * 0.24 * left, () => settle(arrive));
    },
    [glide, rest, settle, size],
  );

  const begin = useCallback(
    (target: string): Turn | null => {
      const { shown: page, turn: turning } = live.current;
      if (turning || target === page) return null;
      const to = PAGES.indexOf(target);
      const at = PAGES.indexOf(page);
      // No animation for reduced motion, or for a page that isn't in the book.
      if (stillPlease() || to < 0 || at < 0) {
        live.current = { shown: target, turn: null };
        setShown(target);
        if (target !== window.location.pathname) router.push(target, { scroll: false });
        return null;
      }
      const started: Turn = { target, from: page, dir: to > at ? 1 : -1 };
      const { w, h } = size();
      cancelAnimationFrame(raf.current);
      corner.current = started.dir === 1 ? rest() : { x: -w, y: h };
      live.current = { shown: page, turn: started };
      setTurn(started);
      return started;
    },
    [rest, router, size],
  );

  const turnTo = useCallback(
    (target: string) => {
      if (begin(target)) requestAnimationFrame(() => finish(true));
    },
    [begin, finish],
  );

  // Put the fold on the right page before anything is painted.
  useLayoutEffect(() => {
    live.current = { shown, turn };
    if (!turn) corner.current = next ? rest() : null;
    draw();
  }, [shown, turn, next, draw, rest]);

  useEffect(() => {
    const redraw = () => {
      if (live.current.turn) return;
      const at = PAGES.indexOf(live.current.shown);
      corner.current = at >= 0 && PAGES[at + 1] ? rest() : null;
      draw();
    };
    const watch = new ResizeObserver(redraw);
    if (bookRef.current) watch.observe(bookRef.current);
    return () => watch.disconnect();
  }, [draw, rest]);

  // The browser's back and forward buttons turn pages too.
  useEffect(() => {
    if (pathname === live.current.shown) return;
    const later = requestAnimationFrame(() => turnTo(pathname));
    return () => cancelAnimationFrame(later);
  }, [pathname, turnTo]);

  // Arrow keys leaf through, unless something else is using them.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (e.target instanceof Element && e.target.closest('input, textarea, select, [role="slider"]')) return;
      if (document.querySelector('[role="dialog"]')) return;
      const at = PAGES.indexOf(live.current.shown);
      const to = e.key === "ArrowRight" ? PAGES[at + 1] : e.key === "ArrowLeft" ? PAGES[at - 1] : undefined;
      if (at >= 0 && to) turnTo(to);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [turnTo]);

  // So the keyboard scrolls the page that's open.
  useEffect(() => {
    sheets.current.get(shown)?.querySelector<HTMLElement>(".nb-scroll")?.focus({ preventScroll: true });
  }, [shown]);

  // --- turning by hand ------------------------------------------------------
  const inBook = (e: React.PointerEvent): Point => {
    const box = bookRef.current!.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };

  const take = (e: React.PointerEvent<HTMLButtonElement>) => {
    const dir = e.currentTarget.dataset.dir === "-1" ? -1 : 1;
    const target = dir === 1 ? next : previous;
    if (e.button !== 0 || !target) return;
    const held = corner.current;
    const started = begin(target);
    if (!started) return;
    // Keep hold of the corner from wherever it was grabbed.
    if (dir === 1 && held) corner.current = held;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = inBook(e);
    drag.current = { id: e.pointerId, at: { ...corner.current! }, start: p, moved: false, lastX: p.x, lastT: e.timeStamp, speed: 0 };
  };

  const pull = (e: React.PointerEvent) => {
    const d = drag.current;
    const turning = live.current.turn;
    if (!d || !turning || e.pointerId !== d.id) return;
    const p = inBook(e);
    if (Math.hypot(p.x - d.start.x, p.y - d.start.y) > 6) d.moved = true;
    if (!d.moved) return;
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) d.speed = (p.x - d.lastX) / dt;
    d.lastX = p.x;
    d.lastT = e.timeStamp;
    const { w, h } = size();
    // Forwards the corner stays under the cursor. Backwards it starts out of
    // sight, so it covers twice the ground.
    const reach = turning.dir === 1 ? 1 : 2;
    corner.current = hold({ x: d.at.x + (p.x - d.start.x) * reach, y: d.at.y + (p.y - d.start.y) }, w, h);
    draw();
  };

  const release = (e: React.PointerEvent) => {
    const d = drag.current;
    const turning = live.current.turn;
    if (!d || !turning || e.pointerId !== d.id) return;
    drag.current = null;
    if (!d.moved) return finish(true); // a click turns the whole way
    const { w } = size();
    const x = corner.current?.x ?? w;
    const flick = Math.abs(d.speed) > 0.45 && e.timeStamp - d.lastT < 120;
    if (turning.dir === 1) finish(flick ? d.speed < 0 : x < w * 0.5);
    else finish(flick ? d.speed > 0 : x > 0);
  };

  // The corner lifts a little more when pointed at.
  const liftEar = () => {
    if (!live.current.turn && next) glide(rest(EAR_HOVER), 220, 0);
  };
  const layEar = () => {
    if (!live.current.turn && next) glide(rest(EAR), 220, 0);
  };

  // --- what the pages can ask for ------------------------------------------
  const go = useCallback(
    (href: string) => {
      const url = new URL(href, window.location.href);
      const anchor = url.hash.slice(1);
      const path = url.pathname === "/" && projectBySlug(anchor) ? `/${anchor}` : url.pathname;
      if (path === live.current.shown) {
        sheets.current.get(path)?.querySelector(".nb-scroll")?.scrollTo({ top: 0, behavior: stillPlease() ? "auto" : "smooth" });
        return;
      }
      turnTo(path);
    },
    [turnTo],
  );

  // A ball pulled from the jar unrolls into its page.
  const openFrom = useCallback(
    (href: string, from: DOMRect) => {
      const book = bookRef.current;
      if (!book || live.current.turn) return;
      const arrive = () => {
        live.current = { shown: href, turn: null };
        setShown(href);
        router.push(href, { scroll: false });
      };
      if (stillPlease()) return arrive();
      const to = book.getBoundingClientRect();
      const N = 24;
      const crumpled = Array.from({ length: N }, (_, i) => {
        const a = (i / N) * Math.PI * 2 - Math.PI * 0.75;
        const r = 46 + [3, -4, 2, -1, 4, -5, 1, -2][i % 8];
        return `${50 + r * Math.cos(a)}% ${50 + r * Math.sin(a)}%`;
      });
      const flat = Array.from({ length: N }, (_, i) => {
        const k = ((i % 6) / 6) * 100;
        return [`${k}% 0%`, `100% ${k}%`, `${100 - k}% 100%`, `0% ${100 - k}%`][Math.floor(i / 6)];
      });
      const sheet = document.createElement("div");
      sheet.setAttribute("aria-hidden", "true");
      sheet.className = "nb-unroll";
      sheet.innerHTML =
        '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M10 20L42 38L30 70L6 82M42 38L76 14L94 40M42 38L64 66L96 72M64 66L50 96" fill="none" stroke="#5f9cc4" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';
      document.body.appendChild(sheet);
      const box = (r: { left: number; top: number; width: number; height: number }) => ({
        left: `${r.left}px`,
        top: `${r.top}px`,
        width: `${r.width}px`,
        height: `${r.height}px`,
      });
      const paper = isDark ? "#211d1a" : "#f9f1de";
      const middle = { left: to.left + to.width / 2 - 100, top: to.top + to.height / 2 - 100, width: 200, height: 200 };
      sheet.animate(
        [
          { ...box(from), clipPath: `polygon(${crumpled})`, background: "#bddff5", transform: "rotate(0deg)" },
          { ...box(middle), clipPath: `polygon(${crumpled})`, background: "#bddff5", transform: "rotate(200deg)", offset: 0.4 },
          { ...box(to), clipPath: `polygon(${flat})`, background: paper, transform: "rotate(360deg)" },
        ],
        { duration: 950, easing: "ease-in-out", fill: "forwards" },
      ).onfinish = () => {
        arrive();
        sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: "forwards" }).onfinish = () => sheet.remove();
      };
    },
    [isDark, router],
  );

  const fg = isDark ? WHITE : INK;
  const border = isDark ? WHITE : BLACK;
  const site = useMemo<Site>(() => ({ isDark, fg, border, go, openFrom }), [isDark, fg, border, go, openFrom]);

  const tabHref = turn?.target ?? shown;
  const onTab = projectBySlug(tabHref.slice(1)) ? "/work" : tabHref;

  // The page under goes first so the one being folded lies on top of it.
  const stack = turn ? [under!, over] : [shown];

  return (
    <SiteContext.Provider value={site}>
      <div
        className={`nb-desk ${isDark ? "nb-dark" : ""}`}
        style={
          {
            "--pen-line": penStroke(UNDER_PATH, "0 0 200 10", fg, 2),
            "--pen-rule": penStroke(RULE_PATH, "0 0 400 7", fg, 1.6, 0.4),
            "--pen-down": penStroke(DOWN_PATH, "0 0 10 400", fg, 2.6, 0.65),
          } as React.CSSProperties
        }
      >
        <div className="nb">
          <div aria-hidden className="nb-cover" />
          <div aria-hidden className="nb-stack" />

          <nav aria-label="Pages" className="nb-tabs">
            {TABS.map((tab) => {
              const outside = tab.href === "/resume.pdf";
              const color = TAB_COLORS[tab.label.replace(" ↗", "") as keyof typeof TAB_COLORS][isDark ? "dark" : "light"];
              return (
                <a
                  key={tab.href}
                  href={tab.href}
                  data-cursor-melt
                  className="nb-tab"
                  style={{ "--tab": color } as React.CSSProperties}
                  aria-current={tab.href === onTab ? "page" : undefined}
                  {...(outside ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  onClick={(e) => {
                    if (outside || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    go(tab.href);
                  }}
                >
                  {tab.label}
                </a>
              );
            })}
          </nav>

          <div ref={bookRef} className="nb-book">
            {stack.map((path) => (
              <div
                key={path}
                ref={(el) => {
                  if (!el) return;
                  sheets.current.set(path, el);
                  return () => {
                    sheets.current.delete(path);
                  };
                }}
                className="nb-page"
                style={{ color: fg, zIndex: path === over ? 2 : 1 }}
                inert={turn !== null}
              >
                <Doodle isDark={isDark} />
                <div className="nb-scroll" tabIndex={-1}>
                  <div className="nb-content @container">{render(path, children)}</div>
                </div>
                <div aria-hidden className="nb-holes">
                  {Array.from({ length: RINGS }, (_, i) => (
                    <i key={i} />
                  ))}
                </div>
                {PAGES.includes(path) && (
                  <span aria-hidden className="nb-number">
                    p. {PAGES.indexOf(path) + 1}
                  </span>
                )}
              </div>
            ))}

            {/* The folded paper itself, drawn over the pages. */}
            <svg ref={svgRef} aria-hidden className="nb-curl" style={{ display: "none" }}>
              <defs>
                <linearGradient id="nb-shade" data-part="g-shade" gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor="#000" stopOpacity="0.34" />
                  <stop offset="1" stopColor="#000" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="nb-lip" data-part="g-lip" gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor="#000" stopOpacity="0.14" />
                  <stop offset="1" stopColor="#000" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="nb-flap" data-part="g-flap" gradientUnits="userSpaceOnUse">
                  <stop offset="0" style={{ stopColor: "var(--curl-crease)" }} />
                  <stop offset="0.16" style={{ stopColor: "var(--curl-light)" }} />
                  <stop offset="0.55" style={{ stopColor: "var(--curl-paper)" }} />
                  <stop offset="1" style={{ stopColor: "var(--curl-edge)" }} />
                </linearGradient>
                <pattern id="nb-ruled" width="28" height="28" patternUnits="userSpaceOnUse">
                  <path d="M28 0H0V28" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.07" />
                </pattern>
                <clipPath id="nb-inside">
                  <rect x="0" y="0" width="100%" height="100%" />
                </clipPath>
              </defs>
              <path data-part="stub" style={{ fill: "var(--curl-under)" }} />
              <path data-part="shade" fill="url(#nb-shade)" />
              <path data-part="lip" fill="url(#nb-lip)" />
              <g clipPath="url(#nb-inside)">
                <path data-part="cast" className="nb-cast" />
              </g>
              <path data-part="flap" fill="url(#nb-flap)" style={{ stroke: "var(--curl-line)" }} strokeWidth="1.2" />
              <path data-part="ruled" fill="url(#nb-ruled)" />
            </svg>

            {next && (
              <button
                type="button"
                className="nb-ear"
                data-cursor="grab"
                data-no-swipe
                aria-label="Turn the page"
                data-dir="1"
                onPointerDown={take}
                onPointerMove={pull}
                onPointerUp={release}
                onPointerCancel={release}
                onPointerEnter={liftEar}
                onPointerLeave={layEar}
                onClick={(e) => {
                  if (e.detail === 0) turnTo(next); // from the keyboard
                }}
              />
            )}
            {previous && (
              <button
                type="button"
                className="nb-back"
                style={{ color: fg }}
                data-cursor="grab"
                data-no-swipe
                aria-label="Turn back a page"
                data-dir="-1"
                onPointerDown={take}
                onPointerMove={pull}
                onPointerUp={release}
                onPointerCancel={release}
                onClick={(e) => {
                  if (e.detail === 0) turnTo(previous);
                }}
              >
                ↶ back
              </button>
            )}
          </div>

          <div aria-hidden className="nb-rings">
            {Array.from({ length: RINGS }, (_, i) => (
              <Ring key={i} />
            ))}
          </div>
        </div>
      </div>
    </SiteContext.Provider>
  );
}
