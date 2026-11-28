"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePersona } from "@/context/persona-context";
import { useLocale } from "@/context/locale-context";
import {
  normalizeListField,
  ProjectPublic,
  ReferencePublic,
} from "@/lib/types";
import { Navbar } from "@/components/public/navbar";
import { MermaidDiagram } from "@/components/public/mermaid-diagram";
import { ReferenceModal } from "@/components/public/reference-modal";
import { Reveal } from "@/components/ui/reveal";
import {
  ArrowLeft,
  Briefcase,
  Cpu,
  ExternalLink,
  Github,
  Layers,
  MessageSquare,
  Sparkles,
  Play,
  Workflow,
} from "lucide-react";

interface ProjectDetailClientProps {
  project: ProjectPublic | null;
  references: ReferencePublic[];
  ownerName?: string;
}

export function ProjectDetailClient({
  project,
  references: initialReferences,
  ownerName,
}: ProjectDetailClientProps) {
  const { isBusiness, setPersona } = usePersona();
  const { t, localized, isEn } = useLocale();

  const [refModalOpen, setRefModalOpen] = useState(false);
  const [references, setReferences] = useState<ReferencePublic[]>(initialReferences);

  if (!project) {
    return (
      <div className="min-h-screen flex flex-col bg-[#07090e] text-[#f3f4f6]">
        <Navbar ownerName={ownerName} />
        <main className="flex-1 max-w-4xl mx-auto px-4 py-24 text-center space-y-5">
          <div className="p-5 rounded-2xl bg-[#0d121f] border border-[#1f293d] text-slate-400 w-20 h-20 mx-auto flex items-center justify-center shadow-xl">
            <Layers className="w-10 h-10 text-sky-400/60" />
          </div>
          <h1 className="text-3xl font-extrabold text-white">
            {t("project_detail.not_found_title")}
          </h1>
          <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
            {t("project_detail.not_found_desc")}
          </p>
          <div className="pt-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-all shadow-lg"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t("project_detail.not_found_btn")}</span>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const projectTitle =
    localized(project.title, project.translations, "title") || project.title;

  const enB = project.translations?.en?.business_copy;
  const enT = project.translations?.en?.technical_copy;

  const businessCopy = {
    pitch: (isEn && enB?.pitch) || project.business_copy?.pitch || "",
    target_audience: (isEn && enB?.target_audience) || project.business_copy?.target_audience || "",
    business_value: (isEn && enB?.business_value) || project.business_copy?.business_value || "",
    problem_solved: (isEn && enB?.problem_solved) || project.business_copy?.problem_solved || "",
  };

  const technicalCopy = {
    architecture_summary: (isEn && enT?.architecture_summary) || project.technical_copy?.architecture_summary || "",
    trade_offs: (isEn && enT?.trade_offs) || project.technical_copy?.trade_offs || "",
    key_patterns: (isEn && enT?.key_patterns) || project.technical_copy?.key_patterns || "",
    tech_highlights: (isEn && enT?.tech_highlights) || project.technical_copy?.tech_highlights || "",
  };

  const keyPatterns = normalizeListField(technicalCopy.key_patterns);
  const techHighlights = normalizeListField(technicalCopy.tech_highlights);

  const outcomeMetrics = project.outcome_metrics ?? [];
  const lede = isBusiness
    ? businessCopy.pitch || technicalCopy.architecture_summary
    : technicalCopy.architecture_summary || businessCopy.pitch;
  const showArchitectureSummary = !!(technicalCopy.architecture_summary && technicalCopy.architecture_summary !== lede);
  const hasDecision = !!(showArchitectureSummary || technicalCopy.trade_offs || project.mermaid_diagram || keyPatterns.length || techHighlights.length);
  const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300";
  const paragraph = "mt-3 max-w-[65ch] whitespace-pre-line text-base leading-relaxed text-slate-300 [overflow-wrap:anywhere]";
  const evidenceLink = `flex min-h-11 items-center gap-2 rounded text-sm font-medium text-sky-200 hover:text-white ${focus}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#07090e] text-[#f3f4f6] tech-grid-pattern selection:bg-sky-500/30 selection:text-white">
      <Navbar ownerName={ownerName} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-7 sm:px-6 sm:pt-10 lg:px-8">
        <Link href="/#projects" className={`inline-flex min-h-11 items-center gap-2 rounded-sm text-sm text-slate-300 hover:text-sky-200 ${focus}`}>
          <ArrowLeft aria-hidden="true" className="h-4 w-4" /> {t("project_detail.back")}
        </Link>

        <header className="mt-5 border-b border-slate-800 pb-8 sm:mt-8 sm:pb-10">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-sky-300">
            {t("project_detail.intro_label")}
            {project.primary_language && <span className="normal-case tracking-normal text-slate-400">/ {project.primary_language}</span>}
          </p>
          <h1 className="mt-3 max-w-[25ch] break-words text-4xl font-extrabold leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-6xl">
            {projectTitle}
          </h1>
          <div className="mt-5 flex flex-wrap items-center gap-1 rounded-md border border-slate-800 bg-[#0d121f] p-1 w-fit" role="group" aria-label={t("project_detail.perspective_label")}>
            <button type="button" aria-pressed={isBusiness} onClick={() => setPersona("business")} className={`inline-flex min-h-11 items-center gap-2 rounded px-3 text-sm font-semibold ${focus} ${isBusiness ? "bg-amber-500/15 text-amber-200" : "text-slate-400 hover:text-white"}`}>
              <Briefcase aria-hidden="true" className="h-4 w-4" /> {t("persona.business")}
            </button>
            <button type="button" aria-pressed={!isBusiness} onClick={() => setPersona("technical")} className={`inline-flex min-h-11 items-center gap-2 rounded px-3 text-sm font-semibold ${focus} ${!isBusiness ? "bg-sky-500/15 text-sky-200" : "text-slate-400 hover:text-white"}`}>
              <Cpu aria-hidden="true" className="h-4 w-4" /> {t("persona.technical")}
            </button>
          </div>
          <div aria-live="polite">
            {lede && <p className="mt-4 max-w-[65ch] whitespace-pre-line text-lg leading-relaxed text-slate-300 [overflow-wrap:anywhere] sm:text-xl">{lede}</p>}
          </div>
        </header>

        <div className="mt-8 grid items-start gap-10 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-14">
          <article aria-label={t("project_detail.intro_label")} className="min-w-0 space-y-9 sm:space-y-11">
            {(businessCopy.problem_solved || businessCopy.target_audience) && (
              <section id="case-problem" aria-labelledby="case-problem-title" className="border-l border-slate-700 pl-4 sm:pl-6">
                <h2 id="case-problem-title" className="text-2xl font-bold tracking-tight text-white">{t("project_detail.story_problem")}</h2>
                {businessCopy.problem_solved && <p className={paragraph}>{businessCopy.problem_solved}</p>}
                {businessCopy.target_audience && (
                  <p className={paragraph}><strong className="font-semibold text-slate-100">{t("project_detail.target_audience")}:</strong> {businessCopy.target_audience}</p>
                )}
              </section>
            )}

            {hasDecision && (
              <section id="case-decision" aria-labelledby="case-decision-title" className="scroll-mt-24 border-l-2 border-sky-400 pl-4 sm:pl-6">
                <h2 id="case-decision-title" className="text-2xl font-bold tracking-tight text-white">{t("project_detail.story_decision")}</h2>
                {showArchitectureSummary && !project.mermaid_diagram && <p className={paragraph}>{technicalCopy.architecture_summary}</p>}
                {technicalCopy.trade_offs && (
                  <div className="mt-4 rounded-lg border border-sky-800/60 bg-sky-950/25 p-4 sm:p-5">
                    <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-sky-200">{t("project_detail.trade_offs")}</h3>
                    <p className="mt-2 whitespace-pre-line text-base leading-relaxed text-slate-100 [overflow-wrap:anywhere]">{technicalCopy.trade_offs}</p>
                  </div>
                )}
                {project.mermaid_diagram && (
                  <figure id="case-diagram" className="mt-6 min-w-0 scroll-mt-24 space-y-3">
                    <h3 className="text-base font-semibold text-white">{t("project_detail.diagram_title")}</h3>
                    <MermaidDiagram chart={project.mermaid_diagram} title={t("project_detail.diagram_title")} />
                    {(showArchitectureSummary || keyPatterns.length > 0) && (
                      <figcaption className="space-y-2 text-sm leading-relaxed text-slate-300 [overflow-wrap:anywhere]">
                        {showArchitectureSummary && <p>{technicalCopy.architecture_summary}</p>}
                        {keyPatterns.length > 0 && <p><strong className="font-semibold text-sky-200">{t("project_detail.key_patterns")}:</strong> {keyPatterns.join(" · ")}</p>}
                      </figcaption>
                    )}
                  </figure>
                )}
                {!project.mermaid_diagram && keyPatterns.length > 0 && (
                  <p className={paragraph}><strong className="font-semibold text-slate-100">{t("project_detail.key_patterns")}:</strong> {keyPatterns.join(" · ")}</p>
                )}
                {techHighlights.length > 0 && (
                  <div className="mt-5">
                    <h3 className="font-semibold text-white">{t("project_detail.tech_highlights")}</h3>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-300 [overflow-wrap:anywhere]">
                      {techHighlights.map((highlight, index) => <li key={index}>{highlight}</li>)}
                    </ul>
                  </div>
                )}
              </section>
            )}

            {(businessCopy.business_value || outcomeMetrics.length > 0) && (
              <section aria-labelledby="case-outcome" className="border-l border-slate-700 pl-4 sm:pl-6">
                <h2 id="case-outcome" className="text-2xl font-bold tracking-tight text-white">{t("project_detail.story_result")}</h2>
                {businessCopy.business_value && <p className={paragraph}>{businessCopy.business_value}</p>}
                {outcomeMetrics.length > 0 && (
                  <dl className="mt-4 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-slate-800 bg-slate-800 sm:grid-cols-2">
                    {outcomeMetrics.map((metric, index) => (
                      <div key={index} className="min-w-0 bg-[#0d121f] p-4 [overflow-wrap:anywhere]">
                        <dt className="text-xs text-slate-300">{metric.label}</dt>
                        <dd className="mt-1 font-mono text-lg font-bold text-emerald-300">{metric.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </section>
            )}
            {!lede && !hasDecision && !businessCopy.problem_solved && !businessCopy.target_audience && !businessCopy.business_value && outcomeMetrics.length === 0 && (
              <p className="text-slate-400">{t("project_detail.empty_story")}</p>
            )}
          </article>

          <aside aria-labelledby="case-evidence" className="min-w-0 space-y-5 border-y border-slate-800 py-5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:border-y-0 lg:border-l lg:py-1 lg:pl-5">
            <div>
              <h2 id="case-evidence" className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">{t("project_detail.evidence")}</h2>
              <ul className="mt-2 space-y-1">
                {project.github_repo_url && (
                  <li><a href={project.github_repo_url} target="_blank" rel="noopener noreferrer" className={evidenceLink}><Github aria-hidden="true" className="h-4 w-4 shrink-0" /> {t("project_detail.github_repo")} <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" /></a></li>
                )}
                {project.demo_url && project.demo_url !== project.github_repo_url && (
                  <li><a href={project.demo_url} target="_blank" rel="noopener noreferrer" className={evidenceLink}><Play aria-hidden="true" className="h-4 w-4 shrink-0" /> {t("project_detail.live_demo")} <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" /></a></li>
                )}
                {project.mermaid_diagram && <li><a href="#case-diagram" className={evidenceLink}><Workflow aria-hidden="true" className="h-4 w-4 shrink-0" /> {t("project_detail.diagram_title")}</a></li>}
                {references.length > 0 && <li><a href="#case-references" className={evidenceLink}><MessageSquare aria-hidden="true" className="h-4 w-4 shrink-0" /> {t("project_detail.linked_refs_title")}</a></li>}
              </ul>
            </div>
            {project.detected_stack.length > 0 && (
              <div className="space-y-2 border-t border-slate-800 pt-4">
                <h3 className="text-sm font-semibold text-white">{t("project_detail.detected_stack")}</h3>
                <ul className="flex flex-wrap gap-1.5">
                  {project.detected_stack.map((tech) => <li key={tech} className="max-w-full rounded border border-slate-700 px-2 py-1 text-xs text-slate-300 [overflow-wrap:anywhere]">{tech}</li>)}
                </ul>
              </div>
            )}
            <div className="space-y-1 border-t border-slate-800 pt-4 text-xs leading-relaxed text-slate-400">
              <p>{t(project.github_repo_url ? "projects.github_project" : "projects.case_study")}</p>
              {project.source === "GITHUB_AI" && !project.is_locked && project.ai_score != null && <p>{t("project_detail.score_ai")} {project.ai_score.toFixed(1)}/10</p>}
              {project.last_commit_sha && <p>{t("project_detail.commit")} <code>{project.last_commit_sha.slice(0, 7)}</code></p>}
            </div>
          </aside>
        </div>

        {/* ========================================================= */}
        {/* LINKED REFERENCES / TESTIMONIALS                         */}
        {/* ========================================================= */}
        <Reveal direction="up" delay={300}>
          <section id="case-references" className="mt-12 scroll-mt-24 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1f293d] pb-4">
              <div>
                <div className="text-[11px] font-mono text-sky-400 uppercase tracking-wider font-semibold mb-1">
                  {t("project_detail.linked_refs_tag")}
                </div>
                <h2 className="text-2xl font-extrabold text-white tracking-tight">
                  {t("project_detail.linked_refs_title")}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  {t("project_detail.linked_refs_subtitle")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRefModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-lg shadow-sky-600/20 transition-all hover:scale-105"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t("project_detail.recommend_btn")}</span>
              </button>
            </div>

            {references.length === 0 ? (
              <div className="p-10 text-center rounded-2xl bg-[#0d121f] border border-[#1f293d] space-y-2">
                <MessageSquare className="w-8 h-8 text-slate-500 mx-auto" />
                <p className="text-xs text-slate-400">
                  {t("project_detail.no_refs")}
                </p>
                <button
                  type="button"
                  onClick={() => setRefModalOpen(true)}
                  className="text-xs font-mono text-sky-400 hover:underline"
                >
                  {t("project_detail.first_ref_cta")}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {references.map((ref) => (
                  <div
                    key={ref.id}
                    className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 space-y-4 shadow-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-white overflow-hidden shrink-0 shadow-inner">
                        {ref.author_avatar_url ? (
                          <img
                            src={ref.author_avatar_url}
                            alt={ref.author_name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          ref.author_name.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white">
                          {ref.author_name}
                        </h4>
                        <p className="text-[10px] text-sky-400 font-mono">
                          {ref.relationship_type}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed italic border-l-2 border-sky-500/40 pl-3">
                      &ldquo;{ref.content}&rdquo;
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </Reveal>
      </main>

      {/* Reference Modal */}
      <ReferenceModal
        isOpen={refModalOpen}
        onClose={() => setRefModalOpen(false)}
        projectId={project.id}
        projectTitle={projectTitle}
        onSuccess={(newRef) => setReferences((prev) => [newRef, ...prev])}
      />
    </div>
  );
}
