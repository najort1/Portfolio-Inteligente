import type { ReactNode } from "react";
import { Footer } from "@/components/public/footer";
import { Navbar } from "@/components/public/navbar";
import { getPublicSiteSettings } from "@/lib/api-client";

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const settings = await getPublicSiteSettings();
  const publishedSettings = settings?.owner_name?.trim() && settings.owner_title?.trim()
    ? settings
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar ownerName={publishedSettings?.owner_name} />
      <div className="flex flex-1 flex-col">{children}</div>
      <Footer settings={publishedSettings} />
    </div>
  );
}
