import React from "react";
import {
  getPublicCemetery,
  getPublicGraphData,
  getPublicProjects,
  getPublicReferences,
  getPublicSiteSettings,
} from "@/lib/api-client";
import { HomeClient } from "@/components/public/home-client";

// Ensure build succeeds even if backend is offline at build time
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [settings, projects, graphData, references] = await Promise.all([
    getPublicSiteSettings(),
    getPublicProjects("APPROVED"),
    getPublicGraphData(),
    getPublicReferences(),
  ]);

  return (
    <HomeClient
      settings={settings}
      projects={projects}
      graphData={graphData}
      references={references}
    />
  );
}
