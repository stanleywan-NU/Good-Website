"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { RIPPLE_REACH, RIPPLE_SPEED, RIPPLE_WAVELENGTH, spineState } from "./spineState";

// The page background: a fill in the current backdrop color (it eases from one
// project's color to the next) with a dot grid on top in light mode, or a
// square grid of lines in dark mode. Every dot eases away from the cursor
// within a radius, then eases back to its slot once the cursor leaves. In
// dark mode the lines are built from the very same points, so they bend
// around the cursor as smooth arcs. When the page's line (see Spine) slides
// between the menu and the strip it sends a ripple through the grid: the dots
// swell outward in a wave that travels away from it and fades.

const GRID_SPACING = 28;
const DOT_RADIUS = 1.5;
const DOT_OPACITY = 0.35;
const LINE_OPACITY = 0.2;
const LINE_WIDTH = 1;
const MOUSE_RADIUS = 110;
const REPEL_FORCE = 26;
const EASE = 0.1;
const RIPPLE_PUSH = 13; // px a dot is pushed by the ripple at its strongest
// How quickly the fill moves to a new backdrop color (bigger is faster).
const COLOR_RATE = 8;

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

  // Read off refs so a color change doesn't restart the loop (and lose every
  // dot's current position); the next frame just picks it up.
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
    let dots: { baseX: number; baseY: number; x: number; y: number }[] = [];
    // dots is column-major: index = column * gridRows + row.
    let gridCols = 0;
    let gridRows = 0;
    const mouse = { x: -1000, y: -1000 };
    let raf = 0;
    let last = performance.now();

    const buildGrid = () => {
      const cols = Math.round(width / GRID_SPACING);
      const rows = Math.round(height / GRID_SPACING);
      const startX = (width - (cols - 1) * GRID_SPACING) / 2;
      const startY = (height - (rows - 1) * GRID_SPACING) / 2;
      dots = [];
      gridCols = 0;
      gridRows = 0;
      // Start at or past the top-left corner and run past the bottom-right
      // so the grid reaches every edge of the screen.
      const firstX = startX - Math.ceil(startX / GRID_SPACING) * GRID_SPACING;
      const firstY = startY - Math.ceil(startY / GRID_SPACING) * GRID_SPACING;
      for (let x = firstX; x <= width + GRID_SPACING; x += GRID_SPACING) {
        gridCols++;
        gridRows = 0;
        for (let y = firstY; y <= height + GRID_SPACING; y += GRID_SPACING) {
          gridRows++;
          dots.push({ baseX: x, baseY: y, x, y });
        }
      }
    };

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildGrid();
    };

    const onMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    const render = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const k = 1 - Math.exp(-dt * COLOR_RATE);
      const cur = currentRef.current;
      const tar = targetRef.current;
      for (let i = 0; i < 3; i++) cur[i] += (tar[i] - cur[i]) * k;

      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgb(${Math.round(cur[0])}, ${Math.round(cur[1])}, ${Math.round(cur[2])})`;
      ctx.fillRect(0, 0, width, height);

      const gridMode = darkRef.current;
      ctx.globalAlpha = gridMode ? LINE_OPACITY : DOT_OPACITY;
      ctx.fillStyle = fgRef.current;
      for (const dot of dots) {
        let targetX = dot.baseX;
        let targetY = dot.baseY;
        const dx = mouse.x - dot.baseX;
        const dy = mouse.y - dot.baseY;
        const dist = Math.hypot(dx, dy);
        if (dist < MOUSE_RADIUS) {
          const ratio = (MOUSE_RADIUS - dist) / MOUSE_RADIUS;
          const angle = Math.atan2(dy, dx);
          const push = ratio * REPEL_FORCE;
          targetX -= Math.cos(angle) * push;
          targetY -= Math.sin(angle) * push;
        }
        if (spineState.active && spineState.amp > 0) {
          const d = dot.baseX - spineState.x;
          const away = Math.abs(d);
          // Waves leave the line and fade with distance; dots right on the
          // line are held still so they don't flip sides.
          const wave = Math.sin(((away - RIPPLE_SPEED * (now / 1000)) / RIPPLE_WAVELENGTH) * Math.PI * 2);
          const strength = Math.exp(-away / RIPPLE_REACH) * Math.min(1, away / 24) * (0.75 + 0.25 * Math.sin(dot.baseY * 0.011 - (now / 1000) * 1.5));
          targetX += Math.sign(d) * RIPPLE_PUSH * spineState.amp * strength * wave;
        }
        dot.x += (targetX - dot.x) * EASE;
        dot.y += (targetY - dot.y) * EASE;
        if (!gridMode) {
          ctx.beginPath();
          ctx.arc(dot.x, dot.y, DOT_RADIUS, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (gridMode) {
        ctx.strokeStyle = fgRef.current;
        ctx.lineWidth = LINE_WIDTH;
        ctx.lineJoin = "round";
        ctx.beginPath();
        // Each line is a smooth curve through its displaced points (a
        // Catmull-Rom spline drawn as cubic Béziers), so it bends in a round
        // arc around the cursor instead of kinking at each crossing.
        const curve = (count: number, at: (i: number) => { x: number; y: number }) => {
          const first = at(0);
          ctx.moveTo(first.x, first.y);
          for (let i = 0; i < count - 1; i++) {
            const p0 = at(Math.max(i - 1, 0));
            const p1 = at(i);
            const p2 = at(i + 1);
            const p3 = at(Math.min(i + 2, count - 1));
            ctx.bezierCurveTo(
              p1.x + (p2.x - p0.x) / 6,
              p1.y + (p2.y - p0.y) / 6,
              p2.x - (p3.x - p1.x) / 6,
              p2.y - (p3.y - p1.y) / 6,
              p2.x,
              p2.y,
            );
          }
        };
        for (let c = 0; c < gridCols; c++) curve(gridRows, (r) => dots[c * gridRows + r]);
        for (let r = 0; r < gridRows; r++) curve(gridCols, (c) => dots[c * gridRows + r]);
        ctx.stroke();
      }
      raf = requestAnimationFrame(render);
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMove);
    resize();
    raf = requestAnimationFrame(render);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-0" />;
}
