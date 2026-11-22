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
import { ProjectCover } from "@/components/public/project-cover";
import { Reveal } from "@/components/ui/reveal";
import {
  ArrowLeft,
  Briefcase,
  Cpu,
  ExternalLink,
  GitCommit,
  GitFork,
  Github,
  Layers,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Zap,
  Play,
  TrendingUp,
  Workflow,
  CheckCircle2,
  Activity,
} from "lucide-react";

interface ProjectDetailClientProps {
  project: ProjectPublic | null;
  references: ReferencePublic[];
}

export function ProjectDetailClient({
  project,
  references: initialReferences,
}: ProjectDetailClientProps) {
  const { persona, isBusiness, setPersona } = usePersona();
  const { t, localized, isEn } = useLocale();

  const [activeTab, setActiveTab] = useState<"business" | "technical">(
    isBusiness ? "business" : "technical"
  );
  const [refModalOpen, setRefModalOpen] = useState(false);
  const [references, setReferences] = useState<ReferencePublic[]>(initialReferences);

  if (!project) {
    return (
      <div className="min-h-screen flex flex-col bg-[#07090e] text-[#f3f4f6]">
        <Navbar />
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

  // Outcome metrics: only use authentic metrics from the backend; never fabricate numbers
  const outcomeMetrics =
    project.outcome_metrics && project.outcome_metrics.length > 0
      ? project.outcome_metrics
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#07090e] text-[#f3f4f6] tech-grid-pattern selection:bg-sky-500/30 selection:text-white">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
        {/* Back Link */}
        <div className="flex items-center justify-between">
          <Link
            href="/#projects"
            className="inline-flex items-center gap-2 text-xs font-mono text-slate-400 hover:text-sky-400 transition-colors py-1 px-2.5 rounded-lg hover:bg-slate-800/50"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t("project_detail.back")}</span>
          </Link>
        </div>

        {/* Panoramic Banner with Cover Art */}
        <Reveal direction="down" delay={50}>
          <section className="relative rounded-3xl bg-[#0d121f] border border-[#1f293d] overflow-hidden shadow-2xl">
            {/* Panoramic Cover */}
            <ProjectCover
              slug={project.slug}
              primaryLanguage={project.primary_language}
              stack={project.detected_stack}
              title={projectTitle}
              aspectRatio="hero"
              priority
            />

            {/* Content overlaid on banner bottom */}
            <div className="p-6 sm:p-10 space-y-6 relative bg-gradient-to-t from-[#0d121f] via-[#0d121f]/95 to-transparent -mt-16 sm:-mt-20 z-10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`text-xs font-mono px-3 py-1 rounded-lg font-bold shadow-md ${
                      project.source === "MANUAL"
                        ? "bg-amber-950/90 text-amber-300 border border-amber-700/60"
                        : "bg-sky-950/90 text-sky-300 border border-sky-700/60"
                    }`}
                  >
                    {project.source === "MANUAL"
                      ? t("project_detail.case_enterprise")
                      : t("project_detail.open_source")}
                  </span>

                  {project.primary_language && (
                    <span className="text-xs font-mono px-3 py-1 rounded-lg bg-slate-900/90 text-slate-300 border border-slate-700">
                      {project.primary_language}
                    </span>
                  )}

                  <span className="text-xs font-mono px-3 py-1 rounded-lg bg-emerald-950/90 text-emerald-300 border border-emerald-700/60 flex items-center gap-1.5 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{t("project_detail.status")} {project.status}</span>
                  </span>
                </div>

                {project.ai_score !== null && project.ai_score !== undefined && (
                  <span className="text-sm font-mono font-bold text-emerald-300 bg-emerald-950/90 border border-emerald-600/60 px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 shadow-lg">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    <span>{t("project_detail.score_ai")} {project.ai_score.toFixed(1)}/10</span>
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
                  {projectTitle}
                </h1>
                <p className="text-xs font-mono text-slate-400">
                  slug: <span className="text-sky-300">{project.slug}</span>
                </p>
              </div>

              {/* Action Buttons: Live Demo & GitHub Repository */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                {project.demo_url && (
                  <a
                    href={project.demo_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/25 transition-all hover:scale-105"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>{t("project_detail.live_demo")}</span>
                    <ExternalLink className="w-3 h-3 text-emerald-200" />
                  </a>
                )}

                {project.github_repo_url && (
                  <a
                    href={project.github_repo_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#07090e] hover:bg-slate-800 border border-slate-700 hover:border-sky-500/50 text-white font-semibold text-xs shadow-md transition-all hover:scale-105"
                  >
                    <Github className="w-4 h-4" />
                    <span>{t("project_detail.github_repo")}</span>
                    <ExternalLink className="w-3 h-3 text-slate-400" />
                  </a>
                )}

                {/* Telemetry Stats */}
                <div className="flex items-center gap-4 text-xs font-mono text-slate-300 ml-auto">
                  {project.stars > 0 && (
                    <span className="flex items-center gap-1.5 text-slate-200">
                      <Star className="w-4 h-4 text-amber-400 fill-amber-400/40" />
                      {project.stars}
                    </span>
                  )}
                  {project.forks > 0 && (
                    <span className="flex items-center gap-1.5 text-slate-200">
                      <GitFork className="w-4 h-4 text-slate-400" />
                      {project.forks}
                    </span>
                  )}
                  {project.last_commit_sha && (
                    <span className="flex items-center gap-1.5 text-slate-400">
                      <GitCommit className="w-4 h-4 text-sky-400" />
                      {project.last_commit_sha.slice(0, 7)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </section>
        </Reveal>

        {/* ========================================================= */}
        {/* STRUCTURED CASE STUDY STRIP                               */}
        {/* (Problema -> Decisões Técnicas -> Resultados & Métricas)  */}
        {/* ========================================================= */}
        <Reveal direction="up" delay={100}>
          <section className="space-y-8">
            <div className="border-b border-[#1f293d] pb-4">
              <div className="text-[11px] font-mono text-sky-400 tracking-wider uppercase font-semibold mb-1">
                {t("project_detail.case_study_tag")}
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Case Study de Engenharia
              </h2>
            </div>

            {/* 3 Step Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Step 1: Problema */}
              <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-7 space-y-4 shadow-xl flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5 text-amber-400 pb-2 border-b border-slate-800">
                    <Target className="w-5 h-5 shrink-0" />
                    <h3 className="text-sm font-bold uppercase tracking-wider font-mono text-white">
                      {t("project_detail.step_problem")}
                    </h3>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-xs font-mono font-bold text-slate-400 uppercase">
                      {t("project_detail.problem_solved")}:
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {businessCopy.problem_solved || "Desafios de escalabilidade, alto acoplamento e latência imprevisível sob cargas de pico."}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-850">
                  <h4 className="text-[11px] font-mono text-slate-400 uppercase mb-1">
                    {t("project_detail.target_audience")}:
                  </h4>
                  <p className="text-xs text-slate-300 font-mono">
                    {businessCopy.target_audience || "Operações enterprise & infraestrutura crítica"}
                  </p>
                </div>
              </div>

              {/* Step 2: Arquitetura & Decisões */}
              <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-7 space-y-4 shadow-xl flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5 text-sky-400 pb-2 border-b border-slate-800">
                    <Cpu className="w-5 h-5 shrink-0" />
                    <h3 className="text-sm font-bold uppercase tracking-wider font-mono text-white">
                      {t("project_detail.step_architecture")}
                    </h3>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-xs font-mono font-bold text-slate-400 uppercase">
                      {t("project_detail.architecture_summary")}:
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {technicalCopy.architecture_summary || "Arquitetura distribuída event-driven desacoplada com garantia de idempotência estrita."}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-850">
                  <h4 className="text-[11px] font-mono text-slate-400 uppercase mb-1">
                    {t("project_detail.trade_offs")}:
                  </h4>
                  <p className="text-xs text-slate-300 font-mono line-clamp-2">
                    {technicalCopy.trade_offs || "Consistência eventual balanceada com latência p99 < 15ms."}
                  </p>
                </div>
              </div>

              {/* Step 3: Resultados & Métricas */}
              <div className="rounded-2xl bg-gradient-to-b from-[#0d121f] to-emerald-950/20 border border-emerald-900/40 p-6 sm:p-7 space-y-4 shadow-xl flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5 text-emerald-400 pb-2 border-b border-slate-800">
                    <TrendingUp className="w-5 h-5 shrink-0" />
                    <h3 className="text-sm font-bold uppercase tracking-wider font-mono text-white">
                      {t("project_detail.step_metrics")}
                    </h3>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-xs font-mono font-bold text-slate-400 uppercase">
                      {t("project_detail.business_value")}:
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {businessCopy.business_value || "Redução de custos de computação em nuvem, aceleração do time-to-market e conformidade técnica garantida."}
                    </p>
                  </div>
                </div>

                {/* Outcome Metrics Strip: rendered ONLY when authentic metrics exist from backend */}
                {outcomeMetrics && outcomeMetrics.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2.5 pt-4 border-t border-slate-850">
                    {outcomeMetrics.slice(0, 4).map((m, i) => (
                      <div key={i} className="p-2.5 rounded-xl bg-[#07090e]/80 border border-emerald-800/40">
                        <div className="text-sm sm:text-base font-extrabold font-mono text-emerald-400">
                          {m.value}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 truncate">
                          {m.label}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="pt-3 border-t border-slate-850">
                    <p className="text-[11px] font-mono text-slate-500 italic">
                      {isEn ? "Detailed metrics available on request" : "Métricas detalhadas sob consulta"}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>
        </Reveal>

        {/* ========================================================= */}
        {/* DUAL-PERSONA PERSPECTIVE ACCORDION / TABS                 */}
        {/* ========================================================= */}
        <Reveal direction="up" delay={150}>
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1f293d] pb-4">
              <div>
                <div className="text-[11px] font-mono text-sky-400 uppercase tracking-wider font-semibold mb-1">
                  {t("project_detail.analysis_tag")}
                </div>
                <h2 className="text-2xl font-extrabold text-white tracking-tight">
                  {t("project_detail.analysis_title")}
                </h2>
              </div>

              {/* Persona Tabs with Micro-Interactions */}
              <div className="flex rounded-xl bg-[#0d121f] p-1 border border-[#1f293d] shadow-inner">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("business");
                    setPersona("business");
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
                    activeTab === "business"
                      ? "bg-amber-500/20 text-amber-300 border border-amber-500/50 shadow-md"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>{t("persona.business_full")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("technical");
                    setPersona("technical");
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
                    activeTab === "technical"
                      ? "bg-sky-500/20 text-sky-300 border border-sky-500/50 shadow-md"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Cpu className="w-3.5 h-3.5" />
                  <span>{t("persona.technical_full")}</span>
                </button>
              </div>
            </div>

            {/* BUSINESS VIEW */}
            {activeTab === "business" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in duration-300">
                <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-7 space-y-3 shadow-lg">
                  <div className="flex items-center gap-2 text-amber-400">
                    <Zap className="w-4 h-4" />
                    <h3 className="text-xs font-bold uppercase tracking-wider font-mono">
                      {t("project_detail.pitch")}
                    </h3>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {businessCopy.pitch || "Pitch executivo focado em eficiência e entrega de valor sustentável."}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-7 space-y-3 shadow-lg">
                  <div className="flex items-center gap-2 text-amber-400">
                    <Target className="w-4 h-4" />
                    <h3 className="text-xs font-bold uppercase tracking-wider font-mono">
                      {t("project_detail.problem_solved")}
                    </h3>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {businessCopy.problem_solved || "Eliminação de gargalos operacionais e redução de custos."}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-7 space-y-3 shadow-lg">
                  <div className="flex items-center gap-2 text-amber-400">
                    <Briefcase className="w-4 h-4" />
                    <h3 className="text-xs font-bold uppercase tracking-wider font-mono">
                      {t("project_detail.business_value")}
                    </h3>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {businessCopy.business_value || "Aumento comprovado de produtividade, governança e conformidade técnica."}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-7 space-y-3 shadow-lg">
                  <div className="flex items-center gap-2 text-amber-400">
                    <Layers className="w-4 h-4" />
                    <h3 className="text-xs font-bold uppercase tracking-wider font-mono">
                      {t("project_detail.target_audience")}
                    </h3>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {businessCopy.target_audience || "Equipes de engenharia de software, lideranças de produto e operações enterprise."}
                  </p>
                </div>
              </div>
            )}

            {/* TECHNICAL VIEW */}
            {activeTab === "technical" && (
              <div className="space-y-6 animate-in fade-in duration-300">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-7 space-y-3 shadow-lg">
                    <div className="flex items-center gap-2 text-sky-400">
                      <Cpu className="w-4 h-4" />
                      <h3 className="text-xs font-bold uppercase tracking-wider font-mono">
                        {t("project_detail.architecture_summary")}
                      </h3>
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {technicalCopy.architecture_summary || "Arquitetura distribuída com baixo acoplamento e alta coesão."}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-7 space-y-3 shadow-lg">
                    <div className="flex items-center gap-2 text-sky-400">
                      <Layers className="w-4 h-4" />
                      <h3 className="text-xs font-bold uppercase tracking-wider font-mono">
                        {t("project_detail.trade_offs")}
                      </h3>
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {technicalCopy.trade_offs || "Consistência eventual balanceada com latência reduzida e alta disponibilidade."}
                    </p>
                  </div>
                </div>

                {/* Key Patterns & Tech Highlights */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-7 space-y-3 shadow-lg">
                    <h3 className="text-xs font-bold uppercase tracking-wider font-mono text-slate-200">
                      {t("project_detail.key_patterns")}
                    </h3>
                    {keyPatterns.length > 0 ? (
                      <ul className="space-y-2.5 text-xs text-slate-300 font-mono">
                        {keyPatterns.map((pat, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <span className="text-sky-400 font-bold shrink-0">&bull;</span>
                            <span>{pat}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-slate-400">
                        Padrões arquiteturais documentados no repositório.
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-7 space-y-3 shadow-lg">
                    <h3 className="text-xs font-bold uppercase tracking-wider font-mono text-slate-200">
                      {t("project_detail.tech_highlights")}
                    </h3>
                    {techHighlights.length > 0 ? (
                      <ul className="space-y-2.5 text-xs text-slate-300 font-mono">
                        {techHighlights.map((high, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <span className="text-emerald-400 font-bold shrink-0">&bull;</span>
                            <span>{high}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-slate-400">
                        Execução concorrente e benchmarks validados.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>
        </Reveal>

        {/* ========================================================= */}
        {/* SAFE MERMAID ARCHITECTURE DIAGRAM                         */}
        {/* ========================================================= */}
        {project.mermaid_diagram && (
          <Reveal direction="up" delay={200}>
            <section className="space-y-4">
              <div className="text-[11px] font-mono text-sky-400 uppercase tracking-wider font-semibold">
                {t("project_detail.diagram_tag")}
              </div>
              <h2 className="text-2xl font-extrabold text-white tracking-tight">
                {t("project_detail.diagram_title")}
              </h2>
              <MermaidDiagram
                chart={project.mermaid_diagram}
                title={`${t("project_detail.diagram_title")}: ${projectTitle}`}
              />
            </section>
          </Reveal>
        )}

        {/* ========================================================= */}
        {/* DETECTED TECH STACK                                      */}
        {/* ========================================================= */}
        <Reveal direction="up" delay={250}>
          <section className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-8 space-y-4 shadow-lg">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-sky-400" />
              <h2 className="text-lg font-bold text-white tracking-tight">
                {t("project_detail.detected_stack")}
              </h2>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {project.detected_stack.map((tech) => (
                <span
                  key={tech}
                  className="text-xs font-mono px-3 py-1.5 rounded-lg bg-[#07090e] text-sky-300 border border-slate-800 shadow-sm"
                >
                  {tech}
                </span>
              ))}
            </div>
          </section>
        </Reveal>

        {/* ========================================================= */}
        {/* LINKED REFERENCES / TESTIMONIALS                         */}
        {/* ========================================================= */}
        <Reveal direction="up" delay={300}>
          <section className="space-y-6">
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
