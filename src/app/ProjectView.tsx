"use client";

import Link from "next/link";
import { BorderXBody, GlodeskTour, LimitusBody, LIMITUS_PAGE, BORDERX_PAGE, ProjectPage, RISING_TEAM_PAGE, SolsticeSun } from "./content";
import { projectBySlug } from "./projects";
import { useSite } from "./site";

// One project's full page: the case study, on the same paper as everything else.
export default function ProjectView({ slug }: { slug: string }) {
  const { fg, border, go } = useSite();
  if (!projectBySlug(slug)) return null;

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
  if (slug === "solstice") body = <SolsticeSun fg={fg} borderColor={border} gap={36} />;
  if (slug === "glodesk") body = <GlodeskTour fg={fg} borderColor={border} gap={36} />;

  const back = (
    <Link
      href="/work"
      data-cursor-melt
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        go("/work");
      }}
      className="inline-flex items-center gap-2 rounded-full border-[3px] px-5 py-2 text-base font-bold transition-transform duration-200 hover:scale-[1.04]"
      style={{ borderColor: border }}
    >
      <span aria-hidden>←</span> All work
    </Link>
  );

  return (
    <>
      {back}
      <div className="mt-6 mb-12">{body}</div>
      {back}
    </>
  );
}
