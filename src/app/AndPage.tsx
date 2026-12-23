"use client";

// The "And?" page: hobbies and side projects. Each hobby gets a whole screen of
// photos, and the last screen holds everything that doesn't have photos yet.
//
// To add photos, put them in public/and and add a line to that hobby's list
// below, with the picture's width and height. The layout arranges any number of
// them to fill the screen.
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import ScrollStage, { type StageScene } from "./ScrollStage";

// `at` is the part of the picture to keep when the edges get trimmed to fit.
type Photo = { src: string; w: number; h: number; alt: string; at?: string };
type Thing = { id: string; word: string; line: string; cover: Photo; photos: Photo[] };

const SKI = {
  night: { src: "/and/ski-night.jpg", w: 1350, h: 1800, alt: "Five friends in the snow at night in front of a lit red sculpture" },
  costumes: { src: "/and/ski-costumes.jpg", w: 1800, h: 1350, alt: "Three skiers in Sesame Street onesies next to a double black diamond sign", at: "62% 50%" },
  view: { src: "/and/ski-view.jpg", w: 1800, h: 1350, alt: "Two friends sitting in the snow, looking out over a valley" },
  crew: { src: "/and/ski-crew.jpg", w: 1800, h: 1286, alt: "Five skiers with their arms up at the top of a run", at: "35% 60%" },
  storm: { src: "/and/ski-storm.jpg", w: 1800, h: 1350, alt: "A selfie with three friends on a snowy, cloudy day", at: "15% 50%" },
  woods: { src: "/and/ski-woods.jpg", w: 1350, h: 1800, alt: "Two skiers resting in the powder among pine trees", at: "30% 70%" },
};
const GYM = {
  mirror: { src: "/and/gym.jpg", w: 1264, h: 1800, alt: "A mirror selfie between sets", at: "50% 55%" },
  rack: { src: "/and/gym-rack.jpg", w: 1500, h: 1500, alt: "A mirror selfie behind the dumbbell rack", at: "50% 40%" },
};

const CLIMB = {
  wall: { src: "/and/climb-wall.jpg", w: 1350, h: 1800, alt: "Climbing a tall green wall on ropes" },
  gym: { src: "/and/climb-gym.jpg", w: 1800, h: 1350, alt: "Two climbers high up in a climbing gym", at: "45% 40%" },
};

const THINGS: Thing[] = [
  {
    id: "skiing",
    word: "Skiing",
    line: "Fresh snow, good friends, the occasional onesie.",
    cover: SKI.costumes,
    photos: [SKI.night, SKI.costumes, SKI.view, SKI.crew, SKI.storm, SKI.woods],
  },
  {
    id: "climbing",
    word: "Climbing",
    line: "Rock climbing with my college friends.",
    cover: { ...CLIMB.wall, at: "50% 50%" },
    photos: [CLIMB.wall, CLIMB.gym],
  },
  {
    id: "lifting",
    word: "Lifting",
    line: "About two years in the gym, and still going.",
    cover: { ...GYM.mirror, at: "50% 35%" },
    photos: [GYM.mirror, GYM.rack],
  },
];

// Splits the photos into rows so that, together, they fill the box while being
// trimmed as little as possible and staying similar in size.
function arrange(photos: Photo[], width: number, height: number) {
  let best: { rows: Photo[][]; heights: number[] } | null = null;
  let bestCost = Infinity;
  for (let breaks = 0; breaks < 1 << (photos.length - 1); breaks++) {
    const rows: Photo[][] = [[photos[0]]];
    for (let i = 1; i < photos.length; i++) {
      if (breaks & (1 << (i - 1))) rows.push([photos[i]]);
      else rows[rows.length - 1].push(photos[i]);
    }
    const heights = rows.map((row) => width / row.reduce((sum, p) => sum + p.w / p.h, 0));
    const total = heights.reduce((a, b) => a + b, 0);
    const cost = Math.abs(Math.log(height / total)) + 0.35 * Math.log(Math.max(...heights) / Math.min(...heights));
    if (cost < bestCost) {
      bestCost = cost;
      best = { rows, heights };
    }
  }
  return best!;
}

// One picture filling its box, slowly pushing in and out.
function Shot({ photo, delay }: { photo: Photo; delay: number }) {
  return (
    <Image
      src={photo.src}
      alt={photo.alt}
      fill
      loading="eager"
      sizes="(max-width: 767px) 90vw, 50vw"
      className="photo-drift object-cover"
      style={{ objectPosition: photo.at, animationDelay: `${-delay * 2.3}s` }}
    />
  );
}

