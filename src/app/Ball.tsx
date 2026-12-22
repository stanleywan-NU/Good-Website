"use client";

import { useEffect, useId, useRef } from "react";
import { spineLive } from "./spineLayout";
import { ACCENT_BLUE, ACCENT_BLUE_DARK, INK } from "./theme";

// A balled-up page of blue notebook paper you can grab and throw. It has one
// rule about layers: it's always in front of everything on the page. The only
// things it bounces off are the edges of the screen and the menu's line, which
// it never crosses. Left alone it hops back to its spot in the bottom right
// corner and keeps hopping there, below the words.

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

// The drawing, in a 100 by 100 box. The edge is a little ragged, but stays
// close to a circle, since that's the shape the ball bounces as.
const EDGE_PATH =
  "M30 7L50 3L66 8L82 14L87 28L97 42L93 57L96 69L83 81L70 93L54 92L40 97L27 89L13 82L11 68L3 55L7 39L10 24L22 17Z";
// Uneven patches of light and shade where the sheet has folded.
const LIT = ["M30 7L50 3L57 38L34 40Z", "M10 24L22 17L30 7L34 40Z", "M7 39L34 40L20 60L3 55Z", "M34 40L57 38L46 66Z"];
const SHADED = ["M68 57L96 69L83 81L70 93L62 70Z", "M46 66L62 70L54 92L40 97Z", "M3 55L20 60L11 68Z", "M97 42L93 57L68 57Z"];
const FOLDED = ["M50 3L66 8L57 38Z", "M57 38L87 28L97 42L68 57Z", "M20 60L46 66L27 89L13 82Z", "M46 66L68 57L62 70Z"];
// A corner folded over, showing near its edge.
const FLAP = "M66 8L82 14L87 28L71 26Z";
// Creases wander and stop short, so it reads as paper and not as a cut stone.
const CREASES =
  "M10 24Q22 34 34 40Q38 31 46 25M34 40Q46 35 57 38Q61 25 56 13M57 38Q61 48 68 57Q80 53 97 42M68 57Q65 69 74 80M34 40Q31 52 20 60Q14 57 8 58M20 60Q32 68 46 66Q52 61 59 62M46 66Q44 77 33 86";
// The notebook's ruled lines, bent and tilted differently on every fold.
const RULED =
  "M18 24Q28 20 40 15M21 31Q29 28 43 22M31 36Q38 33 46 30M62 18Q64 25 63 33M65 39Q76 36 88 37M64 46Q73 44 86 44M13 45Q21 46 29 48M12 51Q18 51 25 54M38 47Q45 48 53 46M41 55Q48 57 55 55M19 68Q27 72 36 72M70 64Q77 70 87 71M69 74Q74 78 81 78M27 81Q33 81 39 76M50 74Q54 81 51 89";

export default function Ball({ isDark }: { isDark: boolean }) {
  const layerRef = useRef<HTMLDivElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const skinRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const spinRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const ball = ballRef.current;
    const skin = skinRef.current;
    const shadow = shadowRef.current;
    const spin = spinRef.current;
    if (!layer || !ball || !skin || !shadow || !spin) return;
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
    let angle = 0; // how far it has tumbled, in radians
    // The squash after a knock: how much, how long ago, and against which side.
    let squash = 0;
    let since = 0;
    let lift = 0; // 0 lying on the page, 1 picked up
    let held: { id: number; dx: number; dy: number; trail: { x: number; y: number; t: number }[] } | null = null;

    // The walls and the floor, in the layer's own coordinates.
    const world = () => {
      const box = layer.getBoundingClientRect();
      // The ball is a tenth of the screen's width, within limits.
      const fit = Math.round(Math.max(88, Math.min(144, window.innerWidth * 0.1)));
      if (fit !== d) {
        d = fit;
        ball.style.width = `${d}px`;
        ball.style.height = `${d}px`;
      }
      return { left: spineLive.x ?? 0, right: box.width, floor: box.height };
    };
    type World = ReturnType<typeof world>;

    // Its spot: the bottom right corner.
    const home = (w: World) => ({ x: w.right - d, y: w.floor - d / 2 });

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

      if (resting && y < w.floor - r - 1) resting = false; // the floor moved

      if (resting) {
        vx *= Math.exp(-ROLL * dt);
        x += vx * dt;
      } else {
        vy += GRAVITY * dt;
        if (!homing) {
          vx *= Math.exp(-AIR * dt);
          vy *= Math.exp(-AIR * dt);
        }
        x += vx * dt;
        y += vy * dt;

        if (y + r >= w.floor) {
          y = w.floor - r;
          knock(vy, "bottom");
          // Arriving from a leap, it stays put rather than skidding past.
          if (homing) {
            homing = false;
            vx *= 0.05;
            vy *= 0.6;
          }
          vy = -vy * BOUNCE;
          vx *= 0.9;
          if (Math.abs(vy) < SETTLE) {
            vy = 0;
            resting = true;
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
      // It tumbles as it travels, a little lazier in the air than on the floor.
      angle += ((vx * dt) / r) * (resting ? 1 : 0.6);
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
      spin.style.transform = `rotate(${angle}rad)`;
      shadow.style.transform = `translate(${6 + lift * 12}px, ${8 + lift * 16}px) rotate(${angle}rad)`;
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
  const clip = useId(); // keeps the folds inside the edge
  const paper = isDark
    ? { base: ACCENT_BLUE_DARK, lit: "#7fb4d8", shaded: "#46799f", folded: "#528bb3", ruled: "#d5ecfb" }
    : { base: ACCENT_BLUE, lit: "#dcefff", shaded: "#93c2e8", folded: "#a8d1f0", ruled: "#5b95cc" };

  return (
    <div ref={layerRef} aria-hidden className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      <div
        ref={ballRef}
        data-cursor="grab"
        data-no-swipe
        onMouseDown={(e) => e.preventDefault()}
        className="pointer-events-auto absolute top-0 left-0 touch-none rounded-full opacity-0 select-none"
      >
        <div ref={shadowRef} className="absolute inset-0">
          <svg viewBox="0 0 100 100" className="block h-full w-full">
            <path d={EDGE_PATH} fill={isDark ? "rgba(0,0,0,0.4)" : "rgba(43,36,32,0.18)"} />
          </svg>
        </div>
        <div ref={skinRef} className="absolute inset-0">
          <div ref={spinRef} className="h-full w-full">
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
                <path d={RULED} stroke={paper.ruled} strokeWidth="1.1" opacity="0.8" />
                <path d={CREASES} stroke={outline} strokeWidth="1.2" opacity="0.6" />
                <path d={FLAP} fill={paper.lit} stroke={outline} strokeWidth="1.4" />
              </g>
              <path d={EDGE_PATH} stroke={outline} strokeWidth="2.2" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
