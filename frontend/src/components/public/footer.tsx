"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp, Github, Linkedin, Mail } from "lucide-react";
import { useLocale } from "@/context/locale-context";
import type { SiteSettings } from "@/lib/types";

const footerLink = "inline-flex min-h-11 items-center rounded-sm transition-colors hover:text-foreground";
const footerIcon = `${footerLink} size-11 justify-center`;

export function Footer({ settings }: { settings: SiteSettings | null }) {
  const { t, localized, isEn } = useLocale();
  const pathname = usePathname();
  const ownerName = settings?.owner_name?.trim() || t("nav.brand");
  const ownerTitle = localized(settings?.owner_title, settings?.translations, "owner_title");
  const isArchive = pathname === "/cemetery" || pathname === "/crud-cemetery";

  return (
    <footer className="border-t border-border bg-background text-sm text-[var(--muted)]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 px-4 py-6 sm:px-6 lg:gap-x-8 lg:px-8">
        <div className="min-w-0 basis-full pb-2 sm:basis-auto sm:pb-0">
          <p className="break-words text-[15px] font-semibold text-foreground">{ownerName}</p>
          <p className="mt-1 break-words">{ownerTitle || t("footer.desc")}</p>
        </div>
        <p className="py-2 lg:border-l lg:border-border lg:pl-8">&copy; {new Date().getFullYear()} {ownerName}</p>

        <div className="flex flex-wrap items-center gap-x-4 sm:ml-auto lg:gap-x-6">
          <div className="-ml-2 flex items-center">
            {settings?.github_url && (
              <a href={settings.github_url} target="_blank" rel="noreferrer" className={footerIcon} aria-label="GitHub">
                <Github className="size-[1.125rem]" aria-hidden="true" />
              </a>
            )}
            {settings?.linkedin_url && (
              <a href={settings.linkedin_url} target="_blank" rel="noreferrer" className={footerIcon} aria-label="LinkedIn">
                <Linkedin className="size-[1.125rem]" aria-hidden="true" />
              </a>
            )}
            {settings?.email && (
              <a href={`mailto:${settings.email}`} className={footerIcon} aria-label={isEn ? "Send an email" : "Enviar e-mail"}>
                <Mail className="size-[1.125rem]" aria-hidden="true" />
              </a>
            )}
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0 })}
              className={footerIcon}
              aria-label={isEn ? "Back to top" : "Voltar ao topo"}
            >
              <ArrowUp className="size-[1.125rem]" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label={isEn ? "Footer navigation" : "Navegação do rodapé"} className="border-l border-border pl-4 lg:pl-6">
            <Link
              href="/cemetery"
              aria-current={isArchive ? "page" : undefined}
              className={`${footerLink} aria-[current=page]:text-foreground aria-[current=page]:underline aria-[current=page]:underline-offset-4`}
            >
              {isEn ? "CRUD Cemetery" : "Cemitério de CRUD"}
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
