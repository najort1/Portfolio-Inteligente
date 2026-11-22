import React from "react";
import { getPublicCemetery } from "@/lib/api-client";
import { CemeteryClient } from "@/components/public/cemetery-client";

export const dynamic = "force-dynamic";

export default async function CrudCemeteryPage() {
  const rejectedProjects = await getPublicCemetery();

  return <CemeteryClient rejectedProjects={rejectedProjects} />;
}
