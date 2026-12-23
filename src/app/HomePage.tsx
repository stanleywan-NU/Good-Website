"use client";

import { BubbleName, Highlight } from "./Emphasis";
import { LogoMark } from "./Doodles";
import Jar from "./Jar";
import { useSite } from "./site";

// A word with a colored-pencil line under it, which draws itself as the page
// opens. It sits behind the letters, so a tail like the g's crosses over it.
function Underlined({ children, stroke, delay }: { children: string; stroke: string; delay: number }) {
  return (
    <span className="relative isolate inline-block">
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

// The first page: who you are, and a jar of crumpled drafts to pull from.
export default function HomePage() {
  const { isDark } = useSite();
  // Marigold under the headline, so it stands apart from the blue name.
  const underline = isDark ? "#d99a1f" : "#f2b330";

  return (
    <>
      <span aria-hidden className="absolute top-3 left-[42px] @min-[560px]:top-5 @min-[560px]:left-[74px]">
        <LogoMark isDark={isDark} />
      </span>
      <div className="flex min-h-full flex-col items-center justify-center gap-10 pt-12 @min-[560px]:pt-0 @min-[820px]:flex-row @min-[820px]:justify-between">
        <div className="w-full min-w-0 @min-[820px]:flex-1">
          <p className="m-0 text-[clamp(38px,min(6.2cqw,9vh),76px)] leading-[1.2] font-extrabold">
            <BubbleName name="Stanley Wan" isDark={isDark} />
          </p>
          <h1 className="m-0 mt-3 text-[clamp(54px,min(10.5cqw,17vh),140px)] leading-[0.98] font-bold tracking-tight">
            <Underlined stroke={underline} delay={500}>Product</Underlined>
            <br />
            <Underlined stroke={underline} delay={950}>Designer</Underlined>
          </h1>
          <p className="m-0 mt-8 max-w-[560px] text-[clamp(19px,2.2cqw,26px)] leading-snug font-medium text-balance">
            Making sense of complex problems with{" "}
            <Highlight isDark={isDark} delay={1400}>interactive</Highlight>,{" "}
            <Highlight isDark={isDark} delay={1700}>adaptable</Highlight> solutions.
          </p>
        </div>
        <Jar />
      </div>
    </>
  );
}
