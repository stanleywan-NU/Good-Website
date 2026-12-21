"use client";

import Image from "next/image";
import ScrollStage, { type StageScene } from "./ScrollStage";
import { useSite } from "./Shell";
import { PROJECTS } from "./projects";
import { PASTEL_YELLOW, PASTEL_YELLOW_DARK, pastel } from "./theme";

// The Work page: your name, then one scene per project.
export default function WorkPage() {
  const { isDark, go, border } = useSite();

  const scenes: StageScene[] = [
    {
      id: "intro",
      node: (
        <div className="relative w-full max-w-[1000px]">
          <div
            aria-hidden
            className="circle-in absolute -top-[18%] -right-[4%] aspect-square w-[clamp(260px,44vw,560px)] rounded-full"
            style={{ backgroundColor: isDark ? PASTEL_YELLOW_DARK : PASTEL_YELLOW }}
          />
          <div className="relative flex flex-col gap-2">
            <p className="m-0 text-[clamp(26px,3.6vw,46px)] font-bold tracking-tight">Hi, my name is</p>
            <h1 className="m-0 text-[clamp(64px,12.5vw,176px)] leading-[0.9] font-bold tracking-tighter">
              Stanley Wan.
            </h1>
            <p className="m-0 mt-4 max-w-[520px] text-[clamp(20px,2.4vw,30px)] leading-snug font-medium">
              I&apos;m a designer in Chicago, originally from the Bay Area.
            </p>
            <div className="mt-14 flex items-center gap-3 text-xs font-semibold tracking-[0.16em] uppercase opacity-70">
              <span className="scroll-hint block h-10 w-px bg-current" />
              Scroll
            </div>
          </div>
        </div>
      ),
    },
    ...PROJECTS.map<StageScene>((p, i) => ({
      id: p.slug,
      bg: pastel(p.color, isDark),
      node: (
        <div
          className="flex w-full max-w-[860px] flex-col items-start gap-6"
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
          <h2 className="m-0 text-[clamp(52px,9vw,120px)] leading-[0.95] font-bold tracking-tighter">{p.title}</h2>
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

  return <ScrollStage scenes={scenes} dwell={1.3} />;
}
