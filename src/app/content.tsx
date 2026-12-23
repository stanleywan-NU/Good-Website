"use client";

// The pieces of a case study that are more than words and photos: BorderX's
// carousels and articles, Solstice's sun and Glodesk's pins. The writing
// itself is in caseStudies.tsx.
import { useRef, useState } from "react";
import Image from "next/image";
import { useSite } from "./Shell";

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

// Every slide, grouped by post: the cover enlarged beside the rest of that
// carousel. The photos are all 3:4, so a three-column grid shows each whole.
export function Carousels() {
  return (
    <div className="grid gap-8 @[720px]:grid-cols-2">
      {CAROUSEL_DECKS.map((deck) => (
        <section key={deck.name} aria-label={`${deck.name} carousel`}>
          <div className="grid grid-cols-3 gap-1.5">
            {deck.images.map((src, i) => (
              <div key={src} className={`relative overflow-hidden rounded-md ${i === 0 ? "col-span-2 row-span-2" : "aspect-[3/4]"}`}>
                <Image src={src} alt={`${deck.name} carousel, slide ${i + 1}`} fill sizes={i === 0 ? "360px" : "180px"} className="object-cover" />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

// The Closet articles shown in the GEO panel. Each is a self-contained page
// served from /public/articles, so the links are ordinary public URLs.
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

export function Articles() {
  return (
    <div className="grid items-start gap-5 @[720px]:grid-cols-3">
      {GEO_ARTICLES.map((article) => (
        <a
          key={article.href}
          href={article.href}
          target="_blank"
          rel="noopener noreferrer"
          data-cursor-melt
          className="flex flex-col gap-2 transition-[scale] duration-200 ease-out hover:scale-[1.015]"
        >
          <Image src={article.cover} alt="" width={article.w} height={article.h} sizes="(max-width: 767px) 100vw, 360px" className="block h-auto w-full rounded-md" />
          <span className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold tracking-[0.14em] uppercase opacity-70">The Closet</span>
            <span className="text-xl leading-snug font-bold">{article.title}</span>
          </span>
        </a>
      ))}
    </div>
  );
}

// Solstice's interactive: drag the sun across an arc and the interior render
// lights up on the side it's on and falls into shade on the other. It's an
// illustration of the idea (a sunny "active" half and a shaded "inactive"
// half), not a real shadow simulation.
export function SolsticeSun() {
  const { fg } = useSite();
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
    <div className="flex w-full flex-col items-stretch gap-6 @[720px]:flex-row">
      <div
        className="relative min-w-0 flex-[3] self-center overflow-hidden rounded-md max-[719px]:self-stretch"
        style={{ aspectRatio: "932 / 600" }}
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
      <div className="flex min-w-0 flex-[2] flex-col justify-center">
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
          <span className="font-sans text-lg leading-snug">{status}</span>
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

export function GlodeskTour() {
  const { fg } = useSite();
  const [active, setActive] = useState(0);
  const stop = (e: React.MouseEvent) => e.stopPropagation();
  return (
    <div className="flex w-full flex-col items-stretch gap-6 @[720px]:flex-row">
      <div
        className="relative min-w-0 flex-[3] self-center overflow-hidden rounded-md max-[719px]:self-stretch"
        style={{ aspectRatio: "908 / 554" }}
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
      <div className="flex min-w-0 flex-[2] flex-col justify-center">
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
          <span className="font-sans text-lg leading-snug">{GLODESK_PINS[active].text}</span>
        </div>
      </div>
    </div>
  );
}
