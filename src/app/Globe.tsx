"use client";

import { useEffect, useRef } from "react";
import { ACCENT_BLUE, ACCENT_BLUE_DARK, INK } from "./theme";

// The logo's ball and string, in 3D but drawn flat like the rest of the site: a
// solid baby blue ball with a cartoon shine, bobbing in the air, with one
// continuous string wound around it and spinning like the earth. What makes it
// read as round is the string: it's wound tight against the surface, pinches the
// outline where it goes over the edge, disappears round the back and has a thin
// shadow along it. Only the near side is ever drawn: the string is tight enough
// that the far side is out of sight.
// Drawn on a canvas that overflows its box, to leave room for the string's ends
// and the shadow underneath. It fills the width of whatever it's put in.

const SPIN_SECONDS = 14; // one full turn
const BOB_SECONDS = 5; // one rise and fall
const BOB = 0.028; // how far it bobs, as a share of the diameter
const PITCH = 0.38; // the north pole tips toward you by this much (radians)
const LEAN = -0.36; // and the axis leans over like the earth's
const TURNS = 1.8; // times the string goes around
const STRING_HEIGHT = 0.99; // just under 1, so it presses into the surface
const STRING_WIDTH = 0.064; // of the radius
const DENT = 0.035; // how far the string pinches the ball's outline, of the radius
const TAIL = 0.24; // length of each loose end, in radii

// The canvas, in diameters: it reaches this far past the box on the left and
// top, and is this wide and tall.
const PAD = 0.2;
const WIDE = 1.4;
const TALL = 1.6;

const STYLE = {
  light: {
    ball: ACCENT_BLUE,
    string: INK,
    shine: "#ffffff",
    cast: "#98c4e3",
    ground: "rgba(43, 36, 32, 0.12)",
  },
  dark: {
    ball: ACCENT_BLUE_DARK,
    string: "#fbf4e3",
    shine: "#b4d9f0",
    cast: "#4a81a6",
    ground: "rgba(0, 0, 0, 0.3)",
  },
};

type Vec = [number, number, number];
type Point = { x: number; y: number; z: number; r: number; loose: boolean };

const rad = (deg: number) => (deg * Math.PI) / 180;

// The point `height` radii from the middle, above latitude and longitude
// (radians). x is right, y is up and z is toward you, before any turning.
function spot(lat: number, lon: number, height: number): Vec {
  return [height * Math.cos(lat) * Math.sin(lon), height * Math.sin(lat), height * Math.cos(lat) * Math.cos(lon)];
}

// Where a point ends up on screen once the ball has spun, leaned and pitched.
function view([x, y, z]: Vec, spin: number, loose: boolean): Point {
  const sx = x * Math.cos(spin) + z * Math.sin(spin);
  const sz = z * Math.cos(spin) - x * Math.sin(spin);
  const y1 = y * Math.cos(PITCH) - sz * Math.sin(PITCH);
  const z1 = y * Math.sin(PITCH) + sz * Math.cos(PITCH);
  return {
    x: sx * Math.cos(LEAN) - y1 * Math.sin(LEAN),
    y: sx * Math.sin(LEAN) + y1 * Math.cos(LEAN),
    z: z1,
    r: Math.hypot(x, y, z),
    loose,
  };
}

// The wound part of the string, `t` from 0 (near the top) to 1 (near the bottom).
function wound(t: number): Vec {
  const top = rad(46);
  const wobble = rad(8) * Math.sin(t * Math.PI * 6) * Math.sin(t * Math.PI);
  return spot(top * (1 - 2 * t) + wobble, t * Math.PI * 2 * TURNS, STRING_HEIGHT);
}

// A loose end: it carries straight on over the surface from where the winding
// stops (a great circle), so it stays against the ball, has no corner and
// doesn't curl back toward the pole. `s` runs from 0 where it leaves to 1 at the tip.
function end(from: 0 | 1, s: number): Vec {
  const here = wound(from);
  const before = wound(from === 0 ? 0.001 : 0.999);
  const step = [here[0] - before[0], here[1] - before[1], here[2] - before[2]];
  const along = (TAIL * s) / Math.hypot(...step);
  const [x, y, z] = [here[0] + step[0] * along, here[1] + step[1] * along, here[2] + step[2] * along];
  const down = STRING_HEIGHT / Math.hypot(x, y, z);
  return [x * down, y * down, z * down];
}

