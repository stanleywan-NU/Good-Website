"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { spineTarget, STRIP_LINE_X } from "./spineLayout";

// The page background, and the layer the menu's line lives in: a fill in the
// current backdrop color (it eases from one project's color to the next), a
// dot grid on top in light mode (a square grid of lines in dark mode), and the
// line itself drawn among the dots.
//
// The dots react to the cursor (they ease away from it and back). They also
// react to the line, physically. When the line slides out to the menu it
// shoves the dots in its way ahead of it, so they bunch up in front of it and
// leave the space behind it clear, and a ripple rolls across the whole
// screen from where the line is. When the line slides back to the strip the
// dots are pulled back to their places and another ripple goes through.

const GRID_SPACING = 28;
const DOT_RADIUS = 1.5;
const DOT_OPACITY = 0.35;
const LINE_OPACITY = 0.2;
const GRID_LINE_WIDTH = 1;
const MOUSE_RADIUS = 110;
const REPEL_FORCE = 26;
const EASE = 0.1;
// How quickly the fill moves to a new backdrop color (bigger is faster).
const COLOR_RATE = 8;

// The line.
const LINE_WIDTH = 2.6;
const OVERSHOOT = 6; // it runs this far past the top and bottom so it fills the whole height
const SLIDE_MS = 750;
const GROW_DELAY = 200;
const GROW_MS = 1100;

// The push. Nothing is ever left of the line: every dot that would be there is
// squeezed into a pile just ahead of it, so the pile grows as the line moves
// out and thins again as it comes back. The pile is a share of how far from
// the left edge the line is, up to a cap, and the dots further ahead are
// nudged by an amount that fades with distance.
const PLOW_GAP = 3; // px between the line and the first dot
const PLOW_SHARE = 0.55;
const PLOW_MAX = 140;
const PLOW_FALLOFF = 220;

// The ripple: a wave simulated along the width of the screen. The line acts as
// a piston in it: pushing it moves the dots a little, and while it's moving
// it also shakes, sending waves that run out to both edges and die away.
const CELL = 8;
const WAVE_SPEED = 700; // px per second
const WAVE_DAMPING = 1.6; // per second
const PISTON_RATIO = 0.06; // how far the line drags the dots around it, per px it has moved
const RIPPLE_AMP = 10; // px of shake at full speed
const RIPPLE_HZ = 3.2;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

