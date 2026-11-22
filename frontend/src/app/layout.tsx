import type { Metadata } from "next";
import "./globals.css";
import { PersonaProvider } from "@/context/persona-context";
import { LocaleProvider } from "@/context/locale-context";
import { getPublicSiteSettings } from "@/lib/api-client";

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const settings = await getPublicSiteSettings().catch(() => null);

  const title = settings?.owner_name
    ? `${settings.owner_name} | ${settings.owner_title}`
    : "Lucas Vasconcelos | Principal Software Engineer & Cloud Architect";

  const description =
    settings?.seo_description ||
    settings?.business_summary ||
    "Portfólio de Engenharia de Software Autônomo com visão dual (Negócios & Técnico), avaliação por IA e Cemitério de CRUD.";

  const ogImage = settings?.seo_og_image || `${siteUrl}/icon.svg`;

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: title,
      template: `%s | ${settings?.owner_name || "Autonomous Portfolio"}`,
    },
    description,
    keywords: settings?.seo_keywords || [
      "Software Engineer",
      "Cloud Architect",
      "Distributed Systems",
      "Kafka",
      "Next.js",
      "FastAPI",
      "Go",
      "Python",
    ],
    authors: [{ name: settings?.owner_name || "Lucas Vasconcelos" }],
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
      siteName: `${settings?.owner_name || "Lucas Vasconcelos"} Portfolio`,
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