function Collage({ photos }: { photos: Photo[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 1100, h: 640 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Measured against the screen, not this box, so that opening the menu
    // (which narrows the box) doesn't reshuffle the rows.
    const measure = () => {
      const screen = el.closest("[data-screen]")?.parentElement;
      if (!screen) return;
      const aside = window.innerWidth < 768 ? 68 : 132;
      setBox({ w: screen.clientWidth - aside, h: el.clientHeight });
    };
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const { rows, heights } = arrange(photos, box.w, box.h);
  return (
    <div ref={ref} className="flex min-h-0 flex-1 flex-col gap-1.5">
      {rows.map((row, r) => (
        <div key={row[0].src} className="flex min-h-0 gap-1.5" style={{ flex: `${heights[r]} 1 0%` }}>
          {row.map((photo) => (
            <div key={photo.src} className="relative min-w-0 overflow-hidden rounded-md" style={{ flex: `${photo.w / photo.h} 1 0%` }}>
              <Shot photo={photo} delay={photos.indexOf(photo)} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

// A whole screen beside the margin line, edge to edge.
function Screen({ children }: { children: React.ReactNode }) {
  return (
    <div data-screen className="absolute top-[76px] right-3 bottom-3 left-14 flex flex-col gap-3 md:top-4 md:right-4 md:bottom-4 md:left-[calc(336px+var(--sheet-x,0px))]">
      {children}
    </div>
  );
}

function Heading({ word, line }: { word: string; line: string }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-5">
      <h2 className="m-0 text-[clamp(46px,7vw,92px)] leading-[1.05] font-bold tracking-tight">{word}</h2>
      <p className="m-0 text-[clamp(16px,1.7vw,23px)] leading-snug">{line}</p>
    </div>
  );
}

function ThingScreen({ thing }: { thing: Thing }) {
  return (
    <Screen>
      <Heading word={thing.word} line={thing.line} />
      <Collage photos={thing.photos} />
    </Screen>
  );
}

// Flat colored paper for the things that are words for now.
const CARD = "flex min-h-0 flex-col justify-between gap-2 overflow-hidden rounded-md p-4 text-[#2b2420] md:p-7";

// Side projects, and the hobbies still waiting for photos.
function SideScreen() {
  return (
    <Screen>
      <Heading word="On the side" line="Side projects, other hobbies, and what’s next." />
      <div className="grid min-h-0 flex-1 grid-rows-[1.6fr_1fr_1fr] gap-1.5 md:grid-cols-[1.6fr_1fr] md:grid-rows-2">
        <div className={`${CARD} bg-[#e3c6ef] md:row-span-2`}>
          <span className="text-sm font-bold tracking-[0.14em] uppercase">Side project · Coming soon</span>
          {/* Red corner and blue corner, squaring up. */}
          <div aria-hidden className="flex items-center justify-center gap-4 text-3xl font-bold md:gap-8 md:text-7xl">
            <span className="corner-red block size-14 rounded-full bg-[#e0685f] md:size-40" />
            vs
            <span className="corner-blue block size-14 rounded-full bg-[#4f93c7] md:size-40" />
          </div>
          <div>
            <h3 className="m-0 text-2xl leading-tight font-bold md:text-5xl">UFC matchmaking app</h3>
            <p className="m-0 mt-1 text-base leading-snug md:text-xl">I’m designing an app for making fight matchups.</p>
          </div>
        </div>
        <div className={`${CARD} bg-[#f7df94]`}>
          <span aria-hidden className="flex min-h-0 flex-1 items-end justify-end">
            <span className="tennis-ball relative block size-10 shrink-0 overflow-hidden rounded-full bg-[#c5dd3a] md:size-16">
              <span className="absolute inset-y-0 -left-1/2 w-full rounded-full border-2 border-white" />
              <span className="absolute inset-y-0 -right-1/2 w-full rounded-full border-2 border-white" />
            </span>
          </span>
          <h3 className="m-0 text-2xl leading-tight font-bold md:text-4xl">I also play tennis.</h3>
        </div>
        <div className={`${CARD} justify-end bg-[#bfe6da]`}>
          <h3 className="m-0 text-2xl leading-tight font-bold md:text-4xl">
            More coming soon
            <span aria-hidden className="soon-dots">
              <span>.</span>
              <span>.</span>
              <span>.</span>
            </span>
          </h3>
        </div>
      </div>
    </Screen>
  );
}

function jump(id: string) {
  window.dispatchEvent(new CustomEvent("stage-jump", { detail: id }));
}

const TILE = "group relative min-h-0 min-w-0 overflow-hidden rounded-md text-left";
const TAG = "absolute bottom-3 left-3 -rotate-2 rounded-md bg-[#f9f1de] px-4 py-1 text-[#2b2420] text-2xl font-bold transition-transform duration-300 group-hover:rotate-0 group-hover:scale-110 md:text-3xl";

// The first screen: the question, and a way into each answer.
function Intro() {
  return (
    <Screen>
      <div className="flex flex-wrap items-baseline gap-x-6">
        <h1 className="m-0 text-[clamp(72px,11vw,150px)] leading-[1] font-bold tracking-tight">And?</h1>
        <p className="m-0 text-[clamp(18px,2.2vw,28px)] leading-snug font-medium">The rest of me: hobbies and side projects.</p>
      </div>
      <div className="grid min-h-0 flex-1 auto-rows-fr gap-1.5 md:grid-cols-2">
        {THINGS.map((thing, i) => (
          <button key={thing.id} type="button" data-cursor-melt onClick={() => jump(thing.id)} className={TILE}>
            <Shot photo={thing.cover} delay={i} />
            <span className={TAG}>{thing.word}</span>
          </button>
        ))}
        <button type="button" data-cursor-melt onClick={() => jump("side")} className={`${TILE} bg-[#e3c6ef] text-[#2b2420]`}>
          <span className="absolute top-3 right-4 left-4 text-lg leading-snug font-bold md:top-6 md:right-6 md:left-6 md:text-3xl">A UFC matchmaking app, tennis, and more.</span>
          <span className={TAG}>On the side</span>
        </button>
      </div>
    </Screen>
  );
}

export default function AndPage() {
  const scenes: StageScene[] = [
    { id: "intro", node: <Intro /> },
    ...THINGS.map<StageScene>((thing) => ({ id: thing.id, node: <ThingScreen thing={thing} /> })),
    { id: "side", node: <SideScreen /> },
  ];

  return <ScrollStage scenes={scenes} />;
}