// The string from one loose end to the other, turned by `spin`.
function string(spin: number): Point[] {
  const points: Point[] = [];
  for (let i = 40; i > 0; i--) points.push(view(end(0, i / 40), spin, true));
  for (let i = 0; i <= 360; i++) points.push(view(wound(i / 360), spin, false));
  for (let i = 1; i <= 40; i++) points.push(view(end(1, i / 40), spin, true));
  return points;
}

export default function Globe({ isDark }: { isDark: boolean }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const darkRef = useRef(isDark);

  useEffect(() => {
    darkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!box || !canvas || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let size = 0; // the globe's diameter in px
    let raf = 0;

    const resize = () => {
      size = box.clientWidth;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = size * WIDE * dpr;
      canvas.height = size * TALL * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (time: number) => {
      const style = darkRef.current ? STYLE.dark : STYLE.light;
      const radius = size / 2;
      const bob = Math.sin((time / BOB_SECONDS) * Math.PI * 2);
      const cx = size * (PAD + 0.5);
      const cy = size * (PAD + 0.5) - bob * size * BOB;
      const spin = (time / SPIN_SECONDS) * Math.PI * 2;
      ctx.clearRect(0, 0, size * WIDE, size * TALL);

      // The shadow on the ground, smaller the higher the ball is.
      ctx.fillStyle = style.ground;
      ctx.beginPath();
      ctx.ellipse(cx, size * (PAD + 1.14), radius * (0.56 - 0.06 * bob), radius * (0.07 - 0.008 * bob), 0, 0, Math.PI * 2);
      ctx.fill();

      const points = string(spin);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      // Adds the stretches of the string on the near side of the ball to the
      // path, each as a single unbroken line that stops at the edge.
      const trace = (at: (p: Point) => [number, number]) => {
        ctx.beginPath();
        let drawing = false;
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1];
          const b = points[i];
          if (a.z + b.z < 0) {
            drawing = false;
            continue;
          }
          if (!drawing) ctx.moveTo(...at(a));
          ctx.lineTo(...at(b));
          drawing = true;
        }
      };

      // Where the wound string goes over the edge of the ball, as screen angles.
      const edges: number[] = [];
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        if (!b.loose && a.z >= 0 !== b.z >= 0) edges.push(Math.atan2(-b.y, b.x));
      }
      // The ball: a circle, pinched in at each of those.
      ctx.fillStyle = style.ball;
      ctx.beginPath();
      for (let i = 0; i <= 360; i++) {
        const angle = (i / 360) * Math.PI * 2;
        let pinch = 0;
        for (const edge of edges) {
          const off = Math.atan2(Math.sin(angle - edge), Math.cos(angle - edge));
          pinch = Math.max(pinch, Math.exp(-((off / 0.085) ** 2)));
        }
        const r = radius * (1 - DENT * pinch);
        ctx.lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
      }
      ctx.fill();

      // The string's shadow: a sliver along its lower side, where it presses in.
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = style.cast;
      ctx.lineWidth = radius * STRING_WIDTH;
      trace((p) => [cx + (p.x + 0.014) * radius, cy - (p.y - 0.032) * radius]);
      ctx.stroke();
      ctx.restore();

      // A cartoon shine where the light hits: a curved dash and a dot.
      ctx.strokeStyle = style.shine;
      ctx.lineWidth = radius * 0.07;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.76, Math.PI * 1.13, Math.PI * 1.34);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.76, Math.PI * 1.4, Math.PI * 1.401);
      ctx.stroke();

      ctx.strokeStyle = style.string;
      ctx.lineWidth = radius * STRING_WIDTH;
      trace((p) => [cx + p.x * radius, cy - p.y * radius]);
      ctx.stroke();
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      // No need to draw while its scene is scrolled away.
      if (getComputedStyle(canvas).visibility === "hidden") return;
      draw(still.matches ? 3 : now / 1000);
    };

    const watcher = new ResizeObserver(() => {
      resize();
      draw(still.matches ? 3 : performance.now() / 1000);
    });
    watcher.observe(box);
    resize();
    raf = requestAnimationFrame(loop);
    return () => {
      watcher.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={boxRef} aria-hidden className="pointer-events-none relative aspect-square w-full">
      <canvas
        ref={canvasRef}
        className="absolute"
        style={{
          left: `${-PAD * 100}%`,
          top: `${-PAD * 100}%`,
          width: `${WIDE * 100}%`,
          height: `${TALL * 100}%`,
          maxWidth: "none",
        }}
      />
    </div>
  );
}
