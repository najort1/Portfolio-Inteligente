"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Github, Play } from "lucide-react";
import { AuraCaseStudy } from "@/components/public/aura-case-study";
import { InterpreterArchitecture, matchesInterpreterArchitecture } from "@/components/public/interpreter-architecture";
import { MermaidDiagram } from "@/components/public/mermaid-diagram";
import { ReferenceModal } from "@/components/public/reference-modal";
import { useLocale } from "@/context/locale-context";
import { projectDisplayName } from "@/lib/project-display-name";
import { normalizeListField, ProjectPublic, ReferencePublic } from "@/lib/types";

interface ProjectDetailClientProps {
  project: ProjectPublic | null;
  references: ReferencePublic[];
}

const sectionClass = "min-w-0 scroll-mt-24 border-t border-[var(--border)] pt-6 sm:pt-8";
const titleClass = "text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl";
const paragraphClass = "mt-3 max-w-[72ch] whitespace-pre-line text-base leading-relaxed text-slate-300 [overflow-wrap:anywhere]";
const linkClass = "inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-medium text-slate-300 transition-colors hover:text-white";

export function ProjectDetailClient({ project, references }: ProjectDetailClientProps) {
  const { t, localized, isEn } = useLocale();

  if (!project) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center gap-5 px-4 py-24 text-center">
        <h1 className={titleClass}>{t("project_detail.not_found_title")}</h1>
        <p className="leading-relaxed text-[var(--muted)]">{t("project_detail.not_found_desc")}</p>
        <Link href="/" className={linkClass}>
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          {t("project_detail.not_found_btn")}
        </Link>
      </main>
    );
  }

  const projectTitle = projectDisplayName(localized(project.title, project.translations, "title") || project.title);
  const recommendations = (
    <ProjectRecommendations projectId={project.id} projectTitle={projectTitle} references={references} />
  );

  if (project.github_repo_name?.toLowerCase() === "najort1/projeto-aura") {
    return <AuraCaseStudy project={project} projectTitle={projectTitle} recommendations={recommendations} />;
  }

  const enBusiness = isEn ? project.translations?.en?.business_copy : undefined;
  const enTechnical = isEn ? project.translations?.en?.technical_copy : undefined;
  const businessCopy = {
    pitch: enBusiness?.pitch || project.business_copy?.pitch,
    targetAudience: enBusiness?.target_audience || project.business_copy?.target_audience,
    value: enBusiness?.business_value || project.business_copy?.business_value,
    problem: enBusiness?.problem_solved || project.business_copy?.problem_solved,
  };
  const architecture = enTechnical?.architecture_summary || project.technical_copy?.architecture_summary;
  const tradeOffs = enTechnical?.trade_offs || project.technical_copy?.trade_offs;
  const patterns = normalizeListField(enTechnical?.key_patterns || project.technical_copy?.key_patterns);
  const highlights = normalizeListField(enTechnical?.tech_highlights || project.technical_copy?.tech_highlights);
  const metrics = project.outcome_metrics ?? [];
  const lede = businessCopy.pitch || architecture;
  const architectureDetails = architecture !== lede ? architecture : undefined;
  const chart = project.mermaid_diagram?.trim() ? project.mermaid_diagram : undefined;
  const isInterpreterArchitecture = chart && projectDisplayName(project.slug) === "TooManyBots Interpreter" && matchesInterpreterArchitecture(chart);
  const hasProblem = Boolean(businessCopy.problem || businessCopy.targetAudience);
  const hasDecision = Boolean(architectureDetails || tradeOffs || chart || patterns.length || highlights.length);
  const hasOutcome = Boolean(businessCopy.value || metrics.length);
  const hasEvidence = Boolean(project.github_repo_url || project.demo_url);
  const hasStack = project.detected_stack.length > 0;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-7 sm:px-6 sm:pt-10 lg:px-8">
      <Link href="/#projects" className={linkClass}>
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        {t("project_detail.back")}
      </Link>

      <header className="mb-8 mt-5 sm:mb-10 sm:mt-8">
        <p className="text-sm font-medium text-[var(--muted)]">{t("project_detail.intro_label")}</p>
        <h1 className="mt-3 max-w-[22ch] text-balance break-words text-4xl font-extrabold leading-[1.08] tracking-tight text-[var(--foreground)] sm:text-5xl lg:text-6xl">
          {projectTitle}
        </h1>
        {lede && (
          <p className="mt-5 max-w-[65ch] whitespace-pre-line text-lg leading-relaxed text-slate-300 [overflow-wrap:anywhere] sm:text-xl">
            {lede}
          </p>
        )}
      </header>

      {(hasEvidence || hasStack) && (
        <aside aria-label={t("project_detail.evidence")} className="mb-9 flex flex-wrap items-start gap-x-10 gap-y-4 border-y border-[var(--border)] py-4 sm:mb-12">
          {hasEvidence && (
            <div className="min-w-0">
              <h2 className="text-xs font-semibold text-[var(--muted)]">{t("project_detail.evidence")}</h2>
              <ul className="mt-1 flex flex-wrap gap-x-4">
                {project.github_repo_url && (
                  <li>
                    <a href={project.github_repo_url} target="_blank" rel="noopener noreferrer" className={linkClass}>
                      <Github aria-hidden="true" className="h-4 w-4 shrink-0" />
                      {t("project_detail.github_repo")}
                      <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  </li>
                )}
                {project.demo_url && project.demo_url !== project.github_repo_url && (
                  <li>
                    <a href={project.demo_url} target="_blank" rel="noopener noreferrer" className={linkClass}>
                      <Play aria-hidden="true" className="h-4 w-4 shrink-0" />
                      {t("project_detail.live_demo")}
                      <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  </li>
                )}
              </ul>
            </div>
          )}
          {hasStack && (
            <div className="min-w-0 flex-1 basis-60">
              <h2 className="text-xs font-semibold text-[var(--muted)]">{isEn ? "Technology stack" : "Stack tecnológica"}</h2>
              <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 text-sm text-slate-300">
                {project.detected_stack.map((tech) => <li key={tech} className="max-w-full [overflow-wrap:anywhere]">{tech}</li>)}
              </ul>
            </div>
          )}
        </aside>
      )}

      <article aria-label={t("project_detail.intro_label")} className="min-w-0 space-y-9 sm:space-y-12">
        {hasProblem && (
          <section id="case-problem" aria-labelledby="case-problem-title" className={sectionClass}>
            <h2 id="case-problem-title" className={titleClass}>{t("project_detail.story_problem")}</h2>
            {businessCopy.problem && <p className={paragraphClass}>{businessCopy.problem}</p>}
            {businessCopy.targetAudience && (
              <p className={paragraphClass}>
                <strong className="font-semibold text-[var(--foreground)]">{t("project_detail.target_audience")}</strong>
                {" · "}{businessCopy.targetAudience}
              </p>
            )}
          </section>
        )}

        {hasDecision && (
          <section id="case-decision" aria-labelledby="case-decision-title" className={sectionClass}>
            <h2 id="case-decision-title" className={titleClass}>{t("project_detail.story_decision")}</h2>
            {architectureDetails && <p className={paragraphClass}>{architectureDetails}</p>}
            {chart && (
              <div id="case-diagram" className="mt-6 min-w-0 scroll-mt-24">
                <MermaidDiagram
                  chart={chart}
                  title={t("project_detail.diagram_title")}
                  visualization={isInterpreterArchitecture ? <InterpreterArchitecture isEn={isEn} /> : undefined}
                />
              </div>
            )}
            {tradeOffs && (
              <div className="mt-6">
                <h3 className="font-semibold text-[var(--foreground)]">{t("project_detail.trade_offs")}</h3>
                <p className={paragraphClass}>{tradeOffs}</p>
              </div>
            )}
            {patterns.length > 0 && (
              <p className={paragraphClass}>
                <strong className="font-semibold text-[var(--foreground)]">{t("project_detail.key_patterns")}</strong>
                {" · "}{patterns.join(" · ")}
              </p>
            )}
            {highlights.length > 0 && (
              <div className="mt-6">
                <h3 className="font-semibold text-[var(--foreground)]">{t("project_detail.tech_highlights")}</h3>
                <ul className={`${paragraphClass} list-disc space-y-1.5 pl-5`}>
                  {highlights.map((highlight, index) => <li key={index}>{highlight}</li>)}
                </ul>
              </div>
            )}
          </section>
        )}

        {hasOutcome && (
          <section id="case-outcome" aria-labelledby="case-outcome-title" className={sectionClass}>
            <h2 id="case-outcome-title" className={titleClass}>{t("project_detail.story_result")}</h2>
            {businessCopy.value && <p className={paragraphClass}>{businessCopy.value}</p>}
            {metrics.length > 0 && (
              <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                {metrics.map((metric, index) => (
                  <div key={index} className="min-w-0 border-l border-[var(--border)] pl-4 [overflow-wrap:anywhere]">
                    <dt className="text-sm text-[var(--muted)]">{metric.label}</dt>
                    <dd className="mt-1 text-lg font-semibold text-[var(--foreground)]">{metric.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        )}

        {!lede && !hasProblem && !hasDecision && !hasOutcome && (
          <p className="text-[var(--muted)]">{t("project_detail.empty_story")}</p>
        )}

        {recommendations}
      </article>
    </main>
  );
}

function ProjectRecommendations({
  projectId,
  projectTitle,
  references,
}: {
  projectId: string;
  projectTitle: string;
  references: ReferencePublic[];
}) {
  const { t } = useLocale();
  const [refModalOpen, setRefModalOpen] = useState(false);

  if (references.length < 2) return null;

  return (
    <section id="case-references" aria-labelledby="case-references-title" className={sectionClass}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <h2 id="case-references-title" className={titleClass}>{t("project_detail.linked_refs_title")}</h2>
        <button type="button" onClick={() => setRefModalOpen(true)} className={`${linkClass} underline underline-offset-4`}>
          {t("project_detail.recommend_btn")}
        </button>
      </div>
      <div className="mt-6 grid gap-x-8 gap-y-6 md:grid-cols-2">
        {references.map((reference) => (
          <figure key={reference.id} className="min-w-0 border-l border-[var(--border)] pl-4 [overflow-wrap:anywhere]">
            <blockquote className="text-base leading-relaxed text-slate-300">
              <p>{reference.content}</p>
            </blockquote>
            <figcaption className="mt-3 text-sm text-[var(--muted)]">
              <span className="font-semibold text-[var(--foreground)]">{reference.author_name}</span>
              {" · "}{reference.relationship_type}
            </figcaption>
          </figure>
        ))}
      </div>
      <ReferenceModal
        isOpen={refModalOpen}
        onClose={() => setRefModalOpen(false)}
        projectId={projectId}
        projectTitle={projectTitle}
      />
    </section>
  );
}
