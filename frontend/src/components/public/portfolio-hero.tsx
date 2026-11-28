"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Briefcase, Cpu, Download, Github, Linkedin, Mail, MapPin } from "lucide-react";
import { useLocale } from "@/context/locale-context";
import { usePersona } from "@/context/persona-context";
import type { ProjectPublic, SiteSettings } from "@/lib/types";
import { ProjectCover } from "./project-cover";

const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300";

interface PortfolioHeroProps {
  ownerName: string;
  settings: SiteSettings | null;
  project?: ProjectPublic;
}

export function PortfolioHero({ ownerName, settings, project }: PortfolioHeroProps) {
  const { t, localized, isEn } = useLocale();
  const { isBusiness, setPersona } = usePersona();
  const role = localized(settings?.owner_title, settings?.translations, "owner_title");
  const location = localized(settings?.location, settings?.translations, "location");
  const headline = localized(
    isBusiness ? settings?.business_headline : settings?.technical_headline,
    settings?.translations,
    isBusiness ? "business_headline" : "technical_headline"
  ) || t(isBusiness ? "hero.business_intro" : "hero.technical_intro");

  const projectTitle = project && (localized(project.title, project.translations, "title") || project.title);
  const business = project && ((isEn && project.translations?.en?.business_copy?.pitch) ||
    project.business_copy?.pitch || project.business_copy?.problem_solved);
  const technical = project && ((isEn && project.translations?.en?.technical_copy?.architecture_summary) ||
    project.technical_copy?.architecture_summary || project.technical_copy?.trade_offs);
  const preview = isBusiness ? business || technical : technical || business;

  return (
    <section aria-labelledby="portfolio-title" className="border-b border-slate-800 pb-8 sm:pb-10">
      <div className={`grid items-center gap-7 sm:gap-10 ${project ? "lg:grid-cols-2 lg:gap-16" : ""}`}>
        <div className="min-w-0">
          <p className="mb-4 flex items-center gap-3 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-sky-300 sm:mb-6">
            <span aria-hidden="true" className="h-px w-6 shrink-0 bg-sky-400" />
            {t("hero.portfolio_label")}
          </p>
          <h1 id="portfolio-title" className="break-words text-[clamp(2.5rem,7vw,6.5rem)] font-extrabold leading-[0.98] tracking-[-0.055em] text-white">
            {ownerName}
          </h1>
          <p className="mt-4 max-w-[36ch] text-lg leading-snug text-slate-300 [text-wrap:pretty] sm:mt-6 sm:text-2xl">
            {headline}
          </p>
          <a href="#projects" className={`mt-6 inline-flex min-h-12 items-center gap-4 rounded-md bg-sky-300 px-5 text-sm font-bold text-[#07090e] hover:bg-sky-200 sm:mt-8 ${focus}`}>
            {t("hero.cta_projects")}
            <ArrowDown aria-hidden="true" className="h-4 w-4" />
          </a>
        </div>

        {project && (
          <section aria-labelledby="hero-preview-title" className="min-w-0 overflow-hidden rounded-xl border border-slate-700 bg-[#0d121f]">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-slate-800 px-4 py-1 sm:px-5">
              <p id="hero-preview-title" className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                {t("hero.project_preview")}
              </p>
              <div role="group" aria-label={t("hero.preview_view")} className="flex flex-wrap gap-1">
                <button type="button" aria-pressed={isBusiness} onClick={() => setPersona("business")} className={`inline-flex min-h-11 items-center gap-1.5 rounded px-2 text-xs font-semibold ${focus} ${isBusiness ? "text-amber-200" : "text-slate-400 hover:text-white"}`}>
                  <Briefcase aria-hidden="true" className="h-3.5 w-3.5" /> {t("persona.business")}
                </button>
                <button type="button" aria-pressed={!isBusiness} onClick={() => setPersona("technical")} className={`inline-flex min-h-11 items-center gap-1.5 rounded px-2 text-xs font-semibold ${focus} ${!isBusiness ? "text-sky-200" : "text-slate-400 hover:text-white"}`}>
                  <Cpu aria-hidden="true" className="h-3.5 w-3.5" /> {t("persona.technical")}
                </button>
              </div>
            </div>
            <div className="px-4 pb-3 pt-4 sm:px-5 sm:pt-5">
              <h2 className="break-words text-lg font-bold leading-snug text-white sm:text-xl">{projectTitle}</h2>
              <div aria-live="polite">
                {preview && <p className="mt-2 text-sm leading-relaxed text-slate-300">{preview}</p>}
              </div>
            </div>
            <div className="mx-4 overflow-hidden rounded-md border border-slate-800 sm:mx-5">
              <ProjectCover
                slug={project.slug}
                stack={project.detected_stack}
                title={projectTitle}
                aspectRatio="wide"
                mermaidDiagram={project.mermaid_diagram}
              />
            </div>
            <Link href={`/projects/${project.slug}`} className={`mx-4 my-1 inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-sky-200 hover:text-white sm:mx-5 ${focus}`}>
              {t("hero.open_case")}
              <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </section>
        )}
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-slate-800/80 pt-4 sm:mt-9">
        {(settings?.avatar_url || role || location) && (
          <div className="flex min-w-0 items-center gap-3 text-sm text-slate-400">
            {settings?.avatar_url && (
              <Image src={settings.avatar_url} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-full object-cover" />
            )}
            <div className="min-w-0 space-y-0.5">
              {role && <p className="break-words">{role}</p>}
              {location && (
                <p className="flex items-center gap-1.5 text-xs">
                  <MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  {location}
                </p>
              )}
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-0">
          {settings?.cv_url && (
            <a href={settings.cv_url} download target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm text-slate-300 hover:text-white ${focus}`}>
              <Download aria-hidden="true" className="h-4 w-4" /> {t("hero.cta_cv")}
            </a>
          )}
          <a href="#contact" className={`inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm text-slate-300 hover:text-white ${focus}`}>
            <Mail aria-hidden="true" className="h-4 w-4" /> {t("hero.cta_contact")}
          </a>
          {settings?.github_url && (
            <a href={settings.github_url} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm text-slate-300 hover:text-white ${focus}`}>
              <Github aria-hidden="true" className="h-4 w-4" /> GitHub
            </a>
          )}
          {settings?.linkedin_url && (
            <a href={settings.linkedin_url} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm text-slate-300 hover:text-white ${focus}`}>
              <Linkedin aria-hidden="true" className="h-4 w-4" /> LinkedIn
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
