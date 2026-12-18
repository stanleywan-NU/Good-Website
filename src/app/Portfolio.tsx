"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Image from "next/image";
import { CARDS, cardDocumentTitle, cardIndexFromPath, cardPath } from "./cards";

// Page background (the empty space around/between boxes) — a warm cream in
// light mode, a warm near-black in dark mode.
const BG_LIGHT = "#f9f1de";
const BG_DARK = "#211d1a";
// Dark-mode value for both the box/button outline and the text-and-icon
// accent (see `borderOnBg`/`fg` below).
const WHITE = "#ffffff";
// Light-mode value for the box/button outline (see `borderOnBg` below).
const BLACK = "#000000";
// Light-mode value for the text-and-icon accent (see `fg` below).
const INK = "#2b2420";
// One pastel per box, in the order the boxes appear (name box excluded —
// it keeps the neutral bg-matching fill it always had). Each has a light-
// and dark-mode value — same hue, but deepened a bit in dark mode so the
// fill doesn't look washed-out pale against the dark page background (and,
// as a side effect, gives the white box text more natural contrast).
const PASTEL_BLUE = "#a8d8ea";
const PASTEL_BLUE_DARK = "#5aa9c9";
const PASTEL_RED = "#e57373";
const PASTEL_RED_DARK = "#c14f4f";
const PASTEL_GREEN = "#a8e0b8";
const PASTEL_GREEN_DARK = "#5fa878";
const PASTEL_ORANGE = "#ffcfa0";
const PASTEL_ORANGE_DARK = "#d99a4e";
const PASTEL_PERIWINKLE = "#b7b0e8";
const PASTEL_PERIWINKLE_DARK = "#5546b9";
// Decorative accent circle in the name box's bottom-right corner (not a
// box fill, so it's on its own rather than in the per-box order above).
const PASTEL_YELLOW = "#f5e6a3";
const PASTEL_YELLOW_DARK = "#cbab48";
// Unfilled progress-bar track — a fixed neutral gray rather than translucent
// white, so it stays visible against both the light cream and dark
// backgrounds (translucent white all but disappeared against light cream).
const PROGRESS_TRACK = "#a39c8e";
const REVEAL_DURATION = 1550;
const REVEAL_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

// Opening sequence, played once on load: a blank cream screen, then the
// dot grid fades in, then a small square pops into place centered on it —
// a springy bounce in size, not a position shake — then swims up to the
// top, stopping there, and only then grows into the toggle/progress
// "command center" chrome, which is otherwise invisible until that lands.
// Its button/progress bar pop in right after, then the card row pops in a
// beat later. The dot grid treats the square like the real cursor for the
// pop-in and the swim, scattering dots away from it (see introRepelRef) —
// with more clearance than the cursor's own hover radius, since a wide gap
// reads better around something this size moving this slowly.
//
// INTRO_SQUARE_POP_DURATION must match the keyframes' own duration in
// globals.css (.intro-square-pop) — CSS keyframes can't read a JS constant,
// so this is the one place that pairing has to be kept in sync by hand.
// Every duration below is deliberately tight — the whole sequence, start
// to the cards fully settled, adds up to ~2000ms.
const INTRO_DOTS_FADE_DELAY = 100;
const INTRO_DOTS_FADE_DURATION = 250;
// Another pause once the dots have finished fading in before the square
// appears — otherwise the two read as one continuous beat instead of two
// distinct ones.
const INTRO_PRE_SQUARE_DELAY = 350;
const INTRO_SQUARE_POP_DURATION = 300;
// How long the square (with its "s.") sits still after popping in, before
// it starts swimming up.
const INTRO_SQUARE_HOLD = 800;
const INTRO_TRAVEL_DURATION = 550;
const INTRO_TRAVEL_HOLD = 80;
const INTRO_EXPAND_DURATION = 320;
// Diameter of the logo circle, both in the top bar and in the opening sequence.
const LOGO_SIZE = 48;
const INTRO_CHROME_RADIUS = 0;
// The top bar's exact size and position, so the intro square can turn into
// it without a visible swap.
const INTRO_CHROME_WIDTH = "calc(100vw + 6px)";
const INTRO_CHROME_HEIGHT = 70;
const INTRO_CHROME_TOP = -3;
// Where the opening circle stops: dead center of the bar, so the bar can grow
// out around it.
const INTRO_MARK_TOP = INTRO_CHROME_TOP + (INTRO_CHROME_HEIGHT - LOGO_SIZE) / 2;
const INTRO_CHROME_POP_DURATION = 250;
const INTRO_POP_EASING = "cubic-bezier(0.34, 1.56, 0.64, 1)";
const INTRO_CARDS_DELAY = 100;
const INTRO_CARDS_POP_DURATION = 300;
// Repel radius/force the dot grid uses while reacting to the intro square
// specifically — wider and a bit stronger than the cursor's own
// MOUSE_RADIUS/REPEL_FORCE below, for more visible clearance around it.
const INTRO_REPEL_RADIUS = 160;
const INTRO_REPEL_FORCE = 34;

// Every card slot shares this width, so the row reads as a uniform set.
const CARD_WIDTH = 520;

// Card hover grows each box by this factor (see `cardBox`'s hover:scale-*
// class below — keep the two in sync). Every card is CARD_WIDTH (520px), so at
// a 1.035 scale each grows ~9px on each side; the gap has to clear that or
// cards touch their neighbors on hover. 20px/18px below are chosen with
// that headroom in mind, not just "a bit more."
const CARD_HOVER_SCALE = 1.035;
// The toggle button's own hover:scale-[1.12] class — kept in sync by hand,
// same reasoning as CARD_HOVER_SCALE above. Used by the press-shrink effect
// to know what "still hovering" should release back to.
const TOGGLE_HOVER_SCALE = 1.12;
const LARGE_GAP = 20;
const SMALL_GAP = 18;
const MIN_CARD_SCALE = 0.85;
// The shrink is a proper time-based animation, not tied to scroll
// distance: it triggers once (crossing the scroll threshold) and then
// plays out over this duration on its own, even if scrolling pauses or
// stops partway through.
const SHRINK_DURATION = 650;
// Fade of the curtain sheet (see `curtain`) when switching between boxes.
const CURTAIN_DURATION = 240;

// Click-to-expand: a card grows from wherever it's actually sitting (its
// captured on-screen rect at click time) and slides to a centered panel,
// pushing its neighbors aside as it goes. Implemented as a two-phase style
// flip (render at the captured starting rect first, then next tick flip to
// the target — same technique as the intro square's own rise) rather than
// reparenting the element anywhere, so the *same* DOM node just switches
// from static/relative to fixed positioning: nothing to clone, no content
// duplication, and the cursor-melt hover-grow logic (which re-reads
// getBoundingClientRect() every frame) keeps tracking it correctly through
// the whole animation without any special-casing.
const EXPAND_DURATION = 800;
// Opening is two beats: everything else on screen (the other boxes and the
// toggle/progress chrome — the background dots stay) fades out over this,
// and only then does the clicked box grow to fill the screen. Closing runs
// it backwards: the box shrinks home, and the rest fades back in as it lands.
const FADE_DURATION = 240;
// Quick and smooth, in the same family as the light/dark reveal: a gentle
// start, a long steady middle, and only a mild slow-down as the box meets
// the screen edges (not the hard crawl a stronger ease-out would give).
// The same curve drives every property that moves — top/left/width/height,
// the corner radius, the border fade — so none of them can look "done"
// before the others.
const EXPAND_EASING = "cubic-bezier(0.4, 0.1, 0.45, 1)";
// Final size of the name box's yellow circle once open, as a fraction of its
// resting size (radius 85cqw): 0.32 puts its radius near 27% of the box width.
const INTRO_CIRCLE_OPEN_SCALE = 0.32;
// Pushed-aside cards use this *exact* duration and curve too, not a
// different one — that was tried (a faster, fast-starting ease on the
// push alone) to make the push read as more immediate, but it broke a
// stronger requirement: a fixed gap between the expanding edge and the
// card it's pushing has to *stay* fixed for the entire motion, not just
// arrive at the same final gap. Two elements only track each other in
// lockstep like that if they move under the identical timing function —
// different curves let one lead or lag the other mid-flight, opening and
// closing the gap over the course of the animation even though both
// still land correctly at t=1. See the mousedown/mouseup effect for how
// the push distance itself is derived (from the expanding card's own
// edge movement, not an independent target) — that's the other half of
// the same guarantee.
//
// The target is the whole viewport: an expanded box covers everything,
// including the toggle/progress chrome, and its corners square off and its
// border fades out on the way so it engulfs the screen with no frame.

// Custom cursor: a small rounded-square dot, themed to the current fg
// color, that trails the pointer with a bit of lag, grows slightly near
// a card/border/button, and shrinks by half (of whatever its current
// size is — not a fixed absolute size) on click.
const CURSOR_SIZE = 22;
const CURSOR_CLICK_SCALE = 0.5;
const CURSOR_LERP = 0.22;
// Growing (hover, or releasing a click) eases at this rate — smooth and
// deliberate. Shrinking on click eases faster (SCALE_LERP_DOWN): a real
// click is often just a quick tap-and-release, and easing the shrink at
// the same slow rate as the grow barely moved within that short a window,
// which read as "not shrinking" even though it technically was.
const SCALE_LERP_UP = 0.18;
const SCALE_LERP_DOWN = 0.3;
// How fast the cursor fades in/out when the real pointer leaves/re-enters
// the document (e.g. exiting through the top into browser tabs/bookmarks,
// or through the bottom past the page edge). Deliberately slower than the
// scale eases above — this is a fade, not a snap.
const OPACITY_LERP = 0.15;

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// Shared by getExpandStyle (what the expanded card animates to) and the
// mousedown/mouseup effect (how far every other card needs to be pushed to
// clear it) — both need the exact same rectangle, so it's computed once
// here rather than duplicated.
function computeExpandTarget() {
  return { targetLeft: 0, targetTop: 0, targetWidth: window.innerWidth, targetHeight: window.innerHeight };
}

// The top bar's links, styled like the Internships/Projects labels.
const NAV_LINK =
  "aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-[6px] aria-[current=page]:opacity-100 rounded-lg px-1.5 py-2 text-[11px] font-semibold tracking-[0.1em] whitespace-nowrap uppercase opacity-75 transition-[scale,opacity] duration-200 hover:scale-[1.035] hover:opacity-100 min-[520px]:px-3 min-[520px]:text-[13px] min-[520px]:tracking-[0.14em]";

const PEAKS = [8, 14, 11, 18, 24, 16, 11, 9, 12, 20, 26, 32, 27, 21, 14, 10, 13, 8];

// Thin wrapper just to avoid repeating data-cursor-melt/data-card-index on
// all 6 cards. Defined at module scope, not inside Home() — a component
// defined inside another component's body is a brand-new function (and
// therefore a brand-new *type*, as far as React's reconciliation is
// concerned) on every single render of the parent. Home() re-renders
// constantly here (scroll-driven shrink, cursor tracking, the intro
// sequence, theme toggles), so every card was being fully unmounted and
// remounted — losing hover state, restarting CSS transitions — on nearly
// every render. That's the real explanation for the pervasive glitchiness,
// not anything specific to the expand animation's own logic.
function ExpandableCard({
  index,
  className,
  style,
  children,
  showClose = false,
  onClose,
  closeColor,
}: {
  index: number;
  className: string;
  style: React.CSSProperties;
  children: React.ReactNode;
  showClose?: boolean;
  onClose?: () => void;
  closeColor?: string;
}) {
  return (
    <div data-cursor-melt data-card-index={index} className={className} style={style}>
      {children}
      {showClose && (
        // The only in-card way to close an expanded box (clicking outside
        // it and Escape still work too): just an X, set a little in from the
        // screen's top-right corner, in pure black (light mode) or white
        // (dark mode) via closeColor — not the card's warm-brown text color. Its
        // data-cursor-melt gives it the same press/hover feel as the cards
        // while keeping presses from counting as presses on the card.
        <button
          type="button"
          data-cursor-melt
          aria-label="Close"
          onClick={onClose}
          style={{ color: closeColor }}
          className="intro-subtitle-fade-in absolute top-5 right-5 z-50 flex h-11 w-11 items-center justify-center transition-transform duration-200 ease-out hover:scale-[1.12]"
        >
          <svg width="24" height="24" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M3 3 L15 15 M15 3 L3 15" />
          </svg>
        </button>
      )}
    </div>
  );
}

// Section label for the project pages (Content, GEO): the same type as the
// page title, turned sideways to run up the left of the section's images
// (reading bottom to top, and following along as you scroll through it),
// with a thin line between it and the images — the same hairline the
// Internships/Projects labels use. On wide windows it floats in the page
// margin; on narrow ones it's a column of its own at the left.
function SideLabel({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <div className="relative flex gap-4">
      <div
        aria-hidden
        className="pointer-events-none relative shrink-0 pr-4 min-[900px]:absolute min-[900px]:top-0 min-[900px]:right-full min-[900px]:bottom-0 min-[900px]:mr-4"
      >
        <div className="sticky top-28">
          <span
            className="block text-5xl leading-tight font-bold whitespace-nowrap sm:text-6xl"
            style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
          >
            {text}
          </span>
        </div>
        <div className="absolute top-0 right-0 bottom-0 w-[3px] rounded-full" style={{ backgroundColor: "currentColor", opacity: 0.6 }} />
      </div>
      <h2 className="sr-only">{text}</h2>
      <div className="flex min-w-0 flex-1 flex-col gap-3">{children}</div>
    </div>
  );
}