type Dot = { baseX: number; baseY: number; x: number; y: number; ox: number; oy: number };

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
    let dots: Dot[] = [];
    // dots is column-major: index = column * gridRows + row.
    let gridCols = 0;
    let gridRows = 0;
    const mouse = { x: -1000, y: -1000 };
    let raf = 0;
    let last = performance.now();

    // The line and the wave.
    let lineX: number | null = null;
    let slideFrom = 0;
    let slideTo = 0;
    let slideStart = 0;
    let lineBorn = 0;
    let lastLineX = 0;
    let energy = 0; // how hard the line is moving right now, 0 to 1
    let pistonLast = 0;
    let cells = 0;
    let u = new Float32Array(0); // how far the screen has been shoved sideways at each cell
    let v = new Float32Array(0); // and how fast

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
          dots.push({ baseX: x, baseY: y, x, y, ox: 0, oy: 0 });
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
      cells = Math.ceil(width / CELL) + 2;
      u = new Float32Array(cells);
      v = new Float32Array(cells);
      buildGrid();
    };

    const onMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    const sampleU = (x: number) => {
      const f = Math.min(cells - 2, Math.max(0, x / CELL));
      const i = Math.floor(f);
      return u[i] + (u[i + 1] - u[i]) * (f - i);
    };

    const render = (now: number) => {
      const dt = Math.max(0.001, Math.min(0.05, (now - last) / 1000));
      last = now;
      const t = now / 1000;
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
        lastLineX = want;
      } else {
        if (want !== slideTo) {
          slideFrom = lineX;
          slideTo = want;
          slideStart = now;
        }
        if (slideStart) lineX = slideFrom + (slideTo - slideFrom) * easeInOut(clamp01((now - slideStart) / SLIDE_MS));
      }

      // --- the wave ----------------------------------------------------------
      if (lineX !== null) {
        const speed = Math.abs(lineX - lastLineX) / dt;
        lastLineX = lineX;
        const push = clamp01(speed / 600);
        // Up quickly while it moves, then dies away slowly, so the waves keep
        // rolling out after it stops.
        energy += (push - energy) * Math.min(1, dt * (push > energy ? 10 : 1.5));
        if (energy < 0.002) energy = 0;
        const piston = PISTON_RATIO * (lineX - STRIP_LINE_X) + RIPPLE_AMP * energy * Math.sin(t * Math.PI * 2 * RIPPLE_HZ);
        const pistonSpeed = (piston - pistonLast) / dt;
        pistonLast = piston;
        const steps = Math.max(1, Math.ceil((WAVE_SPEED * dt) / (CELL * 0.5)));
        const h = dt / steps;
        const c2 = (WAVE_SPEED * WAVE_SPEED) / (CELL * CELL);
        const at = Math.round(lineX / CELL);
        for (let s = 0; s < steps; s++) {
          for (let i = 1; i < cells - 1; i++) v[i] += (c2 * (u[i - 1] - 2 * u[i] + u[i + 1]) - WAVE_DAMPING * v[i]) * h;
          for (let i = 1; i < cells - 1; i++) u[i] += v[i] * h;
          u[0] = u[cells - 1] = 0;
          for (let j = at - 1; j <= at + 1; j++) {
            if (j > 0 && j < cells - 1) {
              u[j] = piston;
              v[j] = pistonSpeed;
            }
          }
        }
      } else if (u[1] !== 0 || energy !== 0) {
        u.fill(0);
        v.fill(0);
        energy = 0;
        pistonLast = 0;
      }
      // The line sways a little while it moves, and the dots hug that shape.
      const sway = (y: number) => 6 * energy * Math.sin(y * 0.012 - t * 5);

      // --- the dots ----------------------------------------------------------
      const gridMode = darkRef.current;
      ctx.globalAlpha = gridMode ? LINE_OPACITY : DOT_OPACITY;
      ctx.fillStyle = fgRef.current;
      for (const dot of dots) {
        let tx = dot.baseX;
        const ty = dot.baseY;
        if (lineX !== null) {
          const lx = lineX + sway(dot.baseY);
          const pile = Math.min(lx * PLOW_SHARE, PLOW_MAX);
          if (dot.baseX <= lx) {
            // Behind the line: shoved into the pile ahead of it, in the same
            // order the dots were in.
            tx = lx + PLOW_GAP + ((dot.baseX + GRID_SPACING) / (lx + GRID_SPACING)) * pile;
          } else {
            // Ahead of the line: nudged along, less the further away it is.
            tx = dot.baseX + (PLOW_GAP + pile) * Math.exp(-(dot.baseX - lx) / PLOW_FALLOFF);
          }
          // The ripple, bent a little by height so the waves aren't ruler-straight.
          tx += sampleU(dot.baseX + 36 * Math.sin(dot.baseY * 0.009)) * (0.8 + 0.2 * Math.sin(dot.baseY * 0.013));
        }
        // The cursor pushes the dots away from where they are now.
        let pushX = 0;
        let pushY = 0;
        const dx = mouse.x - tx;
        const dy = mouse.y - ty;
        const dist = Math.hypot(dx, dy);
        if (dist < MOUSE_RADIUS) {
          const ratio = (MOUSE_RADIUS - dist) / MOUSE_RADIUS;
          const angle = Math.atan2(dy, dx);
          pushX = -Math.cos(angle) * ratio * REPEL_FORCE;
          pushY = -Math.sin(angle) * ratio * REPEL_FORCE;
        }
        dot.ox += (pushX - dot.ox) * EASE;
        dot.oy += (pushY - dot.oy) * EASE;
        dot.x = tx + dot.ox;
        dot.y = ty + dot.oy;
        if (!gridMode) {
          ctx.beginPath();
          ctx.arc(dot.x, dot.y, DOT_RADIUS, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (gridMode) {
        ctx.strokeStyle = fgRef.current;
        ctx.lineWidth = GRID_LINE_WIDTH;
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

      // --- the line, among the dots -------------------------------------------
      if (lineX !== null) {
        const grow = easeInOut(clamp01((now - lineBorn - GROW_DELAY) / GROW_MS));
        const centerY = height / 2;
        const half = (height / 2 + OVERSHOOT) * grow;
        if (half > 0) {
          ctx.globalAlpha = 0.7;
          ctx.strokeStyle = fgRef.current;
          ctx.lineWidth = LINE_WIDTH;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.beginPath();
          for (let y = centerY - half; y <= centerY + half; y += 6) {
            const px = lineX + sway(y);
            if (y === centerY - half) ctx.moveTo(px, y);
            else ctx.lineTo(px, y);
          }
          ctx.stroke();
        }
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
