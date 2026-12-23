"use client";

import Image from "next/image";
import { PROJECTS } from "./projects";
import { useSite } from "./site";

const TILTS = [-1.4, 1.2, -0.8, 1.5, -1.1];

// The contents page for the work: every project as a print taped to the paper.
export default function WorkPage() {
  const { isDark, go } = useSite();

  return (
    <>
      <h1 className="m-0 text-[clamp(38px,5cqw,58px)] leading-[1.1] font-bold">Work</h1>
      <ul className="m-0 mt-6 grid list-none gap-x-7 gap-y-8 p-0 @min-[560px]:grid-cols-2 @min-[860px]:grid-cols-3">
        {PROJECTS.map((p, i) => (
          <li key={p.slug}>
            <a
              href={`/${p.slug}`}
              onClick={(e) => {
                if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                go(`/${p.slug}`);
              }}
              className="taped flex h-full flex-col gap-1 transition-transform duration-200 hover:scale-[1.03]"
              style={{ rotate: `${TILTS[i % TILTS.length]}deg` }}
              data-cursor-melt
            >
              <span className="relative block aspect-[2/1] w-full overflow-hidden">
                <Image src={p.thumb} alt="" fill sizes="(min-width: 768px) 360px, 90vw" className="object-cover" />
              </span>
              <span className="mt-2 flex items-center gap-2 text-[21px] leading-tight font-bold">
                <Image src={isDark ? p.logo.dark : p.logo.light} alt="" width={22} height={22} unoptimized className="h-[22px] w-[22px] object-contain" />
                {p.title}
              </span>
              <span className="text-[12px] font-semibold tracking-[0.08em] uppercase opacity-60">{p.kind}</span>
              <span className="text-[14px] leading-snug">{p.blurb}</span>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
