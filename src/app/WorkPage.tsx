"use client";

import Image from "next/image";
import ScrollStage, { type StageScene } from "./ScrollStage";
import { useSite } from "./Shell";
import { PROJECTS } from "./projects";
import Ball from "./Ball";
import { island, pastel } from "./theme";

// The Work page: a short introduction, then one scene per project.
export default function WorkPage() {
  const { isDark, go, border } = useSite();

  const scenes: StageScene[] = [
    {
      id: "intro",
      node: (
        // The words sit on their own card, above the dots; the ball plays on
        // the layer above that and uses the card's top edge as a ledge.
        <>
          <div data-ball-ledge className="relative w-fit max-w-full rounded-[32px] px-5 py-8 md:px-6 lg:px-14 lg:py-12" style={island(isDark)}>
            <p className="m-0 text-[clamp(22px,3vw,40px)] font-semibold tracking-tight">Hi! I&apos;m Stanley.</p>
            <h1 className="m-0 mt-3 text-[min(16vw,68px)] leading-[0.88] font-bold tracking-tighter md:text-[clamp(68px,min(10vw,17vh),150px)]">
              Product
              <br />
              Designer
            </h1>
            <p className="m-0 mt-8 max-w-[600px] text-[clamp(18px,2.1vw,28px)] leading-snug font-medium text-balance">
              Making sense of complex problems with interactive, adaptable solutions.
            </p>
          </div>
          <div className="pointer-events-none absolute right-0 bottom-6 left-0 flex items-center justify-center gap-3 pl-8 text-xs font-semibold tracking-[0.16em] uppercase opacity-70 md:pl-[294px]">
            <span className="scroll-hint block h-10 w-px bg-current" />
            Scroll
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

  return <ScrollStage scenes={scenes} />;
}
