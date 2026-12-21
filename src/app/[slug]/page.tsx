import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectView from "../ProjectView";
import { PROJECTS, SITE_NAME, projectBySlug } from "../projects";

// One page per project (/rising-team, /limitus, ...). Anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.slug }));
}

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const project = projectBySlug(slug);
  return { title: project ? `${project.title} — ${SITE_NAME}` : SITE_NAME };
}

export default async function Page({ params }: { params: Params }) {
  const { slug } = await params;
  if (!projectBySlug(slug)) notFound();
  return <ProjectView slug={slug} />;
}
