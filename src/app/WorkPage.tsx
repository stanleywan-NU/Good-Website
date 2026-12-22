"use client";

import Image from "next/image";
import ScrollStage, { type StageScene } from "./ScrollStage";
import { useSite } from "./Shell";
import { PROJECTS } from "./projects";
import Ball from "./Ball";
import { pastel } from "./theme";

// The Work page: a short introduction, then one scene per project.
export default function WorkPage() {
  const { isDark, go, border } = useSite();

  const scenes: StageScene[] = [
    {
      id: "intro",
      node: (
        // The ball plays on a layer in front of the words.
        <>
          <div className="sheet relative flex w-full max-w-[860px] flex-col items-start">
            <p className="font-hand m-0 text-[clamp(24px,3vw,40px)] font-semibold">Hi! I&apos;m Stanley.</p>
            <h1 className="m-0 mt-3 text-[clamp(68px,min(11vw,18vh),168px)] leading-[0.95] font-bold tracking-tight">
              Product
              <br />
              Designer
            </h1>
            <p className="m-0 mt-8 max-w-[600px] text-[clamp(19px,2.1vw,28px)] leading-snug font-medium text-balance">
              Making sense of complex problems with interactive, adaptable solutions.
            </p>
            <div className="mt-14 flex items-center gap-3 text-xs font-semibold tracking-[0.16em] uppercase opacity-70">
              <span className="scroll-hint block h-10 w-px bg-current" />
              Scroll
            </div>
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
