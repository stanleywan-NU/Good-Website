"use client";

import Image from "next/image";
import ScrollStage, { type StageScene } from "./ScrollStage";
import ScrollCue from "./ScrollCue";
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
            <p className="font-hand m-0 text-[clamp(24px,3vw,40px)] font-semibold">Hi! I&apos;m Stanley.</p>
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
            <ScrollCue />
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
