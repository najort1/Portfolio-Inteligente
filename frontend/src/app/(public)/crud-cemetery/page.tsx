import React from "react";
import { getPublicCemetery, getPublicSiteSettings } from "@/lib/api-client";
import { CemeteryClient } from "@/components/public/cemetery-client";

export const dynamic = "force-dynamic";

export default async function CrudCemeteryPage() {
  const [rejectedProjects, settings] = await Promise.all([getPublicCemetery(), getPublicSiteSettings()]);

  return <CemeteryClient rejectedProjects={rejectedProjects} ownerName={settings?.owner_name} />;
}
