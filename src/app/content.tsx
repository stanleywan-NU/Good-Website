"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useSite } from "./Shell";

// Section label for the project pages (Content, GEO): the same type as the
// page title, turned sideways to run up the left of the section's images
// (reading bottom to top, and following along as you scroll through it),
// with a thin line between it and the images — the same hairline the
// Internships/Projects labels use. On wide windows it floats in the page
// margin; on narrow ones it's a column of its own at the left.
export function SideLabel({ text, children }: { text: string; children: React.ReactNode }) {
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
        <div className="absolute top-0 -right-1 bottom-0 w-[10px]" style={{ background: "var(--pen-down) no-repeat center / 100% 100%" }} />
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
export function TimelinePhotos({ items, fg }: { items: TimelinePhoto[]; fg: string }) {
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

export const LIMITUS_INTRO: React.ReactNode[] = [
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

// An expanded box's content is one long scrolling page — a title, then
// a plain column of images and text — rather than a bespoke layout per box.
// It scrolls inside the box (the box itself stays pinned to the screen), and
// the column is narrow and centered so photos and copy read like an article.
// Add to a project by appending blocks; nothing else needs to change.
type ProjectBlock =
  | { kind: "image"; src: string; alt: string; w: number; h: number }
  | { kind: "heading"; text: string }
  | { kind: "text"; text: React.ReactNode };

export const RISING_TEAM_PAGE: { title: string; date?: string; meta?: string; blocks: ProjectBlock[] } = {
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

export function ProjectPage({
  page,
  fg,
  children,
}: {
  page: { title: string; date?: string; meta?: string; blocks: ProjectBlock[] };
  fg: string;
  // Anything richer than an image/heading/paragraph (interactive decks, a
  // grid of links) goes here, rendered after `page.blocks` in the same
  // column.
  children?: React.ReactNode;
}) {
  return (
    <article className="sheet page-fade-in mx-auto flex max-w-[720px] flex-col gap-8 pr-6 pl-14 pt-36 pb-32 md:pl-[350px] min-[1400px]:px-6">
      <header className="flex items-baseline justify-between gap-6">
        <h1 className="text-5xl leading-tight font-bold sm:text-6xl">{page.title}</h1>
        {page.date && <span className="shrink-0 text-xl whitespace-nowrap opacity-60">{page.date}</span>}
      </header>
      {page.meta && <p className="-mt-5 text-base opacity-60">{page.meta}</p>}
      {page.blocks.map((block, i) => {
        if (block.kind === "image") {
          return (
            <div key={block.src} className="rounded-[20px] border p-2" style={projectFrameStyle(fg)}>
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
  );
}

export const BORDERX_PAGE: { title: string; date?: string; meta?: string; blocks: ProjectBlock[] } = {
  title: "BorderX Lab",
  meta: "Internship · Content Strategy & GEO",
  date: "2026",
  blocks: [],
};

export const LIMITUS_PAGE: { title: string; date?: string; meta?: string; blocks: ProjectBlock[] } = {
  title: "Limitus",
  meta: "Project · Medical Device Design",
  date: "2025",
  blocks: [
    { kind: "image", src: "/limitus/final-brace-clean.jpg", alt: "The final Limitus brace, laid flat", w: 2200, h: 1320 },
    ...LIMITUS_INTRO.map((text) => ({ kind: "text" as const, text })),
  ],
};

// The expanded name box: a short "currently / previously / free time" page.
// Links are plain underlined anchors, the same style as the project pages.
export function ExtLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
      {children}
    </a>
  );
}

// A link to another page of the site (e.g. <CardLink to="limitus">…</CardLink>).
// The screen fades out and the other page fades in. It is still a real link
// (right-click, open in new tab, copy address all work).
export function CardLink({ to, children }: { to: string; children: React.ReactNode }) {
  const { go } = useSite();
  return (
    <a
      href={`/${to}`}
      className="underline underline-offset-4"
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        go(`/${to}`);
      }}
    >
      {children}
    </a>
  );
}

export const ABOUT_SECTIONS: { title: string; items: React.ReactNode[] }[] = [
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

// Solstice's interactive: drag the sun across an arc and the interior render
// lights up on the side it's on and falls into shade on the other. It's an
// illustration of the idea (a sunny "active" half and a shaded "inactive"
// half), not a real shadow simulation.
export function SolsticeSun({ fg, borderColor, gap }: { fg: string; borderColor: string; gap: number }) {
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
    <div className="flex h-full w-full flex-col items-stretch md:flex-row" style={{ gap, paddingTop: 32 }}>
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
          <span className="font-sans text-base">A pavilion for the Perloff Hall courtyard, UCLA AUD summer program.</span>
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
          <span className="font-sans text-lg leading-snug">{status}</span>
          <span className="font-sans text-sm leading-snug opacity-80">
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

export function GlodeskTour({ fg, borderColor, gap }: { fg: string; borderColor: string; gap: number }) {
  const [active, setActive] = useState(0);
  const stop = (e: React.MouseEvent) => e.stopPropagation();
  return (
    <div className="flex h-full w-full flex-col items-stretch md:flex-row" style={{ gap, paddingTop: 32 }}>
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
          <span className="font-sans text-base">Reimagining workspaces across Northwestern.</span>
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
          <span className="font-sans text-lg leading-snug">{GLODESK_PINS[active].text}</span>
        </div>
      </div>
    </div>
  );
}


// What goes under the BorderX Lab title.
export function BorderXBody({ fg }: { fg: string }) {
  return (
    <>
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
              
    </>
  );
}

// What goes under the Limitus title.
export function LimitusBody({ fg }: { fg: string }) {
  return (
    <>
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
              
    </>
  );
}
