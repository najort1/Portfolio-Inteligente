"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowUpRight, Github } from "lucide-react";
import { useLocale } from "@/context/locale-context";
import type { ProjectPublic } from "@/lib/types";
import { AuraArchitecture } from "@/components/public/aura-architecture";
import { ProjectPreview } from "@/components/public/project-preview";
import { auraSources, auraStudy } from "@/components/public/aura-study-content";

interface AuraCaseStudyProps {
  project: ProjectPublic;
  projectTitle: string;
  recommendations: ReactNode;
}

const sourceLinkClass = "inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-medium text-[var(--muted)] underline decoration-current/40 underline-offset-4 transition-colors hover:text-[var(--primary)]";
const chapterClass = "min-w-0 scroll-mt-28";
const chapterTitleClass = "text-3xl font-semibold leading-tight tracking-tight text-[var(--foreground)] sm:text-[2rem]";
const bodyClass = "text-base leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]";

function SourceLink({ url, label }: { url: string; label: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className={sourceLinkClass}>
      {label}
      <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
    </a>
  );
}

export function AuraCaseStudy({ project, projectTitle, recommendations }: AuraCaseStudyProps) {
  const { t, isEn } = useLocale();
  const copy = isEn ? auraStudy.en : auraStudy.pt;
  const repository = project.github_repo_url || auraSources.repository;
  const demo = project.demo_url?.trim();
  const demoLink = demo && demo.replace(/\/+$/, "") !== repository.trim().replace(/\/+$/, "") ? demo : null;
  const metrics = project.outcome_metrics ?? [];
  const chapters = [
    { id: "aura-results", title: copy.resultTitle },
    { id: "aura-architecture", title: copy.architectureTitle },
    { id: "aura-decisions", title: copy.decisionsTitle },
  ];

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-5 sm:px-6 sm:pt-8 lg:px-8">
      <Link href="/#projects" className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--foreground)]">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        {t("project_detail.back")}
      </Link>

      <header className="mt-5 grid items-center gap-8 pb-10 sm:mt-8 sm:pb-16 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12">
        <div className="min-w-0">
          <p className="flex items-center gap-3 text-sm font-semibold text-[var(--primary)] before:h-px before:w-6 before:bg-current">
            {copy.area}
          </p>
          <h1 className="mt-3 break-words text-4xl font-semibold leading-tight tracking-tight text-[var(--foreground)] sm:text-5xl">
            {projectTitle}
          </h1>
          <p className="mt-4 text-pretty text-xl font-medium leading-snug text-[var(--foreground)] sm:text-2xl">
            {copy.problem}
          </p>
          <p className={`mt-3 ${bodyClass}`}>{copy.intro}</p>

          <dl className="mt-6 space-y-4">
            <div>
              <dt className="text-sm font-semibold text-[var(--foreground)]">{copy.roleLabel}</dt>
              <dd className={`mt-1 ${bodyClass}`}>{copy.role}</dd>
              <dd>
                <ul className="flex flex-wrap gap-x-5">
                  {copy.roleSources.map((source) => <li key={source.url}><SourceLink {...source} /></li>)}
                </ul>
              </dd>
            </div>
            <div>
              <dt className="text-sm font-semibold text-[var(--foreground)]">{copy.constraintLabel}</dt>
              <dd className={`mt-1 ${bodyClass}`}>{copy.constraint}</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
            <a href="#aura-results" className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[var(--primary)] px-3.5 text-sm font-semibold text-[var(--primary-foreground)] transition-opacity hover:opacity-90">
              {copy.resultTitle}
              <ArrowDown aria-hidden="true" className="h-4 w-4 shrink-0" />
            </a>
            <a href={repository} target="_blank" rel="noreferrer" className={sourceLinkClass}>
              <Github aria-hidden="true" className="h-4 w-4 shrink-0" />
              {copy.repository}
            </a>
            {demoLink && <SourceLink label={copy.demo} url={demoLink} />}
          </div>
        </div>

        <div id="aura-demo" className="min-w-0 scroll-mt-28 self-center">
          <ProjectPreview project={project} variant="hero" />
          <div className="mt-1 flex justify-end">
            <SourceLink label={copy.previewSource} url={auraSources.evaluation} />
          </div>
        </div>
      </header>

      <div className="grid items-start gap-10 border-t border-[var(--border)] pt-7 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_14rem] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_15rem] xl:gap-16">
        <aside className="min-w-0 space-y-5 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:p-1">
          <nav aria-label={copy.index}>
            <h2 className="text-sm font-semibold text-[var(--foreground)]">{copy.index}</h2>
            <ul className="mt-1 flex flex-wrap gap-x-5 lg:block">
              {chapters.map((chapter) => (
                <li key={chapter.id}>
                  <a href={`#${chapter.id}`} className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium leading-snug text-[var(--muted)] transition-colors hover:text-[var(--primary)]">
                    {chapter.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="hidden border-t border-[var(--border)] pt-4 lg:block">
            <h2 className="text-sm font-semibold text-[var(--foreground)]">{copy.evidence}</h2>
            <ul className="mt-1">
              {copy.links.map((source) => <li key={source.url}><SourceLink {...source} /></li>)}
            </ul>
          </div>
        </aside>

        <article aria-label={t("project_detail.intro_label")} className="min-w-0 space-y-12 lg:col-start-1 lg:row-start-1 lg:space-y-16">
          <section id="aura-results" aria-labelledby="aura-results-title" className={chapterClass}>
            <h2 id="aura-results-title" className={chapterTitleClass}>{copy.resultTitle}</h2>
            <ul className="mt-5 grid gap-5 md:grid-cols-3">
              {copy.results.map((result) => (
                <li key={result.title} className="min-w-0 border-t border-[var(--border)] pt-3">
                  <h3 className="text-lg font-semibold leading-snug text-[var(--foreground)]">{result.title}</h3>
                  <p className={`mt-2 ${bodyClass}`}>{result.copy}</p>
                  <SourceLink {...result.source} />
                </li>
              ))}
            </ul>
            {metrics.length > 0 && (
              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                {metrics.map((metric, index) => (
                  <div key={index} className="min-w-0 border-l border-[var(--border)] pl-4 [overflow-wrap:anywhere]">
                    <dt className="text-sm text-[var(--muted)]">{metric.label}</dt>
                    <dd className="mt-1 text-lg font-semibold text-[var(--foreground)]">{metric.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <section id="aura-architecture" aria-labelledby="aura-architecture-title" className={chapterClass}>
            <h2 id="aura-architecture-title" className={chapterTitleClass}>{copy.architectureTitle}</h2>
            <p className={`mt-3 max-w-[70ch] ${bodyClass}`}>{copy.architectureIntro}</p>
            <AuraArchitecture isEn={isEn} />
            <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{copy.archivedPrototype}</p>
            {project.mermaid_diagram?.trim() && (
              <details className="mt-2 min-w-0 rounded-sm">
                <summary className="min-h-11 cursor-pointer rounded-sm py-3 text-sm font-medium text-[var(--muted)] hover:text-[var(--primary)]">
                  {copy.rawDiagram}
                </summary>
                <pre className="mt-2 max-w-full overflow-x-auto rounded-md bg-[var(--card)] p-4 text-sm leading-relaxed text-[var(--muted)]" tabIndex={0} aria-label="Mermaid">{project.mermaid_diagram}</pre>
              </details>
            )}
          </section>

          <section id="aura-decisions" aria-labelledby="aura-decisions-title" className={chapterClass}>
            <h2 id="aura-decisions-title" className={chapterTitleClass}>{copy.decisionsTitle}</h2>
            <div className="mt-5 space-y-5">
              {copy.decisions.map((decision) => (
                <div key={decision.title} className="grid gap-x-7 gap-y-3 border-t border-[var(--border)] py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                  <div>
                    <h3 className="text-xl font-semibold leading-snug text-[var(--foreground)]">{decision.title}</h3>
                    <SourceLink {...decision.source} />
                  </div>
                  <dl className="space-y-3">
                    {([
                      [copy.situationLabel, decision.situation],
                      [copy.alternativeLabel, decision.alternative],
                      [copy.choiceLabel, decision.choice],
                      [copy.consequenceLabel, decision.consequence],
                    ]).map(([label, content]) => (
                      <div key={label}>
                        <dt className="text-sm font-semibold text-[var(--foreground)]">{label}</dt>
                        <dd className={bodyClass}>{content}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>
          </section>

          <div className="border-t border-[var(--border)] pt-4 lg:hidden">
            <h2 className="text-sm font-semibold text-[var(--foreground)]">{copy.evidence}</h2>
            <ul className="mt-1 flex flex-wrap gap-x-5">
              {copy.links.map((source) => <li key={source.url}><SourceLink {...source} /></li>)}
            </ul>
          </div>

          {project.detected_stack.length > 0 && (
            <section aria-labelledby="aura-stack-title">
              <h2 id="aura-stack-title" className="text-lg font-semibold text-[var(--foreground)]">{copy.stack}</h2>
              <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[var(--muted)]">
                {project.detected_stack.map((tech, index) => (
                  <li key={index} className="max-w-full [overflow-wrap:anywhere]">{tech}</li>
                ))}
              </ul>
            </section>
          )}

          {recommendations}
        </article>
      </div>
    </main>
  );
}
