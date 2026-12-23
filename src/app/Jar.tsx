"use client";

import { useId, useRef } from "react";
import { PROJECTS } from "./projects";
import { useSite } from "./site";
import { ACCENT_BLUE, ACCENT_BLUE_DARK, INK } from "./theme";

// A jar of crumpled drafts, one for each project. Pull a ball out (or click
// it) and it opens into that project's page. They only move when you move them.

// Where each ball lies in the jar.
const SPOTS = [
  { left: 38, top: 222 },
  { left: 128, top: 224 },
  { left: 82, top: 160 },
  { left: 40, top: 100 },
  { left: 130, top: 106 },
];

// The drawing, in a 100 by 100 box.
const EDGE_PATH =
  "M30 7L50 3L66 8L82 14L87 28L97 42L93 57L96 69L83 81L70 93L54 92L40 97L27 89L13 82L11 68L3 55L7 39L10 24L22 17Z";
// Uneven patches of light and shade where the sheet has folded.
const LIT = ["M30 7L50 3L57 38L34 40Z", "M10 24L22 17L30 7L34 40Z", "M7 39L34 40L20 60L3 55Z", "M34 40L57 38L46 66Z"];
const SHADED = ["M68 57L96 69L83 81L70 93L62 70Z", "M46 66L62 70L54 92L40 97Z", "M3 55L20 60L11 68Z", "M97 42L93 57L68 57Z"];
const FOLDED = ["M50 3L66 8L57 38Z", "M57 38L87 28L97 42L68 57Z", "M20 60L46 66L27 89L13 82Z", "M46 66L68 57L62 70Z"];
// Creases wander and stop short, so it reads as paper and not as a cut stone.
const CREASES =
  "M10 24Q22 34 34 40Q38 31 46 25M34 40Q46 35 57 38Q61 25 56 13M57 38Q61 48 68 57Q80 53 97 42M68 57Q65 69 74 80M34 40Q31 52 20 60Q14 57 8 58M20 60Q32 68 46 66Q52 61 59 62M46 66Q44 77 33 86";

function BallArt({ isDark }: { isDark: boolean }) {
  const clip = useId(); // keeps the folds inside the edge
  const outline = isDark ? "#fbf4e3" : INK;
  const paper = isDark
    ? { base: ACCENT_BLUE_DARK, lit: "#7fb4d8", shaded: "#46799f", folded: "#528bb3" }
    : { base: ACCENT_BLUE, lit: "#dcefff", shaded: "#93c2e8", folded: "#a8d1f0" };
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <clipPath id={clip}>
        <path d={EDGE_PATH} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <path d={EDGE_PATH} fill={paper.base} />
        {LIT.map((d) => (
          <path key={d} d={d} fill={paper.lit} />
        ))}
        {SHADED.map((d) => (
          <path key={d} d={d} fill={paper.shaded} />
        ))}
        {FOLDED.map((d) => (
          <path key={d} d={d} fill={paper.folded} />
        ))}
        <path d={CREASES} stroke={outline} strokeWidth="1.3" opacity="0.6" />
      </g>
      <path d={EDGE_PATH} stroke={outline} strokeWidth="2.4" />
    </svg>
  );
}

export default function Jar() {
  const { isDark, openFrom } = useSite();
  const jarRef = useRef<HTMLDivElement>(null);
  const held = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  const open = (ball: HTMLElement, slug: string) => {
    const from = ball.getBoundingClientRect();
    ball.style.visibility = "hidden";
    openFrom(`/${slug}`, from);
  };

  const down = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    held.current = { x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.style.zIndex = "5";
  };
  const move = (e: React.PointerEvent<HTMLButtonElement>) => {
    const h = held.current;
    if (!h) return;
    const dx = e.clientX - h.x;
    const dy = e.clientY - h.y;
    if (Math.hypot(dx, dy) > 5) h.moved = true;
    e.currentTarget.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx * 0.6}deg)`;
  };
  // Outside the jar (or barely moved, a click) it opens; inside, it drops back.
  const drop = (slug: string) => (e: React.PointerEvent<HTMLButtonElement>) => {
    const h = held.current;
    const jar = jarRef.current;
    if (!h || !jar) return;
    held.current = null;
    const ball = e.currentTarget;
    const r = ball.getBoundingClientRect();
    const j = jar.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    if (e.type === "pointerup" && (!h.moved || x < j.left || x > j.right || y < j.top || y > j.bottom)) return open(ball, slug);
    ball.animate([{ transform: ball.style.transform }, { transform: "none" }], { duration: 300, easing: "cubic-bezier(.34,1.56,.64,1)" });
    ball.style.transform = "";
    ball.style.zIndex = "";
  };

  return (
    <div className="shrink-0 text-center">
      <div ref={jarRef} className="relative mx-auto h-[320px] w-[250px]">
        <svg
          aria-hidden
          viewBox="0 0 250 320"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="pointer-events-none absolute inset-0"
        >
          <path d="M62 22C100 17 155 18 190 22M58 38C100 43 158 42 194 37M62 22L58 38M190 22L194 37" />
          <path d="M66 42C64 62 24 66 20 104L18 276C18 300 34 308 60 309L192 310C218 309 232 298 232 276L231 102C226 66 188 64 186 42" />
          <path d="M34 118L33 232M35 252L35 262" stroke={isDark ? "#ffffff" : "#fffdf8"} strokeWidth="7" opacity={isDark ? 0.35 : 1} />
        </svg>
        {PROJECTS.map((p, i) => (
          <button
            key={p.slug}
            type="button"
            className="group absolute h-[82px] w-[82px] touch-none border-0 bg-transparent p-0"
            style={SPOTS[i % SPOTS.length]}
            data-cursor="grab"
            data-no-swipe
            aria-label={`Open ${p.title}`}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={drop(p.slug)}
            onPointerCancel={drop(p.slug)}
            onClick={(e) => {
              if (e.detail === 0) open(e.currentTarget, p.slug); // from the keyboard
            }}
          >
            <BallArt isDark={isDark} />
            <span className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 rounded-md border-2 border-current bg-[var(--curl-light)] px-2 text-[13px] font-semibold whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">
              {p.title}
            </span>
          </button>
        ))}
      </div>
      <p className="m-0 mx-auto mt-2 max-w-[270px] text-[15px] leading-snug opacity-75">
        Every project starts as a few crumpled drafts. Pull one out.
      </p>
    </div>
  );
}
