import React from "react";
import type { Metadata } from "next";
import { getPublicProjectBySlug, getPublicReferences, getPublicSiteSettings } from "@/lib/api-client";
import { PORTFOLIO_PREVIEW } from "@/lib/portfolio-brand";
import { ProjectDetailClient } from "@/components/public/project-detail-client";

export const dynamic = "force-dynamic";

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublicProjectBySlug(slug).catch(() => null);

  if (!project) {
    return {
      title: "Projeto Não Encontrado",
      description: "Projeto de desenvolvimento de software.",
    };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const title = project.title;
  const description =
    project.business_copy?.pitch ||
    project.technical_copy?.architecture_summary ||
    project.business_copy?.problem_solved ||
    "Estudo de caso de desenvolvimento de software.";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      url: `${siteUrl}/projects/${project.slug}`,
      images: [{ ...PORTFOLIO_PREVIEW, alt: project.title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [PORTFOLIO_PREVIEW.url],
    },
  };
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;

  const [project, settings] = await Promise.all([getPublicProjectBySlug(slug), getPublicSiteSettings()]);
  const references = project?.id
    ? await getPublicReferences(project.id)
    : [];

  return <ProjectDetailClient project={project} references={references} ownerName={settings?.owner_name} />;
}
