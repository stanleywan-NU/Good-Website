"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { RIPPLE_REACH, RIPPLE_SPEED, RIPPLE_WAVELENGTH, spineState } from "./spineState";

// The line the menu and the progress strip share. It's a gently rippling
// vertical wave, and it sends rings outward on both sides: faint copies of
// itself that travel away and fade. The same waves bend the dots (or the grid
// lines) in the background, so the line looks like the source of a ripple
// moving across the page. It grows out from the middle when the page opens,
// and when it slides between the menu and the strip it sends a bigger ripple.

const MARGIN = 28; // the line stops this far from the top and bottom
const LINE_WIDTH = 2.6;
const GROW_DELAY = 200;
const GROW_MS = 1100;
const SLIDE_MS = 750;
const STEP = 6; // px between points when drawing a wavy line

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function Spine({ fg, x }: { fg: string; x: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fgRef = useRef(fg);
  const targetRef = useRef(x);
  useLayoutEffect(() => {
    fgRef.current = fg;
    targetRef.current = x;
  }, [fg, x]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    const born = performance.now();
    let slideFrom = targetRef.current;
    let slideTo = targetRef.current;
    let slideStart = 0;
    let lineX = targetRef.current;
    let lastX = lineX;
    let lastNow = born;
    let energy = 0.9; // starts high: the page opening is the first ripple
    let raf = 0;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const render = (now: number) => {
      const dt = Math.max(0.001, Math.min(0.1, (now - lastNow) / 1000));
      lastNow = now;
      const t = now / 1000;

      // Slide toward wherever the line should be (menu side or strip side).
      if (targetRef.current !== slideTo) {
        slideFrom = lineX;
        slideTo = targetRef.current;
        slideStart = now;
      }
      if (slideStart) lineX = slideFrom + (slideTo - slideFrom) * easeInOut(clamp01((now - slideStart) / SLIDE_MS));

      // The faster it moves, the bigger the ripple it makes.
      const speed = Math.abs(lineX - lastX) / dt;
      lastX = lineX;
      energy += (clamp01(speed / 700) - energy) * Math.min(1, dt * 3);
      spineState.active = true;
      spineState.x = lineX;
      spineState.amp = 0.8 + 1.0 * energy;

      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = fgRef.current;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      const grow = easeInOut(clamp01((now - born - GROW_DELAY) / GROW_MS));
      const centerY = height / 2;
      const half = ((height - MARGIN * 2) / 2) * grow;
      if (half > 0) {
        const wobble = (2 + 3 * energy) * 1; // how far the line itself sways sideways
        const shape = (y: number) => wobble * Math.sin(y * 0.028 - t * 2.4) * (0.7 + 0.3 * Math.sin(y * 0.011 - t * 0.8));
        const drawWave = (offsetX: number, scale: number) => {
          ctx.beginPath();
          for (let y = centerY - half; y <= centerY + half; y += STEP) {
            const px = lineX + offsetX + shape(y) * scale;
            if (y === centerY - half) ctx.moveTo(px, y);
            else ctx.lineTo(px, y);
          }
          ctx.stroke();
        };

        // Rings travelling outward, matching the waves that bend the dots.
        const crest = RIPPLE_WAVELENGTH / 4;
        const travelled = (RIPPLE_SPEED * t) % RIPPLE_WAVELENGTH;
        ctx.lineWidth = 1.6;
        for (let n = 0; n * RIPPLE_WAVELENGTH < RIPPLE_REACH * 1.6; n++) {
          const d = travelled + crest + n * RIPPLE_WAVELENGTH;
          const alpha = Math.exp(-d / (RIPPLE_REACH * 0.8)) * clamp01(d / 30) * (0.18 + 0.3 * energy);
          if (alpha < 0.01) continue;
          ctx.globalAlpha = alpha;
          // Rings sway more the further they've travelled, like a spreading ripple.
          const sway = 0.9 + d / 140;
          drawWave(d, sway);
          drawWave(-d, sway);
        }

        // The line itself.
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = LINE_WIDTH;
        drawWave(0, 1);
      }
      raf = requestAnimationFrame(render);
    };

    window.addEventListener("resize", resize);
    resize();
    raf = requestAnimationFrame(render);
    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(raf);
      spineState.active = false;
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-40" />;
}
