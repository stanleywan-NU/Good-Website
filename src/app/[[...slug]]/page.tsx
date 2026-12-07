import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Portfolio from "../Portfolio";
import { CARDS, cardDocumentTitle, cardIndexFromPath } from "../cards";

// "/" plus one path per box (/profile, /rising-team, ...). Every one of them
// renders the same Portfolio component; a box's path just says which box
// starts out open. Anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return [{ slug: [] as string[] }, ...CARDS.map((c) => ({ slug: [c.slug] }))];
}

type Params = Promise<{ slug?: string[] }>;

function indexFor(slug: string[] | undefined): number | null {
  if (!slug || slug.length === 0) return null;
  if (slug.length > 1) notFound();
  const i = cardIndexFromPath(slug[0]);
  if (i === null) notFound();
  return i;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  return { title: cardDocumentTitle(indexFor(slug)) };
}

export default async function Page({ params }: { params: Params }) {
  const { slug } = await params;
  return <Portfolio initialIndex={indexFor(slug)} />;
}
