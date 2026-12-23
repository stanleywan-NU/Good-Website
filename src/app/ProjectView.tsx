"use client";

import Link from "next/link";
import { BorderXBody, GlodeskTour, LimitusBody, LIMITUS_PAGE, BORDERX_PAGE, ProjectPage, RISING_TEAM_PAGE, SolsticeSun } from "./content";
import { useSite } from "./Shell";
import { projectBySlug } from "./projects";

// One project's full page: the case study, on the same paper as everything else.
export default function ProjectView({ slug }: { slug: string }) {
  const { fg, border, go } = useSite();
  const project = projectBySlug(slug);
  if (!project) return null;

  let body: React.ReactNode = null;
  if (slug === "rising-team") body = <ProjectPage page={RISING_TEAM_PAGE} fg={fg} />;
  if (slug === "borderx-lab")
    body = (
      <ProjectPage page={BORDERX_PAGE} fg={fg}>
        <BorderXBody fg={fg} />
      </ProjectPage>
    );
  if (slug === "limitus")
    body = (
      <ProjectPage page={LIMITUS_PAGE} fg={fg}>
        <LimitusBody fg={fg} />
      </ProjectPage>
    );
  if (slug === "solstice")
    body = (
      <div className="sheet page-fade-in flex min-h-screen items-center pt-28 pr-6 pb-20 pl-14 md:pr-14 md:pl-[350px]">
        <div className="w-full" style={{ minHeight: 480 }}>
          <div className="@container mx-auto w-full max-w-[1100px]">
          <SolsticeSun fg={fg} borderColor={border} gap={36} />
        </div>
        </div>
      </div>
    );
  if (slug === "glodesk")
    body = (
      <div className="sheet page-fade-in flex min-h-screen items-center pt-28 pr-6 pb-20 pl-14 md:pr-14 md:pl-[350px]">
        <div className="w-full" style={{ minHeight: 480 }}>
          <div className="@container mx-auto w-full max-w-[1100px]">
          <GlodeskTour fg={fg} borderColor={border} gap={36} />
        </div>
        </div>
      </div>
    );

  return (
    <main className="relative min-h-screen" style={{ color: fg }}>
      {body}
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
