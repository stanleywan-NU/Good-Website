"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// A print taped onto the page. Click it and it rips free of the tape and comes
// up in front of you; click again (or press Escape) and it goes back.

const TILT = 1.8; // how crooked it's taped, in degrees

// The strip of tape, and the two pieces it tears into: the one left stuck to
// the page and the one that leaves with the print. They share a ragged edge.
const WHOLE = "polygon(3% 0, 97% 6%, 100% 30%, 96% 52%, 100% 78%, 97% 100%, 3% 94%, 0 70%, 4% 48%, 0 22%)";
const RIP = "9% 58%, 19% 42%, 31% 58%, 43% 43%, 55% 61%, 66% 44%, 78% 60%, 88% 43%";
const STUCK = `polygon(3% 0, 97% 6%, 100% 30%, 96% 52%, ${RIP.split(", ").reverse().join(", ")}, 4% 48%, 0 22%)`;
const TORN = `polygon(4% 48%, ${RIP}, 96% 52%, 100% 78%, 97% 100%, 3% 94%, 0 70%)`;

const TAPE_AT = "translateX(-50%) rotate(-5deg)";

// Where the print is coming from, and where it ends up in the middle of the
// window. `k` is how many times bigger it gets.
type Spot = { dx: number; dy: number; width: number; height: number; k: number };

const pose = (x: number, y: number, scale: number, turn: number) =>
  `translate(${x}px, ${y}px) scale(${scale}) rotate(${turn}deg)`;

const stillPlease = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Look = { src: StaticImageData; alt: string; color: string; isDark: boolean };

// The paper print itself, drawn `k` times its size on the page.
function Print({ src, alt, isDark, k }: Omit<Look, "color"> & { k: number }) {
  return (
    <span
      className="block border-current"
      style={{
        background: isDark ? "#d9d3c7" : "#fffdf8",
        borderStyle: "solid",
        borderWidth: 2 * k,
        borderRadius: `${3 * k}px ${6 * k}px ${4 * k}px ${7 * k}px`,
        padding: 8 * k,
      }}
    >
      <Image
        src={src}
        alt={alt}
        sizes="(min-width: 768px) 700px, 92vw"
        loading="eager"
        draggable={false}
        className={`block h-auto w-full ${isDark ? "brightness-90" : ""}`}
      />
    </span>
  );
}

function Tape({ color, shape, k, ref }: { color: string; shape: string; k: number; ref?: React.Ref<HTMLSpanElement> }) {
  return (
    <span
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute left-1/2 block opacity-75"
      style={{ top: -12 * k, width: 112 * k, height: 28 * k, background: color, clipPath: shape, transform: TAPE_AT }}
    />
  );
}

