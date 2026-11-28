import type { Metadata } from "next";
import "./globals.css";
import { PersonaProvider } from "@/context/persona-context";
import { LocaleProvider } from "@/context/locale-context";
import { getPublicSiteSettings } from "@/lib/api-client";

/**
 * Site metadata.
 *
 * Identity is never fabricated: when the database has no configured owner the
 * metadata falls back to the neutral site brand instead of inventing a person,
 * a profession or an author. A fresh instance therefore publishes neutral copy
 * until the portfolio owner saves their own name/title in /admin.
 */
const SITE_BRAND = "Autonomous Portfolio";

const NEUTRAL_DESCRIPTION =
  "Autonomous software engineering portfolio built with Next.js, FastAPI and Tailwind CSS.";

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const settings = await getPublicSiteSettings().catch(() => null);

  const ownerName = settings?.owner_name?.trim();
  const ownerTitle = settings?.owner_title?.trim();

  const title = ownerName
    ? ownerTitle
      ? `${ownerName} | ${ownerTitle}`
      : ownerName
    : SITE_BRAND;

  const description =
    settings?.seo_description || settings?.business_summary || NEUTRAL_DESCRIPTION;

  const ogImage = settings?.seo_og_image || `${siteUrl}/icon.svg`;

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: title,
      template: `%s | ${ownerName || SITE_BRAND}`,
    },
    description,
    keywords: settings?.seo_keywords || undefined,
    authors: ownerName ? [{ name: ownerName }] : undefined,
    icons: {
      icon: "/icon.svg",
      shortcut: "/icon.svg",
      apple: "/icon.svg",
    },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      alternateLocale: ["en_US"],
      url: siteUrl,
      title,
      description,
      siteName: ownerName ? `${ownerName} Portfolio` : SITE_BRAND,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased min-h-screen bg-[#07090e] text-[#f3f4f6]">
        <PersonaProvider>
          <LocaleProvider>{children}</LocaleProvider>
        </PersonaProvider>
      </body>
    </html>
  );
}
