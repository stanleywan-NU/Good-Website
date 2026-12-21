"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { spineState } from "./spineState";

// The line the menu and the progress strip share. It's a clean vertical line
// that grows out from the middle when the page opens. When it slides between
// the menu and the strip it tells the background how fast it's moving
// (through spineState), and the background sends a ripple through the dots:
// the ripple is the dots themselves moving, nothing is drawn on top. The line
// sways a little while it travels and goes straight again when it stops.

const MARGIN = 28; // the line stops this far from the top and bottom
const LINE_WIDTH = 2.6;
const GROW_DELAY = 200;
const GROW_MS = 1100;
const SLIDE_MS = 750;
const STEP = 6; // px between points when drawing the line

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function Spine({ fg, x }: { fg: string; x: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fgRef = useRef(fg);
  const targetRef = useRef(x);
  // Set when something changed that needs a redraw (colour, size).
  const dirtyRef = useRef(true);
  useLayoutEffect(() => {
    fgRef.current = fg;
    targetRef.current = x;
    dirtyRef.current = true;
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
    let energy = 0;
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
      dirtyRef.current = true;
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

      // How hard the ripple is: it jumps up quickly while the line moves, then
      // dies away slowly, so the waves keep rolling outward after it stops.
      const speed = Math.abs(lineX - lastX) / dt;
      lastX = lineX;
      const push = clamp01(speed / 600);
      energy += (push - energy) * Math.min(1, dt * (push > energy ? 10 : 1.5));
      if (energy < 0.002) energy = 0;
      spineState.active = true;
      spineState.x = lineX;
      spineState.amp = energy;

      // Nothing to redraw while the line is still and fully grown.
      const sliding = slideStart > 0 && now - slideStart < SLIDE_MS + 60;
      const growing = now - born < GROW_DELAY + GROW_MS + 60;
      if (!dirtyRef.current && !sliding && !growing && energy === 0) {
        raf = requestAnimationFrame(render);
        return;
      }
      dirtyRef.current = false;

      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = fgRef.current;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = LINE_WIDTH;
      ctx.globalAlpha = 0.7;

      const grow = easeInOut(clamp01((now - born - GROW_DELAY) / GROW_MS));
      const centerY = height / 2;
      const half = ((height - MARGIN * 2) / 2) * grow;
      if (half > 0) {
        const sway = 4 * energy;
        ctx.beginPath();
        for (let y = centerY - half; y <= centerY + half; y += STEP) {
          const px = lineX + sway * Math.sin(y * 0.03 - t * 7);
          if (y === centerY - half) ctx.moveTo(px, y);
          else ctx.lineTo(px, y);
        }
        ctx.stroke();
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
      spineState.amp = 0;
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-40" />;
}
