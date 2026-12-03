"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, X } from "lucide-react";
import { useLocale } from "@/context/locale-context";
import type { ProjectPublic, ReferencePublic, SiteSettings } from "@/lib/types";
import { exchangeAuthCode } from "@/lib/api-client";
import { projectDisplayName } from "@/lib/project-display-name";
import { CommandPalette } from "@/components/public/terminal/command-palette";
import { ReferenceModal } from "@/components/public/reference-modal";
import { ProjectPreview } from "@/components/public/project-preview";
import { PortfolioHero } from "@/components/public/portfolio-hero";
import { AboutSection } from "@/components/public/about-section";
import { StackSection } from "@/components/public/stack-section";
import { ContactSection } from "@/components/public/contact-section";

interface HomeClientProps {
  settings: SiteSettings | null;
  projects: ProjectPublic[];
  references: ReferencePublic[];
}

const FEATURED_SLUGS = ["toomanybots", "projeto-aura", "toomanybots_interpreter"];

const EDITORIAL_PITCHES: Record<string, { publishedPitch: string; pt: string; en: string }> = {
  "najort1/PROJETO-AURA": {
    publishedPitch: "Plataforma end-to-end de inteligência de clientes, retenção e CRM autônomo que combina CLV, previsão de churn com SHAP, auditoria de justiça algorítmica e um agente com guardrails para programas de fidelidade.",
    pt: "Análise de clientes com previsão de valor e churn, auditoria de vieses e recomendações para programas de fidelidade.",
    en: "Customer intelligence with lifetime value forecasts, churn prediction, fairness audits, and loyalty recommendations.",
  },
  "najort1/TooManyBots_Interpreter": {
    publishedPitch: "Plataforma em Node.js que interpreta fluxos no-code (.tmb) para atendimento e automação no WhatsApp, unindo controle de concorrência, telemetria e um motor independente de gamificação e economia virtual para grupos.",
    pt: "Executa fluxos no-code no WhatsApp, mantém o estado das conversas e registra eventos para monitoramento.",
    en: "Runs no-code workflows on WhatsApp, maintains conversation state, and logs events for monitoring.",
  },
};

