"use client";

import ScrollStage, { type StageScene } from "./ScrollStage";
import { useSite } from "./Shell";
import Ball from "./Ball";
import WorkGrid from "./WorkGrid";
import { BubbleName, Highlight } from "./Emphasis";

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

// The home page: a short introduction, then one scroll down to all the work.
export default function WorkPage() {
  const { isDark } = useSite();
  // Marigold under the headline, so it stands apart from the blue name.
  const underline = isDark ? "#d99a1f" : "#f2b330";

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
    { id: "work", node: <WorkGrid /> },
  ];

  return <ScrollStage scenes={scenes} />;
}
