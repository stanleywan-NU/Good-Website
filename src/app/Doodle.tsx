"use client";

import { useEffect, useRef } from "react";
import { MENU_LINE_X, spineLive } from "./spineLayout";

// Press and drag on the paper to doodle on it. The doodle is part of the page:
// it scrolls with it and slides with the margin line. It sits under anything
// printed or stuck on the page, and rubs itself out 2 seconds after you stop
// drawing. Phones keep their swipes for scrolling.

const FADE_AFTER = 1500; // ms since the last bit of drawing
const FADE_MS = 500;
const START_AFTER = 4; // px of dragging before it counts, so a click leaves no mark

// Things that already do something when you press or drag on them.
const NOT_PAPER =
  'a, button, input, textarea, select, label, nav, video, iframe, [role="slider"], [data-cursor], [data-cursor-melt], [data-no-swipe], .hscroll-track';

type Point = { x: number; y: number };

// Pressing on a line of reading text still selects it, so it can be copied.
function onReadingText(el: Element, x: number, y: number) {
  const block = el.closest("p, li, blockquote, figcaption");
  if (!block) return false;
  const range = document.createRange();
  range.selectNodeContents(block);
  return [...range.getClientRects()].some((r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
}

const startsOnPaper = (e: MouseEvent) =>
  e.button === 0 && e.target instanceof Element && !e.target.closest(NOT_PAPER) && !onReadingText(e.target, e.clientX, e.clientY);

export default function Doodle({ isDark }: { isDark: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const darkRef = useRef(isDark);

  useEffect(() => {
    darkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const root = document.documentElement;
    let strokes: Point[][] = [];
    let pen: { id: number; from: Point; stroke: Point[] | null } | null = null;
    let drawnAt = 0; // when something was last drawn
    let scene: string | null = null;
    let raf = 0;

    // How far the sheet has slid from where it rests with the menu open.
    const slid = () => (spineLive.x === null ? 0 : spineLive.x - MENU_LINE_X);
    // Where the pointer is on the paper, wherever the paper has got to.
    const onPaper = (e: PointerEvent) => ({ x: e.clientX - slid(), y: e.clientY + window.scrollY });

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const trace = (points: Point[], offset: number) => {
      ctx.beginPath();
      ctx.moveTo(points[0].x + offset, points[0].y + offset);
      for (let i = 1; i < points.length - 1; i++) {
        const mid = { x: (points[i].x + points[i + 1].x) / 2, y: (points[i].y + points[i + 1].y) / 2 };
        ctx.quadraticCurveTo(points[i].x + offset, points[i].y + offset, mid.x + offset, mid.y + offset);
      }
      const end = points[points.length - 1];
      ctx.lineTo(end.x + offset, end.y + offset);
      ctx.stroke();
    };

    const render = () => {
      const idle = performance.now() - drawnAt;
      const alpha = pen?.stroke ? 1 : 1 - Math.min(1, Math.max(0, (idle - FADE_AFTER) / FADE_MS));
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      if (alpha <= 0) strokes = [];
      if (strokes.length === 0) {
        raf = 0;
        return;
      }
      ctx.save();
      ctx.translate(slid(), -window.scrollY);
      // Black pencil, or white on the dark page, where black wouldn't show.
      ctx.strokeStyle = darkRef.current ? "#ffffff" : "#000000";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const points of strokes) {
        // Twice over, the second pass light, the way a pencil line looks.
        ctx.globalAlpha = 0.9 * alpha;
        ctx.lineWidth = 3;
        trace(points, 0);
        ctx.globalAlpha = 0.4 * alpha;
        ctx.lineWidth = 1.4;
        trace(points, 1.8);
      }
      ctx.restore();
      raf = requestAnimationFrame(render);
    };

    // Only drawing holds the timer off: pressing anything else leaves it running.
    const down = (e: PointerEvent) => {
      if (pen) up(); // in case the last release was never heard
      if (e.pointerType === "touch" || !startsOnPaper(e)) return;
      pen = { id: e.pointerId, from: onPaper(e), stroke: null };
    };
    // Stops a drag on the paper from selecting text or picking up a picture.
    const noSelect = (e: MouseEvent) => {
      if (startsOnPaper(e)) e.preventDefault();
    };
    const up = () => {
      if (pen?.stroke) drawnAt = performance.now();
      pen = null;
      delete root.dataset.drawing;
    };
    const move = (e: PointerEvent) => {
      if (!pen || e.pointerId !== pen.id) return;
      if (e.buttons === 0) return up();
      const at = onPaper(e);
      if (!pen.stroke) {
        if (Math.hypot(at.x - pen.from.x, at.y - pen.from.y) < START_AFTER) return;
        pen.stroke = [pen.from];
        strokes.push(pen.stroke);
        root.dataset.drawing = ""; // read by the menu and the cursor
      }
      pen.stroke.push(at);
      drawnAt = performance.now();
      if (!raf) raf = requestAnimationFrame(render);
    };
    // Turning to another screen leaves the doodle behind.
    const turn = (e: Event) => {
      const next = (e as CustomEvent<{ id: string } | null>).detail?.id ?? null;
      if (scene !== null && next !== scene) {
        up();
        drawnAt = performance.now() - FADE_AFTER;
      }
      scene = next;
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointerdown", down);
    window.addEventListener("mousedown", noSelect);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("stage-scene", turn);
    return () => {
      cancelAnimationFrame(raf);
      delete root.dataset.drawing;
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("mousedown", noSelect);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("stage-scene", turn);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-[1] h-full w-full" />;
}
