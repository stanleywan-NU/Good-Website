"use client";

import Image from "next/image";
import ScrollStage, { type StageScene } from "./ScrollStage";
import { useSite } from "./Shell";
import { PROJECTS } from "./projects";
import Ball from "./Ball";
import { ACCENT_BLUE_DARK, pastel } from "./theme";

// A word with a colored-pencil line under it, which draws itself as the page
// opens. It sits behind the letters, so a tail like the g's crosses over it.
function Underlined({ children, stroke, delay }: { children: string; stroke: string; delay: number }) {
  return (
    <span className="relative inline-block">
      {children}
      <svg
        aria-hidden
        viewBox="0 0 300 20"
        preserveAspectRatio="none"
        className="underline-draw absolute top-[0.9em] left-0 -z-10 h-[0.13em] w-full overflow-visible"
        style={{ animationDelay: `${delay}ms` }}
      >
        <path
          d="M4 13C62 7 138 5 296 8M38 17C112 12 196 11 270 13"
          fill="none"
          stroke={stroke}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          style={{ strokeWidth: "0.045em" }}
        />
      </svg>
    </span>
  );
}

// A word gone over with a pink highlighter, which swipes across as the page
// opens. The pink is deeper in dark mode, so the white word stays readable.
function Highlight({ children, isDark, delay }: { children: string; isDark: boolean; delay: number }) {
  const [color, opacity] = isDark ? ["#c2527a", 0.85] : ["#f7a8b8", 0.75];
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 30' preserveAspectRatio='none'><path d='M3 6L96 4L99 11L97 25L60 27L4 26L1 19Z' fill='${color}' fill-opacity='${opacity}'/></svg>`;
  return (
    <em
      className="highlight font-semibold not-italic"
      style={{ backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, animationDelay: `${delay}ms` }}
    >
      {children}
    </em>
  );
}

// A name doodled the way it goes on a notebook cover: fat letters outlined in
// pen and coloured in with pencil strokes. They pop in one at a time, then
// keep shifting a little, like a hand-drawn cartoon.
function BubbleName({ name, isDark }: { name: string; isDark: boolean }) {
  const [light, deep] = isDark ? ["#5f9cc4", "#3d6f94"] : ["#bddff5", "#6fb1e4"];
  const fill = `repeating-linear-gradient(-55deg, ${light} 0 0.08em, ${deep} 0.08em 0.13em)`;
  let n = 0;
  return (
    <>
      <span className="sr-only">{name}</span>
      <span aria-hidden className="flex flex-wrap gap-x-[0.38em]">
        {name.split(" ").map((word) => (
          <span key={word} className="flex gap-x-[0.07em] whitespace-nowrap">
            {[...word].map((letter, i) => {
              const at = n++;
              return (
                // Each letter starts on a different pose from its neighbours.
                <span key={i} className="bubble-letter" style={{ animationDelay: `${250 + at * 70}ms, ${-(at % 3) * 0.6}s` }}>
                  <span className="bubble-line">{letter}</span>
                  <span className="bubble-fill" style={{ backgroundImage: fill }}>
                    {letter}
                  </span>
                </span>
              );
            })}
          </span>
        ))}
      </span>
    </>
  );
}

// The Work page: a short introduction, then one scene per project.
export default function WorkPage() {
  const { isDark, go, border } = useSite();
  // A deeper blue than the logo's in light mode, so it stands off the paper.
  const underline = isDark ? ACCENT_BLUE_DARK : "#6fb1e4";

  const scenes: StageScene[] = [
    {
      id: "intro",
      node: (
        // The ball plays on a layer in front of the words.
        <>
          <div className="sheet relative flex w-full max-w-[860px] flex-col items-start">
            <p className="font-hand m-0 text-[clamp(38px,min(6vw,10vh),80px)] leading-[1.2] font-extrabold">
              <BubbleName name="Stanley Wan" isDark={isDark} />
            </p>
            <h1 className="m-0 mt-3 text-[clamp(68px,min(11vw,18vh),168px)] leading-[0.95] font-bold tracking-tight">
              <Underlined stroke={underline} delay={500}>Product</Underlined>
              <br />
              <Underlined stroke={underline} delay={950}>Designer</Underlined>
            </h1>
            <p className="font-hand m-0 mt-8 max-w-[600px] text-[clamp(19px,2.1vw,28px)] leading-snug font-medium text-balance">
              Making sense of complex problems with{" "}
              <Highlight isDark={isDark} delay={1400}>interactive</Highlight>,{" "}
              <Highlight isDark={isDark} delay={1700}>adaptable</Highlight> solutions.
            </p>
          </div>
          <Ball isDark={isDark} />
        </>
      ),
    },
    ...PROJECTS.map<StageScene>((p, i) => ({
      id: p.slug,
      bg: pastel(p.color, isDark),
      node: (
        <div
          className="sheet flex w-full max-w-[860px] flex-col items-start gap-6"
          style={{ textShadow: isDark ? "0 1px 3px rgba(0,0,0,0.45)" : "none" }}
        >
          <span className="text-xs font-semibold tracking-[0.16em] uppercase opacity-70">
            {String(i + 1).padStart(2, "0")} · {p.kind}
          </span>
          <Image
            src={isDark ? p.logo.dark : p.logo.light}
            alt=""
            width={144}
            height={144}
            unoptimized
            className="h-[84px] w-[84px] object-contain"
            style={{ filter: isDark ? "drop-shadow(0 1px 2px rgba(0,0,0,0.45))" : "none" }}
          />
          <h2 className="m-0 text-[clamp(52px,9vw,120px)] leading-[1] font-bold tracking-tight">{p.title}</h2>
          <p className="m-0 max-w-[580px] text-[clamp(18px,2vw,26px)] leading-snug">{p.blurb}</p>
          <a
            href={`/${p.slug}`}
            data-cursor-melt
            onClick={(e) => {
              if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              go(`/${p.slug}`);
            }}
            className="mt-2 inline-flex items-center gap-2 rounded-full border-[3px] px-6 py-3 text-base font-bold transition-transform duration-200 hover:scale-[1.04]"
            style={{ borderColor: border, textShadow: "none" }}
          >
            See the project <span aria-hidden>→</span>
          </a>
        </div>
      ),
    })),
  ];

  return <ScrollStage scenes={scenes} />;
}
