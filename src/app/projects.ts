// The work, in the order it appears on the Work page, and the URL each
// project lives at (e.g. /limitus).
export const SITE_NAME = "Stanley Wan";

export const PROJECTS: {
  slug: string;
  title: string;
  // The small label above the title on the Work page.
  kind: string;
  logo: { light: string; dark: string };
  // The picture taped to its card on the Work page.
  thumb: string;
  blurb: string;
}[] = [
  {
    slug: "rising-team",
    title: "Rising Team",
    kind: "Internship · 2026",
    logo: { light: "/rising-team-logo-black.png", dark: "/rising-team-logo-white.png" },
    thumb: "/rising-team/03-team-call.webp",
    blurb: "A 60-minute team kit that helps employees hand routine tasks to AI while keeping the work only they can do.",
  },
  {
    slug: "borderx-lab",
    title: "BorderX Lab",
    kind: "Internship · 2026",
    logo: { light: "/borderx-logo-black.png", dark: "/borderx-logo-white.png" },
    thumb: "/inde-navarrette-carousel-cover.jpg",
    blurb: "New content strategies for social media and GEO. TikTok views up 10x, BeyondStyle daily users up 3x.",
  },
  {
    slug: "limitus",
    title: "Limitus",
    kind: "Project · 2025",
    logo: { light: "/limitus/logo-black.svg", dark: "/limitus/logo-white.svg" },
    thumb: "/limitus/final-brace-clean.jpg",
    blurb: "A wrist brace for TFCC tears, stable enough to protect the wrist and loose enough to move in.",
  },
  {
    slug: "solstice",
    title: "Solstice",
    kind: "Project",
    logo: { light: "/solstice/logo-black.svg", dark: "/solstice/logo-white.svg" },
    thumb: "/solstice/interior-render.jpg",
    blurb: "A pavilion for the Perloff Hall courtyard, UCLA AUD summer program.",
  },
  {
    slug: "glodesk",
    title: "Glodesk",
    kind: "Project",
    logo: { light: "/glodesk/logo-black.svg", dark: "/glodesk/logo-white.svg" },
    thumb: "/glodesk-hero.png",
    blurb: "Reimagining workspaces across Northwestern.",
  },
];

export function projectBySlug(slug: string) {
  return PROJECTS.find((p) => p.slug === slug) ?? null;
}
