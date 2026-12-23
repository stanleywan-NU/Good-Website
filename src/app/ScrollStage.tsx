"use client";

import { useEffect, useRef } from "react";

// A page made of scenes, one on screen at a time. One scroll gesture moves
// exactly one scene, however hard or long you scroll: a trackpad swipe, a
// mouse-wheel click, a swipe on a phone, or an arrow/page key each step one
// scene, and the rest of that gesture is ignored. Changing scene is a timed
// animation: the old one fades away, then the next fades in, and it always
// plays through to the end. The page itself never scrolls.

export type StageScene = {
  id: string;
  // The color of the page behind this scene (the grid shows through it).
  bg?: string;
  node: React.ReactNode;
};

const OUT_SECONDS = 0.32; // the old scene fading away
const IN_SECONDS = 0.5; // the next one fading in
const IN_STARTS_BELOW = 0.12; // the next one starts once the old one is this faint
const LOCK_MS = 850; // after a change, further scrolling is ignored this long
const DRIFT = 44; // px a scene travels while it fades
const WHEEL_MIN = 4; // smaller wheel movements are ignored
const SWIPE_MIN = 40; // px a finger must travel to count as a swipe
const NEW_GESTURE_GAP = 90; // ms of quiet that separates two wheel gestures

function smooth(x: number) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

