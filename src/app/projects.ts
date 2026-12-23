// The work, in the order it appears on the Work page, and the URL each
// project lives at (e.g. /limitus).
export const SITE_NAME = "Stanley Wan";

// The moving preview on a project's card (see Preview.tsx).
export type PreviewSource =
  | { type: "video"; src: string; poster: string }
  | { type: "fade"; images: string[] }
  | { type: "strip"; images: string[] }
  | { type: "push"; image: string };

export const PROJECTS: {
  slug: string;
  title: string;
  // The small label under the title on the Work page.
  kind: string;
  logo: { light: string; dark: string };
  blurb: string;
  preview: PreviewSource;
}[] = [
  {
    slug: "rising-team",
    title: "Rising Team",
    kind: "Internship · 2026",
    logo: { light: "/rising-team-logo-black.png", dark: "/rising-team-logo-white.png" },
    blurb: "A 60-minute team kit that helps employees hand routine tasks to AI while keeping the work only they can do.",
    preview: { type: "fade", images: ["/rising-team/04-figma-kits.webp", "/rising-team/02-ai-transformation.png", "/rising-team/03-team-call.webp"] },
  },
  {
    slug: "borderx-lab",
    title: "BorderX Lab",
    kind: "Internship · 2026",
    logo: { light: "/borderx-logo-black.png", dark: "/borderx-logo-white.png" },
    blurb: "New content strategies for social media and GEO. TikTok views up 10x, BeyondStyle daily users up 3x.",
    preview: {
      type: "strip",
      images: [
        "/inde-navarrette-carousel-cover.jpg",
        "/mbappe-carousel-cover.jpg",
        "/sadie-sink-carousel-cover.jpg",
        "/lebron-james-carousel-cover.jpg",
        "/caitlin-clark-carousel-cover.jpg",
      ],
    },
  },
  {
    slug: "limitus",
    title: "Limitus",
    kind: "Project · 2025",
    logo: { light: "/limitus/logo-black.svg", dark: "/limitus/logo-white.svg" },
    blurb: "A wrist brace for TFCC tears, stable enough to protect the wrist and loose enough to move in.",
    preview: { type: "video", src: "/previews/limitus.mp4", poster: "/previews/limitus.jpg" },
  },
  {
    slug: "solstice",
    title: "Solstice",
    kind: "Project",
    logo: { light: "/solstice/logo-black.svg", dark: "/solstice/logo-white.svg" },
    blurb: "A pavilion for the Perloff Hall courtyard, UCLA AUD summer program.",
    preview: { type: "fade", images: ["/solstice/interior-render.jpg", "/pavilion-model.png"] },
  },
  {
    slug: "glodesk",
    title: "Glodesk",
    kind: "Project",
    logo: { light: "/glodesk/logo-black.svg", dark: "/glodesk/logo-white.svg" },
    blurb: "Reimagining workspaces across Northwestern.",
    preview: { type: "push", image: "/glodesk-hero.png" },
  },
];

export function projectBySlug(slug: string) {
  return PROJECTS.find((p) => p.slug === slug) ?? null;
}
