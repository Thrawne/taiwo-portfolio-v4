import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { readContent } from "@/lib/content";
import { CaseStudyView } from "@/views/CaseStudyView";

type Params = { params: Promise<{ slug: string }> };

const find = (slug: string) => readContent().projects.find((p) => p.slug === slug && p.ready);

export function generateStaticParams() {
  return readContent()
    .projects.filter((p) => p.ready)
    .map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = find((await params).slug);
  return p ? { title: p.name, description: p.oneLiner } : {};
}

export default async function CaseStudy({ params }: Params) {
  const { slug } = await params;
  if (!find(slug)) notFound();
  return <CaseStudyView slug={slug} />;
}
