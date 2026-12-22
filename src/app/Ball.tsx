"use client";

import { useEffect, useRef } from "react";
import { spineLive } from "./spineLayout";
import { ACCENT_BLUE, ACCENT_BLUE_DARK, INK } from "./theme";

// A baby blue ball you can grab and throw. It lives on the front layer, above
// the words, and obeys a few rules:
// - it bounces off the edges of the screen and never crosses the menu's line;
// - the top of the card (the element marked data-ball-ledge) is a ledge it can
//   land on from above, though it passes in front on the way up or sideways, so
//   it never comes to rest on the words;
// - left alone it hops back to its spot on the card's top right corner and
//   keeps hopping there.

const GRAVITY = 2400; // px/s²
const BOUNCE = 0.72; // share of the speed kept after hitting something
const SETTLE = 110; // px/s: a slower bounce than this just comes to rest
const AIR = 0.15; // drag in the air, per second
const ROLL = 2.4; // friction while rolling, per second
const MAX_THROW = 4200; // px/s
const HOP_HEIGHT = 42; // px, the little hop while it sits at its spot
const HOP_EVERY = 1.1; // s of rest between hops
const RETURN_AFTER = 2.6; // s of rest elsewhere before it jumps back

type Side = "top" | "bottom" | "left" | "right";
const ORIGIN: Record<Side, string> = { top: "50% 0%", bottom: "50% 100%", left: "0% 50%", right: "100% 50%" };

