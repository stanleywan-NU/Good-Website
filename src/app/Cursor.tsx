"use client";

import { useEffect, useRef } from "react";
import { INK } from "./theme";

// Anything you can click gets circled by hand, unless it's bigger than this.
const LOOP_MAX = { width: 420, height: 120 };
const LOOP_SECONDS = 0.28; // to draw the circle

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
export default function Cursor({ color }: { color: string }) {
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
