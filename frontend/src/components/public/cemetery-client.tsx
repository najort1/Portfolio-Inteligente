"use client";

import Link from "next/link";
import { ArrowLeft, ChevronDown, ExternalLink } from "lucide-react";
import { useLocale } from "@/context/locale-context";
import type { ProjectCemetery } from "@/lib/types";
import { getArchiveSummary } from "./cemetery-copy";

const VISIBLE_TAGS = 3;

export function CemeteryClient({ rejectedProjects }: { rejectedProjects: ProjectCemetery[] }) {
  const { locale, isEn, t } = useLocale();
  const scoreFormat = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:px-8">
      <header className="mb-12 sm:mb-16">
        <Link
          href="/#projects"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--muted)] transition-colors hover:text-[var(--primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {isEn ? "Back to projects" : "Voltar aos projetos"}
        </Link>
        <p className="mt-6 flex items-center gap-3 text-sm font-semibold text-[var(--primary)] sm:mt-8">
          <span aria-hidden="true" className="h-px w-7 bg-current" />
          {isEn ? "Archive of technical growth" : "Arquivo de evolução técnica"}
        </p>
        <h1 className="mt-3 text-[2.5rem] font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl">
          {t("cemetery.title")}
        </h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--muted)] sm:text-lg">
          {isEn
            ? "A look back at projects outside the main selection, with the original reviews and what I’d change today."
            : "Uma retrospectiva dos projetos que ficaram fora da seleção principal, com os pareceres originais e o que eu mudaria hoje."}
        </p>
      </header>

      <section aria-labelledby="archive-repositories">
        <h2 id="archive-repositories" className="mb-4 text-2xl font-semibold tracking-tight text-foreground sm:mb-5 sm:text-[1.75rem]">
          {isEn ? "Archived repositories" : "Repositórios arquivados"}{" "}
          <span className="ml-1 text-sm font-medium tabular-nums text-[var(--muted)]">
            ({rejectedProjects.length})
          </span>
        </h2>

        {rejectedProjects.length === 0 ? (
          <p className="text-base text-[var(--muted)]">
            {isEn ? "There are no archived repositories yet." : "Ainda não há repositórios arquivados."}
          </p>
        ) : (
          <ul role="list" className="ml-1 space-y-2 border-l border-border sm:space-y-3">
            {rejectedProjects.map((project) => {
              const id = `archive-${project.id}`;
              const summary = getArchiveSummary(project, locale);
              const justification = project.technical_justification?.trim();
              const roast = project.rejection_roast?.trim();
              const stack = [...new Set(project.detected_stack.map((item) => item.trim()).filter(Boolean))];
              const hiddenTags = Math.max(0, stack.length - VISIBLE_TAGS);

              return (
                <li key={project.id} className="pl-3 sm:pl-5">
                  <details className="group/entry rounded-lg open:bg-[var(--card)]">
                    <summary
                      aria-labelledby={`${id}-title`}
                      aria-describedby={`${id}-context ${id}-reason`}
                      className="relative grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_2rem] items-start gap-x-3 gap-y-2 rounded-lg px-2 py-3.5 transition-colors hover:bg-[var(--card)] focus-visible:outline-offset-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,14rem)_2rem] sm:gap-x-5 sm:px-4 sm:py-4 [&::-webkit-details-marker]:hidden"
                    >
                      <span aria-hidden="true" className="absolute -left-[17px] top-6 size-2 rounded-full border border-[var(--muted)] bg-[var(--background)] group-open/entry:border-[var(--primary)] group-open/entry:bg-[var(--primary)] sm:-left-[25px] sm:top-7" />
                      <span className="col-start-1 row-start-1 min-w-0">
                        <span id={`${id}-title`} className="block text-xl font-semibold leading-snug tracking-tight text-foreground [overflow-wrap:anywhere] sm:text-[1.375rem]">
                          {project.title}
                        </span>
                        <span id={`${id}-context`} className="mt-1 block text-base leading-normal text-foreground [overflow-wrap:anywhere]">
                          {summary.context}
                        </span>
                        <span id={`${id}-reason`} className="mt-0.5 block text-sm leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">
                          {summary.reasonLabel} <span lang={summary.reasonLanguage}>{summary.reason}</span>
                        </span>
                      </span>

                      {stack.length > 0 && (
                        <span className="col-start-1 row-start-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] leading-relaxed text-[var(--muted)] sm:col-start-2 sm:row-start-1 sm:self-center sm:justify-end">
                          {stack.slice(0, VISIBLE_TAGS).map((item) => (
                            <span key={item} className="[overflow-wrap:anywhere]">{item}</span>
                          ))}
                          {hiddenTags > 0 && (
                            <span className="tabular-nums">
                              <span aria-hidden="true">+{hiddenTags}</span>
                              <span className="sr-only">
                                {isEn ? `${hiddenTags} more technologies` : `Mais ${hiddenTags} tecnologias`}
                              </span>
                            </span>
                          )}
                        </span>
                      )}

                      <span aria-hidden="true" className="col-start-2 row-start-1 flex size-8 items-center justify-center rounded-full bg-transparent text-[var(--muted)] transition-colors group-hover/entry:text-[var(--primary)] group-open/entry:bg-sky-400/10 group-open/entry:text-[var(--primary)] sm:col-start-3 sm:self-center">
                        <ChevronDown className="size-5 transition-transform group-open/entry:rotate-180" />
                      </span>
                    </summary>

                    <div className="space-y-6 px-3 pb-5 pt-2 sm:px-5 sm:pb-6">
                      {summary.reflection && (
                        <dl className="grid grid-cols-1 gap-4 border-l border-[var(--primary)] pl-3 sm:grid-cols-2 sm:gap-6 sm:pl-4">
                          <div>
                            <dt className="font-semibold text-foreground">{isEn ? "Lesson" : "Aprendizado"}</dt>
                            <dd className="mt-1 text-base leading-relaxed text-[var(--muted)]">{summary.reflection.lesson}</dd>
                          </div>
                          <div>
                            <dt className="font-semibold text-foreground">{isEn ? "What I’d change today" : "O que eu mudaria hoje"}</dt>
                            <dd className="mt-1 text-base leading-relaxed text-[var(--muted)]">{summary.reflection.nextVersion}</dd>
                          </div>
                        </dl>
                      )}

                      <div className="max-w-prose space-y-4">
                        <section>
                          <h3 className="mb-1 text-sm font-semibold text-foreground">
                            {isEn ? "Original technical review" : "Parecer técnico original"}
                          </h3>
                          <p lang={justification ? summary.sourceLanguage : undefined} className="whitespace-pre-line text-sm leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere] sm:text-[0.9375rem]">
                            {justification || (isEn ? "No technical review was recorded." : "Não há parecer técnico registrado.")}
                          </p>
                        </section>

                        {roast && (
                          <details className="group/comment">
                            <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded text-sm font-medium text-[var(--muted)] hover:text-foreground [&::-webkit-details-marker]:hidden">
                              <ChevronDown aria-hidden="true" className="size-4 transition-transform group-open/comment:rotate-180" />
                              {isEn ? "Read the original reviewer comment" : "Ler o comentário original da avaliação"}
                            </summary>
                            <blockquote lang={summary.sourceLanguage} className="mt-1 whitespace-pre-line border-l border-border pl-3 text-sm leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere] sm:text-[0.9375rem]">
                              {roast}
                            </blockquote>
                          </details>
                        )}

                        {hiddenTags > 0 && (
                          <section>
                            <h3 className="mb-1 text-sm font-semibold text-foreground">
                              {isEn ? "All detected technologies" : "Todas as tecnologias detectadas"}
                            </h3>
                            <p className="text-sm leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">
                              {stack.join(", ")}
                            </p>
                          </section>
                        )}

                        {(project.github_repo_url || project.github_repo_name || project.ai_score != null) && (
                          <div className="flex flex-wrap items-center gap-x-5 text-sm text-[var(--muted)]">
                            {project.github_repo_url ? (
                              <a
                                href={project.github_repo_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded font-medium text-foreground underline decoration-[var(--muted)] underline-offset-4 hover:decoration-current"
                              >
                                <span className="min-w-0 [overflow-wrap:anywhere]">
                                  {project.github_repo_name || t("cemetery.view_repo")}
                                </span>
                                <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                              </a>
                            ) : project.github_repo_name && (
                              <span className="[overflow-wrap:anywhere]">{project.github_repo_name}</span>
                            )}
                            {project.ai_score != null && (
                              <span>{isEn ? "Review score" : "Nota da avaliação"} {scoreFormat.format(project.ai_score)}/10</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