export default function ScrollStage({ scenes }: { scenes: StageScene[] }) {
  const wrapRefs = useRef<(HTMLDivElement | null)[]>([]);
  const bodyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const n = scenes.length;
  const ids = scenes.map((s) => s.id).join("|");
  const bgs = scenes.map((s) => s.bg ?? "").join("|");
  // Kept so a color change (light/dark) can be sent to the page behind
  // without restarting everything else.
  const currentRef = useRef(0);

  // Depends on `ids`, not `scenes`, so this doesn't restart every time the
  // scenes' contents re-render.
  useEffect(() => {
    const idList = ids.split("|");
    const clampIndex = (i: number) => Math.max(0, Math.min(n - 1, i));

    let current = 0;
    const ops: number[] = Array.from({ length: n }, (_, i) => (i === 0 ? 1 : 0));
    let raf = 0;
    let last = 0;
    let lockedUntil = 0;

    const announce = () => {
      currentRef.current = current;
      window.dispatchEvent(new CustomEvent("stage-scene", { detail: { id: idList[current], index: current, count: n } }));
    };

    const apply = () => {
      for (let i = 0; i < n; i++) {
        const wrap = wrapRefs.current[i];
        const body = bodyRefs.current[i];
        if (!wrap || !body) continue;
        const op = smooth(ops[i]);
        // Scenes already passed drift up as they leave; the ones ahead wait below.
        const dir = i < current ? -1 : 1;
        const live = i === current && ops[i] > 0.6;
        wrap.style.opacity = String(op);
        wrap.style.visibility = op < 0.01 ? "hidden" : "visible";
        wrap.style.pointerEvents = live ? "auto" : "none";
        wrap.inert = !live;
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
      raf = ops[current] >= 1 && othersMax <= 0 ? 0 : requestAnimationFrame(step);
    };
    const kick = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(step);
    };

    // Moves to scene `i` with the fade, and ignores more scrolling for a moment.
    const goTo = (i: number) => {
      const next = clampIndex(i);
      if (next === current) return;
      current = next;
      // Kept in the address, so the browser's back button returns to it.
      window.history.replaceState(null, "", next === 0 ? window.location.pathname : `#${idList[next]}`);
      lockedUntil = performance.now() + LOCK_MS;
      announce();
      kick();
    };
    const stepBy = (dir: 1 | -1) => goTo(current + dir);

    // --- the mouse wheel and trackpad ---------------------------------------
    // A trackpad swipe sends a long stream of events, with a tail that fades
    // out slowly. The first event that counts moves one scene; the rest of the
    // stream is ignored. A new swipe is told apart by a gap of quiet, or by
    // the movement suddenly getting bigger instead of fading.
    let lastAbs = 0;
    let lastTime = 0;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return; // pinch-zoom
      e.preventDefault();
      const now = performance.now();
      const abs = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? Math.abs(e.deltaY) : 0;
      const gap = now - lastTime;
      const growing = abs > lastAbs * 1.3 + 3;
      lastAbs = abs;
      lastTime = now;
      if (abs < WHEEL_MIN) return;
      if (now < lockedUntil) return;
      if (gap < NEW_GESTURE_GAP && !growing) return;
      stepBy(e.deltaY > 0 ? 1 : -1);
    };

    // --- a finger on a phone -------------------------------------------------
    let touchY: number | null = null;
    const onTouchStart = (e: TouchEvent) => {
      // A finger on something you drag isn't a swipe to the next scene.
      const dragging = e.target instanceof Element && e.target.closest("[data-no-swipe]");
      touchY = e.touches.length === 1 && !dragging ? e.touches[0].clientY : null;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (touchY === null) return;
      const dy = touchY - e.changedTouches[0].clientY;
      touchY = null;
      if (Math.abs(dy) < SWIPE_MIN || performance.now() < lockedUntil) return;
      stepBy(dy > 0 ? 1 : -1);
    };

    // --- the keyboard --------------------------------------------------------
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = document.activeElement;
      const onControl = el instanceof HTMLElement && el.closest("a, button, input, textarea, select, [contenteditable]");
      let dir: 1 | -1 | 0 = 0;
      if (e.key === "ArrowDown" || e.key === "PageDown") dir = 1;
      else if (e.key === "ArrowUp" || e.key === "PageUp") dir = -1;
      else if (e.key === " " && !onControl) dir = e.shiftKey ? -1 : 1;
      if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        goTo(e.key === "Home" ? 0 : n - 1);
        return;
      }
      if (!dir) return;
      e.preventDefault();
      if (performance.now() < lockedUntil) return;
      stepBy(dir);
    };

    // From the sidebar: go straight to that scene, without passing the ones
    // in between.
    const onJump = (e: Event) => goTo(Math.max(0, idList.indexOf((e as CustomEvent<string>).detail)));

    // The page itself never scrolls.
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    window.scrollTo(0, 0);

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("stage-jump", onJump);

    // Arriving on /#work lands on that scene.
    if (window.location.hash) {
      const i = idList.indexOf(window.location.hash.slice(1));
      if (i > 0) {
        current = i;
        ops.fill(0);
        ops[i] = 1;
      }
    }
    apply();
    announce();
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("stage-jump", onJump);
      root.style.overflow = previousOverflow;
      if (raf) cancelAnimationFrame(raf);
      window.dispatchEvent(new CustomEvent("stage-scene", { detail: null }));
    };
  }, [n, ids]);

  // Tell the page behind which color the current scene wants. Also runs when
  // the colors change (light/dark) and whenever the scene changes.
  useEffect(() => {
    const colors = bgs.split("|");
    const send = () => {
      window.dispatchEvent(new CustomEvent("backdrop", { detail: colors[currentRef.current] || null }));
    };
    send();
    const on = () => send();
    window.addEventListener("stage-scene", on);
    return () => {
      window.removeEventListener("stage-scene", on);
      window.dispatchEvent(new CustomEvent("backdrop", { detail: null }));
    };
  }, [bgs]);

  return (
    <main className="touch-none">
      {scenes.map((scene, i) => (
        <div
          key={scene.id}
          ref={(el) => {
            wrapRefs.current[i] = el;
          }}
          className="fixed inset-0 z-10"
          style={{ opacity: i === 0 ? 1 : 0, visibility: i === 0 ? "visible" : "hidden" }}
        >
          <div
            ref={(el) => {
              bodyRefs.current[i] = el;
            }}
            className="relative flex h-full w-full items-center justify-center pr-6 pl-14 md:pr-14 md:pl-[350px]"
            style={{ willChange: "transform" }}
          >
            {scene.node}
          </div>
        </div>
      ))}
    </main>
  );
}
