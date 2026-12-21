"use client";

import { useEffect, useRef } from "react";
import { ACCENT_BLUE, ACCENT_BLUE_DARK, INK } from "./theme";

// The logo's ball and string, in 3D: a baby blue globe that spins on a tilted
// axis and bobs in the air, with a string wound around it. The string stands a
// little off the surface, passes behind the globe on the far side and casts a
// shadow on the near side, and its two loose ends flutter. Drawn on a canvas
// that overflows its box, to leave room for the string's ends and the shadow
// underneath. It fills the width of whatever it's put in.

const SPIN_SECONDS = 14; // one full turn
const BOB_SECONDS = 5; // one rise and fall
const BOB = 0.028; // how far it bobs, as a share of the diameter
const PITCH = 0.38; // the north pole tips toward you by this much (radians)
const LEAN = -0.36; // and the axis leans over like the earth's
const TURNS = 2.4; // times the string goes around
const STRING_HEIGHT = 1.05; // how far off the surface it sits (1 is touching)

// The canvas, in diameters: it reaches this far past the box on the left and
// top, and is this wide and tall.
const PAD = 0.2;
const WIDE = 1.4;
const TALL = 1.6;

const STYLE = {
  light: {
    ball: ["#e9f5fd", ACCENT_BLUE, "#88b9dd"],
    grid: "rgba(43, 92, 135, 0.2)",
    front: INK,
    back: "#667381",
    sheen: "#85776d",
    cast: "rgba(32, 72, 110, 0.22)",
    ground: "43, 36, 32",
  },
  dark: {
    ball: ["#a3cde8", ACCENT_BLUE_DARK, "#30607f"],
    grid: "rgba(235, 246, 255, 0.2)",
    front: "#fbf4e3",
    back: "#93a8b8",
    sheen: "#ffffff",
    cast: "rgba(8, 28, 46, 0.35)",
    ground: "0, 0, 0",
  },
};

type Point = { x: number; y: number; z: number; r: number };

const rad = (deg: number) => (deg * Math.PI) / 180;

// A spot at `height` radii above latitude and longitude (radians), after the
// lean and pitch. x is right, y is up and z is toward you, in radii.
function place(lat: number, lon: number, height: number): Point {
  const x = Math.cos(lat) * Math.sin(lon);
  const y = Math.sin(lat);
  const z = Math.cos(lat) * Math.cos(lon);
  const y1 = y * Math.cos(PITCH) - z * Math.sin(PITCH);
  const z1 = y * Math.sin(PITCH) + z * Math.cos(PITCH);
  return {
    x: (x * Math.cos(LEAN) - y1 * Math.sin(LEAN)) * height,
    y: (x * Math.sin(LEAN) + y1 * Math.cos(LEAN)) * height,
    z: z1,
    r: height,
  };
}

// The string from one loose end to the other, at this moment.
function string(spin: number, time: number): Point[] {
  const points: Point[] = [];
  const top = rad(50);
  // A loose end, `s` going from where it leaves the winding (0) to its tip (1).
  const tail = (s: number, sign: 1 | -1, lon: number) => {
    const flutter = Math.sin(time * 2.2 - s * 5) * s;
    const lat = sign * (top + s * rad(22) + flutter * rad(5));
    return place(lat, lon + spin, STRING_HEIGHT + 0.17 * s ** 1.5 + 0.025 * flutter);
  };
  for (let i = 30; i > 0; i--) points.push(tail(i / 30, 1, -(i / 30) * 0.9));
  for (let i = 0; i <= 240; i++) {
    const t = i / 240;
    const lat = top * (1 - 2 * t) + rad(10) * Math.sin(t * Math.PI * 6);
    points.push(place(lat, t * Math.PI * 2 * TURNS + spin, STRING_HEIGHT + 0.012 * Math.sin(t * Math.PI * 10)));
  }
  for (let i = 1; i <= 30; i++) points.push(tail(i / 30, -1, Math.PI * 2 * TURNS + (i / 30) * 0.9));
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
      const sx = (p: Point) => cx + p.x * radius;
      const sy = (p: Point) => cy - p.y * radius;
      ctx.clearRect(0, 0, size * WIDE, size * TALL);

      // The shadow on the ground, smaller and fainter the higher the globe is.
      const groundY = size * (PAD + 1.14);
      const spread = radius * (0.62 - 0.06 * bob);
      ctx.save();
      ctx.translate(cx, groundY);
      ctx.scale(1, 0.13);
      const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, spread);
      shade.addColorStop(0, `rgba(${style.ground}, ${0.2 - 0.05 * bob})`);
      shade.addColorStop(1, `rgba(${style.ground}, 0)`);
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(0, 0, spread, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const points = string(spin, time);
      const thick = radius * 0.036;
      // One half of the string, piece by piece: thicker the nearer it is.
      const cord = (near: boolean) => {
        ctx.lineCap = "round";
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1];
          const b = points[i];
          const depth = (a.z + b.z) / 2;
          if (depth >= 0 !== near) continue;
          const width = thick * (0.85 + 0.25 * depth);
          ctx.strokeStyle = near ? style.front : style.back;
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(sx(a), sy(a));
          ctx.lineTo(sx(b), sy(b));
          ctx.stroke();
          if (!near) continue;
          // A thin highlight along the top makes it a round cord.
          ctx.strokeStyle = style.sheen;
          ctx.lineWidth = width * 0.28;
          ctx.beginPath();
          ctx.moveTo(sx(a) - width * 0.16, sy(a) - width * 0.2);
          ctx.lineTo(sx(b) - width * 0.16, sy(b) - width * 0.2);
          ctx.stroke();
        }
      };

      // The far side first: the globe then covers whatever is behind it.
      cord(false);

      const light = ctx.createRadialGradient(cx - radius * 0.38, cy - radius * 0.42, radius * 0.05, cx, cy, radius * 1.05);
      light.addColorStop(0, style.ball[0]);
      light.addColorStop(0.5, style.ball[1]);
      light.addColorStop(1, style.ball[2]);
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.clip(); // everything on the surface stays inside the ball

      // Lines of latitude and longitude, the near side only.
      ctx.strokeStyle = style.grid;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      const trace = (count: number, at: (i: number) => Point) => {
        let drawing = false;
        for (let i = 0; i <= count; i++) {
          const p = at(i);
          if (p.z < 0) drawing = false;
          else if (drawing) ctx.lineTo(sx(p), sy(p));
          else {
            ctx.moveTo(sx(p), sy(p));
            drawing = true;
          }
        }
      };
      for (let lon = 0; lon < 360; lon += 30) trace(36, (i) => place(rad(i * 5 - 90), rad(lon) + spin, 1));
      for (let lat = -60; lat <= 60; lat += 30) trace(72, (i) => place(rad(lat), rad(i * 5) + spin, 1));
      ctx.stroke();

      // The string's shadow: the near half again, flat on the surface and
      // pushed away from the light.
      ctx.strokeStyle = style.cast;
      ctx.lineWidth = thick * 1.15;
      ctx.lineJoin = "round";
      ctx.beginPath();
      trace(points.length - 1, (i) => {
        const p = points[i];
        return { x: p.x / p.r + 0.035, y: p.y / p.r - 0.065, z: p.z, r: 1 };
      });
      ctx.stroke();
      ctx.restore();

      cord(true);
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
