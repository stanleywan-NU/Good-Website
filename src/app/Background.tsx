"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { MENU_LINE_X, spineLive, spineTarget, STRIP_LINE_X } from "./spineLayout";

// The page background, and the layer the menu's line lives in: a sheet of
// notebook paper. A fill in the current backdrop color (it eases from one
// project's color to the next), a square grid on top, and the line itself,
// which is the page's margin. Nothing here reacts to the cursor.
//
// The grid's columns hang from the line like a curtain. When the line slides out
// to the menu, or back to the strip, they all move with it, evenly. The line
// picks up speed, hits its stop and bounces off it, and that hit is what makes
// the ripple: the columns still have their momentum, so a jolt crosses the
// screen, out from the line after it opens and back in toward the line after it
// closes. The columns squeeze together and let go, thickening a little as it
// passes through them. The line is straight and solid, and nothing is ever drawn
// to the left of it.

const GRID_SPACING = 28;
const LINE_OPACITY_LIGHT = 0.11;
const LINE_OPACITY_DARK = 0.2;
const GRID_LINE_WIDTH = 1;
// How quickly the fill moves to a new backdrop color (bigger is faster).
const COLOR_RATE = 8;

// The line.
const LINE_WIDTH = 2.6;
const OVERSHOOT = 6; // it runs this far past the top and bottom so it fills the whole height
// Short enough to arrive with a thud, but not so fast that the grid moves
// close to half a space per frame, which looks like flicker instead of motion.
const SLIDE_MS = 600;
// The distance between the two places the line rests, for scaling the jolt: a
// shorter trip arrives slower, so it hits softer.
const FULL_TRIP = MENU_LINE_X - STRIP_LINE_X;
const GROW_DELAY = 200;
const GROW_MS = 1100;

// The curtain: the first column hangs this far from the line, and no column can
// be pushed closer to it than EDGE.
const FIRST_GAP = GRID_SPACING / 2;
const EDGE = 4;

// The bounce: the line hits its stop, springs back the way it came, hops once
// more and settles. The grid hangs from it, so it bounces with it.
const RECOIL = 18; // px of the first hop, after a full trip
const RECOIL_FIRST = 0.18; // seconds
const RECOIL_SECOND = 0.12; // seconds
const RECOIL_SECOND_SIZE = 0.3; // as a share of the first

// The ripple: the jolt from the line stopping. Each column swings on the way the
// line was going, rebounds a little and settles. After opening it starts at the
// line and runs right; after closing it starts at the right edge and runs left.
const RIPPLE_SPEED = 2000; // px per second the jolt travels
const RIPPLE_SHIFT = 46; // sets the size of the swing (a column gets about 60% of it)
const RIPPLE_PEAK = 28; // px of the biggest swing, where the swell is strongest
const RIPPLE_PERIOD = 0.36; // seconds for one swing out and back
const RIPPLE_DECAY = 0.2; // seconds for the swinging to die down
const RIPPLE_ATTACK = 0.03; // seconds to get moving, so a column never snaps
// How much the grid's columns thicken and darken at the peak.
const SWELL_LINE_WIDTH = 0.8;
const SWELL_LINE_OPACITY = 0.3;

// Where a column is in its swing, `t` seconds after the jolt reaches it.
function swing(t: number) {
  if (t <= 0) return 0;
  const wave = Math.sin((t / RIPPLE_PERIOD) * Math.PI * 2) * Math.exp(-t / RIPPLE_DECAY);
  return wave * (1 - Math.exp(-t / RIPPLE_ATTACK));
}