export default function Ball({ isDark }: { isDark: boolean }) {
  const layerRef = useRef<HTMLDivElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const skinRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const ball = ballRef.current;
    const skin = skinRef.current;
    const shadow = shadowRef.current;
    if (!layer || !ball || !skin || !shadow) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let d = 0; // diameter
    let x = 0; // the middle of the ball
    let y = 0;
    let vx = 0;
    let vy = 0;
    let placed = false;
    let resting = false;
    let restFor = 0;
    let homing = false; // on its way back to its spot
    let lastWall = 0;
    // The squash after a knock: how much, how long ago, and against which side.
    let squash = 0;
    let since = 0;
    let lift = 0; // 0 lying on the page, 1 picked up
    let held: { id: number; dx: number; dy: number; trail: { x: number; y: number; t: number }[] } | null = null;

    // The walls, the floor and the card, in the layer's own coordinates.
    const world = () => {
      const box = layer.getBoundingClientRect();
      const card = layer.parentElement?.querySelector("[data-ball-ledge]")?.getBoundingClientRect();
      const left = spineLive.x ?? 0;
      // The ball is a tenth of the screen's width, but small enough to sit
      // above the card on a short window.
      const room = card ? card.top - box.top - 6 : Infinity;
      const fit = Math.round(Math.max(72, Math.min(144, Math.max(88, window.innerWidth * 0.1), room)));
      if (fit !== d) {
        d = fit;
        ball.style.width = `${d}px`;
        ball.style.height = `${d}px`;
      }
      const ledge =
        card && card.top - box.top >= d + 4
          ? { top: card.top - box.top, left: card.left - box.left, right: card.right - box.left }
          : null;
      return { left, right: box.width, floor: box.height, ledge };
    };
    type World = ReturnType<typeof world>;

    // Its spot: the card's top right corner, or the bottom right of the screen
    // if there's no room above the card.
    const home = (w: World) =>
      w.ledge ? { x: w.ledge.right - d * 0.75, y: w.ledge.top - d / 2 } : { x: w.right - d, y: w.floor - d / 2 };

    const knock = (speed: number, side: Side) => {
      if (speed < 160) return;
      squash = Math.min(0.26, speed / 4200);
      since = 0;
      skin.style.transformOrigin = ORIGIN[side];
    };

    // Jumps from wherever it is to its spot in one arc.
    const leapHome = (w: World) => {
      const to = home(w);
      const apex = Math.max(d / 2, Math.min(y, to.y) - 90);
      const up = Math.sqrt((2 * Math.max(0, y - apex)) / GRAVITY);
      const down = Math.sqrt((2 * Math.max(0, to.y - apex)) / GRAVITY);
      vy = -GRAVITY * up;
      vx = (to.x - x) / Math.max(0.2, up + down);
      resting = false;
      restFor = 0;
      homing = true;
    };

    const move = (dt: number, w: World) => {
      const r = d / 2;
      const onLedge = (px: number) => !!w.ledge && px > w.ledge.left + 16 && px < w.ledge.right - 16;

      if (resting) {
        const onFloor = y >= w.floor - r - 1;
        const onCard = !!w.ledge && onLedge(x) && Math.abs(y - (w.ledge.top - r)) < 3;
        if (!onFloor && !onCard) resting = false; // rolled off, or the ground moved
      }

      if (resting) {
        vx *= Math.exp(-ROLL * dt);
        x += vx * dt;
      } else {
        vy += GRAVITY * dt;
        if (!homing) {
          vx *= Math.exp(-AIR * dt);
          vy *= Math.exp(-AIR * dt);
        }
        const before = y + r;
        x += vx * dt;
        y += vy * dt;

        // Landing on the card, from above only.
        let support: number | null = null;
        if (vy > 0 && w.ledge && onLedge(x) && before <= w.ledge.top + 2 && y + r >= w.ledge.top) support = w.ledge.top;
        if (y + r >= w.floor) support = w.floor;
        if (support !== null) {
          y = support - r;
          knock(vy, "bottom");
          // Arriving from a leap, it stays put rather than skidding past.
          if (homing && w.ledge && support === w.ledge.top) {
            homing = false;
            vx *= 0.05;
            vy *= 0.6;
          }
          vy = -vy * BOUNCE;
          vx *= 0.9;
          if (Math.abs(vy) < SETTLE) {
            vy = 0;
            resting = true;
            homing = false;
          }
        }
        if (y - r < 0 && vy < 0) {
          y = r;
          knock(-vy, "top");
          vy = -vy * BOUNCE;
        }
      }

      if (x + r > w.right) {
        x = w.right - r;
        if (vx > 0) {
          knock(vx, "right");
          vx = -vx * BOUNCE;
        }
      }
      // The line. When it sweeps across, it knocks the ball along with it.
      if (x - r < w.left) {
        x = w.left + r;
        const swept = (w.left - lastWall) / Math.max(dt, 0.001);
        if (vx < 0) {
          knock(-vx, "left");
          vx = -vx * BOUNCE;
        }
        if (swept > 0) {
          vx = Math.max(vx, Math.min(1600, swept * 1.2));
          if (resting && swept > 100) {
            vy = -420;
            resting = false;
            knock(swept, "left");
          }
          homing = false;
        }
      }
      lastWall = w.left;
    };

    const draw = (dt: number) => {
      since += dt;
      lift += ((held ? 1 : 0) - lift) * Math.min(1, dt * 14);
      const wobble = squash * Math.exp(-since * 11) * Math.cos(since * 30);
      const origin = skin.style.transformOrigin;
      const sideways = origin.startsWith("0%") || origin.startsWith("100%");
      const along = 1 - wobble;
      const across = 1 + wobble;
      ball.style.transform = `translate3d(${x - d / 2}px, ${y - d / 2}px, 0) scale(${1 + lift * 0.05})`;
      skin.style.transform = sideways ? `scale(${along}, ${across})` : `scale(${across}, ${along})`;
      shadow.style.transform = `translate(${6 + lift * 12}px, ${8 + lift * 16}px)`;
      shadow.style.opacity = String(1 - lift * 0.35);
    };

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(1 / 30, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (getComputedStyle(layer).visibility === "hidden") return;
      const w = world();

      if (!placed) {
        // It drops in from above onto its spot.
        const to = home(w);
        x = to.x;
        y = still ? to.y : -d;
        lastWall = w.left;
        resting = still;
        placed = true;
        ball.style.opacity = "1";
      }

      if (held) {
        x = Math.max(w.left + d / 2, x);
      } else {
        for (let i = 0; i < 3; i++) move(dt / 3, w);
        if (resting && Math.abs(vx) < 25 && !still) {
          restFor += dt;
          const to = home(w);
          const atHome = Math.abs(x - to.x) < d * 0.6 && Math.abs(y - to.y) < 4;
          if (atHome && restFor > HOP_EVERY) {
            vy = -Math.sqrt(2 * GRAVITY * HOP_HEIGHT);
            resting = false;
            restFor = 0;
          } else if (!atHome && restFor > RETURN_AFTER) {
            leapHome(w);
          }
        } else if (!resting) {
          restFor = 0;
        }
      }
      draw(dt);
    };

    // --- picking it up and throwing it ---------------------------------------
    const at = (e: PointerEvent) => {
      const box = layer.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top, t: e.timeStamp };
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || held) return;
      const p = at(e);
      held = { id: e.pointerId, dx: x - p.x, dy: y - p.y, trail: [p] };
      ball.setPointerCapture(e.pointerId);
      vx = 0;
      vy = 0;
      resting = false;
      homing = false;
      restFor = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      const p = at(e);
      const w = world();
      x = Math.max(w.left + d / 2, Math.min(w.right - d / 2, p.x + held.dx));
      y = Math.max(d / 2, Math.min(w.floor - d / 2, p.y + held.dy));
      held.trail.push(p);
      while (held.trail.length > 2 && p.t - held.trail[0].t > 90) held.trail.shift();
    };
    const onUp = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      // It keeps the speed the pointer had over its last moment.
      const from = held.trail[0];
      const p = at(e);
      const seconds = (p.t - from.t) / 1000;
      if (seconds > 0.008) {
        vx = (p.x - from.x) / seconds;
        vy = (p.y - from.y) / seconds;
        const speed = Math.hypot(vx, vy);
        if (speed > MAX_THROW) {
          vx *= MAX_THROW / speed;
          vy *= MAX_THROW / speed;
        }
      }
      held = null;
    };

    ball.addEventListener("pointerdown", onDown);
    ball.addEventListener("pointermove", onMove);
    ball.addEventListener("pointerup", onUp);
    ball.addEventListener("pointercancel", onUp);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ball.removeEventListener("pointerdown", onDown);
      ball.removeEventListener("pointermove", onMove);
      ball.removeEventListener("pointerup", onUp);
      ball.removeEventListener("pointercancel", onUp);
    };
  }, []);

  const outline = isDark ? "#fbf4e3" : INK;

  return (
    <div ref={layerRef} aria-hidden className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      <div
        ref={ballRef}
        data-cursor-melt
        data-no-swipe
        onMouseDown={(e) => e.preventDefault()}
        className="pointer-events-auto absolute top-0 left-0 touch-none rounded-full opacity-0 select-none"
      >
        <div ref={shadowRef} className="absolute inset-0 rounded-full" style={{ backgroundColor: isDark ? "rgba(0,0,0,0.4)" : "rgba(43,36,32,0.18)" }} />
        <div ref={skinRef} className="absolute inset-0">
          <svg viewBox="0 0 100 100" className="block h-full w-full" fill="none" strokeLinecap="round">
            <circle cx="50" cy="50" r="48.8" fill={isDark ? ACCENT_BLUE_DARK : ACCENT_BLUE} stroke={outline} strokeWidth="2.4" />
            {/* A cartoon shine where the light hits. */}
            <g stroke={isDark ? "#b4d9f0" : "#ffffff"} strokeWidth="6.5">
              <path d="M17 37C20 29 25 23 32 19" />
              <path d="M43 14.5h0.1" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
