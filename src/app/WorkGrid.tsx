"use client";

import Image from "next/image";
import Preview from "./Preview";
import { PROJECTS } from "./projects";
import { useSite } from "./Shell";
import { TAB_COLORS } from "./theme";

const TILTS = [-0.7, 0.6, -0.5, 0.7, -0.6];

// Every project on one screen: the two internships across the top, the other
// projects under them. On a phone they sit two to a row.
export default function WorkGrid() {
  const { isDark, go, border } = useSite();
  const tape = TAB_COLORS.Work[isDark ? "dark" : "light"];

  return (
    <div className="sheet @container w-full max-w-[1000px]">
      <h2 className="m-0 text-[clamp(30px,6vh,52px)] leading-none font-bold">Work</h2>
      <ul className="m-0 mt-[clamp(14px,3vh,30px)] grid list-none grid-cols-2 gap-x-4 gap-y-[clamp(12px,2.6vh,28px)] p-0 @[680px]:grid-cols-6 @[680px]:gap-x-6">
        {PROJECTS.map((p, i) => {
          const big = i < 2;
          return (
            <li
              key={p.slug}
              className={`${big ? "@[680px]:col-span-3" : "@[680px]:col-span-2"} ${i === PROJECTS.length - 1 ? "col-span-2" : ""}`}
            >
              <a
                href={`/${p.slug}`}
                data-cursor-melt
                onClick={(e) => {
                  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  go(`/${p.slug}`);
                }}
                className="group block rounded-lg"
              >
                <span className="relative block transition-transform duration-200 group-hover:scale-[1.03]" style={{ rotate: `${TILTS[i % TILTS.length]}deg` }}>
                  <span aria-hidden className="absolute -top-2 left-1/2 z-10 h-4 w-16 -translate-x-1/2 -rotate-3 opacity-80" style={{ background: tape }} />
                  <span
                    className={`relative block overflow-hidden rounded-[14px_5px_16px_6px/6px_15px_5px_14px] border-2 bg-black/5 ${
                      big ? "h-[clamp(76px,13vh,128px)] @[680px]:h-[clamp(120px,27vh,250px)]" : "h-[clamp(76px,13vh,128px)] @[680px]:h-[clamp(100px,21vh,200px)]"
                    }`}
                    style={{ borderColor: border }}
                  >
                    <Preview preview={p.preview} />
                  </span>
                </span>
                <span className="mt-2 flex items-center gap-2 text-[clamp(16px,2.6vh,23px)] leading-tight font-bold">
                  <Image src={isDark ? p.logo.dark : p.logo.light} alt="" width={20} height={20} unoptimized className="h-5 w-5 shrink-0 object-contain" />
                  {p.title}
                </span>
                <span className="block text-[11px] font-semibold tracking-[0.1em] uppercase opacity-60">{p.kind}</span>
                <span className="mt-0.5 line-clamp-3 text-[14px] leading-snug max-[767px]:hidden [@media(max-height:640px)]:hidden" style={{ fontFamily: "var(--font-geist)" }}>
                  {p.blurb}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
