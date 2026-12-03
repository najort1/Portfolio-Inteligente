"use client";

import type { SiteSettings } from "@/lib/types";
import { useLocale } from "@/context/locale-context";
import { BriefcaseBusiness, GraduationCap } from "lucide-react";

interface AboutSectionProps {
  settings: SiteSettings | null;
}

const PILLAR_FIELDS = ["about_pillar_1", "about_pillar_2", "about_pillar_3"];

// The published profile identifies these milestones in one sentence. Use its
// exact wording so a replacement profile keeps its own CMS narrative.
const PUBLISHED_TRAJECTORY = {
  pt: {
    intro: "Projetos independentes desde 2020, experiência com ERP na Proglogic em 2025 e graduação na UNICAP desde 2026.",
    body: "Sou desenvolvedor full stack de Recife e curso Sistemas para Internet na UNICAP. Desde 2020, desenvolvo projetos independentes e automações. De agosto a dezembro de 2025, atuei na Proglogic com APIs REST e desenvolvimento frontend e backend de um ERP em Django. Minha formação inclui Desenvolvimento de Sistemas no PROPROFISSÃO do Instituto PROA, Desenvolvimento Web com Java no Senac e Data Science pela Alura e Oracle ONE.",
  },
  en: {
    intro: "Independent projects since 2020, ERP development at Proglogic in 2025, and studies at UNICAP since 2026.",
    body: "I am a full-stack developer from Recife and a student in the Internet Systems program at UNICAP. I have worked on independent projects and automation since 2020. From August to December 2025, I worked on REST APIs and frontend and backend development for a Django ERP at Proglogic. I also completed training in Systems Development at Instituto PROA, Java Web Development at Senac, and Data Science through Alura and Oracle ONE.",
  },
};

const MILESTONES = {
  pt: [
    { period: "Desde 2026", title: "Sistemas para Internet · UNICAP", description: "Graduação em andamento." },
    { period: "Ago–dez 2025", title: "Desenvolvimento de ERP · Proglogic", description: "Atuação no frontend e no backend de um ERP em Django, incluindo APIs REST." },
    { period: "Desde 2020", title: "Projetos independentes", description: "Desenvolvimento de aplicações, automações e integrações." },
  ],
  en: [
    { period: "Since 2026", title: "Internet Systems · UNICAP", description: "Undergraduate studies in progress." },
    { period: "Aug–Dec 2025", title: "ERP Development · Proglogic", description: "Worked on the frontend and backend of a Django ERP, including REST APIs." },
    { period: "Since 2020", title: "Independent projects", description: "Building applications, automation tools, and integrations." },
  ],
};

const subsectionHeading = "text-lg font-bold tracking-tight text-[var(--foreground)]";