function ProjectCard({
  project,
  prominent,
  selectedTech,
  onSelectTech,
}: {
  project: ProjectPublic;
  prominent: boolean;
  selectedTech: string | null;
  onSelectTech: (tech: string) => void;
}) {
  const { t, localized, isEn, locale } = useLocale();
  const title = projectDisplayName(localized(project.title, project.translations, "title") || project.title);
  const business = isEn ? project.translations?.en?.business_copy : undefined;
  const technical = isEn ? project.translations?.en?.technical_copy : undefined;
  const editorial = project.github_repo_name ? EDITORIAL_PITCHES[project.github_repo_name] : undefined;
  const editorialPitch = editorial && project.business_copy?.pitch === editorial.publishedPitch
    ? editorial[locale]
    : undefined;
  const description = business?.pitch || business?.problem_solved ||
    editorialPitch ||
    project.business_copy?.pitch || project.business_copy?.problem_solved ||
    technical?.architecture_summary || project.technical_copy?.architecture_summary;
  const stack = Array.from(new Set(project.detected_stack)).slice(0, prominent ? 3 : 2);

  return (
    <article
      className={`relative isolate flex min-w-0 grow flex-col rounded-xl bg-[var(--card)] shadow-[inset_0_0_0_1px_var(--border)] transition-colors hover:bg-[var(--surface-raised,var(--card))] focus-within:bg-[var(--surface-raised,var(--card))] ${prominent ? "basis-full md:basis-[28%]" : "basis-full sm:basis-[42%] lg:basis-[21%]"}`}
    >
      <div className={`m-1 overflow-hidden rounded-[0.55rem] ${prominent ? "md:[&>figure]:min-h-[11.5rem]" : ""}`}>
        <ProjectPreview project={project} />
      </div>
      <div className={`flex flex-1 flex-col gap-3 px-4 pb-4 pt-2 ${prominent ? "lg:px-5 lg:pb-5" : ""}`}>
        <h3 className={`font-bold leading-[1.18] tracking-[-0.025em] text-[var(--foreground)] ${prominent ? "text-[1.375rem] lg:text-2xl" : "text-xl"}`}>
          <Link
            href={`/projects/${project.slug}`}
            className="flex items-start justify-between gap-2 break-words after:absolute after:inset-0 after:z-10 after:rounded-xl focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-[var(--primary)]"
          >
            <span className="min-w-0">{title}</span>
            <ArrowRight aria-hidden="true" className="mt-0.5 size-[1.05rem] shrink-0 text-[var(--primary)]" />
          </Link>
        </h3>
        {description && (
          <p className={`break-words leading-snug text-[var(--muted)] [text-wrap:pretty] ${prominent ? "text-base" : "text-[0.9375rem]"}`}>
            {description}
          </p>
        )}
        {(stack.length > 0 || project.demo_url) && (
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
            {stack.length > 0 && (
              <ul className="flex min-w-0 flex-wrap gap-1.5" aria-label={t("stack.title")}>
                {stack.map((tech) => {
                  const active = selectedTech?.toLowerCase() === tech.toLowerCase();
                  return (
                    <li key={tech} className="min-w-0">
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSelectTech(tech)}
                        className={`relative z-20 min-h-8 max-w-full break-words rounded bg-[var(--background)] px-2 text-[0.8125rem] font-medium hover:text-[var(--primary)] ${active ? "text-[var(--primary)] underline underline-offset-2" : "text-[var(--muted)]"}`}
                      >
                        {tech}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {project.demo_url && (
              <a
                href={project.demo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="relative z-20 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[var(--primary)] underline-offset-4 hover:underline"
              >
                {t("projects.view_demo")}
                <span className="sr-only"> — {title}</span>
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export function HomeClient({ settings, projects, references }: HomeClientProps) {
  const { t, isEn } = useLocale();
  const [selectedTech, setSelectedTech] = useState<string | null>(null);
  const [referenceModalOpen, setReferenceModalOpen] = useState(false);
  const projectsHeading = useRef<HTMLHeadingElement>(null);
  const filterButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const url = new URL(window.location.href);
    const authCode = url.searchParams.get("auth_code");
    const oauthToken = url.searchParams.get("oauth_token");

    if (!authCode && !oauthToken) return;

    url.searchParams.delete("auth_code");
    url.searchParams.delete("oauth_token");
    window.history.replaceState(window.history.state, "", url);

    if (authCode) {
      exchangeAuthCode(authCode).then((res) => {
        if (res) {
          localStorage.setItem("visitor_auth_token", res.token);
          setReferenceModalOpen(true);
        }
      });
    } else if (oauthToken) {
      localStorage.setItem("visitor_auth_token", oauthToken);
      setReferenceModalOpen(true);
    }
  }, []);

  const ownerName = settings?.owner_name?.trim() || t("nav.brand");
  const previewProject = projects.find((project) => project.slug.toLowerCase() === FEATURED_SLUGS[0]) ??
    projects.find((project) => project.is_featured) ?? projects[0];
  const visibleProjects = selectedTech
    ? projects.filter((project) =>
        project.detected_stack.some((tech) => tech.toLowerCase() === selectedTech.toLowerCase())
      )
    : projects;
  const curatedProjects = FEATURED_SLUGS.flatMap((slug) => {
    const project = visibleProjects.find((candidate) => candidate.slug.toLowerCase() === slug);
    return project ? [project] : [];
  });
  const featuredProjects = selectedTech
    ? []
    : curatedProjects.length ? curatedProjects : visibleProjects.filter((project) => project.is_featured).slice(0, 3);
  const otherProjects = visibleProjects.filter((project) => !featuredProjects.includes(project));
  const showReferences = references.length >= 2;

  function selectTech(tech: string) {
    if (selectedTech?.toLowerCase() === tech.toLowerCase()) {
      clearTech();
      return;
    }
    setSelectedTech(tech);
    requestAnimationFrame(() => filterButton.current?.focus());
  }

  function clearTech() {
    setSelectedTech(null);
    projectsHeading.current?.focus();
  }

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-[3.75rem] px-4 pb-14 pt-9 sm:space-y-[4.75rem] sm:px-6 sm:pt-12 lg:px-8">
      <PortfolioHero ownerName={ownerName} settings={settings} project={previewProject} />

      <section id="projects" aria-labelledby="projects-title" className="scroll-mt-24 space-y-5 sm:space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.13em] text-[var(--primary)]">
              {isEn ? "Portfolio" : "Portfólio"}
            </p>
            <h2 id="projects-title" ref={projectsHeading} tabIndex={-1} className="scroll-mt-24 text-[1.75rem] font-bold leading-tight tracking-[-0.04em] text-[var(--foreground)] sm:text-[2rem]">
              {t("projects.title")}
            </h2>
          </div>
          {selectedTech && (
            <button
              type="button"
              ref={filterButton}
              onClick={clearTech}
              aria-label={`${t("projects.clear_filter")} — ${selectedTech}`}
              className="inline-flex min-h-11 scroll-mt-24 items-center gap-2 rounded-md border border-[var(--border)] px-3 text-sm text-[var(--foreground)] hover:bg-[var(--card)]"
            >
              {selectedTech}
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
          {!selectedTech && (
            <p className="max-w-[34ch] border-l border-[var(--border)] pl-3.5 text-[0.9375rem] leading-snug text-[var(--muted)]">
              {isEn ? "Web products, integrations, automation, and AI, shown through the work they do." : "Produtos web, integrações, automação e IA demonstrados em projetos reais."}
            </p>
          )}
        </header>

        {featuredProjects.length > 0 && (
          <div className="flex flex-wrap gap-4 lg:gap-5">
            {featuredProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                prominent
                selectedTech={selectedTech}
                onSelectTech={selectTech}
              />
            ))}
          </div>
        )}
        {otherProjects.length > 0 && (
          <div className="flex flex-wrap gap-4 lg:gap-5">
            {otherProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                prominent={false}
                selectedTech={selectedTech}
                onSelectTech={selectTech}
              />
            ))}
          </div>
        )}
        {visibleProjects.length === 0 && (
          <p className="py-5 text-base text-[var(--muted)]">{t("projects.empty_title")}</p>
        )}
      </section>

      <AboutSection settings={settings} />
      <StackSection settings={settings} projects={projects} />

      {showReferences && (
        <section id="references" aria-labelledby="references-title" className="scroll-mt-24 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1f293d] pb-4">
            <h2 id="references-title" className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {t("references.title")}
            </h2>
            <button
              type="button"
              onClick={() => setReferenceModalOpen(true)}
              className="min-h-11 text-sm font-semibold text-slate-300 decoration-slate-500 underline-offset-4 hover:text-white hover:underline"
            >
              {t("references.leave_btn")}
            </button>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            {references.map((reference) => (
              <figure key={reference.id} className="flex flex-col justify-between gap-5 border-l border-slate-700 pl-4 sm:pl-5">
                <blockquote className="break-words text-sm leading-relaxed text-slate-200">
                  &ldquo;{reference.content}&rdquo;
                </blockquote>
                <figcaption className="break-words text-sm text-slate-400">
                  <span className="font-semibold text-slate-100">{reference.author_name}</span>
                  <span className="block">{reference.relationship_type}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <ContactSection settings={settings} />
      <CommandPalette projects={projects} showReferences={showReferences} />
      <ReferenceModal isOpen={referenceModalOpen} onClose={() => setReferenceModalOpen(false)} />
    </main>
  );
}
