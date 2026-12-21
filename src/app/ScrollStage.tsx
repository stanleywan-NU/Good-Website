"use client";

import { useEffect, useRef } from "react";

// One continuous scroll made of scenes. The scenes sit stacked in a fixed
// stage; the page itself is just a tall spacer to scroll through. How far
// you've scrolled only decides which scene is the current one. Changing
// scene is a timed animation of its own: the old scene fades away, then the
// next one fades in, and it plays through to the end however fast or slow you
// scroll, and even if you stop halfway. You're either looking at a scene or
// watching it hand over to the next, never stuck in between.

export type StageScene = {
  id: string;
  // A full-bleed background for the scene (fades with it).
  bg?: string;
  node: React.ReactNode;
};

const OUT_SECONDS = 0.32; // the old scene fading away
const IN_SECONDS = 0.5; // the next one fading in
const IN_STARTS_BELOW = 0.12; // the next one starts once the old one is this faint
const SWITCH_AT = 0.6; // slots scrolled past the current scene before the next takes over
const DRIFT = 44; // px a scene travels while it fades

function smooth(x: number) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

export default function ScrollStage({ scenes, dwell = 1.3 }: { scenes: StageScene[]; dwell?: number }) {
  const wrapRefs = useRef<(HTMLDivElement | null)[]>([]);
  const bodyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const n = scenes.length;
  const ids = scenes.map((s) => s.id).join("|");

  // Depends on `ids`, not `scenes`, so this doesn't restart every time the
  // scenes' contents re-render.
  useEffect(() => {
    const idList = ids.split("|");
    const slot = () => dwell * window.innerHeight;
    const clampIndex = (i: number) => Math.max(0, Math.min(n - 1, i));

    let current = clampIndex(Math.round(window.scrollY / slot()));
    const ops: number[] = Array.from({ length: n }, (_, i) => (i === current ? 1 : 0));
    let raf = 0;
    let last = 0;

    const announce = () => window.dispatchEvent(new CustomEvent("stage-scene", { detail: idList[current] }));

    const apply = () => {
      for (let i = 0; i < n; i++) {
        const wrap = wrapRefs.current[i];
        const body = bodyRefs.current[i];
        if (!wrap || !body) continue;
        const op = smooth(ops[i]);
        // Scenes already passed drift up as they leave; the ones ahead wait below.
        const dir = i < current ? -1 : 1;
        wrap.style.opacity = String(op);
        wrap.style.visibility = op < 0.01 ? "hidden" : "visible";
        wrap.style.pointerEvents = i === current && ops[i] > 0.6 ? "auto" : "none";
        wrap.inert = !(i === current && ops[i] > 0.6);
        body.style.transform = `translate3d(0, ${dir * (1 - op) * DRIFT}px, 0) scale(${0.97 + 0.03 * op})`;
      }
    };

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let othersMax = 0;
      for (let i = 0; i < n; i++) {
        if (i === current) continue;
        ops[i] = Math.max(0, ops[i] - dt / OUT_SECONDS);
        othersMax = Math.max(othersMax, ops[i]);
      }
      if (othersMax < IN_STARTS_BELOW) ops[current] = Math.min(1, ops[current] + dt / IN_SECONDS);
      apply();
      const settled = ops[current] >= 1 && othersMax <= 0;
      raf = settled ? 0 : requestAnimationFrame(step);
    };
    const kick = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(step);
    };

    // Scrolling decides the current scene; the animation does the rest.
    const onScroll = () => {
      const f = window.scrollY / slot();
      if (Math.abs(f - current) > SWITCH_AT) {
        const next = clampIndex(Math.round(f));
        if (next !== current) {
          current = next;
          announce();
          kick();
        }
      }
    };

    // From the sidebar: go straight to that scene, without scrolling through
    // the ones in between.
    const onJump = (e: Event) => {
      const i = Math.max(0, idList.indexOf((e as CustomEvent<string>).detail));
      window.scrollTo({ top: i * slot(), behavior: "auto" });
      if (i !== current) {
        current = i;
        announce();
        kick();
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("stage-jump", onJump);
    // Arriving on /#limitus lands on that scene.
    if (window.location.hash) {
      const i = idList.indexOf(window.location.hash.slice(1));
      if (i > 0) {
        window.scrollTo({ top: i * slot(), behavior: "auto" });
        current = i;
        ops.fill(0);
        ops[i] = 1;
      }
    }
    apply();
    announce();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("stage-jump", onJump);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [dwell, n, ids]);

  return (
    <main>
      <div aria-hidden style={{ height: `${((n - 1) * dwell + 1) * 100}vh` }} />
      {scenes.map((scene, i) => (
        <div
          key={scene.id}
          ref={(el) => {
            wrapRefs.current[i] = el;
          }}
          className="fixed inset-0 z-10"
          style={{ opacity: i === 0 ? 1 : 0, visibility: i === 0 ? "visible" : "hidden" }}
        >
          {scene.bg && <div aria-hidden className="absolute inset-0" style={{ backgroundColor: scene.bg }} />}
          <div
            ref={(el) => {
              bodyRefs.current[i] = el;
            }}
            className="relative flex h-full w-full items-center justify-center pr-6 pl-14 md:pr-14 md:pl-[270px]"
            style={{ willChange: "transform" }}
          >
            {scene.node}
          </div>
        </div>
      ))}
    </main>
  );
}