// One row of photos from a project timeline. Several in a row share a
// height (each is given flex-grow equal to its aspect ratio), so none are
// cropped; a lone photo is capped in height and narrows to keep its shape.
// A photo marked `video` is a short silent clip that loops on its own.
function TimelinePhotos({ items, fg }: { items: TimelinePhoto[]; fg: string }) {
  const single = items.length === 1;
  return (
    <div className="flex items-start gap-3">
      {items.map((item) => (
        <figure
          key={item.src}
          className="m-0 flex min-w-0 flex-col gap-2"
          style={
            single
              ? { flex: "1 1 0%", maxWidth: Math.round((640 * item.w) / item.h) + 18 }
              : { flex: `${item.w / item.h} 1 0%` }
          }
        >
          <div className="rounded-[20px] border p-2" style={projectFrameStyle(fg)}>
            {item.video ? (
              <video
                src={item.src}
                poster={item.poster}
                aria-label={item.alt}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                className="block h-auto w-full rounded-xl"
                style={{ aspectRatio: `${item.w} / ${item.h}` }}
              />
            ) : (
              <Image
                src={item.src}
                alt={item.alt}
                width={item.w}
                height={item.h}
                sizes="(min-width: 768px) 672px, 100vw"
                unoptimized
                className="block h-auto w-full rounded-xl"
              />
            )}
          </div>
          {item.caption && <figcaption className="px-1 text-base opacity-70">{item.caption}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

// The six slides that make up each carousel — the cover plus the rest of
// its outfits, in the order they actually run in.
const CAROUSEL_DECKS: { name: string; images: string[] }[] = [
  {
    name: "Mbappe",
    images: [
      "/mbappe-carousel-cover.jpg",
      "/mbappe-carousel-2.jpg",
      "/mbappe-carousel-3.jpg",
      "/mbappe-carousel-4.jpg",
      "/mbappe-carousel-5.jpg",
      "/mbappe-carousel-6.jpg",
      "/mbappe-carousel-7.jpg",
      "/mbappe-carousel-8.jpg",
      "/mbappe-carousel-9.jpg",
    ],
  },
  {
    name: "Inde Navarrette",
    images: [
      "/inde-navarrette-carousel-cover.jpg",
      "/inde-navarrette-carousel-2.jpg",
      "/inde-navarrette-carousel-3.jpg",
      "/inde-navarrette-carousel-4.jpg",
      "/inde-navarrette-carousel-5.jpg",
      "/inde-navarrette-carousel-6.jpg",
    ],
  },
  {
    name: "LeBron James",
    images: [
      "/lebron-james-carousel-cover.jpg",
      "/lebron-james-carousel-2.jpg",
      "/lebron-james-carousel-3.jpg",
      "/lebron-james-carousel-4.jpg",
      "/lebron-james-carousel-5.jpg",
      "/lebron-james-carousel-6.jpg",
    ],
  },
  {
    name: "Caitlin Clark",
    images: [
      "/caitlin-clark-carousel-cover.jpg",
      "/caitlin-clark-carousel-2.jpg",
      "/caitlin-clark-carousel-3.jpg",
      "/caitlin-clark-carousel-4.jpg",
      "/caitlin-clark-carousel-5.jpg",
      "/caitlin-clark-carousel-6.jpg",
    ],
  },
];

// Limitus, month by month (February to May 2025). Each entry is the
// month's label plus its writing and photos, in order. A row of photos
// shares one height, each at its own true proportions; a lone photo is
// capped in height so it doesn't fill the screen. Rows of two or three
// are only used where the photos are tall enough to stay legible side by
// side — wide screenshots and drawings are stacked instead.
type TimelinePhoto = { src: string; w: number; h: number; alt: string; caption?: string; video?: boolean; poster?: string };
type TimelineBlock = { kind: "text"; text: string } | { kind: "photos"; items: TimelinePhoto[] };

const LIMITUS_INTRO: React.ReactNode[] = [
  <>
    Limitus is a wrist brace for Triangular Fibrocartilage Complex (TFCC) tears, an injury on the pinky side of the wrist. Braces on the market are either too loose to stabilize it or too rigid to move in, so{" "}
    <a href="https://www.linkedin.com/in/kylezchen/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
      Kyle Chen
    </a>{" "}
    and I designed one that could cover the best of both worlds.
  </>,
  <>
    We produced our final design at the{" "}
    <a href="https://www.topshelfortho.com/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
      Top Shelf Orthopedics
    </a>{" "}
    factory in Tracy, CA with the help of our mentor, Bob McCune.
  </>,
];

const LIMITUS_TIMELINE: { month: string; blocks: TimelineBlock[] }[] = [
  {
    month: "February",
    blocks: [
      {
        kind: "text",
        text: "We started by researching the biomechanics of a wrist brace and the movements that cause TFCC tears.",
      },
      { kind: "text", text: "Our first two sketches provide a rough idea of where the brace should sit and how it'll influence wrist rotation." },
      {
        kind: "photos",
        items: [
          { src: "/limitus/feb-sketch-1.jpg", w: 1612, h: 2030, alt: "First rough brace sketch" },
          { src: "/limitus/feb-sketch-2.jpg", w: 1280, h: 1012, alt: "Second rough brace sketch, three views" },
        ],
      },
    ],
  },
  {
    month: "March",
    blocks: [
      {
        kind: "text",
        text: "Our first interview was with Robert White, a physical therapist who specializes in the wrist and hand. He told us that TFCC tears happen at the end of pronation and supination. A good brace should be adjustable and limit the last 10 to 20 degrees of motion while leaving the middle 80% free.",
      },
      { kind: "photos", items: [{ src: "/limitus/mar-interview-bob-white.webp", w: 2000, h: 1119, alt: "Interview with Bob White" }] },
      {
        kind: "text",
        text: "Our second interview was with Eric Lin, an architectural designer who taught at UCLA. He walked us through the double-diamond design process and how to apply it to designing the brace.",
      },
      { kind: "photos", items: [{ src: "/limitus/mar-interview-eric-lin.jpg", w: 1280, h: 738, alt: "Interview with Eric Lin" }] },
      {
        kind: "text",
        text: "We also met weekly with our mentor Bob McCune, the general manager of Top Shelf Orthopedics. He gave us feedback and sent us materials to build our prototypes.",
      },
      { kind: "photos", items: [{ src: "/limitus/mar-mentor-meeting.jpg", w: 992, h: 1063, alt: "Meeting with our mentor" }] },
      {
        kind: "photos",
        items: [{ src: "/limitus/mar-sketch-1.jpg", w: 1280, h: 977, alt: "Refined brace sketch" }],
      },
      {
        kind: "photos",
        items: [{ src: "/limitus/mar-sketch-2.jpg", w: 1280, h: 960, alt: "Refined brace sketch, second page" }],
      },
    ],
  },
  {
    month: "April",
    blocks: [
      {
        kind: "text",
        text: "Kyle and I took the best ideas from our two sketches in March to build the first iteration using the materials Mr. McCune sent us. Prototype 1 was made using neoprene, velcro, and D-rings.",
      },
      {
        kind: "photos",
        items: [
          { src: "/limitus/apr-workspace.jpg", w: 1280, h: 1305, alt: "Our workspace and materials" },
          { src: "/limitus/apr-cut-pieces.jpg", w: 1280, h: 1813, alt: "First iteration cut from the materials Mr. McCune sent" },
        ],
      },
      {
        kind: "text",
        text: "Mr. McCune's feedback sent us back to the sketch for a second iteration. The thumb loop had to go, since it could limit movement or press on nerves. In its place we added a longer strap and an ulnar deviation pad.",
      },
      { kind: "photos", items: [{ src: "/limitus/apr-revised-sketch.jpg", w: 1280, h: 1030, alt: "Revised sketch without the thumb loop" }] },
      {
        kind: "text",
        text: "The second iteration supports ulnar deviation, compresses the ulna and radius, and adds slight resistance to supination.",
      },
      {
        kind: "photos",
        items: [
          { src: "/limitus/apr-prototype-1a.jpg", w: 1280, h: 1707, alt: "Second iteration, worn" },
          { src: "/limitus/apr-prototype-1b.jpg", w: 1280, h: 1707, alt: "Second iteration, side view" },
        ],
      },
    ],
  },
  {
    month: "May",
    blocks: [
      {
        kind: "text",
        text: "Two more prototypes followed. The third is one piece instead of a base with wings, with thicker straps and a wider fit up the forearm. The fourth is wider still, drops the wing nearest the elbow, widens the back strap, and overlaps the D-rings with fabric to make them more comfortable.",
      },
      {
        kind: "photos",
        items: [
          { src: "/limitus/may-prototype-3.jpg", w: 1280, h: 1929, alt: "Third prototype", caption: "Third prototype" },
          { src: "/limitus/may-prototype-4.jpg", w: 1280, h: 1707, alt: "Fourth prototype", caption: "Fourth prototype" },
        ],
      },
      { kind: "text", text: "We finished with a measured drawing of the final design and sent it to Mr. McCune, who helped us get it made at the Top Shelf Orthopedics factory in Tracy, California." },
      { kind: "photos", items: [{ src: "/limitus/may-drawing-1.jpg", w: 1280, h: 1038, alt: "Final design drawing with measurements" }] },
      { kind: "photos", items: [{ src: "/limitus/may-drawing-2.jpg", w: 1280, h: 1038, alt: "Final design drawing, second view" }] },
      {
        kind: "photos",
        items: [
          { src: "/limitus/may-factory-floor.jpg", w: 1024, h: 768, alt: "The Top Shelf Orthopedics factory floor" },
          { src: "/limitus/may-factory-cutter.jpg", w: 768, h: 1024, alt: "The cutting machine used for our brace" },
        ],
      },
      {
        kind: "text",
        text: "The final brace compresses the ulna and radius and limits supination, the hardest part. We set out to design a brace and ended up with a finished one.",
      },
      {
        kind: "photos",
        items: [
          { src: "/limitus/final-brace.mp4", poster: "/limitus/final-brace-poster.jpg", w: 1080, h: 1920, alt: "The final brace on a hand", video: true },
          { src: "/limitus/final-0.jpg", w: 1280, h: 1467, alt: "The final brace, top view" },
        ],
      },
      {
        kind: "photos",
        items: [
          { src: "/limitus/final-1.jpg", w: 1280, h: 1467, alt: "The final brace, angled" },
          { src: "/limitus/final-2.jpg", w: 1280, h: 1467, alt: "The final brace, front" },
        ],
      },
      {
        kind: "photos",
        items: [
          { src: "/limitus/final-3.jpg", w: 1280, h: 1707, alt: "The final brace, back" },
          { src: "/limitus/final-4.jpg", w: 1280, h: 1707, alt: "The final brace, straps" },
          { src: "/limitus/final-5.jpg", w: 1280, h: 1707, alt: "The final brace, side" },
        ],
      },
    ],
  },
];

// A thin rule and a small label under a run of boxes in the row, naming the
// group ("Internships", "Projects"). It's absolutely positioned into the
// padding below the cards, so it adds nothing to the cards' own height, and
// fades with the other boxes when one is opened.
function GroupLabel({ text, hidden, bg }: { text: string; hidden: boolean; bg: string }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute right-0 left-0 flex flex-col gap-2"
      style={{
        top: "100%",
        opacity: hidden ? 0 : 1,
        transition: "opacity 240ms ease-out",
      }}
    >
      {/* A solid 2px rule, much stronger than the background grid's hairlines
          (which it would otherwise blend into in dark mode). */}
      <div className="h-[2px] w-full rounded-full" style={{ backgroundColor: "currentColor", opacity: 0.7 }} />
      {/* The label sits on a patch of the page color so the grid doesn't run
          through the letters. */}
      <span
        className="-ml-1.5 self-start rounded px-1.5 py-0.5 text-xs font-semibold tracking-[0.14em] uppercase"
        style={{ backgroundColor: bg }}
      >
        <span className="opacity-80">{text}</span>
      </span>
    </div>
  );
}

// An expanded box's content is one long scrolling page — a title, then
// a plain column of images and text — rather than a bespoke layout per box.
// It scrolls inside the box (the box itself stays pinned to the screen), and
// the column is narrow and centered so photos and copy read like an article.
// Add to a project by appending blocks; nothing else needs to change.
type ProjectBlock =
  | { kind: "image"; src: string; alt: string; w: number; h: number }
  | { kind: "heading"; text: string }
  | { kind: "text"; text: React.ReactNode };

const RISING_TEAM_PAGE: { title: string; date?: string; meta?: string; blocks: ProjectBlock[] } = {
  title: "Rising Team",
  meta: "Internship · Product Design",
  date: "2026",
  blocks: [
    { kind: "image", src: "/rising-team/02-ai-transformation.png", alt: "Slide on expanding into AI transformation budgets", w: 1393, h: 702 },
    { kind: "text", text: "AI Fluency for Humans is a 60-minute team kit that helps employees hand routine tasks to AI while keeping the work only they can do." },
    {
      kind: "text",
      text: "I designed the kit in Figma, from layouts and features to the color palette, plus a delegation-vs-judgment framework for deciding what to hand off and what to keep human. I also iterated on a new feature that lets teams summarize their responses with Arti, Rising Team’s AI agent.",
    },
    { kind: "image", src: "/rising-team/04-figma-kits.webp", alt: "Kit pages laid out in Figma", w: 2000, h: 1127 },
    { kind: "image", src: "/rising-team/03-team-call.webp", alt: "The Rising Team on a video call", w: 2000, h: 1150 },
    { kind: "image", src: "/rising-team/01-slack-shoutout.png", alt: "Slack shoutout from a teammate and my reply", w: 1605, h: 293 },
    { kind: "heading", text: "Tools" },
    { kind: "text", text: "Figma, the Figma MCP, and Claude Code." },
    {
      kind: "text",
      text: (
        <>
          Big thanks to{" "}
          <a href="https://uxvince.com/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
            Vince Stinson
          </a>{" "}
          for showing me the ropes.
        </>
      ),
    },
  ],
};

// The thin rounded frame around every image (and image-like block).
function projectFrameStyle(fg: string): React.CSSProperties {
  return { borderColor: `color-mix(in srgb, ${fg} 18%, transparent)` };
}

function ProjectPage({
  page,
  fg,
  children,
}: {
  page: { title: string; date?: string; meta?: string; blocks: ProjectBlock[] };
  fg: string;
  // Anything richer than an image/heading/paragraph (interactive decks, a
  // grid of links) goes here, rendered after `page.blocks` in the same
  // column, so a box can mix both.
  children?: React.ReactNode;
}) {
  return (
    // absolute inset-0, not padding inside the card's own flow: the scroll
    // area runs edge to edge so the scrollbar sits at the screen's edge and
    // content scrolls under the close button instead of being cropped by
    // the card's padding. overscroll-contain keeps a scroll that hits the
    // end from chaining into the page behind.
    <div className="no-scrollbar absolute inset-0 overflow-y-auto overscroll-contain">
      <article className="intro-subtitle-fade-in mx-auto flex max-w-[720px] flex-col gap-8 px-6 pt-28 pb-28">
        <header className="flex items-baseline justify-between gap-6">
          <h1 className="text-5xl leading-tight font-bold sm:text-6xl">
            {page.title}
          </h1>
          {page.date && <span className="shrink-0 text-xl whitespace-nowrap opacity-60">{page.date}</span>}
        </header>
        {page.meta && <p className="-mt-5 text-base opacity-60">{page.meta}</p>}
        {page.blocks.map((block, i) => {
          if (block.kind === "image") {
            return (
              <div
                key={block.src}
                className="rounded-[20px] border p-2"
                style={projectFrameStyle(fg)}
              >
                <Image
                  src={block.src}
                  alt={block.alt}
                  width={block.w}
                  height={block.h}
                  sizes="(min-width: 768px) 704px, 100vw"
                  unoptimized
                  className="block h-auto w-full rounded-xl"
                />
              </div>
            );
          }
          if (block.kind === "heading") {
            return (
              <h2 key={i} className="mt-2 text-4xl font-bold">
                {block.text}
              </h2>
            );
          }
          return (
            <p key={i} className="pl-[9px] text-xl leading-snug">
              {block.text}
            </p>
          );
        })}
        {children}
      </article>
    </div>
  );
}

const BORDERX_PAGE: { title: string; date?: string; meta?: string; blocks: ProjectBlock[] } = {
  title: "BorderX Lab",
  meta: "Internship · Content Strategy & GEO",
  date: "2026",
  blocks: [],
};

const LIMITUS_PAGE: { title: string; date?: string; meta?: string; blocks: ProjectBlock[] } = {
  title: "Limitus",
  meta: "Project · Medical Device Design",
  date: "2025",
  blocks: [
    { kind: "image", src: "/limitus/final-brace-clean.jpg", alt: "The final Limitus brace, laid flat", w: 2200, h: 1320 },
    ...LIMITUS_INTRO.map((text) => ({ kind: "text" as const, text })),
  ],
};

// The Closet articles shown in the GEO panel. Each is a self-contained page
// served from /public/articles, so the links are ordinary public URLs.
// The intro card's expanded-only row of contact links. These started out
// as pre-cropped PNGs off the user's own small icon sheet, but at 55-66px
// source that sheet's icons carried a soft antialiased edge already, and
// feathering the cutout mask on top of that (to get a clean alpha channel
// at all) compounded it into visible blur at display size. Inline SVG
// paths sidestep the problem entirely — vector, sharp at any size — and
// `fill="currentColor"` picks up the ambient `color` for free, which is
// also what makes these track the name's own light/dark and covered/
// on-the-circle recoloring without any isDark branching of their own.
const INTRO_LINKS: { key: string; label: string; href: string; external: boolean }[] = [
  { key: "email", label: "Email", href: "mailto:stanleywan2029@u.northwestern.edu", external: false },
  { key: "github", label: "GitHub", href: "https://github.com/stanleywan-NU", external: true },
  { key: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/in/stanleywan2007", external: true },
  { key: "resume", label: "Resume", href: "/resume.pdf", external: true },
];

// The expanded name box: a short "currently / previously / free time" page.
// Links are plain underlined anchors, the same style as the project pages.
function ExtLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
      {children}
    </a>
  );
}

// A link from one box to another (e.g. <CardLink to="limitus">…</CardLink>).
// Instead of reloading, the screen fades out and the other box fades in. It
// is still a real link (right-click, open in new tab, copy address all work).
function CardLink({ to, children }: { to: (typeof CARDS)[number]["slug"]; children: React.ReactNode }) {
  const index = CARDS.findIndex((c) => c.slug === to);
  return (
    <a
      href={cardPath(index)}
      className="underline underline-offset-4"
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        window.dispatchEvent(new CustomEvent<number>("open-card", { detail: index }));
      }}
    >
      {children}
    </a>
  );
}

const ABOUT_SECTIONS: { title: string; items: React.ReactNode[] }[] = [
  {
    title: "Currently",
    items: [
      <>
        Brand &amp; Marketing Ambassador at <ExtLink href="https://www.jukebox.am/">Jukebox.am</ExtLink>, organizing promotional events and
        creating content. So far, we&apos;ve driven thousands of new downloads across Northwestern and other universities.
      </>,
      <>
        Editor for the Insights branch at{" "}
        <ExtLink href="https://www.grcglobalgroup.com/kellogg">Global Research and Consulting Group</ExtLink>, advising members through their
        quarter-long projects spanning sustainability, development, and ESG topics.
      </>,
    ],
  },
  {
    title: "Previously",
    items: [
      <>
        Product design intern at <ExtLink href="https://risingteam.com/">Rising Team</ExtLink>, where I brought a new team building kit from
        idea to production.
      </>,
      <>
        Growth Marketing intern at BorderX Lab, where I devised new content strategies for social media and GEO optimization. Grew TikTok
        views by 10x and DAU on the{" "}
        <ExtLink href="https://www.beyondstyle.us/?srsltid=AY6E960YQYCzQbofQuYuZC3P-yX4AmPbVST8EWO6acPZ-kIz7CBogTj3">BeyondStyle</ExtLink>{" "}
        site by 3x.
      </>,
      <>
        Designed a medical-grade{" "}
        <CardLink to="limitus">wrist brace</CardLink>{" "}
        for TFCC tears.
      </>,
    ],
  },
  {
    title: "In my free time",
    items: [
      "I like skiing, tennis, basketball, and mixed martial arts.",
      "I also love designing interfaces for cool apps. Shoot me an email if you want to collaborate!",
    ],
  },
];

const INTRO_ICON_BASELINE_NUDGE: Record<string, number> = { email: 5, resume: 1 };

function IntroLinkIcon({ name }: { name: string }) {
  switch (name) {
    case "email":
      return (
        <svg viewBox="0 0 24 24" className="h-full w-full" fill="none">
          <rect x="2.5" y="5" width="19" height="14" rx="2" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M3.5 6.5l8.5 7 8.5-7"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "github":
      return (
        <svg viewBox="0 0 24 24" className="h-full w-full" fill="currentColor">
          <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
        </svg>
      );
    case "linkedin":
      return (
        <svg viewBox="0 0 24 24" className="h-full w-full" fill="currentColor">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
      );
    case "resume":
      return (
        <svg viewBox="0 0 24 24" className="h-full w-full" fill="currentColor">
          <path d="M12 2a1 1 0 0 1 1 1v9.586l2.293-2.293a1 1 0 1 1 1.414 1.414l-4 4a1 1 0 0 1-1.414 0l-4-4a1 1 0 0 1 1.414-1.414L11 12.586V3a1 1 0 0 1 1-1Z" />
          <path d="M3 15a1 1 0 0 1 1 1v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3a1 1 0 1 1 2 0v3a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-3a1 1 0 0 1 1-1Z" />
        </svg>
      );
    default:
      return null;
  }
}

const GEO_ARTICLES: { title: string; href: string; cover: string; w: number; h: number }[] = [
  {
    title: "LeBron James Still Treats The Tunnel Like A Runway",
    href: "/articles/lebron-james-tunnel-fits.html",
    cover: "/articles/lebron-james-tunnel-fits-cover.jpg",
    w: 720,
    h: 900,
  },
  {
    title: "Justin Bieber's Streetwear Rotation Has One Rule",
    href: "/articles/justin-bieber-streetwear.html",
    cover: "/articles/justin-bieber-streetwear-cover.jpg",
    w: 720,
    h: 900,
  },
  {
    title: "Inside the Year's Best Celebrity Couple Style Moments",
    href: "/articles/celebrity-couple-style-moments.html",
    cover: "/articles/celebrity-couple-style-moments-cover.jpg",
    w: 720,
    h: 960,
  },
];

// Solstice's interactive: drag the sun across an arc and the interior render
// lights up on the side it's on and falls into shade on the other. It's an
// illustration of the idea (a sunny "active" half and a shaded "inactive"
// half), not a real shadow simulation.
function SolsticeSun({ fg, borderColor, gap }: { fg: string; borderColor: string; gap: number }) {
  const [t, setT] = useState(0.22);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const moveTo = (clientX: number) => {
    const el = svgRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * 240;
    setT(Math.min(1, Math.max(0, (x - 20) / 200)));
  };
  const angle = Math.PI * t;
  const sunX = 120 - 100 * Math.cos(angle);
  const sunY = 120 - 100 * Math.sin(angle);
  const light = `radial-gradient(ellipse 75% 90% at ${t * 100}% -10%, rgba(255,208,110,0.7), rgba(255,208,110,0) 72%)`;
  const shade = `linear-gradient(90deg, rgba(8,16,48,${0.62 * t}) 0%, rgba(8,16,48,0) 45%, rgba(8,16,48,0) 55%, rgba(8,16,48,${0.62 * (1 - t)}) 100%)`;
  const status =
    t < 0.35
      ? "The sun is low on the left, so the right side of the courtyard sits in shade."
      : t > 0.65
        ? "The sun is low on the right, so the left side of the courtyard sits in shade."
        : "The sun is overhead, so light drops straight through the open strips.";

  return (
    <div className="flex h-full w-full items-stretch" style={{ gap, paddingTop: 32 }}>
      <div
        className="relative min-w-0 flex-[3] self-center overflow-hidden rounded-xl"
        style={{ aspectRatio: "932 / 600", border: `3px solid ${borderColor}` }}
      >
        <Image
          src="/solstice/interior-render.jpg"
          alt="Interior render of the Solstice pavilion: bent wooden strips under a mesh canopy above a brick seating mound"
          fill
          className="object-cover"
          priority
        />
        <div className="pointer-events-none absolute inset-0" style={{ background: shade }} />
        <div className="pointer-events-none absolute inset-0" style={{ background: light }} />
      </div>
      <div className="flex min-w-0 flex-[2] flex-col justify-between self-stretch py-2">
        <div className="flex flex-col gap-2">
          <span className="text-5xl font-bold">Solstice</span>
          <span className="text-base">A pavilion for the Perloff Hall courtyard, UCLA AUD summer program.</span>
        </div>
        <div className="flex flex-col gap-3">
          <span className="text-xs font-semibold tracking-[0.14em] uppercase opacity-70">Move the sun</span>
          <div
            role="slider"
            tabIndex={0}
            aria-label="Sun position"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(t * 100)}
            className="w-full max-w-[280px] cursor-grab touch-none outline-none active:cursor-grabbing"
            onMouseDown={(e) => e.stopPropagation()}
            onMouseUp={(e) => e.stopPropagation()}
            onPointerDown={(e) => {
              dragging.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              moveTo(e.clientX);
            }}
            onPointerMove={(e) => {
              if (dragging.current) moveTo(e.clientX);
            }}
            onPointerUp={() => {
              dragging.current = false;
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") setT((v) => Math.max(0, v - 0.05));
              if (e.key === "ArrowRight") setT((v) => Math.min(1, v + 0.05));
            }}
          >
            <svg ref={svgRef} viewBox="0 0 240 130" className="block w-full" fill="none">
              <path d="M20 120A100 100 0 0 1 220 120" stroke={fg} strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" opacity="0.5" />
              <line x1="8" y1="120" x2="232" y2="120" stroke={fg} strokeWidth="3" strokeLinecap="round" />
              <g transform={`translate(${sunX} ${sunY})`}>
                {Array.from({ length: 8 }).map((_, i) => (
                  <line
                    key={i}
                    x1="0"
                    y1="-17"
                    x2="0"
                    y2="-23"
                    stroke={fg}
                    strokeWidth="3"
                    strokeLinecap="round"
                    transform={`rotate(${i * 45})`}
                  />
                ))}
                <circle r="11" fill="#ffc83d" stroke={fg} strokeWidth="3" />
              </g>
            </svg>
          </div>
          <span className="text-lg leading-snug">{status}</span>
          <span className="text-sm leading-snug opacity-80">
            Only six of the original fourteen bent strips remain so sunlight can get through, and a mesh over half the
            structure makes the shaded, quieter half.
          </span>
        </div>
      </div>
    </div>
  );
}

// Glodesk's interactive: the desk render with numbered pins; picking a pin
// (or its row) highlights it and shows what it is.
const GLODESK_PINS: { x: number; y: number; title: string; text: string }[] = [
  { x: 72.7, y: 35.6, title: "Control panel", text: "A control panel built right into the desk surface." },
  { x: 74.6, y: 41.7, title: "Ports", text: "Two ports set in beside the control panel." },
  { x: 89.2, y: 59.2, title: "Cup holder", text: "A cup holder on an arm at the desk's edge." },
  { x: 42, y: 80, title: "Under-glow", text: "A warm light strip along the underside." },
  { x: 71, y: 65.3, title: "Engraving", text: "A Northwestern N and an ornamental border engraved into the wood." },
];

function GlodeskTour({ fg, borderColor, gap }: { fg: string; borderColor: string; gap: number }) {
  const [active, setActive] = useState(0);
  const stop = (e: React.MouseEvent) => e.stopPropagation();
  return (
    <div className="flex h-full w-full items-stretch" style={{ gap, paddingTop: 32 }}>
      <div
        className="relative min-w-0 flex-[3] self-center overflow-hidden rounded-xl"
        style={{ aspectRatio: "908 / 554", border: `3px solid ${borderColor}` }}
      >
        <Image
          src="/glodesk-hero.png"
          alt="Glodesk adjustable smart desk rendered in a lecture hall"
          fill
          className="object-cover"
          priority
        />
        {GLODESK_PINS.map((pin, i) => (
          <button
            key={pin.title}
            type="button"
            aria-label={`${i + 1}. ${pin.title}`}
            onMouseDown={stop}
            onMouseUp={stop}
            onClick={(e) => {
              e.stopPropagation();
              setActive(i);
            }}
            className="absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-sm font-bold"
            style={{
              left: `${pin.x}%`,
              top: `${pin.y}%`,
              border: "3px solid #111",
              backgroundColor: i === active ? "#111" : "#fff",
              color: i === active ? "#fff" : "#111",
              transition: "background-color 200ms, color 200ms",
            }}
          >
            {i === active && (
              <span className="absolute inset-0 animate-ping rounded-full" style={{ border: "3px solid #fff" }} />
            )}
            {i + 1}
          </button>
        ))}
      </div>
      <div className="flex min-w-0 flex-[2] flex-col justify-between self-stretch py-2">
        <div className="flex flex-col gap-2">
          <span className="text-5xl font-bold">Glodesk</span>
          <span className="text-base">Reimagining workspaces across Northwestern.</span>
        </div>
        <div className="flex flex-col gap-3">
          <span className="text-xs font-semibold tracking-[0.14em] uppercase opacity-70">Tap a pin</span>
          <div className="flex flex-col gap-1.5">
            {GLODESK_PINS.map((pin, i) => (
              <button
                key={pin.title}
                type="button"
                onMouseDown={stop}
                onMouseUp={stop}
                onClick={(e) => {
                  e.stopPropagation();
                  setActive(i);
                }}
                className="flex items-center gap-3 text-left text-lg font-bold"
                style={{ opacity: i === active ? 1 : 0.45, transition: "opacity 200ms", color: fg }}
              >
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs"
                  style={{
                    border: `2px solid ${fg}`,
                    backgroundColor: i === active ? fg : "transparent",
                    color: i === active ? "var(--background)" : fg,
                  }}
                >
                  {i + 1}
                </span>
                {pin.title}
              </button>
            ))}
          </div>
          <span className="text-lg leading-snug">{GLODESK_PINS[active].text}</span>
        </div>
      </div>
    </div>
  );
}

// `initialIndex` is the box a deep link (/limitus, /about, ...) opens on
// load; null on the plain home page.
export default function Home({ initialIndex = null }: { initialIndex?: number | null }) {
  // A visitor arriving on a box's own link skips the long opening sequence
  // and lands straight on the row, which then opens that box.
  const skipIntro = initialIndex !== null;
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [progress, setProgress] = useState(0);
  const [shrinkT, setShrinkT] = useState(0);
  // Opening sequence state. `dotsVisible` fades the background dot grid in
  // from a blank page (see the canvas's own style below). `squareExpanded`
  // flips the intro square's width/height transition from small to the
  // chrome box's exact size — its *position* (top) isn't React-driven at
  // all; the travel effect below writes el.style.top directly every frame
  // (same reasoning as the custom cursor elsewhere: a value React never
  // mentions in its own style object is one it will never reset, so the
  // two can't fight). `introPhase` gates which real content is visible:
  // "blank" is the pre-dots pause, then the square appears and plays out
  // its own pop/swim/expand during "intro", then the chrome box (border/bg
  // only) snaps in the instant that finishes (no transition on its own
  // opacity — it's an exact geometric match, nothing to visibly animate
  // there), then its button/progress-bar pop in during "chrome", then the
  // cards during "boxes".
  const [dotsVisible, setDotsVisible] = useState(skipIntro);
  const [squareExpanded, setSquareExpanded] = useState(skipIntro);
  const [introPhase, setIntroPhase] = useState<"blank" | "intro" | "chrome" | "boxes">(skipIntro ? "boxes" : "blank");
  // True once the cards' own pop-in transition has fully finished. Until
  // then the track needs a real (if numerically identity) `transform` to
  // animate through; once true, that's cleared entirely (see the track's
  // style below) — any specified transform value, even a no-op one, gives
  // position:fixed descendants a new containing block, which would break
  // the click-to-expand cards' math (computed relative to the viewport).
  const [cardsSettled, setCardsSettled] = useState(skipIntro);

  // Click-to-expand state. `expandedIndex` is which of the 6 cards (if any)
  // is expanded. `expandRect` is that card's on-screen rect *at the moment
  // it was clicked* — both the starting point to grow from and, on
  // collapse, the point to shrink back to. `expandGrown` is the two-phase
  // flip: false renders the card pinned to expandRect (so switching to
  // position:fixed causes zero visual jump), then a tick later flips true
  // to trigger the transition out to the full target size — collapsing
  // just flips it back to false and waits out the same transition before
  // clearing the other two.
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [expandRect, setExpandRect] = useState<{ top: number; left: number; width: number; height: number } | null>(
    null
  );
  const [expandGrown, setExpandGrown] = useState(false);
  // A CSS transition only animates a property change that happens *after*
  // the transition rule is already in effect — if a single React commit
  // both introduces `transition: transform 1500ms ...` for the first time
  // AND changes the value being transitioned, the browser starts a phantom
  // transition on that very first value (e.g. none -> the pinned start
  // offset) which then gets instantly retargeted back near its own start
  // by the *next* commit two frames later, net effect: no visible motion.
  // This flag keeps `transition` at "none" for that first pin-in-place
  // commit and only turns it on once the pinned frame has actually
  // painted, so the later grow/shrink value changes are the *first* change
  // the transition ever sees.
  const [expandTransitionReady, setExpandTransitionReady] = useState(false);
  // Gates the expanded-only content (e.g. a project's hero image) so it
  // only appears once the box has fully finished growing, and disappears
  // the instant a collapse is requested — never visible while the box
  // itself is mid-resize, which is what was reading as "content squishing
  // along with the box."
  const [expandSettled, setExpandSettled] = useState(false);
  // True from the moment a box is clicked until it's most of the way back
  // home: everything that isn't the expanded box is faded out meanwhile.
  const [fadeOthers, setFadeOthers] = useState(false);
  // A full-screen sheet in the page color. It's what makes a box change
  // (opening a box from its own link, following a link between boxes)
  // a quick fade out and in instead of replaying the grow animation. It
  // starts opaque on a deep link, so the page fades in already open.
  const [curtain, setCurtain] = useState(skipIntro);
  const swapBusyRef = useRef(false);
  // A box opened without the grow animation has no "click" rect to shrink
  // back to; its real slot is measured when it's first closed.
  const needsRectRefreshRef = useRef(false);
  // True only while the open box has its own history entry *made by this
  // page load* (opened by a click or by Forward). history.state can't tell us
  // that: it survives a reload, but the entry before it then belongs to the
  // previous page load, and stepping "back" into it reloads the whole site
  // (replaying the opening sequence).
  const pushedRef = useRef(false);
  const cardScaleRef = useRef(1);
  // The pending "now grow" / "now fade back in" timers, so closing in the
  // middle of an opening (or vice versa) can cancel the stale ones.
  const growTimerRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const unfadeTimerRef = useRef<number | null>(null);
  // Mirrors expandedIndex for the mousedown/mouseup listeners below, which
  // are set up once (empty deps) and would otherwise only ever see the
  // value from their first render.
  const expandedIndexRef = useRef<number | null>(null);
  useEffect(() => {
    expandedIndexRef.current = expandedIndex;
  }, [expandedIndex]);
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  // The currently in-flight theme reveal, if any — lets a new click skip it
  // early (see toggleTheme) instead of being blocked until it finishes on
  // its own, which read as a cooldown on rapid successive clicks.
  const activeTransitionRef = useRef<ReturnType<Document["startViewTransition"]> | null>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const fgRef = useRef<string>(INK);
  const introSquareRef = useRef<HTMLDivElement>(null);
  // Where the background dot grid should repel from during the intro —
  // the square's current center — instead of the real cursor. Read by the
  // dot-grid effect below; null once the intro is over, handing repulsion
  // back to the real mouse.
  const introRepelRef = useRef<{ x: number; y: number } | null>(null);
  // The custom cursor stays invisible until the whole sequence is done —
  // read by the cursor effect below instead of a React state, so showing
  // it doesn't need its own re-render.
  const introDoneRef = useRef(skipIntro);

  // Drives the entire opening sequence as one chain of absolute offsets
  // from mount. Deliberately ONE effect with no dependencies, not one per
  // phase: an earlier version split this up, keyed to `introPhase` so the
  // travel step could reach `introSquareRef` once the square existed — but
  // every phase change is itself triggered by a timer *inside* that same
  // effect, so each transition re-ran the effect and its cleanup canceled
  // whatever later timer hadn't fired yet (the cards were the last one in
  // the chain, so they silently never appeared). A single run scheduled
  // entirely up front has nothing to cancel itself.
  useEffect(() => {
    if (skipIntro) return;
    // Arriving by the browser's Back/Forward buttons (e.g. stepping back out
    // of a box after a reload) isn't a first visit — go straight to the
    // finished page instead of replaying the opening sequence.
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (nav?.type === "back_forward") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDotsVisible(true);
      setSquareExpanded(true);
      setIntroPhase("boxes");
      setCardsSettled(true);
      introDoneRef.current = true;
      return;
    }
    const squareAppearsAt = INTRO_DOTS_FADE_DELAY + INTRO_DOTS_FADE_DURATION + INTRO_PRE_SQUARE_DELAY;
    const travelStartsAt = squareAppearsAt + INTRO_SQUARE_POP_DURATION + INTRO_SQUARE_HOLD;
    const expandStartsAt = travelStartsAt + INTRO_TRAVEL_DURATION + INTRO_TRAVEL_HOLD;
    const chromeAt = expandStartsAt + INTRO_EXPAND_DURATION;
    const boxesAt = chromeAt + INTRO_CARDS_DELAY;

    let raf = 0;
    const startTop = window.innerHeight / 2 - LOGO_SIZE / 2;
    const centerX = window.innerWidth / 2;

    const startTravel = () => {
      const el = introSquareRef.current;
      if (!el) return;
      let travelStart = 0;
      const travel = (now: number) => {
        if (!travelStart) travelStart = now;
        const t = Math.min(1, (now - travelStart) / INTRO_TRAVEL_DURATION);
        const eased = easeInOutCubic(t);
        const top = startTop + (INTRO_MARK_TOP - startTop) * eased;
        el.style.top = `${top}px`;
        introRepelRef.current = { x: centerX, y: top + LOGO_SIZE / 2 };
        if (t < 1) raf = requestAnimationFrame(travel);
      };
      raf = requestAnimationFrame(travel);
    };

    const timers = [
      window.setTimeout(() => setDotsVisible(true), INTRO_DOTS_FADE_DELAY),
      window.setTimeout(() => {
        // Set the instant the square itself appears (not deferred until its
        // pop-in finishes and travel starts) — dots should react to it the
        // second it's on screen, not a beat later.
        introRepelRef.current = { x: centerX, y: startTop + LOGO_SIZE / 2 };
        setIntroPhase("intro");
      }, squareAppearsAt),
      window.setTimeout(startTravel, travelStartsAt),
      window.setTimeout(() => setSquareExpanded(true), expandStartsAt),
      window.setTimeout(() => {
        setIntroPhase("chrome");
        introRepelRef.current = null;
      }, chromeAt),
      window.setTimeout(() => {
        setIntroPhase("boxes");
        introDoneRef.current = true;
      }, boxesAt),
      window.setTimeout(() => setCardsSettled(true), boxesAt + INTRO_CARDS_POP_DURATION),
    ];
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chromeVisible = introPhase === "chrome" || introPhase === "boxes";
  const isDark = theme === "dark";
  const bg = isDark ? BG_DARK : BG_LIGHT;
  // Text/icon color for every box (dark ink in light mode, white in dark
  // mode) plus the cursor and background dot grid. Pastel box fills stay
  // fixed across themes, so this is what keeps their contents readable in
  // both — matching how the name box's own text already flipped.
  const fg = isDark ? WHITE : INK;
  // Name-box text specifically where it crosses the accent circle: the box's
  // own background color (beige in light mode, the dark page color in dark
  // mode), so it reads as a cutout through the circle rather than a separate
  // pure white/black.
  const coveredColor = bg;
  const coveredTextShadow = "none";
  // Light mode only: beige text alone vanishes on the pale yellow, so the
  // covered copy gets an outline in the same ink color as the name's own
  // text. paint-order puts the stroke behind the fill so it only grows the
  // glyphs outward instead of eating into the beige. The uncovered copy
  // gets the very same stroke (same color as its fill, so it just thickens
  // the letters) so the weight doesn't change where text crosses the circle.
  const coveredStroke = (em: number): React.CSSProperties =>
    isDark ? {} : { WebkitTextStroke: `${em}em ${INK}`, paintOrder: "stroke fill" };
  // Every box/button outline: black in light mode, white in dark mode — the
  // fixed-fill pastel boxes would lose their black outline against a dark
  // page background otherwise, same reasoning as the bg-blended boxes.
  const borderOnBg = isDark ? WHITE : BLACK;
  // `fg` text/icons on the pastel boxes are white in dark mode, and even
  // with the deeper dark-mode pastel fills below, a soft dark shadow (not a
  // color change) keeps that white reading crisply against every one of
  // them.
  const pastelTextShadow = isDark ? "0 1px 3px rgba(0,0,0,0.45)" : "none";
  const pastelIconShadow = isDark ? "drop-shadow(0 1px 2px rgba(0,0,0,0.45))" : "none";
  const pastelBlue = isDark ? PASTEL_BLUE_DARK : PASTEL_BLUE;
  const pastelRed = isDark ? PASTEL_RED_DARK : PASTEL_RED;
  const pastelGreen = isDark ? PASTEL_GREEN_DARK : PASTEL_GREEN;
  const pastelOrange = isDark ? PASTEL_ORANGE_DARK : PASTEL_ORANGE;
  const pastelYellow = isDark ? PASTEL_YELLOW_DARK : PASTEL_YELLOW;
  const pastelPeriwinkle = isDark ? PASTEL_PERIWINKLE_DARK : PASTEL_PERIWINKLE;
  const cardScale = 1 - shrinkT * (1 - MIN_CARD_SCALE);
  useEffect(() => {
    cardScaleRef.current = cardScale;
  }, [cardScale]);
  // The live gap between cards in the row — same eased value driving the
  // track's own `gap` below, reused wherever something else needs to match
  // that exact spacing (see the BorderX card's two placeholder rectangles).
  const trackGap = LARGE_GAP + shrinkT * (SMALL_GAP - LARGE_GAP);

  // The background dot grid reads color off a ref instead of the `fg`
  // prop directly so a theme toggle doesn't need to restart its rAF loop
  // (and lose every dot's current eased position) — it just picks up the
  // new color on the next frame.
  const isDarkRef = useRef(false);
  useEffect(() => {
    fgRef.current = fg;
    isDarkRef.current = isDark;
  }, [fg, isDark]);

  // A dot-grid texture that fills the empty space behind the boxes (the
  // boxes themselves are opaque, so it's naturally hidden underneath
  // them — no per-box exclusion math needed). Each dot eases away from
  // the real cursor within a radius, then eases back to its grid slot
  // once the cursor moves off — same repel-and-settle approach as the
  // background texture on andrew-yuan.com.
  useEffect(() => {
    const canvas = bgCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const GRID_SPACING = 28;
    const DOT_RADIUS = 1.5;
    const DOT_OPACITY = 0.35;
    // Dark mode swaps the dots for a square grid of lines built from the
    // very same points, so it bends away from the cursor the same way.
    const LINE_OPACITY = 0.2;
    const LINE_WIDTH = 1;
    const MOUSE_RADIUS = 110;
    const REPEL_FORCE = 26;
    const EASE = 0.1;

    let width = 0;
    let height = 0;
    let dots: { baseX: number; baseY: number; x: number; y: number }[] = [];
    // dots is column-major: index = column * gridRows + row.
    let gridCols = 0;
    let gridRows = 0;
    const mouse = { x: -1000, y: -1000 };
    let raf: number;

    const buildGrid = () => {
      const cols = Math.round(width / GRID_SPACING);
      const rows = Math.round(height / GRID_SPACING);
      const spanX = (cols - 1) * GRID_SPACING;
      const spanY = (rows - 1) * GRID_SPACING;
      const startX = (width - spanX) / 2;
      const startY = (height - spanY) / 2;
      dots = [];
      gridCols = 0;
      gridRows = 0;
      // Start at or past the top-left corner and run past the bottom-right
      // (in whole steps, so the centered layout is unchanged) so the grid
      // reaches every edge of the screen instead of stopping short of them.
      const firstX = startX - Math.ceil(startX / GRID_SPACING) * GRID_SPACING;
      const firstY = startY - Math.ceil(startY / GRID_SPACING) * GRID_SPACING;
      for (let x = firstX; x <= width + GRID_SPACING; x += GRID_SPACING) {
        gridCols++;
        gridRows = 0;
        for (let y = firstY; y <= height + GRID_SPACING; y += GRID_SPACING) {
          gridRows++;
          dots.push({ baseX: x, baseY: y, x, y });
        }
      }
    };

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildGrid();
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      const gridMode = isDarkRef.current;
      ctx.globalAlpha = gridMode ? LINE_OPACITY : DOT_OPACITY;
      ctx.fillStyle = fgRef.current;
      // During the intro, dots repel from the traveling square instead of
      // the real cursor — same field, just a different source point (and a
      // wider, slightly stronger radius/force — see INTRO_REPEL_RADIUS).
      // Before the intro's fully done and neither is set, dots shouldn't
      // react to anything — falling back to the real mouse here (which is
      // always tracked, invisible cursor or not) is what let dots visibly
      // repel from wherever the real pointer was even before the square
      // ever appeared.
      const introRepel = introRepelRef.current;
      const repelFrom = introRepel ?? (introDoneRef.current ? mouse : null);
      const repelRadius = introRepel ? INTRO_REPEL_RADIUS : MOUSE_RADIUS;
      const repelForce = introRepel ? INTRO_REPEL_FORCE : REPEL_FORCE;
      for (const dot of dots) {
        let targetX = dot.baseX;
        let targetY = dot.baseY;
        if (repelFrom) {
          const dx = repelFrom.x - dot.baseX;
          const dy = repelFrom.y - dot.baseY;
          const dist = Math.hypot(dx, dy);
          if (dist < repelRadius) {
            const ratio = (repelRadius - dist) / repelRadius;
            const angle = Math.atan2(dy, dx);
            const push = ratio * repelForce;
            targetX -= Math.cos(angle) * push;
            targetY -= Math.sin(angle) * push;
          }
        }
        dot.x += (targetX - dot.x) * EASE;
        dot.y += (targetY - dot.y) * EASE;
        if (!gridMode) {
          ctx.beginPath();
          ctx.arc(dot.x, dot.y, DOT_RADIUS, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (gridMode) {
        ctx.strokeStyle = fgRef.current;
        ctx.lineWidth = LINE_WIDTH;
        ctx.lineJoin = "round";
        ctx.beginPath();
        // Each line is a smooth curve through its displaced points (a
        // Catmull-Rom spline, drawn as cubic Béziers) instead of straight
        // segments between them — so a line bends in a round arc around the
        // cursor rather than kinking at each crossing. A line whose points
        // are still evenly spaced and in a row stays perfectly straight.
        const curve = (count: number, at: (i: number) => { x: number; y: number }) => {
          const first = at(0);
          ctx.moveTo(first.x, first.y);
          for (let i = 0; i < count - 1; i++) {
            const p0 = at(Math.max(i - 1, 0));
            const p1 = at(i);
            const p2 = at(i + 1);
            const p3 = at(Math.min(i + 2, count - 1));
            ctx.bezierCurveTo(
              p1.x + (p2.x - p0.x) / 6,
              p1.y + (p2.y - p0.y) / 6,
              p2.x - (p3.x - p1.x) / 6,
              p2.y - (p3.y - p1.y) / 6,
              p2.x,
              p2.y,
            );
          }
        };
        // Vertical lines: down each column.
        for (let c = 0; c < gridCols; c++) {
          curve(gridRows, (r) => dots[c * gridRows + r]);
        }
        // Horizontal lines: across each row.
        for (let r = 0; r < gridRows; r++) {
          curve(gridCols, (c) => dots[c * gridRows + r]);
        }
        ctx.stroke();
      }
      raf = requestAnimationFrame(render);
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", handleMouseMove);
    resize();
    raf = requestAnimationFrame(render);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  // The shrink-on-scroll effect resizes every card's real flex-basis, which
  // changes the track's total scrollWidth. A one-shot flip (even debounced
  // until scrolling paused) applied the whole resize as one large, sudden
  // width change, and doing that mid-gesture is what fought the browser's
  // own scroll physics and read as a stutter/reversal. Tying it directly to
  // scroll distance instead fixed that, but meant the shrink froze the
  // instant scrolling paused and its speed depended entirely on how fast
  // the user happened to scroll.
  //
  // This runs it as its own rAF-driven animation instead: crossing the
  // scroll threshold starts a fixed-duration, eased transition from the
  // current value to the target (0 or 1), which keeps playing every frame
  // regardless of whether scrolling continues, pauses, or stops — the
  // scroll gesture only ever triggers it, never drives it frame-by-frame,
  // so there's no per-event width jump for scroll physics to fight.
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    let target = 0;
    let current = 0;
    let raf: number | null = null;
    let anim: { from: number; to: number; start: number } | null = null;

    const step = (now: number) => {
      if (!anim) {
        raf = null;
        return;
      }
      const t = Math.max(0, Math.min(1, (now - anim.start) / SHRINK_DURATION));
      current = anim.from + (anim.to - anim.from) * easeInOutCubic(t);
      setShrinkT(current);
      if (t < 1) {
        raf = requestAnimationFrame(step);
      } else {
        anim = null;
        raf = null;
      }
    };

    const handleScroll = () => {
      const max = el.scrollWidth - el.clientWidth;
      const p = max > 0 ? el.scrollLeft / max : 0;
      setProgress(p);

      const nextTarget = el.scrollLeft > 6 ? 1 : 0;
      if (nextTarget !== target) {
        target = nextTarget;
        anim = { from: current, to: target, start: performance.now() };
        if (raf === null) {
          raf = requestAnimationFrame(step);
        }
      }
    };

    el.addEventListener("scroll", handleScroll);
    handleScroll();
    return () => {
      el.removeEventListener("scroll", handleScroll);
      if (raf !== null) cancelAnimationFrame(raf);
    };
  }, []);

  // Wheel/trackpad scrolling only drives the track natively when the
  // cursor is directly over it. We only want to step in for wheel events
  // elsewhere on the page (the fixed nav/toggle chrome up top) where
  // there's nothing scrollable to catch them — when the track itself is
  // under the cursor, leave it alone entirely so it keeps the browser's
  // own smooth, momentum-based native scrolling. Manually driving
  // scrollLeft on every event (the previous version did this for *all*
  // wheel events, not just the outside-the-track case) is what caused the
  // choppiness. It also picked deltaY over deltaX any time deltaY was
  // merely nonzero, which real trackpad swipes almost always have a tiny
  // bit of as incidental jitter — that's what briefly scrolled the wrong
  // way. Preferring whichever delta is actually dominant fixes that.
  useEffect(() => {
    const rootEl = rootRef.current;
    const trackEl = trackRef.current;
    if (!rootEl || !trackEl) return;
    const handleWheel = (e: WheelEvent) => {
      if (e.target instanceof Node && trackEl.contains(e.target)) return;
      // With a box open, the row behind it stays where it is.
      if (expandedIndexRef.current !== null) return;
      e.preventDefault();
      trackEl.scrollLeft +=
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    };
    rootEl.addEventListener("wheel", handleWheel, { passive: false });
    return () => rootEl.removeEventListener("wheel", handleWheel);
  }, []);

  // Custom cursor: position is tracked in refs and written straight to the
  // DOM every frame, not through React state — state/re-renders on every
  // mousemove would be needlessly expensive for something this
  // high-frequency. The lerp (current position easing toward the real
  // pointer position each frame) is what gives it the slight trailing lag
  // rather than snapping 1:1 to the mouse.
  //
  // The cursor is always a flat fg-colored dot (no mix-blend-mode, no
  // shape-merge filter — that liquid-glass approach didn't read well in
  // practice). Touching a [data-cursor-melt] element (actually inside its
  // box, not just near it) grows the cursor, and clicking shrinks it to
  // half of whatever its *current* size is (so it shrinks the same
  // proportionally whether it was already grown from contact or not),
  // rather than snapping to one fixed absolute size regardless of state.
  useEffect(() => {
    const cursorEl = cursorRef.current;
    if (!cursorEl) return;

    // Queried once: the set of melt targets doesn't change at runtime.
    const meltTargets = Array.from(document.querySelectorAll("[data-cursor-melt]"));

    const targetPos = { x: -100, y: -100 };
    const currentPos = { x: -100, y: -100 };
    let isDown = false;
    let currentScale = 1;
    let currentOpacity = 1;
    // True once the real pointer has left the document (top/bottom/either
    // side, e.g. into browser chrome) — drives a fade rather than moving
    // targetPos, which used to teleport the cursor to a fixed corner point
    // and made it visibly glide/shoot there every time.
    let isOutside = false;
    let raf: number;

    const handleMouseMove = (e: MouseEvent) => {
      targetPos.x = e.clientX;
      targetPos.y = e.clientY;
      isOutside = false;
    };
    const handleMouseDown = () => {
      isDown = true;
    };
    const handleMouseUp = () => {
      isDown = false;
    };
    const handleMouseLeave = () => {
      isOutside = true;
    };
    const handleMouseEnter = () => {
      isOutside = false;
    };

    const loop = () => {
      currentPos.x += (targetPos.x - currentPos.x) * CURSOR_LERP;
      currentPos.y += (targetPos.y - currentPos.y) * CURSOR_LERP;

      // Hard containment check, not distance/proximity — it should grow
      // exactly when the cursor actually touches a target's box, never
      // before. (Proximity-based growth was a leftover from the earlier
      // goo-merge design, which needed an "approaching" lead-in; without
      // that, growing before actual contact just reads as a glitch.)
      //
      // Tests the cursor's own square footprint against the target's rect
      // (an AABB overlap, not a point-in-rect test against currentPos
      // alone) — the cursor is a visible CURSOR_SIZE square, not a single
      // pixel, so it should register contact the instant any part of that
      // square touches the target, same as it'd look to the eye, rather
      // than waiting for its exact center to cross the boundary.
      const half = CURSOR_SIZE / 2;
      let isOverTarget = false;
      for (const el of meltTargets) {
        if (el.closest("[data-chrome-hidden]")) continue;
        const rect = el.getBoundingClientRect();
        if (
          currentPos.x + half >= rect.left &&
          currentPos.x - half <= rect.right &&
          currentPos.y + half >= rect.top &&
          currentPos.y - half <= rect.bottom
        ) {
          isOverTarget = true;
          break;
        }
      }
      const baseScale = isOverTarget ? 1.4 : 1;
      const targetScale = isDown ? baseScale * CURSOR_CLICK_SCALE : baseScale;
      // Eased toward the target instead of applied directly — snapping
      // straight to it read as an abrupt jump rather than a resize. Shrink
      // and grow ease at different rates (see the constants above).
      const scaleLerp = targetScale < currentScale ? SCALE_LERP_DOWN : SCALE_LERP_UP;
      currentScale += (targetScale - currentScale) * scaleLerp;
      cursorEl.style.transform = `translate(${currentPos.x}px, ${currentPos.y}px) translate(-50%, -50%) scale(${currentScale})`;

      const targetOpacity = isOutside || !introDoneRef.current ? 0 : 1;
      currentOpacity += (targetOpacity - currentOpacity) * OPACITY_LERP;
      cursorEl.style.opacity = String(currentOpacity);

      raf = requestAnimationFrame(loop);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);
    document.addEventListener("mouseleave", handleMouseLeave);
    document.addEventListener("mouseenter", handleMouseEnter);
    raf = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
      document.removeEventListener("mouseleave", handleMouseLeave);
      document.removeEventListener("mouseenter", handleMouseEnter);
      cancelAnimationFrame(raf);
    };
  }, []);

  // A press-down shrink on click for every [data-cursor-melt] box/button
  // (cards, the theme toggle) — one delegated listener rather than a
  // handler on each element, reusing the same tag set the cursor effect
  // above uses to find its targets. It shrinks on mousedown and *holds*
  // there, expanding back only on mouseup, however long the press lasts.
  //
  // Release used to always target scale(1) — the true base size — no
  // matter what, on the theory that handing back to CSS's own :hover
  // transition afterward (via the onfinish->cancel below) would reassert
  // the grown size if still hovering. In practice the 150ms release
  // animation plays down to base *first*, and only reaches the hover size
  // after that finishes and gets cancelled — a visible two-step landing
  // that read as "stuck small" if anything interrupted the handoff. Release
  // now checks :hover directly and animates straight to whichever size is
  // actually correct — the hover-grown size if the cursor's still over it,
  // base otherwise — so there's exactly one motion, not two.
  useEffect(() => {
    const PRESS_SCALE = 0.91;

    // Animates the standalone `scale` property, not `transform` — Tailwind
    // v4's hover:scale-* utilities set *that* property (a separate,
    // composable one in modern CSS, alongside translate/rotate/transform),
    // not transform. Animating transform instead (the original approach)
    // meant this was never actually overriding the CSS hover-scale at all;
    // the two composed multiplicatively — a mousedown while hovering (CSS
    // scale: 1.12) animating transform down to scale(0.91) rendered at
    // 1.12 * 0.91 ≈ 1.02, i.e. barely different from the hover size, which
    // is why presses read as unreliable/unreactive specifically while
    // hovering. Reads the element's *current* computed scale before
    // touching any animation on it — cancelling an existing animation
    // first would snap it back to the CSS-only value, losing whatever
    // mid-shrink (or mid-release) point it was actually showing.
    const animateScaleTo = (el: HTMLElement, target: number) => {
      const current = getComputedStyle(el).scale;
      for (const a of el.getAnimations()) a.cancel();
      return el.animate(
        [{ scale: current === "none" ? "1" : current }, { scale: `${target}` }],
        { duration: 150, easing: "ease-out", fill: "forwards" }
      );
    };

    let pressed: { el: HTMLElement } | null = null;
    // A card becomes a candidate to expand on mousedown, but only actually
    // opens on mouseup over that same element — a real "press and release",
    // not a press-and-drag-away. The rect is captured right here, before
    // animateScaleTo below has a chance to touch `scale`, so it's always the
    // card's true rest-size box — measuring it any later (e.g. from the
    // click handler this used to use) could catch it mid-press-shrink and
    // grow the expanded box from the wrong size/position.
    let expandCandidate: { el: HTMLElement; index: number; rect: DOMRect } | null = null;

    const handleMouseDown = (e: MouseEvent) => {
      if (!(e.target instanceof Element)) return;
      const el = e.target.closest("[data-cursor-melt]");
      if (!(el instanceof HTMLElement)) return;

      const cardIndexAttr = el.dataset.cardIndex;
      expandCandidate =
        cardIndexAttr !== undefined && expandedIndexRef.current === null
          ? { el, index: Number(cardIndexAttr), rect: el.getBoundingClientRect() }
          : null;

      // An expanded card is just a page now: pressing inside it does
      // nothing (it closes via its X button, a click outside, or Escape).
      // Buttons inside match their own closer [data-cursor-melt].
      if (cardIndexAttr !== undefined && Number(cardIndexAttr) === expandedIndexRef.current) return;

      animateScaleTo(el, PRESS_SCALE);
      pressed = { el };
    };
    const handleMouseUp = (e: MouseEvent) => {
      if (pressed) {
        const { el } = pressed;
        const hoverScale = el === toggleBtnRef.current ? TOGGLE_HOVER_SCALE : CARD_HOVER_SCALE;
        const target = el.matches(":hover") ? hoverScale : 1;
        const release = animateScaleTo(el, target);
        release.onfinish = () => release.cancel();
        pressed = null;
      }

      const upEl = e.target instanceof Element ? e.target.closest("[data-cursor-melt]") : null;
      const upIndexAttr = upEl instanceof HTMLElement ? upEl.dataset.cardIndex : undefined;

      if (upIndexAttr !== undefined && Number(upIndexAttr) === expandedIndexRef.current) {
        // Released inside the already-expanded card — closing is the X
        // button's (or the backdrop's) job, not the card body's.
      } else if (expandCandidate && upEl === expandCandidate.el) {
        const { el, index, rect } = expandCandidate;
        // The release animation just kicked off above (if this card was the
        // pressed one) targets a `scale` around 1 — belt-and-suspenders
        // cancel of it here too, since letting a leftover hover/press scale
        // keep easing on the same element while it's also mid-flight to its
        // new size is exactly the kind of thing that could visually read as
        // growing from the wrong spot. Cancelling (not also setting
        // `el.style.scale` directly) matters: an inline style sticks around
        // forever once set outside React's own style prop, which is exactly
        // what happened here before — it silently broke this card's hover
        // grow for good after its first expand, since an inline style beats
        // the CSS hover class no matter what. Cancelling an animation just
        // reverts to whatever the stylesheet already says, hover included.
        for (const a of el.getAnimations()) a.cancel();

        expandCard(index, rect);
        window.history.pushState({ card: index }, "", cardPath(index));
        pushedRef.current = true;
        document.title = cardDocumentTitle(index);
      }
      expandCandidate = null;
    };

    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  // Opens box `index`, growing it from `rect` (its on-screen rect right now).
  // Used by a click on a box, by browser back/forward, and by a deep link.
  function expandCard(
    index: number,
    rect: { top: number; left: number; width: number; height: number }
  ) {
    // Every other card slides by *exactly* the same distance the
    // expanding card's own nearest edge travels — not "just far enough
    // to clear it" — so the gap between that edge and the card it's
    // pushing is the same natural flex gap at every instant of the
    // animation, not just once it lands. (Both groups still move as
    // one rigid block, preserving whatever spacing already existed
    // between cards further down the line — nothing here needs to
    // touch their gaps at all, only shift the whole block by the same
    // fixed amount.)
    setFadeOthers(true);
    setExpandRect({ top: rect.top, left: rect.left, width: rect.width, height: rect.height });
    setExpandedIndex(index);
    setExpandGrown(false);
    setExpandSettled(false);
    // This first commit pins the card at its real starting rect with
    // no transition (see the expandTransitionReady comment) — the
    // transition only turns on, and the size/position only changes to
    // the target, two frames later, once that pinned frame has had a
    // chance to actually paint.
    setExpandTransitionReady(false);
    // The grow waits out the fade, so the clicked box is alone on screen
    // by the time it starts moving.
    for (const t of [growTimerRef.current, settleTimerRef.current, unfadeTimerRef.current]) {
      if (t !== null) window.clearTimeout(t);
    }
    growTimerRef.current = window.setTimeout(() => {
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          setExpandTransitionReady(true);
          setExpandGrown(true);
          settleTimerRef.current = window.setTimeout(() => setExpandSettled(true), EXPAND_DURATION);
        })
      );
    }, FADE_DURATION);
  }

  // Click-to-expand open/close for the cards is driven by the native
  // mousedown/mouseup listeners above (see the state comment near
  // expandedIndex) — that's what lets opening measure the card's rect
  // before the press-shrink touches its scale, and lets it trigger
  // specifically on release rather than on the synthetic click event.
  // This is only for the other two ways to close: the backdrop and Escape.
  function collapseExpanded() {
    if (expandedIndexRef.current === null) return;
    if (needsRectRefreshRef.current) {
      needsRectRefreshRef.current = false;
      const slot = document
        .querySelector<HTMLElement>(`[data-card-index="${expandedIndexRef.current}"]`)
        ?.parentElement?.getBoundingClientRect();
      if (slot) {
        // The slot is the box's resting place, minus the vertical squash the
        // row applies while it's scrolled (see slotStyle).
        const scale = cardScaleRef.current;
        setExpandRect({
          top: slot.top + (slot.height * (1 - scale)) / 2,
          left: slot.left,
          width: slot.width,
          height: slot.height * scale,
        });
      }
    }
    for (const t of [growTimerRef.current, settleTimerRef.current, unfadeTimerRef.current]) {
      if (t !== null) window.clearTimeout(t);
    }
    setExpandSettled(false);
    setExpandGrown(false);
    // The rest fades back in over the last stretch of the shrink, so it's
    // fully there just as the box lands.
    unfadeTimerRef.current = window.setTimeout(
      () => setFadeOthers(false),
      Math.max(0, EXPAND_DURATION - FADE_DURATION - 40)
    );
    window.setTimeout(() => {
      setExpandedIndex(null);
      setExpandRect(null);
      setExpandTransitionReady(false);
    }, EXPAND_DURATION);
  }

  // Closing from the UI (X button, backdrop, Escape). A box opened by a click
  // pushed its own history entry, so closing steps back out of it — which is
  // also what the browser's Back button does, so both land in the popstate
  // handler below. A box opened straight from a link has no such entry, so
  // its URL is just rewritten to the home page.
  function requestClose() {
    if (expandedIndexRef.current === null) return;
    if (pushedRef.current) {
      window.history.back();
    } else {
      window.history.replaceState({}, "", "/");
      document.title = cardDocumentTitle(null);
      collapseExpanded();
    }
  }

  // Opens box `index` with no grow animation, already full size — used while
  // the curtain hides the screen. Brings the box's slot into view behind the
  // overlay too, so closing it later has somewhere sensible to shrink to.
  function openCardInstantly(index: number) {
    for (const t of [growTimerRef.current, settleTimerRef.current, unfadeTimerRef.current]) {
      if (t !== null) window.clearTimeout(t);
    }
    const track = trackRef.current;
    const el = document.querySelector<HTMLElement>(`[data-card-index="${index}"]`);
    if (track && index === 0) track.scrollLeft = 0;
    else if (track && el) track.scrollLeft += el.getBoundingClientRect().left - 48;
    setExpandRect({ top: 0, left: 0, width: window.innerWidth, height: window.innerHeight });
    setExpandedIndex(index);
    setExpandGrown(true);
    setExpandSettled(true);
    setFadeOthers(true);
    // No transition for this commit (it would animate the border radius and
    // color from the collapsed values); switched on a couple of frames later
    // so closing the box afterwards still animates.
    setExpandTransitionReady(false);
    needsRectRefreshRef.current = true;
    requestAnimationFrame(() => requestAnimationFrame(() => setExpandTransitionReady(true)));
  }

  // Switches to another box through the curtain: fade to the page color, swap
  // while nothing's visible, fade the new box in.
  function fadeSwap(next: number, updateHistory: boolean) {
    if (swapBusyRef.current || expandedIndexRef.current === next) return;
    swapBusyRef.current = true;
    setCurtain(true);
    window.setTimeout(() => {
      openCardInstantly(next);
      if (updateHistory) {
        // Replace rather than push, so Back/X from here still return home.
        window.history.replaceState(pushedRef.current ? { card: next } : {}, "", cardPath(next));
      }
      document.title = cardDocumentTitle(next);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          setCurtain(false);
          swapBusyRef.current = false;
        })
      );
    }, CURTAIN_DURATION);
  }

  // The bar's "Work": slide the row to the first work box. The target is
  // where that box ends up once the row has shrunk from being scrolled.
  function showWork() {
    trackRef.current?.scrollTo({ left: CARD_WIDTH * MIN_CARD_SCALE + SMALL_GAP, behavior: "smooth" });
  }

  function showStart() {
    trackRef.current?.scrollTo({ left: 0, behavior: "smooth" });
  }

  // The bar's "About": the name box may be scrolled away, so fade across to
  // it rather than growing it from off screen.
  function openAbout() {
    if (swapBusyRef.current || expandedIndexRef.current !== null) return;
    swapBusyRef.current = true;
    setCurtain(true);
    window.setTimeout(() => {
      openCardInstantly(0);
      window.history.pushState({ card: 0 }, "", cardPath(0));
      pushedRef.current = true;
      document.title = cardDocumentTitle(0);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          setCurtain(false);
          swapBusyRef.current = false;
        })
      );
    }, CURTAIN_DURATION);
  }

  // The bar's "Work" from the About page: fade across to the home page,
  // already slid along to the work boxes.
  function leaveAboutForWork() {
    if (swapBusyRef.current) return;
    swapBusyRef.current = true;
    setCurtain(true);
    window.setTimeout(() => {
      for (const t of [growTimerRef.current, settleTimerRef.current, unfadeTimerRef.current]) {
        if (t !== null) window.clearTimeout(t);
      }
      setExpandedIndex(null);
      setExpandRect(null);
      setExpandGrown(false);
      setExpandSettled(false);
      setExpandTransitionReady(false);
      setFadeOthers(false);
      needsRectRefreshRef.current = false;
      window.history.pushState({}, "", "/");
      pushedRef.current = false;
      document.title = cardDocumentTitle(null);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          trackRef.current?.scrollTo({ left: CARD_WIDTH * MIN_CARD_SCALE + SMALL_GAP, behavior: "instant" });
          setCurtain(false);
          swapBusyRef.current = false;
        })
      );
    }, CURTAIN_DURATION);
  }

  // Browser back/forward (and the URL generally) drives the open box, and
  // <CardLink>s ask for a box through the "open-card" event.
  useEffect(() => {
    const handlePopState = () => {
      const target = cardIndexFromPath(window.location.pathname);
      document.title = cardDocumentTitle(target);
      if (target === null) {
        pushedRef.current = false;
        collapseExpanded();
      } else if (expandedIndexRef.current === null && !(target === 0 && (trackRef.current?.scrollLeft ?? 0) > 6)) {
        const el = document.querySelector<HTMLElement>(`[data-card-index="${target}"]`);
        if (el) expandCard(target, el.getBoundingClientRect());
        // Only a Forward step lands here, onto an entry this page load made.
        pushedRef.current = true;
      } else {
        fadeSwap(target, false);
      }
    };
    const handleOpenCard = (e: Event) => {
      fadeSwap((e as CustomEvent<number>).detail, true);
    };
    window.addEventListener("popstate", handlePopState);
    window.addEventListener("open-card", handleOpenCard);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("open-card", handleOpenCard);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Arriving on a box's own link: the page loads already open, and just fades
  // in (no grow animation). Runs before the first paint, so the closed row
  // never flashes.
  useLayoutEffect(() => {
    if (initialIndex === null) return;
    // Intentional: opening before the first paint is the whole point.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    openCardInstantly(initialIndex);
    requestAnimationFrame(() => requestAnimationFrame(() => setCurtain(false)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Escape closes an expanded card the same way clicking the backdrop does.
  useEffect(() => {
    if (expandedIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expandedIndex]);

  // The expanded card's own style: fixed at its captured rect (wherever
  // that actually is — even mostly off-screen, if it was clicked mid-
  // scroll) until expandGrown flips, then transitions to the same target
  // every time (see computeExpandTarget) — top/left/width/height all move
  // together on one shared duration+easing. Since each of those four
  // interpolates linearly (independently) from its own start to its own
  // end value, the box's *center* — left+width/2, top+height/2 — is
  // itself just a linear combination of two linear functions of time, so
  // it automatically traces a straight line from the start rect's center
  // to the target's center for free, without needing a separate
  // translate/scale calculation: this is plain layout, not a transform,
  // so nothing inside the card (text, the hero image) ever gets visually
  // stretched by a non-uniform scale — it just reflows crisply as the box
  // resizes, the same as a normal responsive resize.
  //
  // Animating these layout properties directly on a freshly-`fixed`
  // element was tried before and abandoned as unreliable — but the real
  // cause wasn't the properties or the fresh `position: fixed`, it was
  // `transition` being introduced in the very same commit as the first
  // value change (see expandTransitionReady above): that phantom
  // transition, not a browser limitation on animating layout props, is
  // what made it "skip straight to the end." With that actually fixed,
  // plain top/left/width/height is simpler and doesn't warp content, so
  // it's back.
  function getExpandStyle(index: number): React.CSSProperties {
    if (expandedIndex !== index || !expandRect) return {};
    const target = computeExpandTarget();
    const rect = expandGrown
      ? { top: target.targetTop, left: target.targetLeft, width: target.targetWidth, height: target.targetHeight }
      : expandRect;
    return {
      position: "fixed",
      zIndex: 50,
      margin: 0,
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
      // cardBox still carries hover:scale-[1.035] — irrelevant most of the
      // time since a mouse can't "hover" a full-viewport-ish panel in any
      // meaningful sense, but the cursor is still sitting wherever it was
      // clicked, which is now *inside* the grown card, so that hover rule
      // stays matched and was quietly inflating the final size by another
      // 3.5% on top of the real target. An inline value wins over the
      // class either way, so pin it off for as long as this card is expanded.
      scale: 1,
      // 24 is rounded-3xl; both fade out as the box fills the screen.
      borderRadius: expandGrown ? 0 : 24,
      borderColor: expandGrown ? "transparent" : borderOnBg,
      transition: expandTransitionReady
        ? ["top", "left", "width", "height", "border-radius", "border-color"]
            .map((prop) => `${prop} ${EXPAND_DURATION}ms ${EXPAND_EASING}`)
            .join(", ")
        : "none",
    };
  }

  // Uses the real View Transition API: it snapshots the page before and
  // after the theme flips, then lets us mask the "after" snapshot with a
  // growing soft-edged circle. That's why colors change progressively as
  // the boundary sweeps past — the whole page (text, borders, everything)
  // already exists in its new colors underneath, just masked out beyond
  // the reveal radius. An overlay-div approach can't do this: it can only
  // animate a flat background color, so foreground content has to snap to
  // its new color all at once instead of changing as the sweep passes it.
  //
  // The mask-image formula itself lives in globals.css as a static rule
  // referencing --reveal-x/--reveal-y/--reveal-radius (the last registered
  // via @property so it's a real animatable <length>). We only ever animate
  // that one numeric custom property here — the browser recomputes the
  // gradient natively every frame. The earlier version animated between two
  // full gradient() strings via the Web Animations API, which browsers
  // don't reliably tween smoothly; that mismatch was the actual source of
  // the choppiness, not the transition type or the blur.
  function toggleTheme() {
    // A previous reveal blocked new clicks until it finished entirely
    // (~REVEAL_DURATION+), which read as a cooldown on rapid successive
    // presses. Skipping it instead — jumping it straight to its end state —
    // is what the View Transition API is actually for here: it's a real,
    // documented way to end one early so a new one can start immediately.
    if (activeTransitionRef.current) {
      activeTransitionRef.current.skipTransition();
    }

    // document.startViewTransition (below) snapshots the button's *current*
    // rendered state synchronously, before its callback even runs. The
    // click-shrink effect's release animation is still playing at this
    // point (mouseup fires, then click, only a moment later) — if left
    // alone, the snapshot would freeze on the button still shrunk, and
    // since that snapshot is what's actually visible for the whole reveal
    // (the live DOM keeps animating underneath, unseen), the button would
    // look stuck shrunk for the entire transition instead of expanding
    // back. Cancelling it here jumps straight to its resting size so the
    // snapshot — and the "expand back" the user actually sees — is correct.
    if (toggleBtnRef.current) {
      for (const a of toggleBtnRef.current.getAnimations()) a.cancel();
    }

    const btnRect = toggleBtnRef.current?.getBoundingClientRect();
    const x = btnRect ? btnRect.left + btnRect.width / 2 : window.innerWidth / 2;
    const y = btnRect ? btnRect.top + btnRect.height / 2 : 0;

    const root = document.documentElement;
    root.style.setProperty("--reveal-x", `${x}px`);
    root.style.setProperty("--reveal-y", `${y}px`);
    root.style.setProperty("--reveal-radius", "0px");

    // The functional updater form, not `theme === "light" ? "dark" :
    // "light"` computed once up front — that read `theme` from this call's
    // own closure, captured at whatever render created it. Rapid clicks
    // firing faster than a re-render all shared that same stale snapshot,
    // so every one of them computed the *same* target instead of actually
    // toggling back and forth — e.g. four quick clicks landing on dark
    // instead of cycling back to light. The updater form always applies to
    // React's latest pending value regardless of timing.
    const flipTheme = () => setTheme((prev) => (prev === "light" ? "dark" : "light"));

    if (typeof document.startViewTransition !== "function") {
      flipTheme();
      return;
    }

    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = document.startViewTransition(() => {
      flushSync(flipTheme);
    });
    activeTransitionRef.current = transition;

    transition.finished.finally(() => {
      // Only clear if this is still the active one — a newer transition's
      // own finally may have already replaced it (or, after a skip, will
      // run before this stale one's cleanup does).
      if (activeTransitionRef.current === transition) {
        activeTransitionRef.current = null;
      }
      root.style.removeProperty("--reveal-x");
      root.style.removeProperty("--reveal-y");
      root.style.removeProperty("--reveal-radius");
    });

    transition.ready
      .then(() => {
        root.animate(
          [{ "--reveal-radius": "0px" }, { "--reveal-radius": `${maxRadius}px` }],
          {
            duration: REVEAL_DURATION,
            easing: REVEAL_EASING,
            pseudoElement: "::view-transition-new(root)",
            fill: "forwards",
          }
        );
      })
      .catch(() => {
        // Transition was skipped/aborted (e.g. tab hidden mid-flight, or a
        // newer click calling skipTransition() on this one) — cleanup still
        // runs via transition.finished above either way.
      });
  }

  const activeCount = Math.round(
    Math.max(0, Math.min(1, progress)) * PEAKS.length
  );

  // `isolate` (CSS `isolation: isolate`) gives every card its own stacking
  // context regardless of position/z-index, so each card's own internal
  // z-10/z-20 decorative layers (the name box's clip-path text, etc.) stay
  // scoped to that card no matter what happens to the track's — removing
  // the track's own z-index below was the fix for the expand overlay's
  // real stacking bug, and this is what keeps that change from letting
  // unrelated internal z-index values leak into the global stacking order.
  const cardBox =
    "isolate h-full w-full flex flex-col rounded-3xl border-[3px] p-10 transition-transform duration-200 ease-out hover:scale-[1.035]";

  // Real layout shrink (flexBasis), not just a cosmetic transform: scaling
  // a fixed-width slot visually without changing its actual width leaves
  // the original full-size gap between neighbors once it's smaller. The
  // vertical shrink stays a transform (scaleY) since there's no "next row"
  // for that to leave a gap against — it's a single horizontal row.
  // No CSS transition here on purpose: cardScale already updates every
  // scroll event, directly off scrollLeft, so the DOM value should match
  // the current scroll position exactly — a transition would just lag
  // behind a value that's already changing continuously.
  // `index` lets the expanded card's own slot drop its transform entirely
  // (rather than just leaving it at the numerically-identity scaleY(1)) —
  // any specified transform value, even a no-op one, gives a fixed-position
  // child a new containing block instead of the viewport, which would break
  // the click-to-expand math for that one card specifically. Its own real
  // layout footprint stays exactly as it was — it's not growing in the
  // flex row, it's a fixed-position overlay floating above it (see
  // getExpandStyle) — so there's nothing here for it to grow *into*.
  //
  // Every *other* slot slides sideways, away from whichever one is
  // expanded, while it's expanded — purely a cosmetic transform on top of
  // their normal flex layout, not a real reflow of the row. A real
  // flex-basis grow on the expanding slot was tried first, matched with
  // snapping the track's scrollLeft to keep earlier cards pushed too, and
  // that combination was the actual source of the reported glitchiness:
  // the scrollLeft snap is an instant DOM mutation racing the React state
  // update that turns the card into a fixed overlay, and any tiny
  // ordering slip between the two showed up as a visible jump. A plain
  // transform on the untouched siblings can't race anything — there's
  // only one thing changing.
  const slotStyle = (baseWidth: number, index: number): React.CSSProperties => {
    // Explicit width alongside flexBasis (and no grow/shrink): Safari sizes
    // an auto-width flex container (the group wrappers below) from its
    // items' content, ignoring flex-basis, which collapsed the groups and
    // made their cards overlap. A hard width is the same in every engine.
    const fixed: React.CSSProperties = {
      flex: `0 0 ${baseWidth * cardScale}px`,
      width: baseWidth * cardScale,
      minWidth: baseWidth * cardScale,
    };
    if (expandedIndex === index) {
      return fixed;
    }
    return {
      ...fixed,
      transform: `scaleY(${cardScale})`,
      opacity: fadeOthers ? 0 : 1,
      transition: expandedIndex !== null ? `opacity ${FADE_DURATION}ms ease-out` : undefined,
    };
  };

  // Explicit pixel width for a group of `count` slots (see slotStyle).
  const groupWidth = (count: number): React.CSSProperties => {
    const w = count * CARD_WIDTH * cardScale + (count - 1) * trackGap;
    return { flex: `0 0 ${w}px`, width: w, minWidth: w };
  };

  // The scroll-shrink squash above is a non-uniform `scaleY` on a card's
  // slot wrapper, which visibly warps any content inside it (text reads as
  // flattened, images/logos as stretched) since a transform applies to
  // every descendant regardless of what it's showing. Any piece of a
  // card's own content that should stay visually crisp at every scroll
  // position — not just the logos — carries this inverse scale to cancel
  // it out exactly. No-op while *this* card is the expanded one, since its
  // slot carries no such transform then (see slotStyle).
  const unstretch = (index: number): React.CSSProperties => ({
    transform: expandedIndex === index ? undefined : `scaleY(${1 / cardScale})`,
  });

  // The intro heading is the one piece of text that can actually overflow
  // its box, rather than just look squashed: it's a fixed 76px regardless
  // of the card's own (real, layout) width, so shrinking that width on
  // scroll left it wrapping onto more lines than the box's fixed height
  // has room for, clipped by the card's overflow-hidden. Shrinking the
  // font-size by the same fraction as the card's width keeps it wrapping
  // the same way it always did, at every scroll position — and since that
  // shrinks both axes of each glyph equally while the ambient scaleY
  // squash above only touches one, cancelling that squash the same way
  // `unstretch` does nets out to the text simply being smaller, not warped.
  //
  // Expanding card 0 retires that squash-cancelling job and gives the
  // group a second one: sliding from dead-center (its normal resting spot)
  // up to a fixed perch near the top of the box, on release sliding back
  // down. It's absolutely positioned (not just left as a centered flex
  // child) specifically so `top`/`transform` are things a CSS transition
  // can actually animate — `justify-content` can't be. `expandGrown`, not
  // `expandedIndex`, gates the "up" position so the slide rides the same
  // 1500ms as the box's own grow/shrink, in step with it rather than
  // ahead of or behind it; `expandTransitionReady` gates the transition
  // itself for the same phantom-transition reason documented above
  // `expandTransitionReady`'s own declaration.
  const introExpanding = expandedIndex === 0;
  const introShiftUp = introExpanding && expandGrown;
  const introGroupStyle: React.CSSProperties = {
    // 40, matching p-10 — both ancestors (the card itself, and the z-20
    // overlay's own wrapper) carry p-10, but an absolutely positioned
    // child is positioned against its containing block's *padding box*,
    // whose edges sit right at the border, padding included in the box
    // but not offset from — so left/right/top: 0 here would land flush
    // with the border, skipping the padding it looks like it should
    // already account for. Repeating the 40 is what actually reproduces
    // it. The shifted-up top gets a further 44 (84 total) to clear the
    // chrome pill straddling the box's top border — more than the plain
    // 32 other cards' own (normal-flow, correctly-padded) expanded
    // content adds on top of *their* padding, since 40+32 alone still
    // landed the name half a line under the pill.
    position: "absolute",
    left: 40,
    right: 40,
    top: introShiftUp ? 112 : "50%",
    transform: introShiftUp
      ? "translateY(0)"
      : introExpanding
        ? "translateY(-50%)"
        : `translateY(-50%) scaleY(${1 / cardScale})`,
    transition: expandTransitionReady
      ? `top ${EXPAND_DURATION}ms ${EXPAND_EASING}, transform ${EXPAND_DURATION}ms ${EXPAND_EASING}`
      : "none",
  };
  const introLeadStyle: React.CSSProperties =
    introExpanding ? {} : { fontSize: 34 * cardScale };
  // Open, the name is one line about 5.8em wide, so it shrinks on narrow
  // screens instead of running off the edge.
  const introNameStyle: React.CSSProperties = introExpanding
    ? { fontSize: "min(124px, calc((100vw - 80px) / 5.9))" }
    : { fontSize: 124 * cardScale };
  const introSubStyle: React.CSSProperties =
    introExpanding ? {} : { fontSize: 34 * cardScale };

  // "Wan." sits under "Stanley" while the box is closed and beside it once
  // open. Rather than letting the line wrap (which flips the moment the
  // growing box is wide enough), the name is always one unwrapped line and
  // "Wan." is slid between the two spots with a transform driven by --ip —
  // the same registered, transitioned number that sweeps the yellow circle —
  // so the two move together. The h1's height follows --ip too (two lines
  // closed, one open) so what's below it tracks the move. The slide's
  // horizontal distance is "Wan."'s natural offset in the one-line layout,
  // in em so it stays right at any card scale; measured once the font is in.
  const [wanDx, setWanDx] = useState(0);
  const wanRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const el = wanRef.current;
      const h1 = el?.parentElement;
      if (!el || !h1) return;
      const fs = parseFloat(getComputedStyle(h1).fontSize);
      if (fs > 0) setWanDx(el.offsetLeft / fs);
    };
    measure();
    document.fonts?.ready.then(measure);
  }, []);
  const renderIntroName = (ref?: React.Ref<HTMLSpanElement>) => (
    <h1
      className="relative m-0 text-[124px] leading-[0.88] font-bold tracking-tighter whitespace-nowrap"
      style={{
        ...introNameStyle,
        ...coveredStroke(0.04),
        height: "calc(0.88em * (2 - var(--ip)))",
      }}
    >
      Stanley{" "}
      <span
        ref={ref}
        className="inline-block"
        style={{
          transform: `translate(calc((1 - var(--ip)) * ${-wanDx}em), calc((1 - var(--ip)) * 0.88em))`,
        }}
      >
        Wan.
      </span>
    </h1>
  );

  // The logo: an S whose two ends reach out to meet the ring around it, on
  // the yellow circle. The yellow stops under the middle of the ring so none
  // of it shows outside the outline. The ring's outer edge is the mark's edge
  // (the scale takes it from 44.5 units out to 50). In dark mode the ring is
  // white like every other outline, while the S stays dark on the yellow.
  const logoMark = (
    <svg
      width={LOGO_SIZE}
      height={LOGO_SIZE}
      viewBox="0 0 100 100"
      // Twirls while the bar's logo button is pointed at, and unwinds after.
      className="block transition-[rotate] duration-700 ease-[cubic-bezier(0.45,0,0.2,1)] group-hover:rotate-360 motion-reduce:transition-none"
      aria-hidden
    >
      <g transform="translate(50 50) scale(1.1236) translate(-50 -50)" fill="none" strokeWidth="7" strokeLinecap="round">
        <circle cx="50" cy="50" r="41" fill={pastelYellow} />
        <path
          d="M79 21C71 29 62 28.5 50 28.5C42 28.5 36.5 33 36.5 39.5C36.5 46 43 48 50 50C57 52 63.5 54 63.5 60.5C63.5 67 58 71.5 50 71.5C38 71.5 29 71 21 79"
          stroke={isDark ? BG_DARK : INK}
        />
        <circle cx="50" cy="50" r="41" stroke={isDark ? WHITE : INK} />
      </g>
    </svg>
  );

  // The open name box is the About page, so the bar stays on screen over it.
  const onAbout = expandedIndex === 0;
  const barShown = chromeVisible && (!fadeOthers || onAbout);

  return (
    <>
    <div
      ref={rootRef}
      className="relative h-screen w-full overflow-hidden font-sans"
      style={{ backgroundColor: bg, color: fg }}
    >
      <div
        aria-hidden
        className="fixed inset-0 z-[60]"
        style={{
          backgroundColor: bg,
          opacity: curtain ? 1 : 0,
          pointerEvents: curtain ? "auto" : "none",
          transition: `opacity ${CURTAIN_DURATION}ms ease`,
        }}
      />
      <canvas
        ref={bgCanvasRef}
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          opacity: dotsVisible ? 1 : 0,
          transition: `opacity ${INTRO_DOTS_FADE_DURATION}ms ease-out`,
        }}
      />

      {introPhase === "intro" && (
        <div
          ref={introSquareRef}
          aria-hidden
          className="intro-square-pop pointer-events-none absolute z-30 border-[3px]"
          style={{
            // Invisible behind the mark until it grows into the bar.
            borderColor: squareExpanded ? borderOnBg : "transparent",
            backgroundColor: squareExpanded ? bg : "transparent",
            // A vh-based calc so the very first paint matches the spot the
            // travel effect starts from; that effect then writes `top` every
            // frame, directly on the element.
            top: squareExpanded ? INTRO_CHROME_TOP : `calc(50vh - ${LOGO_SIZE / 2}px)`,
            left: "50%",
            width: squareExpanded ? INTRO_CHROME_WIDTH : LOGO_SIZE,
            height: squareExpanded ? INTRO_CHROME_HEIGHT : LOGO_SIZE,
            borderRadius: squareExpanded ? INTRO_CHROME_RADIUS : LOGO_SIZE / 2,
            transform: "translateX(-50%)",
            // Only once it expands: a transition during the travel would make
            // the per-frame `top` writes lag.
            transition: squareExpanded
              ? ["top", "width", "height", "border-radius"]
                  .map((prop) => `${prop} ${INTRO_EXPAND_DURATION}ms ${REVEAL_EASING}`)
                  .join(", ")
              : "none",
          }}
        >
          {/* Stays put in the middle while the bar opens up around it. */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">{logoMark}</div>
        </div>
      )}

      <header
        // Below an open box (z-index 50, see getExpandStyle), so a box that
        // fills the screen covers the bar. The About page is the exception.
        className={`absolute -top-[3px] -right-[3px] -left-[3px] border-[3px] px-3 min-[520px]:px-6 ${onAbout ? "z-[55]" : "z-30"}`}
        data-chrome-hidden={barShown ? undefined : true}
        style={{
          height: INTRO_CHROME_HEIGHT,
          borderColor: borderOnBg,
          backgroundColor: bg,
          opacity: barShown ? 1 : 0,
          // Only while a box is open: the bar otherwise snaps in with no
          // transition of its own (see the comment just below).
          transition: expandedIndex !== null ? `opacity ${FADE_DURATION}ms ease-out` : undefined,
          pointerEvents: barShown ? "auto" : "none",
        }}
      >
        {/* The bar snaps in the instant the intro square lands (no transition
            on its own opacity) since the two are an exact geometric match.
            This inner wrapper is what pops in a beat later. */}
        <button
          type="button"
          data-cursor-melt
          aria-label="Back to the start"
          onClick={onAbout ? requestClose : showStart}
          className="group absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full"
        >
          {logoMark}
        </button>
        <div
          className="relative flex h-full items-center justify-between"
          style={{
            opacity: chromeVisible ? 1 : 0,
            transform: chromeVisible ? "scale(1)" : "scale(0.92)",
            transition: `opacity ${INTRO_CHROME_POP_DURATION}ms ${INTRO_POP_EASING}, transform ${INTRO_CHROME_POP_DURATION}ms ${INTRO_POP_EASING}`,
          }}
        >
          <div aria-hidden className="hidden h-[34px] items-center gap-[3px] md:flex">
            {PEAKS.map((peak, i) => {
              const active = i < activeCount;
              return (
                <div
                  key={i}
                  className="w-1 rounded-sm transition-[height] duration-150 ease-out"
                  style={{
                    height: active ? peak : 6,
                    backgroundColor: active ? borderOnBg : PROGRESS_TRACK,
                  }}
                />
              );
            })}
          </div>
          <nav>
            <div className="absolute top-1/2 right-[calc(50%+28px)] flex -translate-y-1/2 items-center gap-0.5 min-[520px]:right-[calc(50%+40px)] min-[520px]:gap-4">
              <button type="button" data-cursor-melt onClick={onAbout ? leaveAboutForWork : showWork} className={NAV_LINK}>
                Work
              </button>
              <button
                type="button"
                data-cursor-melt
                onClick={openAbout}
                aria-current={onAbout ? "page" : undefined}
                className={NAV_LINK}
              >
                About
              </button>
            </div>
            <div className="absolute top-1/2 left-[calc(50%+28px)] flex -translate-y-1/2 items-center gap-0.5 min-[520px]:left-[calc(50%+40px)] min-[520px]:gap-4">
              {/* Nothing behind this one yet. */}
              <button type="button" data-cursor-melt className={NAV_LINK}>
                And?
              </button>
              <a href="/resume.pdf" target="_blank" rel="noopener noreferrer" data-cursor-melt className={NAV_LINK}>
                Resume
              </a>
            </div>
          </nav>
          <button
            ref={toggleBtnRef}
            onClick={toggleTheme}
            data-cursor-melt
            className="ml-auto flex h-9 w-9 items-center justify-center rounded-xl border-[3px] p-0 transition-transform duration-200 hover:scale-[1.12]"
            style={{ borderColor: borderOnBg, backgroundColor: bg, color: fg }}
          >
            {isDark ? (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={fg} strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
              </svg>
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={fg} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>
        </div>
      </header>

      <div
        ref={trackRef}
        // No z-index here (used to be z-[1]) — that, combined with the
        // position:absolute below, made this element establish its own
        // stacking context, which trapped the expanded card's z-index:50
        // inside it: that z-50 was only ever competing against the *other
        // cards*, never actually against the z-40 backdrop or z-[9999]
        // cursor at the real top level, so the expanded card was quietly
        // rendering *behind* the backdrop the whole time — the actual
        // cause of the reported glitchy/unclickable feel. Dropping this
        // still stacks correctly without it: an absolutely-positioned
        // element with no explicit z-index paints in plain DOM order
        // relative to its siblings here (after the canvas, before the
        // positive-z chrome/backdrop/cursor), which is exactly the order
        // already wanted.
        className="hscroll-track absolute inset-x-0 bottom-0 flex items-stretch overflow-x-auto overflow-y-hidden overscroll-x-none px-12 pb-14"
        style={{
          top: 84,
          gap: trackGap,
          opacity: introPhase === "boxes" ? 1 : 0,
          transform: cardsSettled
            ? undefined
            : introPhase === "boxes"
              ? "translateY(0) scale(1)"
              : "translateY(16px) scale(0.97)",
          transition: `opacity ${INTRO_CARDS_POP_DURATION}ms ${INTRO_POP_EASING}, transform ${INTRO_CARDS_POP_DURATION}ms ${INTRO_POP_EASING}`,
          pointerEvents: introPhase === "boxes" ? "auto" : "none",
        }}
      >
        <div className="my-4 shrink-0" style={slotStyle(CARD_WIDTH, 0)}>
          <ExpandableCard
            index={0}
            className={`${cardBox} relative justify-center @container`}
            style={{ borderColor: borderOnBg, backgroundColor: bg, ...getExpandStyle(0) }}
          >
            {/* The clip lives on this wrapper, not the card, so the card itself
                doesn't clip — that lets the close button sit flush on the
                card's outer corner like every other box's. The wrapper
                covers exactly the card's padding box, so the children's
                absolute offsets resolve exactly as they did before. */}
            <div
              className="absolute inset-0 overflow-hidden rounded-[21px]"
              style={
                {
                  // 0 = resting (circle on the bottom-left corner), 1 = open
                  // (circle on the top-right). One registered number, eased by
                  // a normal CSS transition, that both circle layers read in
                  // calc() — so their cqw sizes stay live as the box grows,
                  // which a transition on the size itself can't do (it pins
                  // the pixel value from the instant it starts).
                  "--ip": introShiftUp ? 1 : 0,
                  transition: expandTransitionReady ? `--ip ${EXPAND_DURATION}ms ${EXPAND_EASING}` : "none",
                } as React.CSSProperties
              }
            >
            {/* Decorative only. Resting: its centre sits on the box's bottom-
                left corner, so just a quarter of it shows. Open: it slides
                across the box while shrinking, to rest on the top-right
                corner — clear of the text. The centre is placed with left/
                top percentages (which track the box live as it grows, so no
                cqw-vs-transition race) and the shrink is a unitless scale;
                the clip-path on the recolored layer below runs the same
                numbers on the same clock. It sits outside the scroll layer on
                purpose: the page scrolls past it, and it stays in the corner. */}
            <div
              aria-hidden
              className="pointer-events-none absolute aspect-square w-[170cqw] rounded-full"
              style={{
                backgroundColor: pastelYellow,
                left: "calc(var(--ip) * 100%)",
                top: "calc(100% - var(--ip) * 100%)",
                transform: `translate(-50%, -50%) scale(calc(1 - var(--ip) * ${1 - INTRO_CIRCLE_OPEN_SCALE}))`,
              }}
            />
            {/* The scroll layer is separate from the clip wrapper so the big
                decorative circle (which hangs past the box's edge) can't
                stretch the scrollable height. */}
            <div className={`no-scrollbar absolute inset-0 z-10 overflow-x-hidden ${introExpanding && expandSettled ? "overflow-y-auto overscroll-contain" : "overflow-y-hidden"}`}>
            <div className={`z-10 flex ${introExpanding ? "flex-row flex-wrap items-baseline gap-x-10 gap-y-5" : "flex-col gap-3"} ${introExpanding && expandSettled ? "pb-28" : ""}`} style={introGroupStyle}>
              {!introExpanding && (
                <span
                  className="m-0 text-[34px] leading-snug font-normal tracking-tight"
                  style={{ ...introLeadStyle, ...coveredStroke(0.045) }}
                >
                  Hi, my name is
                </span>
              )}
              {renderIntroName(wanRef)}
              {!introExpanding && (
                <p
                  className="m-0 text-[34px] leading-snug font-normal tracking-tight"
                  style={{ ...introSubStyle, ...coveredStroke(0.045) }}
                >
                  I&apos;m a designer in Chicago, originally from the Bay Area.
                </p>
              )}
              {introExpanding && expandSettled && (
                <div className="intro-subtitle-fade-in flex items-center gap-6">
                  {INTRO_LINKS.map((link) => (
                    <a
                      key={link.key}
                      href={link.href}
                      aria-label={link.label}
                      target={link.external ? "_blank" : undefined}
                      rel={link.external ? "noopener noreferrer" : undefined}
                      onMouseDown={(e) => e.stopPropagation()}
                      onMouseUp={(e) => e.stopPropagation()}
                      className="group relative block h-8 w-8 opacity-80 transition-opacity hover:opacity-100"
                      // Each icon's artwork stops a different distance above
                      // the bottom of its box (the envelope has the most empty
                      // space under it), so nudge them down until the drawn
                      // bottoms all sit on the name's baseline.
                      style={{ transform: `translateY(${INTRO_ICON_BASELINE_NUDGE[link.key] ?? 0}px)` }}
                    >
                      <IntroLinkIcon name={link.key} />
                      {link.key === "resume" && (
                        <span className="pointer-events-none absolute top-full left-1/2 mt-2 -translate-x-1/2 rounded-md bg-black px-2.5 py-1.5 text-center text-xs leading-tight font-semibold whitespace-nowrap text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                          Download Resume
                        </span>
                      )}
                    </a>
                  ))}
                </div>
              )}
              {introExpanding && expandSettled && (
                <p className="intro-subtitle-fade-in m-0 mt-8 w-full max-w-[900px] basis-full text-[32px] leading-tight font-bold tracking-tight min-[640px]:text-[44px]">
                  I&apos;m Stanley. I observe closely and build things that last.
                </p>
              )}
              {introExpanding && expandSettled && (
                <div className="intro-subtitle-fade-in mt-8 flex w-full max-w-[900px] basis-full flex-col gap-10">
                  {ABOUT_SECTIONS.map((section) => (
                    <section key={section.title} className="flex flex-col gap-4">
                      <h2 className="text-4xl font-bold">{section.title}</h2>
                      <ul className="flex list-disc flex-col gap-4 pl-6 text-xl leading-snug">
                        {section.items.map((item, k) => (
                          <li key={k} className="pl-1">
                            {item}
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              )}
            </div>
            </div>

            {/* An exact duplicate of the text above, recolored (white in
                light mode, black in dark — the opposite of fg, not a shade
                of it) and clipped to the same circle geometry: 85cqw = half
                of the circle's own 170cqw diameter, centered at the same
                corner the circle div is, so it tracks the visible circle
                exactly regardless of the box's actual rendered size — its
                center-x shifts the same amount that div's own `right`
                does once expanded, deliberately with no transition of its
                own, for the same reason that div has none — see its
                comment. Percentages in clip-path's circle() resolve
                against the box's *diagonal*, not its width, which is why
                this needs cqw at all rather than a plain percentage
                matching the circle above. */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-center p-10"
              style={{
                clipPath: `circle(calc(85cqw * (1 - var(--ip) * ${1 - INTRO_CIRCLE_OPEN_SCALE})) at calc(var(--ip) * 100%) calc(100% - var(--ip) * 100%))`,
                color: coveredColor,
                textShadow: coveredTextShadow,
                // Its copy of the name doesn't scroll, so once the page is open
                // (and the circle is parked clear of the name) it steps aside.
                opacity: introExpanding && expandSettled ? 0 : 1,
              }}
            >
              <div className={`flex ${introExpanding ? "flex-row flex-wrap items-baseline gap-x-10 gap-y-5" : "flex-col gap-3"}`} style={introGroupStyle}>
                {!introExpanding && (
                  <span
                    className="m-0 text-[34px] leading-snug font-normal tracking-tight"
                    style={{ ...introLeadStyle, ...coveredStroke(0.045) }}
                  >
                    Hi, my name is
                  </span>
                )}
                {renderIntroName()}
                {!introExpanding && (
                  <p
                    className="m-0 text-[34px] leading-snug font-normal tracking-tight"
                    style={{ ...introSubStyle, ...coveredStroke(0.045) }}
                  >
                    I&apos;m a designer in Chicago, originally from the Bay Area.
                  </p>
                )}
              </div>
            </div>
            </div>
          </ExpandableCard>
        </div>

        <div className="relative flex shrink-0 items-stretch" style={{ gap: trackGap, marginLeft: trackGap, ...groupWidth(2) }}>
        <div className="my-4 shrink-0" style={slotStyle(CARD_WIDTH, 1)}>
          <ExpandableCard
            index={1}
            showClose={expandedIndex === 1 && expandSettled}
            onClose={requestClose}
            closeColor={isDark ? "#ffffff" : "#000000"}
            className={`${cardBox} justify-between gap-6`}
            style={{ borderColor: borderOnBg, backgroundColor: pastelRed, color: fg, textShadow: pastelTextShadow, ...getExpandStyle(1) }}
          >
            {expandedIndex === 1 && expandSettled ? (
              <ProjectPage page={RISING_TEAM_PAGE} fg={fg} />
            ) : (
              <div className="flex flex-1 items-center justify-center">
                <Image
                  src={isDark ? "/rising-team-logo-white.png" : "/rising-team-logo-black.png"}
                  alt="Rising Team logo"
                  width={144}
                  height={144}
                  className="h-[72px] w-[72px] object-contain"
                  style={{ filter: pastelIconShadow, ...unstretch(1) }}
                />
              </div>
            )}
            {expandedIndex !== 1 && (
              <div className="flex flex-col gap-1">
                <span className="text-[22px] font-bold" style={unstretch(1)}>
                  Rising Team
                </span>
              </div>
            )}
          </ExpandableCard>
        </div>

        <div className="my-4 shrink-0" style={slotStyle(CARD_WIDTH, 2)}>
          <ExpandableCard
            index={2}
            showClose={expandedIndex === 2 && expandSettled}
            onClose={requestClose}
            closeColor={isDark ? "#ffffff" : "#000000"}
            className={`${cardBox} justify-between gap-6`}
            style={{ borderColor: borderOnBg, backgroundColor: pastelBlue, color: fg, textShadow: pastelTextShadow, ...getExpandStyle(2) }}
          >
            {expandedIndex === 2 && expandSettled ? (
              <ProjectPage page={BORDERX_PAGE} fg={fg}>
                {/* Every photo laid out, grouped by post: the cover enlarged
                    beside the rest of that carousel's slides (so it reads as
                    "this post, all its pictures"), with no names on them. The
                    photos are all 3:4, so a three-column grid shows each one
                    whole — the cover just takes a 2x2 block of it. */}
                <SideLabel text="Content">
                {CAROUSEL_DECKS.map((deck) => (
                  <section key={deck.name}>
                    <div className="grid grid-cols-3 gap-3">
                      {deck.images.map((src, i) => (
                        <div
                          key={src}
                          className={`rounded-[20px] border p-2 ${i === 0 ? "col-span-2 row-span-2" : ""}`}
                          style={projectFrameStyle(fg)}
                        >
                          <div
                            className="relative w-full overflow-hidden rounded-xl"
                            style={i === 0 ? { height: "100%" } : { aspectRatio: "3 / 4" }}
                          >
                            <Image
                              src={src}
                              alt={`${deck.name} carousel, slide ${i + 1}`}
                              fill
                              sizes={i === 0 ? "470px" : "235px"}
                              unoptimized
                              className={i === 0 ? "object-contain" : "object-cover"}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
                </SideLabel>

                {/* The three Closet articles stacked in a column: the label and
                    title above, then the cover at the full width of the strip
                    (uncropped, true proportions). Each opens the full piece
                    in a new tab. */}
                <SideLabel text="GEO">
                  <div className="flex flex-col gap-14">
                  {GEO_ARTICLES.map((article) => (
                    <a
                      key={article.href}
                      href={article.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-cursor-melt
                      className="flex flex-col gap-3 transition-[scale] duration-200 ease-out hover:scale-[1.01]"
                    >
                      <span className="flex flex-col gap-1 px-1">
                        <span className="text-[11px] font-semibold tracking-[0.14em] uppercase opacity-70">The Closet</span>
                        <span className="text-2xl leading-snug font-bold">{article.title}</span>
                      </span>
                      <span className="block rounded-[20px] border p-2" style={projectFrameStyle(fg)}>
                        <Image
                          src={article.cover}
                          alt={article.title}
                          width={article.w}
                          height={article.h}
                          sizes="(min-width: 768px) 704px, 100vw"
                          unoptimized
                          className="block h-auto w-full rounded-xl"
                        />
                      </span>
                    </a>
                  ))}
                  </div>
                </SideLabel>
              </ProjectPage>
            ) : (
              <div className="flex min-h-0 flex-1 items-center justify-center">
                <Image
                  src={isDark ? "/borderx-logo-white.png" : "/borderx-logo-black.png"}
                  alt="BorderX Lab logo"
                  width={144}
                  height={144}
                  className="h-[72px] w-[72px] object-contain"
                  style={{ filter: pastelIconShadow, ...unstretch(2) }}
                />
              </div>
            )}
            {expandedIndex !== 2 && (
              <div className="flex flex-col gap-1">
                <span className="text-[22px] font-bold" style={unstretch(2)}>
                  BorderX Lab
                </span>
              </div>
            )}
          </ExpandableCard>
        </div>
          <GroupLabel text="Internships" hidden={fadeOthers} bg={bg} />
        </div>

        <div className="relative flex shrink-0 items-stretch" style={{ gap: trackGap, marginLeft: trackGap, ...groupWidth(3) }}>
        <div className="my-4 shrink-0" style={slotStyle(CARD_WIDTH, 3)}>
          <ExpandableCard
            index={3}
            showClose={expandedIndex === 3 && expandSettled}
            onClose={requestClose}
            closeColor={isDark ? "#ffffff" : "#000000"}
            className={`${cardBox} justify-between gap-6`}
            style={{ borderColor: borderOnBg, backgroundColor: pastelGreen, color: fg, textShadow: pastelTextShadow, ...getExpandStyle(3) }}
          >
            {expandedIndex === 3 && expandSettled ? (
              <ProjectPage page={LIMITUS_PAGE} fg={fg}>
                {/* The project month by month, oldest first: each month is a
                    sideways label with a rule, then its writing and photos. */}
                {LIMITUS_TIMELINE.map((entry) => (
                  <div key={entry.month} className="mt-6">
                    <SideLabel text={entry.month}>
                      <div className="flex flex-col gap-6">
                        {entry.blocks.map((block, i) =>
                          block.kind === "text" ? (
                            <p key={i} className="pl-[9px] text-xl leading-snug">
                              {block.text}
                            </p>
                          ) : (
                            <TimelinePhotos key={i} items={block.items} fg={fg} />
                          ),
                        )}
                      </div>
                    </SideLabel>
                  </div>
                ))}
              </ProjectPage>
            ) : (
              <div className="flex min-h-0 flex-1 items-center justify-center">
                <Image
                  src={isDark ? "/limitus/logo-white.svg" : "/limitus/logo-black.svg"}
                  alt="Limitus logo"
                  width={144}
                  height={144}
                  unoptimized
                  className="h-[72px] w-[72px] object-contain"
                  style={{ filter: pastelIconShadow, ...unstretch(3) }}
                />
              </div>
            )}
            {expandedIndex !== 3 && (
              <div className="flex flex-col gap-1">
                <span className="text-[22px] font-bold" style={unstretch(3)}>
                  Limitus
                </span>
              </div>
            )}
          </ExpandableCard>
        </div>

        <div className="my-4 shrink-0" style={slotStyle(CARD_WIDTH, 4)}>
          <ExpandableCard
            index={4}
            showClose={expandedIndex === 4 && expandSettled}
            onClose={requestClose}
            closeColor={isDark ? "#ffffff" : "#000000"}
            className={`${cardBox} justify-between gap-6`}
            style={{ borderColor: borderOnBg, backgroundColor: pastelOrange, color: fg, textShadow: pastelTextShadow, ...getExpandStyle(4) }}
          >
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden">
              {expandedIndex === 4 && expandSettled ? (
                <SolsticeSun fg={fg} borderColor={borderOnBg} gap={trackGap + 28} />
              ) : (
                <Image
                  src={isDark ? "/solstice/logo-white.svg" : "/solstice/logo-black.svg"}
                  alt="Solstice logo"
                  width={144}
                  height={144}
                  unoptimized
                  className="h-[72px] w-[72px] object-contain"
                  style={{ filter: pastelIconShadow, ...unstretch(4) }}
                />
              )}
            </div>
            {expandedIndex !== 4 && (
              <div className="flex flex-col gap-1">
                <span className="text-[22px] font-bold" style={unstretch(4)}>
                  Solstice
                </span>
              </div>
            )}
          </ExpandableCard>
        </div>

        <div className="my-4 shrink-0" style={slotStyle(CARD_WIDTH, 5)}>
          <ExpandableCard
            index={5}
            showClose={expandedIndex === 5 && expandSettled}
            onClose={requestClose}
            closeColor={isDark ? "#ffffff" : "#000000"}
            className={`${cardBox} justify-between gap-6`}
            style={{ borderColor: borderOnBg, backgroundColor: pastelPeriwinkle, color: fg, textShadow: pastelTextShadow, ...getExpandStyle(5) }}
          >
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden">
              {expandedIndex === 5 && expandSettled ? (
                <GlodeskTour fg={fg} borderColor={borderOnBg} gap={trackGap + 28} />
              ) : (
                <Image
                  src={isDark ? "/glodesk/logo-white.svg" : "/glodesk/logo-black.svg"}
                  alt="Glodesk logo"
                  width={144}
                  height={144}
                  unoptimized
                  className="h-[72px] w-[72px] object-contain"
                  style={{ filter: pastelIconShadow, ...unstretch(5) }}
                />
              )}
            </div>
            {expandedIndex !== 5 && (
              <div className="flex flex-col gap-1">
                <span className="text-[22px] font-bold" style={unstretch(5)}>
                  Glodesk
                </span>
              </div>
            )}
          </ExpandableCard>
        </div>
          <GroupLabel text="Projects" hidden={fadeOthers} bg={bg} />
        </div>
      </div>

      {/* Invisible click-catcher covering everything else while a card is
          expanded — sits above the toggle chrome and the (now-gapped)
          track, below the expanded card itself. Clicking it collapses, same
          as clicking the expanded card again or pressing Escape. No visual
          dimming; it's purely there to make an outside click mean
          "collapse" instead of falling through to whatever's underneath. */}
      <div
        aria-hidden={expandedIndex === null}
        onClick={requestClose}
        className="fixed inset-0 z-40"
        style={{
          pointerEvents: expandedIndex !== null ? "auto" : "none",
        }}
      />

      <div
        ref={cursorRef}
        className="pointer-events-none fixed top-0 left-0 z-[9999] rounded-lg"
        style={{
          width: CURSOR_SIZE,
          height: CURSOR_SIZE,
          backgroundColor: fg,
          willChange: "transform",
        }}
      />
    </div>

    </>
  );
}
