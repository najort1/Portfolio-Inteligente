"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Download, MapPin } from "lucide-react";
import { useLocale } from "@/context/locale-context";
import { projectDisplayName } from "@/lib/project-display-name";
import type { ProjectPublic, SiteSettings } from "@/lib/types";
import { ProjectPreview } from "./project-preview";
import styles from "./portfolio-hero.module.css";

interface PortfolioHeroProps {
  ownerName: string;
  settings: SiteSettings | null;
  project?: ProjectPublic;
}

export function PortfolioHero({ ownerName, settings, project }: PortfolioHeroProps) {
  const { t, localized, isEn } = useLocale();
  const role = localized(settings?.owner_title, settings?.translations, "owner_title");
  const location = localized(settings?.location, settings?.translations, "location");
  const configuredHeadline = localized(settings?.business_headline, settings?.translations, "business_headline");
  const defaultHeadlinePt = "Desenvolvimento full stack para produtos web e automações";
  const defaultHeadlineEn = "Full-stack development for web products and automation";
  const isDefaultHeadline = settings?.github_url === "https://github.com/najort1" &&
    settings.business_headline === defaultHeadlinePt &&
    (configuredHeadline === defaultHeadlinePt || configuredHeadline === defaultHeadlineEn);
  const headline = isDefaultHeadline
    ? isEn
      ? "I build web products, APIs, and automation, from visual tools for bots to integrations with local AI models."
      : "Desenvolvo produtos web, APIs e automações, de editores visuais para bots a integrações com modelos locais de IA."
    : configuredHeadline;
  const projectTitle = project
    ? projectDisplayName(localized(project.title, project.translations, "title") || project.title)
    : "";
  const business = isEn ? project?.translations?.en?.business_copy : undefined;
  const pitch = business?.pitch || business?.problem_solved ||
    project?.business_copy?.pitch || project?.business_copy?.problem_solved;

  return (
    <section
      aria-labelledby="portfolio-title"
      className={`${styles.hero} grid gap-8 lg:gap-10 xl:gap-14 ${project ? "lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-start" : ""}`}
    >
      <div className="min-w-0 pt-0.5 lg:pt-2">
        {(settings?.avatar_url || role || location) && (
          <div className="mb-5 flex items-center gap-3.5 sm:mb-6 sm:gap-4">
            {settings?.avatar_url && (
              <Image
                src={settings.avatar_url}
                alt=""
                width={76}
                height={76}
                priority
                className="size-16 shrink-0 rounded-full border border-[var(--border)] object-cover shadow-[0_0_25px_#5fbaff1f] sm:size-[4.75rem]"
              />
            )}
            <div className="min-w-0 space-y-1">
              {role && <p className="break-words text-base font-semibold text-[var(--foreground)]">{role}</p>}
              {location && (
                <p className="flex items-center gap-1.5 break-words text-sm text-[var(--muted)]">
                  <MapPin aria-hidden="true" className="size-4 shrink-0 text-[var(--primary)]" />
                  {location}
                </p>
              )}
            </div>
          </div>
        )}
        <h1 id="portfolio-title" className="max-w-[13ch] break-words text-[clamp(2.5rem,5.3vw,4.125rem)] font-extrabold leading-[0.99] tracking-[-0.052em] text-[var(--foreground)] sm:text-[clamp(3rem,5.3vw,4.125rem)] lg:max-w-none lg:text-[clamp(3.5rem,5.3vw,4.125rem)]">
          {ownerName}
        </h1>
        {headline && (
          <p className="mt-4 max-w-[39ch] break-words text-lg leading-snug text-[var(--muted)] [text-wrap:pretty] lg:text-[1.25rem]">
            {headline}
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 sm:mt-7">
          <a href="#projects" className="inline-flex min-h-12 items-center gap-3 rounded-md bg-[var(--primary)] px-4 text-[0.9375rem] font-bold text-[var(--primary-foreground)] hover:brightness-110 sm:px-5">
            {t("hero.cta_projects")}
            <ArrowRight aria-hidden="true" className="size-4" />
          </a>
          {settings?.cv_url && (
            <a href={settings.cv_url} download target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--card)] px-4 text-[0.9375rem] font-semibold text-[var(--foreground)] hover:border-[var(--primary)] sm:px-5">
              <Download aria-hidden="true" className="size-4" />
              {t("hero.cta_cv")}
            </a>
          )}
        </div>
      </div>

      {project && (
        <section className="min-w-0 space-y-4" aria-label={t("hero.project_preview")}>
          <ProjectPreview project={project} variant="hero" />
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-l border-[var(--primary)] pl-3.5 sm:pl-4">
            <div className="min-w-0 flex-1 basis-56">
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.13em] text-[var(--primary)]">{t("hero.project_preview")}</p>
              <h2 className="break-words text-xl font-bold leading-tight tracking-[-0.025em] text-[var(--foreground)]">{projectTitle}</h2>
              {pitch && <p className="mt-1 break-words text-[0.9375rem] leading-snug text-[var(--muted)]">{pitch}</p>}
            </div>
            <Link
              href={`/projects/${project.slug}`}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 text-[0.9375rem] font-semibold text-[var(--primary)] underline-offset-4 hover:underline"
            >
              {isEn ? "View details" : "Ver detalhes"}
              <span className="sr-only"> — {projectTitle}</span>
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </section>
      )}
    </section>
  );
}
