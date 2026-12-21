"use client";

import { useEffect, useRef } from "react";

// One continuous scroll made of scenes. The scenes sit stacked in a fixed
// stage; the page itself is just a tall spacer to scroll through. Each scene
// fades in, holds, and fades out as you scroll past it, drifting upward so
// the whole page feels like one downward journey. You have to scroll about
// `dwell` screens' worth to get from one scene to the next, not a flick.

export type StageScene = {
  id: string;
  // A full-bleed background for the scene (fades with it).
  bg?: string;
  node: React.ReactNode;
};

const HOLD = 0.2; // a scene is fully visible within this fraction of its slot, either side of its center
const FADE = 0.3; // and fades out over this much more
const DRIFT = 48; // px a scene travels while fading

function smooth(x: number) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

export default function ScrollStage({ scenes, dwell = 1.3 }: { scenes: StageScene[]; dwell?: number }) {
  const wrapRefs = useRef<(HTMLDivElement | null)[]>([]);
  const bodyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lastScene = useRef<string | null>(null);
  const n = scenes.length;
  const ids = scenes.map((s) => s.id).join("|");

  // Depends on `ids`, not `scenes`, so the scroll handler doesn't restart (and
  // re-jump to the #hash) every time the scenes' contents re-render.
  useEffect(() => {
    const idList = ids.split("|");
    let raf = 0;
    const update = () => {
      raf = 0;
      const slot = dwell * window.innerHeight;
      const s = window.scrollY;
      let nearest = 0;
      let nearestDist = Infinity;
      for (let i = 0; i < n; i++) {
        const wrap = wrapRefs.current[i];
        const body = bodyRefs.current[i];
        if (!wrap || !body) continue;
        const d = s - i * slot; // negative: still below, positive: already passed
        const a = Math.abs(d);
        let op = 1 - smooth((a - HOLD * slot) / (FADE * slot));
        if (i === 0 && d < 0) op = 1; // the first scene is already there
        if (i === n - 1 && d > 0) op = 1; // the last one stays
        const dir = d < 0 ? 1 : -1;
        wrap.style.opacity = String(op);
        wrap.style.visibility = op < 0.01 ? "hidden" : "visible";
        wrap.style.pointerEvents = op > 0.6 ? "auto" : "none";
        wrap.inert = op < 0.6;
        body.style.transform = `translate3d(0, ${dir * (1 - op) * DRIFT}px, 0) scale(${0.97 + 0.03 * op})`;
        if (a < nearestDist) {
          nearestDist = a;
          nearest = i;
        }
      }
      const id = idList[nearest] ?? null;
      if (id !== lastScene.current) {
        lastScene.current = id;
        window.dispatchEvent(new CustomEvent("stage-scene", { detail: id }));
      }
    };
    const request = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    const jump = (id: string, smoothly: boolean) => {
      const i = Math.max(0, idList.indexOf(id));
      window.scrollTo({ top: i * dwell * window.innerHeight, behavior: smoothly ? "smooth" : "auto" });
    };
    const onJump = (e: Event) => jump((e as CustomEvent<string>).detail, true);

    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    window.addEventListener("stage-jump", onJump);
    // Arriving on /#limitus lands on that scene.
    if (window.location.hash) jump(window.location.hash.slice(1), false);
    update();
    return () => {
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      window.removeEventListener("stage-jump", onJump);
      if (raf) cancelAnimationFrame(raf);
      lastScene.current = null;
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
