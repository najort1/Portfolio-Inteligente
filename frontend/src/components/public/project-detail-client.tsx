"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePersona } from "@/context/persona-context";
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
  Activity,
  CheckCircle2,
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
            Projeto Não Encontrado
          </h1>
          <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
            O projeto solicitado não foi localizado no catálogo ou ainda não foi aprovado pelo Juiz de Arquitetura.
          </p>
          <div className="pt-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-all shadow-lg"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar para o Portfólio</span>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const businessCopy = project.business_copy;
  const technicalCopy = project.technical_copy;

  const keyPatterns = normalizeListField(technicalCopy?.key_patterns);
  const techHighlights = normalizeListField(technicalCopy?.tech_highlights);

  return (
    <div className="min-h-screen flex flex-col bg-[#07090e] text-[#f3f4f6] tech-grid-pattern selection:bg-sky-500/30 selection:text-white">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        {/* Back Link */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-mono text-slate-400 hover:text-sky-400 transition-colors py-1 px-2.5 rounded-lg hover:bg-slate-800/50"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para Todos os Projetos</span>
          </Link>
        </div>

        {/* Project Hero Panoramic Banner with Cover Art */}
        <Reveal direction="down" delay={50}>
          <section className="relative rounded-3xl bg-[#0d121f] border border-[#1f293d] overflow-hidden shadow-2xl">
            {/* Panoramic Cover */}
            <ProjectCover
              slug={project.slug}
              primaryLanguage={project.primary_language}
              stack={project.detected_stack}
              title={project.title}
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
                      ? "CASE ENTERPRISE (NDA/MANUAL)"
                      : "OPEN SOURCE (GITHUB_AI)"}
                  </span>

                  {project.primary_language && (
                    <span className="text-xs font-mono px-3 py-1 rounded-lg bg-slate-900/90 text-slate-300 border border-slate-700">
                      {project.primary_language}
                    </span>
                  )}

                  <span className="text-xs font-mono px-3 py-1 rounded-lg bg-emerald-950/90 text-emerald-300 border border-emerald-700/60 flex items-center gap-1.5 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    Status: {project.status}
                  </span>
                </div>

                {project.ai_score !== null && project.ai_score !== undefined && (
                  <span className="text-sm font-mono font-bold text-emerald-300 bg-emerald-950/90 border border-emerald-600/60 px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 shadow-lg">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    Score Juiz IA: {project.ai_score.toFixed(1)}/10
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
                  {project.title}
                </h1>
                <p className="text-xs font-mono text-slate-400">
                  slug: <span className="text-sky-300">{project.slug}</span>
                </p>
              </div>

              {/* Telemetry metadata */}
              <div className="flex flex-wrap items-center gap-5 text-xs font-mono text-slate-300 pt-3 border-t border-[#1f293d]">
                {project.github_repo_url && (
                  <a
                    href={project.github_repo_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 text-sky-400 hover:text-sky-300 hover:underline font-semibold"
                  >
                    <Github className="w-4 h-4" />
                    <span>Repositório GitHub</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {project.stars > 0 && (
                  <span className="flex items-center gap-1.5 text-slate-200">
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400/40" />
                    {project.stars} estrelas
                  </span>
                )}
                {project.forks > 0 && (
                  <span className="flex items-center gap-1.5 text-slate-200">
                    <GitFork className="w-4 h-4 text-slate-400" />
                    {project.forks} forks
                  </span>
                )}
                {project.last_commit_sha && (
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <GitCommit className="w-4 h-4 text-sky-400" />
                    commit: {project.last_commit_sha.slice(0, 7)}
                  </span>
                )}
              </div>
            </div>
          </section>
        </Reveal>

        {/* ========================================================= */}
        {/* DUAL-PERSONA VIEW SELECTOR & CONTENT                     */}
        {/* ========================================================= */}
        <Reveal direction="up" delay={100}>
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1f293d] pb-4">
              <div>
                <div className="text-[11px] font-mono text-sky-400 uppercase tracking-wider font-semibold mb-1">
                  // ESPECIFICACAO_EM_DUAS_PERSPECTIVAS
                </div>
                <h2 className="text-2xl font-extrabold text-white tracking-tight">
                  Análise do Projeto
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
                  <span>Visão de Negócio</span>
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
                  <span>Visão Técnica</span>
                </button>
              </div>
            </div>

            {/* BUSINESS VIEW */}
            {activeTab === "business" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in duration-300">
                {/* Pitch */}
                <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-7 space-y-3 shadow-lg">
                  <div className="flex items-center gap-2 text-amber-400">
                    <Zap className="w-4 h-4" />
                    <h3 className="text-xs font-bold uppercase tracking-wider font-mono">
                      Pitch Executivo
                    </h3>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {businessCopy?.pitch || "Pitch executivo focado em eficiência e entrega de valor sustentável."}
                  </p>
                </div>

                {/* Problem Solved */}
                <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-7 space-y-3 shadow-lg">
                  <div className="flex items-center gap-2 text-amber-400">
                    <Target className="w-4 h-4" />
                    <h3 className="text-xs font-bold uppercase tracking-wider font-mono">
                      Problema Resolvido
                    </h3>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {businessCopy?.problem_solved || "Eliminação de gargalos operacionais e redução de custos."}
                  </p>
                </div>

                {/* Business Value */}
                <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-7 space-y-3 shadow-lg">
                  <div className="flex items-center gap-2 text-amber-400">
                    <Briefcase className="w-4 h-4" />
                    <h3 className="text-xs font-bold uppercase tracking-wider font-mono">
                      Valor de Negócio Gerado
                    </h3>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {businessCopy?.business_value || "Aumento comprovado de produtividade, governança e conformidade técnica."}
                  </p>
                </div>

                {/* Target Audience */}
                <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-7 space-y-3 shadow-lg">
                  <div className="flex items-center gap-2 text-amber-400">
                    <Layers className="w-4 h-4" />
                    <h3 className="text-xs font-bold uppercase tracking-wider font-mono">
                      Público-Alvo
                    </h3>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {businessCopy?.target_audience || "Equipes de engenharia de software, lideranças de produto e operações enterprise."}
                  </p>
                </div>
              </div>
            )}

            {/* TECHNICAL VIEW */}
            {activeTab === "technical" && (
              <div className="space-y-6 animate-in fade-in duration-300">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Architecture Summary */}
                  <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-7 space-y-3 shadow-lg">
                    <div className="flex items-center gap-2 text-sky-400">
                      <Cpu className="w-4 h-4" />
                      <h3 className="text-xs font-bold uppercase tracking-wider font-mono">
                        Sumário de Arquitetura
                      </h3>
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {technicalCopy?.architecture_summary || "Arquitetura distribuída com baixo acoplamento e alta coesão."}
                    </p>
                  </div>

                  {/* Trade-offs */}
                  <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-7 space-y-3 shadow-lg">
                    <div className="flex items-center gap-2 text-sky-400">
                      <Layers className="w-4 h-4" />
                      <h3 className="text-xs font-bold uppercase tracking-wider font-mono">
                        Trade-offs & Decisões
                      </h3>
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {technicalCopy?.trade_offs || "Consistência eventual balanceada com latência reduzida e alta disponibilidade."}
                    </p>
                  </div>
                </div>

                {/* Key Patterns & Tech Highlights */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Key Patterns */}
                  <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-7 space-y-3 shadow-lg">
                    <h3 className="text-xs font-bold uppercase tracking-wider font-mono text-slate-200">
                      Padrões-Chave de Engenharia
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

                  {/* Tech Highlights */}
                  <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-7 space-y-3 shadow-lg">
                    <h3 className="text-xs font-bold uppercase tracking-wider font-mono text-slate-200">
                      Destaques Técnicos & Desempenho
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
          <Reveal direction="up" delay={150}>
            <section className="space-y-4">
              <div className="text-[11px] font-mono text-sky-400 uppercase tracking-wider font-semibold">
                // DIAGRAMA_DE_FLUXO_E_COMPONENTES
              </div>
              <h2 className="text-2xl font-extrabold text-white tracking-tight">
                Diagrama de Arquitetura do Sistema
              </h2>
              <MermaidDiagram
                chart={project.mermaid_diagram}
                title={`Arquitetura: ${project.title}`}
              />
            </section>
          </Reveal>
        )}

        {/* ========================================================= */}
        {/* DETECTED TECH STACK                                      */}
        {/* ========================================================= */}
        <Reveal direction="up" delay={200}>
          <section className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-8 space-y-4 shadow-lg">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-sky-400" />
              <h2 className="text-lg font-bold text-white tracking-tight">
                Stack Tecnológica & Ferramentas Detectadas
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
        <Reveal direction="up" delay={250}>
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1f293d] pb-4">
              <div>
                <div className="text-[11px] font-mono text-sky-400 uppercase tracking-wider font-semibold mb-1">
                  // AVALIACOES_VINCULADAS
                </div>
                <h2 className="text-2xl font-extrabold text-white tracking-tight">
                  Recomendações Ligadas a Este Projeto
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Depoimentos de colaboradores que atuaram ou revisaram esta entrega técnica.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRefModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-lg shadow-sky-600/20 transition-all hover:scale-105"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Recomendar Este Projeto</span>
              </button>
            </div>

            {references.length === 0 ? (
              <div className="p-10 text-center rounded-2xl bg-[#0d121f] border border-[#1f293d] space-y-2">
                <MessageSquare className="w-8 h-8 text-slate-500 mx-auto" />
                <p className="text-xs text-slate-400">
                  Ainda não há recomendações específicas vinculadas a este projeto.
                </p>
                <button
                  type="button"
                  onClick={() => setRefModalOpen(true)}
                  className="text-xs font-mono text-sky-400 hover:underline"
                >
                  Seja o primeiro a deixar um depoimento &rarr;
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
        projectTitle={project.title}
        onSuccess={(newRef) => setReferences((prev) => [newRef, ...prev])}
      />
    </div>
  );
}
