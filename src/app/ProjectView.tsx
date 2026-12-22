"use client";

import { useEffect } from "react";
import { BorderXBody, GlodeskTour, LimitusBody, LIMITUS_PAGE, BORDERX_PAGE, ProjectPage, RISING_TEAM_PAGE, SolsticeSun } from "./content";
import { useSite } from "./Shell";
import { projectBySlug } from "./projects";
import { pastel } from "./theme";

// One project's full page: its color as the background, then the case study.
export default function ProjectView({ slug }: { slug: string }) {
  const { isDark, fg, border, go } = useSite();
  const project = projectBySlug(slug);
  const color = project ? pastel(project.color, isDark) : null;
  // The project's color goes behind the page (the grid shows through it).
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("backdrop", { detail: color }));
    return () => {
      window.dispatchEvent(new CustomEvent("backdrop", { detail: null }));
    };
  }, [color]);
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
      <div className="sheet page-fade-in mx-auto flex min-h-screen max-w-[1100px] items-center pr-6 pl-14 pt-28 pb-20 md:pl-[350px]">
        <div className="w-full" style={{ minHeight: 480 }}>
          <SolsticeSun fg={fg} borderColor={border} gap={36} />
        </div>
      </div>
    );
  if (slug === "glodesk")
    body = (
      <div className="sheet page-fade-in mx-auto flex min-h-screen max-w-[1100px] items-center pr-6 pl-14 pt-28 pb-20 md:pl-[350px]">
        <div className="w-full" style={{ minHeight: 480 }}>
          <GlodeskTour fg={fg} borderColor={border} gap={36} />
        </div>
      </div>
    );

  return (
    <main
      className="relative min-h-screen"
      style={{
        color: fg,
        textShadow: isDark ? "0 1px 3px rgba(0,0,0,0.45)" : "none",
      }}
    >
      {body}
      <div className="sheet mx-auto max-w-[720px] pr-6 pl-14 pb-28 md:pl-[350px] min-[1400px]:px-6">
        <a
          href={`/#${slug}`}
          data-cursor-melt
          onClick={(e) => {
            if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            go(`/#${slug}`);
          }}
          className="inline-flex items-center gap-2 rounded-full border-[3px] px-6 py-3 text-base font-bold transition-transform duration-200 hover:scale-[1.04]"
          style={{ borderColor: border, textShadow: "none" }}
        >
          <span aria-hidden>←</span> Back to work
        </a>
      </div>
    </main>
  );
}