// How far back from its stop the line is, `t` seconds after hitting it (1 at
// the top of the first hop).
function recoil(t: number) {
  if (t < RECOIL_FIRST) return Math.sin((t / RECOIL_FIRST) * Math.PI);
  if (t < RECOIL_FIRST + RECOIL_SECOND) return RECOIL_SECOND_SIZE * Math.sin(((t - RECOIL_FIRST) / RECOIL_SECOND) * Math.PI);
  return 0;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeInOut = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
// Starts gently and is at full speed when it gets there.
const easeIn = (t: number) => 1 - Math.cos((t * Math.PI) / 2);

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

    // The line, and any ripples still crossing the screen.
    let lineX: number | null = null;
    let slideFrom = 0;
    let slideTo = 0;
    let slideStart = 0;
    let lineBorn = 0;
    let ripples: { born: number; push: number }[] = [];
    // The last time the line hit its stop, for the bounce.
    let hit = { born: 0, push: 0 };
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
          const progress = clamp01((now - slideStart) / SLIDE_MS);
          lineX = slideFrom + (slideTo - slideFrom) * easeIn(progress);
          if (progress === 1) {
            // It has just stopped: this is the slam.
            const trip = slideTo - slideFrom;
            hit = { born: slideStart + SLIDE_MS, push: Math.sign(trip) * Math.min(1, Math.abs(trip) / FULL_TRIP) };
            ripples.push(hit);
            slideStart = 0;
          }
        } else {
          lineX = slideTo - hit.push * RECOIL * recoil((now - hit.born) / 1000);
        }
      }

      spineLive.x = lineX;

      // A ripple is dropped once it has crossed the screen and settled.
      const lasts = width / RIPPLE_SPEED + RIPPLE_DECAY * 6;
      ripples = lineX === null ? [] : ripples.filter((r) => (now - r.born) / 1000 < lasts);
      const origin = lineX === null ? plainStartX : lineX + FIRST_GAP;

      // --- the grid ----------------------------------------------------------
      const opacity = darkRef.current ? LINE_OPACITY_DARK : LINE_OPACITY_LIGHT;
      ctx.strokeStyle = fgRef.current;
      ctx.save();
      // Nothing is ever drawn left of the line.
      if (lineX !== null) {
        ctx.beginPath();
        ctx.rect(lineX, 0, width - lineX, height);
        ctx.clip();
      }
      ctx.globalAlpha = opacity;
      ctx.lineWidth = GRID_LINE_WIDTH;
      ctx.beginPath();
      for (let y = firstY; y <= height; y += GRID_SPACING) {
        ctx.moveTo(lineX ?? 0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();
      // The columns are drawn one at a time, so the ripple can move and thicken
      // each as it passes.
      for (let x = origin; x <= width + GRID_SPACING * 2; x += GRID_SPACING) {
        let shift = 0;
        if (lineX !== null) {
          for (const ripple of ripples) {
            const distance = ripple.push > 0 ? x - lineX : width - x;
            const since = (now - ripple.born) / 1000 - Math.max(0, distance) / RIPPLE_SPEED;
            shift += ripple.push * RIPPLE_SHIFT * swing(since);
          }
        }
        const swell = Math.min(1, Math.abs(shift) / RIPPLE_PEAK);
        // Toward the line, a column slows as it gets close and never reaches it.
        if (lineX !== null && shift < 0) {
          const room = Math.max(1, x - lineX - EDGE);
          shift = -room * (1 - Math.exp(shift / room));
        }
        ctx.globalAlpha = opacity + SWELL_LINE_OPACITY * swell;
        ctx.lineWidth = GRID_LINE_WIDTH + SWELL_LINE_WIDTH * swell;
        ctx.beginPath();
        ctx.moveTo(x + shift, 0);
        ctx.lineTo(x + shift, height);
        ctx.stroke();
      }
      ctx.restore();

      // --- the line, among the grid -------------------------------------------
      if (lineX !== null) {
        const grow = easeInOut(clamp01((now - lineBorn - GROW_DELAY) / GROW_MS));
        const centerY = height / 2;
        const half = (height / 2 + OVERSHOOT) * grow;
        if (half > 0) {
          ctx.globalAlpha = 0.7;
          ctx.strokeStyle = fgRef.current;
          ctx.lineWidth = LINE_WIDTH;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(lineX, centerY - half);
          ctx.lineTo(lineX, centerY + half);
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
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-0" />;
}