export default function TapedPhoto({ src, alt, color, isDark }: Look) {
  const holderRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const tapeRef = useRef<HTMLSpanElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const flyRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const closing = useRef(false);
  const [spot, setSpot] = useState<Spot | null>(null);

  const measure = (): Spot => {
    const holder = holderRef.current!;
    const box = holder.getBoundingClientRect(); // tilted, but the middle holds
    const w = holder.offsetWidth;
    const h = holder.offsetHeight;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const width = Math.min(vw * 0.92, (vh * 0.9 * w) / h, 760);
    return {
      dx: box.left + box.width / 2 - vw / 2,
      dy: box.top + box.height / 2 - vh / 2,
      width,
      height: (width * h) / w,
      k: width / w,
    };
  };

  const open = () => {
    closing.current = false;
    setSpot(measure());
  };

  const close = () => {
    const fly = flyRef.current;
    if (!fly || closing.current) return;
    closing.current = true;
    const to = measure();
    const from = getComputedStyle(fly).transform; // wherever it has got to
    const backdrop = backdropRef.current!;
    const dimmed = getComputedStyle(backdrop).opacity;
    const still = stillPlease();
    [...fly.getAnimations(), ...backdrop.getAnimations()].forEach((a) => a.cancel());

    backdrop.animate([{ opacity: dimmed }, { opacity: 0 }], { duration: still ? 150 : 520, fill: "forwards" });
    const flight = still
      ? fly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: "forwards" })
      : fly.animate(
          [
            { transform: from, easing: "cubic-bezier(0.5, 0, 0.2, 1)" },
            { transform: pose(to.dx, to.dy + 14, 1 / to.k, 5), offset: 0.82, easing: "ease-out" },
            { transform: pose(to.dx, to.dy, 1 / to.k, TILT) },
          ],
          { duration: 600, fill: "forwards" },
        );
    flight.onfinish = () => {
      setSpot(null);
      buttonRef.current?.focus({ preventScroll: true });
      // Pat the tape back down.
      if (!still) {
        tapeRef.current?.animate(
          [{ transform: `${TAPE_AT} scale(1.3)` }, { transform: `${TAPE_AT} scale(0.92)` }, { transform: TAPE_AT }],
          { duration: 260, easing: "ease-out" },
        );
      }
    };
  };

  // The rip: a tug against the tape, it gives way, and the print swings up to
  // the middle. Set up before the first paint so nothing flashes in place.
  useLayoutEffect(() => {
    const fly = flyRef.current;
    const backdrop = backdropRef.current;
    if (!spot || !fly || !backdrop) return;
    closeRef.current?.focus({ preventScroll: true });
    if (stillPlease()) {
      fly.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, fill: "both" });
      backdrop.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, fill: "both" });
      return;
    }
    const { dx, dy, k } = spot;
    const small = 1 / k;
    fly.animate(
      [
        { transform: pose(dx, dy, small, TILT), easing: "ease-out" },
        { transform: pose(dx, dy + 8, small, -1.5), offset: 0.17, easing: "ease-in" },
        { transform: pose(dx, dy + 34, small * 1.04, 9), offset: 0.32, easing: "cubic-bezier(0.45, 0, 0.2, 1)" },
        { transform: pose(0, -10, 1.035, -2.5), offset: 0.82, easing: "ease-in-out" },
        { transform: pose(0, 0, 1, 0) },
      ],
      { duration: 1000, fill: "both" },
    );
    backdrop.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, delay: 260, fill: "both" });
    // The piece left behind flicks as the print lets go.
    tapeRef.current?.animate(
      [
        { transform: TAPE_AT },
        { transform: `${TAPE_AT} translateY(-4px) rotate(-7deg)` },
        { transform: `${TAPE_AT} rotate(3deg)` },
        { transform: TAPE_AT },
      ],
      { duration: 380, delay: 220, easing: "ease-out" },
    );
  }, [spot]);

  // While it's up, the page holds still behind it.
  const isOpen = spot !== null;
  const closeLatest = useRef(close);
  useEffect(() => {
    closeLatest.current = close;
  });
  useEffect(() => {
    const overlay = overlayRef.current;
    if (!isOpen || !overlay) return;
    const hold = (e: Event) => e.preventDefault();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLatest.current();
      else if (["Tab", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(e.key)) e.preventDefault();
    };
    const resize = () => setSpot(null);
    overlay.addEventListener("wheel", hold, { passive: false });
    overlay.addEventListener("touchmove", hold, { passive: false });
    window.addEventListener("keydown", key);
    window.addEventListener("resize", resize);
    return () => {
      overlay.removeEventListener("wheel", hold);
      overlay.removeEventListener("touchmove", hold);
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", resize);
    };
  }, [isOpen]);

  return (
    <figure ref={holderRef} className="relative m-0 w-full max-w-[400px] justify-self-center" style={{ rotate: `${TILT}deg` }}>
      <button
        ref={buttonRef}
        type="button"
        onClick={open}
        aria-label="Open the photo"
        aria-haspopup="dialog"
        className="block w-full border-0 bg-transparent p-0 text-inherit transition-transform duration-200 hover:scale-[1.02] hover:-rotate-1 motion-reduce:transition-none"
        style={{ visibility: isOpen ? "hidden" : undefined }}
      >
        <Print src={src} alt={alt} isDark={isDark} k={1} />
      </button>
      <Tape ref={tapeRef} color={color} shape={isOpen ? STUCK : WHOLE} k={1} />

      {spot &&
        createPortal(
          <div ref={overlayRef} role="dialog" aria-modal="true" aria-label="Photo" data-no-swipe onClick={close} className="fixed inset-0 z-[55]">
            <div ref={backdropRef} className="absolute inset-0" style={{ background: isDark ? "rgba(0,0,0,0.72)" : "rgba(42,36,32,0.6)" }} />
            <div
              ref={flyRef}
              className="absolute"
              style={{
                left: `calc(50% - ${spot.width / 2}px)`,
                top: `calc(50% - ${spot.height / 2}px)`,
                width: spot.width,
                color: isDark ? "#ffffff" : "#2a2420",
              }}
            >
              <Print src={src} alt={alt} isDark={isDark} k={spot.k} />
              <Tape color={color} shape={TORN} k={spot.k} />
            </div>
            <button
              ref={closeRef}
              type="button"
              aria-label="Close the photo"
              className="absolute top-4 right-5 border-0 bg-transparent p-2 text-[40px] leading-none font-bold text-white"
            >
              ×
            </button>
          </div>,
          document.body,
        )}
    </figure>
  );
}