export function AboutSection({ settings }: AboutSectionProps) {
  const { t, localized, locale, isEn } = useLocale();
  const translations = settings?.translations;
  const title = localized(settings?.about_title, translations, "about_title") || t("about.title_default");
  const body = localized(settings?.about_body, translations, "about_body") ||
    localized(settings?.business_bio, translations, "business_bio");
  const intro = localized(null, translations, "about_trajectory_desc");
  const interests = localized(null, translations, "about_challenges_desc");
  const publishedTrajectory = PUBLISHED_TRAJECTORY[locale];
  const usePublishedTimeline = settings?.github_url === "https://github.com/najort1" &&
    settings.about_body === PUBLISHED_TRAJECTORY.pt.body &&
    body === publishedTrajectory.body &&
    intro === publishedTrajectory.intro;
  const timeline = usePublishedTimeline ? MILESTONES[locale] : [];
  const courses = usePublishedTimeline
    ? isEn
      ? "Systems Development at Instituto PROA, Java Web Development at Senac, and Data Science through Alura and Oracle ONE."
      : "Desenvolvimento de Sistemas no Instituto PROA, Desenvolvimento Web com Java no Senac e Data Science pela Alura e Oracle ONE."
    : "";
  const focusAreas = PILLAR_FIELDS.map((field) => ({
    field,
    title: localized(null, translations, `${field}_title`),
    description: localized(null, translations, `${field}_desc`),
  })).filter((area) => area.title && area.description);
  const hasFocus = Boolean(focusAreas.length || interests || courses);
  const hasTrajectory = Boolean(body || timeline.length);

  return (
    <section id="about" aria-labelledby="about-title" className="scroll-mt-24 space-y-5 sm:space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.13em] text-[var(--primary)]">
            {isEn ? "Background" : "Trajetória"}
          </p>
          <h2 id="about-title" className="text-[1.75rem] font-bold leading-tight tracking-[-0.04em] text-[var(--foreground)] sm:text-[2rem]">
            {title}
          </h2>
        </div>
        {intro && timeline.length === 0 && (
          <p className="max-w-[42ch] border-l border-[var(--border)] pl-3.5 text-[0.9375rem] leading-snug text-[var(--muted)]">{intro}</p>
        )}
      </header>

      <div className={`grid items-start gap-7 ${hasTrajectory && hasFocus ? "lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:gap-10" : ""}`}>
        {hasTrajectory && (
          <div className="min-w-0 lg:pt-5">
            <h3 className={`mb-4 flex items-center gap-2.5 ${subsectionHeading}`}>
              <GraduationCap aria-hidden="true" className="size-[1.375rem] text-[var(--primary)]" />
              {t("about.trajectory_title")}
            </h3>
            {timeline.length > 0 ? (
              <ol className="ml-2 border-l border-[var(--border)] pl-5 sm:pl-6">
                {timeline.map(({ period, title, description }) => (
                  <li key={title} className="relative grid min-w-0 gap-1 pb-5 last:pb-0 before:absolute before:-left-[1.52rem] before:top-2 before:size-2 before:rounded-full before:bg-[var(--primary)] sm:grid-cols-[6.75rem_minmax(0,1fr)] sm:gap-3 sm:before:-left-[1.78rem]">
                    <span className="text-[0.8125rem] font-semibold leading-6 text-[var(--primary)]">{period}</span>
                    <div>
                      <h4 className="break-words text-base font-semibold text-[var(--foreground)]">{title}</h4>
                      <p className="mt-0.5 break-words text-[0.9375rem] leading-relaxed text-[var(--muted)]">{description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="max-w-[65ch] whitespace-pre-line break-words text-base leading-relaxed text-[var(--muted)]">
                {body}
              </p>
            )}
          </div>
        )}

        {hasFocus && (
          <div className="min-w-0 rounded-xl bg-[var(--card)] p-5 sm:px-6">
            {focusAreas.length > 0 && (
              <div>
                <h3 className={`flex items-center gap-2.5 ${subsectionHeading}`}>
                  <BriefcaseBusiness aria-hidden="true" className="size-5 text-[var(--primary)]" />
                  {t("about.pillars_title")}
                </h3>
                <ul className="mt-4 space-y-3">
                  {focusAreas.map((area) => (
                    <li key={area.field} className="break-words text-[0.9375rem] leading-snug text-[var(--muted)]">
                      <span className="font-semibold text-[var(--foreground)]">{area.title}</span>
                      <span className="block">{area.description}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {courses && (
              <section className={focusAreas.length ? "mt-4 border-t border-[var(--border)] pt-3" : ""}>
                <h3 className="font-semibold text-[var(--foreground)]">{isEn ? "Additional education" : "Formação complementar"}</h3>
                <p className="mt-1 text-[0.9375rem] leading-snug text-[var(--muted)]">{courses}</p>
              </section>
            )}
            {interests && (
              <section className={focusAreas.length || courses ? "mt-4 border-t border-[var(--border)] pt-3" : ""}>
                <h3 className="font-semibold text-[var(--foreground)]">{t("about.challenges_title")}</h3>
                <p className="mt-1 text-[0.9375rem] leading-snug text-[var(--muted)]">{interests}</p>
              </section>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
