import React from "react";
import { getPublicProjectBySlug, getPublicReferences } from "@/lib/api-client";
import { ProjectDetailClient } from "@/components/public/project-detail-client";

export const dynamic = "force-dynamic";

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;

  const project = await getPublicProjectBySlug(slug);
  const references = project?.id
    ? await getPublicReferences(project.id)
    : [];

  return <ProjectDetailClient project={project} references={references} />;
}
