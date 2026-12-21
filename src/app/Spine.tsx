"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

// The line the menu and the progress strip share, drawn like a design tool's
// ruler: a thin line with tick marks along it (every fifth one longer) and a
// small square handle at each end, like the corners of a selected frame. It
// grows out from the middle when the page opens, and the ticks near your
// cursor stretch out toward it and settle back, the way the dots do.

const CANVAS_WIDTH = 56;
const LINE_X = 8; // where the line sits inside the canvas (room for the handles)
const LINE_WIDTH = 3;
const MARGIN = 28; // the line stops this far from the top and bottom
const SPACING = 14;
const LONG_EVERY = 5;
const SHORT = 6;
const LONG = 12;
const BULGE = 10; // how much more a tick grows right under the cursor
const REACH_Y = 80; // how far up and down the cursor's pull reaches
const REACH_X = 180; // and how far sideways
const GROW_DELAY = 200;
const GROW_MS = 1100;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function Spine({ fg }: { fg: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fgRef = useRef(fg);
  useLayoutEffect(() => {
    fgRef.current = fg;
  }, [fg]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let height = 0;
    let pull: number[] = [];
    const mouse = { x: -1000, y: -1000 };
    const born = performance.now();
    let raf = 0;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      height = window.innerHeight;
      canvas.width = CANVAS_WIDTH * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${CANVAS_WIDTH}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pull = new Array(Math.floor((height - MARGIN * 2) / SPACING) + 1).fill(0);
    };
    const onMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    const render = (now: number) => {
      const grow = easeInOut(clamp01((now - born - GROW_DELAY) / GROW_MS));
      ctx.clearRect(0, 0, CANVAS_WIDTH, height);
      const centerY = height / 2;
      const half = ((height - MARGIN * 2) / 2) * grow;
      // The canvas slides sideways with the menu, so ask where the line is now.
      const lineScreenX = canvas.getBoundingClientRect().left + LINE_X + LINE_WIDTH / 2;
      ctx.fillStyle = fgRef.current;

      // The line.
      ctx.globalAlpha = 0.6;
      ctx.fillRect(LINE_X, centerY - half, LINE_WIDTH, half * 2);

      // The ticks, starting from the middle as the line grows.
      const topY = MARGIN + ((height - MARGIN * 2) - (pull.length - 1) * SPACING) / 2;
      for (let i = 0; i < pull.length; i++) {
        const y = topY + i * SPACING;
        const fromCenter = Math.abs(y - centerY);
        const fade = clamp01((half - fromCenter) / 30); // new ticks fade in at the growing tips
        const dy = (mouse.y - y) / REACH_Y;
        const dx = (mouse.x - lineScreenX) / REACH_X;
        const want = Math.exp(-(dy * dy) - dx * dx);
        pull[i] += (want - pull[i]) * 0.16;
        if (fade <= 0) continue;
        const long = i % LONG_EVERY === 0;
        const length = (long ? LONG : SHORT) + pull[i] * BULGE * (long ? 1 : 1.25);
        ctx.globalAlpha = (0.4 + 0.45 * pull[i]) * fade;
        ctx.fillRect(LINE_X + LINE_WIDTH, y - 0.75, length, 1.5);
      }

      // The handles at the two ends, once the line has arrived.
      const handleAlpha = clamp01((grow - 0.92) / 0.08);
      if (handleAlpha > 0) {
        ctx.globalAlpha = handleAlpha;
        const cx = LINE_X + LINE_WIDTH / 2;
        for (const y of [MARGIN, height - MARGIN]) ctx.fillRect(cx - 4, y - 4, 8, 8);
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

  return <canvas ref={canvasRef} aria-hidden className="block" />;
}
