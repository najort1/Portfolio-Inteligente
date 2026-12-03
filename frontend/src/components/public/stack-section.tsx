"use client";

import Link from "next/link";
import { ArrowUpRight, CodeXml, Database, Layers3, Sparkles } from "lucide-react";
import type { ProjectPublic, SiteSettings } from "@/lib/types";
import { useLocale } from "@/context/locale-context";
import { projectDisplayName } from "@/lib/project-display-name";

interface StackSectionProps {
  settings: SiteSettings | null;
  projects: ProjectPublic[];
}

function technologyKey(value: string) {
  return value.replace(/\s*\(.*\)\s*$/, "").replace(/\s+\d[.\d+]*$/, "").trim().toLowerCase();
}

function stackIcon(domain: string) {
  if (/front|interface/i.test(domain)) return CodeXml;
  if (/dados|data|infra/i.test(domain)) return Database;
  if (/autom|\bIA\b|\bAI\b/i.test(domain)) return Sparkles;
  return Layers3;
}

export function StackSection({ settings, projects }: StackSectionProps) {
  const { t, locale, isEn, localized } = useLocale();
  const groups = settings?.stack_groups ?? [];
  const translatedGroups = settings?.translations?.[locale]?.stack_groups;

  return (
    <section id="stack" aria-labelledby="stack-title" className="scroll-mt-24 space-y-5 sm:space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.13em] text-[var(--primary)]">
            {isEn ? "Tooling" : "Stack"}
          </p>
          <h2 id="stack-title" className="text-[1.75rem] font-bold leading-tight tracking-[-0.04em] text-[var(--foreground)] sm:text-[2rem]">
            {t("stack.title")}
          </h2>
        </div>
        {groups.length > 0 && (
          <p className="max-w-[39ch] border-l border-[var(--border)] pl-3.5 text-[0.9375rem] leading-snug text-[var(--muted)]">
            {isEn ? "Tools grouped by what they do in the projects." : "Ferramentas agrupadas pelo papel que cumprem nos projetos."}
          </p>
        )}
      </header>
      {groups.length ? (
        <ul className="grid gap-x-5 gap-y-7 border-t border-[var(--border)] pt-4 sm:grid-cols-2 lg:grid-cols-4">
          {groups.map((group, index) => {
            const translatedDomain = Array.isArray(translatedGroups) && translatedGroups[index]?.domain;
            const domain = typeof translatedDomain === "string" && translatedDomain.trim()
              ? translatedDomain
              : group.domain;
            const Icon = stackIcon(group.domain);
            const groupTechnologies = new Set(group.items.map(technologyKey));
            const examples = projects
              .map((project) => ({
                project,
                count: new Set(project.detected_stack.map(technologyKey).filter((tech) => groupTechnologies.has(tech))).size,
              }))
              .filter(({ count }) => count > 0)
              .sort((a, b) => b.count - a.count)
              .slice(0, 2);

            return (
              <li key={`${group.domain}-${index}`} className="min-w-0 border-l border-[var(--border)] pl-3.5">
                <h3 className="flex items-start gap-2.5 break-words text-base font-bold tracking-tight text-[var(--foreground)]">
                  <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[var(--primary)]" />
                  <span className="min-w-0">{domain}</span>
                </h3>
                <p className="mt-2 break-words text-[0.9375rem] leading-snug text-[var(--muted)]">{group.items.join(", ")}</p>
                {examples.length > 0 && (
                  <ul className="mt-2" aria-label={isEn ? "Projects using these tools" : "Projetos que usam essas ferramentas"}>
                    {examples.map(({ project }) => {
                      const title = projectDisplayName(localized(project.title, project.translations, "title") || project.title);
                      return (
                        <li key={project.id}>
                          <Link className="inline-flex min-h-8 items-center gap-1.5 text-sm font-medium text-[var(--primary)] underline-offset-4 hover:underline" href={`/projects/${project.slug}`}>
                            {title}
                            <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-base text-[var(--muted)]">{t("stack.empty")}</p>
      )}
    </section>
  );
}
