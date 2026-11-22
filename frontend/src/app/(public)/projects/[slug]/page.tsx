import React from "react";
import type { Metadata } from "next";
import { getPublicProjectBySlug, getPublicReferences } from "@/lib/api-client";
import { getProjectCover } from "@/lib/project-covers";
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
      description: "Projeto de engenharia de software autônomo.",
    };
  }

  const cover = getProjectCover(project.slug, project.primary_language, project.detected_stack);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const title = `${project.title} | Arquitetura de Software`;
  const description =
    project.business_copy?.pitch ||
    project.technical_copy?.architecture_summary ||
    project.business_copy?.problem_solved ||
    "Case study de arquitetura distribuída e engenharia de software de alta performance.";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      url: `${siteUrl}/projects/${project.slug}`,
      images: [
        {
          url: cover.url,
          width: 1200,
          height: 630,
          alt: project.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [cover.url],
    },
  };
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;

  const project = await getPublicProjectBySlug(slug);
  const references = project?.id
    ? await getPublicReferences(project.id)
    : [];

  return <ProjectDetailClient project={project} references={references} />;
}
