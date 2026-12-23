"use client";

import Link from "next/link";
import CaseStudy from "./CaseStudy";
import { STUDIES } from "./caseStudies";
import { useSite } from "./Shell";
import { projectBySlug } from "./projects";

// One project's full page: the case study, on the same paper as everything else.
export default function ProjectView({ slug }: { slug: string }) {
  const { fg, border, go } = useSite();
  const project = projectBySlug(slug);
  if (!project) return null;

  return (
    <main className="relative min-h-screen" style={{ color: fg }}>
      <CaseStudy title={project.title} study={STUDIES[slug]} />
      <div className="sheet pr-6 pb-28 pl-14 md:pr-14 md:pl-[350px]">
        <div className="mx-auto w-full max-w-[1100px]">
        <Link
          href="/#work"
          data-cursor-melt
          onClick={(e) => {
            if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            go("/#work");
          }}
          className="inline-flex items-center gap-2 rounded-full border-[3px] px-6 py-3 text-base font-bold transition-transform duration-200 hover:scale-[1.04]"
          style={{ borderColor: border }}
        >
          <span aria-hidden>←</span> Back to work
        </Link>
        </div>
      </div>
    </main>
  );
}
