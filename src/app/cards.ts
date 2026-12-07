// The six boxes, in on-screen order, and the URL each one lives at. Index
// here is the same index the page uses for `data-card-index`, so
// CARD_SLUGS[i] is the path for box i (e.g. /limitus).
export const CARDS = [
  { slug: "profile", title: "Profile" },
  { slug: "rising-team", title: "Rising Team" },
  { slug: "borderx-lab", title: "BorderX Lab" },
  { slug: "limitus", title: "Limitus" },
  { slug: "solstice", title: "Solstice" },
  { slug: "glodesk", title: "Glodesk" },
] as const;

export const SITE_NAME = "Stanley Wan";

// "/limitus" -> 3, "/" or anything unknown -> null.
export function cardIndexFromPath(pathname: string): number | null {
  const slug = pathname.replace(/^\/+|\/+$/g, "");
  const i = CARDS.findIndex((c) => c.slug === slug);
  return i === -1 ? null : i;
}

export function cardPath(index: number): string {
  return `/${CARDS[index].slug}`;
}

export function cardDocumentTitle(index: number | null): string {
  return index === null ? `${SITE_NAME} — Portfolio` : `${CARDS[index].title} — ${SITE_NAME}`;
}
