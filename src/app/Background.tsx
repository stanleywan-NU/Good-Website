"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { MENU_LINE_X, spineLive, spineTarget } from "./spineLayout";

// The page background, and the layer the menu's line lives in: a sheet of
// notebook paper. A fill in the current backdrop color (it eases from one
// project's color to the next), a square grid on top, and the line itself,
// which is the page's margin, drawn in by hand. Nothing here reacts to the
// cursor.
//
// When the line slides out to the menu, or back to the strip, the whole sheet
// goes with it: the grid's columns here, and everything written on the page,
// which follows through --sheet-x (see .sheet in globals.css). Nothing is ever
// drawn to the left of the line.

const GRID_SPACING = 28;
const LINE_OPACITY_LIGHT = 0.11;
const LINE_OPACITY_DARK = 0.2;
const GRID_LINE_WIDTH = 1;
// How quickly the fill moves to a new backdrop color (bigger is faster).
const COLOR_RATE = 8;

// The line.
const LINE_WIDTH = 2.4;
const OVERSHOOT = 6; // it runs this far past the top and bottom so it fills the whole height
// How long the sheet takes to slide.
const SLIDE_MS = 600;
const GROW_DELAY = 200;
const GROW_MS = 1100;

// How far the hand strays from straight, `y` px down the page. It depends only
// on the height, so the line keeps its shape as it slides.
const wander = (y: number, seed: number) =>
  1.3 * Math.sin(y / 53 + seed) + 0.8 * Math.sin(y / 19 + seed * 2.7) + 0.45 * Math.sin(y / 7 + seed * 5.1);
// The pen goes over it twice: once firmly, then a lighter second pass.
const PASSES = [
  { seed: 0.4, offset: 0, width: LINE_WIDTH, opacity: 0.75, lag: 0 },
  { seed: 3.1, offset: 1.2, width: 1.1, opacity: 0.45, lag: 180 },
];

// How far from the line the first column is.
const FIRST_GAP = GRID_SPACING / 2;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeInOut = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
// The slide: gentle at both ends, so the words on the page can be followed.
const easeSlide = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export default function Background({ color, fg, isDark }: { color: string; fg: string; isDark: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const targetRef = useRef<[number, number, number]>(hexToRgb(color));
  const currentRef = useRef<[number, number, number]>(hexToRgb(color));
  const fgRef = useRef(fg);
  const darkRef = useRef(isDark);

  // Read off refs so a color change doesn't restart the loop (and lose where the
  // line is); the next frame just picks it up.
  useLayoutEffect(() => {
    targetRef.current = hexToRgb(color);
    fgRef.current = fg;
    darkRef.current = isDark;
  }, [color, fg, isDark]);
  // Flipping light/dark is a screen-wide reveal, so the fill must already be
  // the new color rather than easing there.
  useLayoutEffect(() => {
    currentRef.current = [...targetRef.current];
  }, [isDark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let raf = 0;
    let last = performance.now();

    // The line.
    let lineX: number | null = null;
    let slideFrom = 0;
    let slideTo = 0;
    let slideStart = 0;
    let lineBorn = 0;
    // How far the written page has been moved.
    let sheetX = 0;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Where the first column and row sit, so the squares are centered. With no
    // line (a phone) the columns start from here.
    let plainStartX = 0;
    let firstY = 0;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      plainStartX = (width % GRID_SPACING) / 2;
      firstY = (height % GRID_SPACING) / 2;
    };

    const render = (now: number) => {
      const dt = Math.max(0.001, Math.min(0.05, (now - last) / 1000));
      last = now;
      const k = 1 - Math.exp(-dt * COLOR_RATE);
      const cur = currentRef.current;
      const tar = targetRef.current;
      for (let i = 0; i < 3; i++) cur[i] += (tar[i] - cur[i]) * k;

      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgb(${Math.round(cur[0])}, ${Math.round(cur[1])}, ${Math.round(cur[2])})`;
      ctx.fillRect(0, 0, width, height);

      // --- where the line is -----------------------------------------------
      const want = spineTarget.x;
      if (want === null) {
        lineX = null;
      } else if (lineX === null) {
        lineX = want;
        slideFrom = slideTo = want;
        slideStart = 0;
        lineBorn = now;
      } else {
        if (want !== slideTo) {
          slideFrom = lineX;
          slideTo = want;
          slideStart = now;
        }
        if (slideStart) {
          const progress = still ? 1 : clamp01((now - slideStart) / SLIDE_MS);
          lineX = slideFrom + (slideTo - slideFrom) * easeSlide(progress);
          if (progress === 1) slideStart = 0;
        }
      }

      spineLive.x = lineX;
      // The writing keeps the same distance from the line as when the menu is open.
      const shift = lineX === null ? 0 : lineX - MENU_LINE_X;
      if (shift !== sheetX) {
        sheetX = shift;
        document.documentElement.style.setProperty("--sheet-x", `${shift.toFixed(2)}px`);
      }
      const origin = lineX === null ? plainStartX : lineX + FIRST_GAP;

      // --- the grid ----------------------------------------------------------
      ctx.globalAlpha = darkRef.current ? LINE_OPACITY_DARK : LINE_OPACITY_LIGHT;
      ctx.strokeStyle = fgRef.current;
      ctx.lineWidth = GRID_LINE_WIDTH;
      ctx.beginPath();
      // Nothing is ever drawn left of the line.
      for (let y = firstY; y <= height; y += GRID_SPACING) {
        ctx.moveTo(lineX ?? 0, y);
        ctx.lineTo(width, y);
      }
      for (let x = origin; x <= width; x += GRID_SPACING) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      ctx.stroke();

      // --- the line, among the grid -------------------------------------------
      if (lineX !== null) {
        // Drawn from the top of the page to the bottom, like a pen stroke.
        ctx.strokeStyle = fgRef.current;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (const pass of PASSES) {
          const drawn = still ? 1 : easeInOut(clamp01((now - lineBorn - GROW_DELAY - pass.lag) / GROW_MS));
          if (drawn <= 0) continue;
          const end = -OVERSHOOT + (height + OVERSHOOT * 2) * drawn;
          ctx.globalAlpha = pass.opacity;
          ctx.lineWidth = pass.width;
          ctx.beginPath();
          for (let y = -OVERSHOOT; ; y += 6) {
            const at = Math.min(y, end);
            const x = lineX + pass.offset + wander(at, pass.seed);
            if (y === -OVERSHOOT) ctx.moveTo(x, at);
            else ctx.lineTo(x, at);
            if (at === end) break;
          }
          ctx.stroke();
        }
      }
      raf = requestAnimationFrame(render);
    };

    window.addEventListener("resize", resize);
    resize();
    raf = requestAnimationFrame(render);
    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(raf);
      document.documentElement.style.removeProperty("--sheet-x");
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-0" />;
}
