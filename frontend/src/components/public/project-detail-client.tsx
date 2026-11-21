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
      <div className="min-h-screen flex flex-col bg-[#090d16] text-[#f3f4f6]">
        <Navbar />
        <main className="flex-1 max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
          <div className="p-4 rounded-full bg-slate-800 text-slate-400 w-16 h-16 mx-auto flex items-center justify-center">
            <Layers className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-white">
            Projeto Não Encontrado
          </h1>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            O projeto solicitado não foi localizado no catálogo ou ainda não foi aprovado pelo Juiz de Arquitetura.
          </p>
          <div className="pt-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar para o Portfólio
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
    <div className="min-h-screen flex flex-col bg-[#090d16] text-[#f3f4f6]">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        {/* Back Link */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-mono text-slate-400 hover:text-sky-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para Projetos
          </Link>
        </div>

        {/* Project Header Banner */}
        <section className="rounded-2xl bg-[#0f172a] border border-[#1f293d] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-xs font-mono px-2.5 py-1 rounded-md font-semibold ${
                  project.source === "MANUAL"
                    ? "bg-amber-950/70 text-amber-300 border border-amber-800/50"
                    : "bg-sky-950/70 text-sky-300 border border-sky-800/50"
                }`}
              >
                {project.source === "MANUAL" ? "CASE ENTERPRISE (NDA/MANUAL)" : "OPEN SOURCE (GITHUB_AI)"}
              </span>

              {project.primary_language && (
                <span className="text-xs font-mono px-2.5 py-1 rounded-md bg-slate-800 text-slate-300 border border-slate-700">
                  {project.primary_language}
                </span>
              )}

              <span className="text-xs font-mono px-2.5 py-1 rounded-md bg-emerald-950/70 text-emerald-300 border border-emerald-800/50 flex items-center gap-1 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Status: {project.status}
              </span>
            </div>

            {project.ai_score !== null && project.ai_score !== undefined && (
              <span className="text-sm font-mono font-bold text-emerald-400 bg-emerald-950/80 border border-emerald-700/60 px-3 py-1 rounded-lg flex items-center gap-1.5 shadow-sm">
                <Sparkles className="w-4 h-4" />
                Score IA: {project.ai_score.toFixed(1)}/10
              </span>
            )}
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              {project.title}
            </h1>
            <p className="text-xs font-mono text-slate-500">
              slug: {project.slug}
            </p>
          </div>

          {/* Telemetry metadata */}
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-400 pt-2 border-t border-[#1f293d]">
            {project.github_repo_url && (
              <a
                href={project.github_repo_url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 text-sky-400 hover:text-sky-300 hover:underline"
              >
                <Github className="w-4 h-4" />
                Repositório GitHub
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {project.stars > 0 && (
              <span className="flex items-center gap-1 text-slate-300">
                <Star className="w-3.5 h-3.5 text-amber-400" />
                {project.stars} estrelas
              </span>
            )}
            {project.forks > 0 && (
              <span className="flex items-center gap-1 text-slate-300">
                <GitFork className="w-3.5 h-3.5 text-slate-400" />
                {project.forks} forks
              </span>
            )}
            {project.last_commit_sha && (
              <span className="flex items-center gap-1 text-slate-400">
                <GitCommit className="w-3.5 h-3.5" />
                commit: {project.last_commit_sha.slice(0, 7)}
              </span>
            )}
          </div>
        </section>

        {/* ========================================================= */}
        {/* DUAL-PERSONA VIEW SELECTOR & CONTENT                     */}
        {/* ========================================================= */}
        <section className="space-y-6">
          <div className="flex items-center justify-between border-b border-[#1f293d] pb-3">
            <h2 className="text-xl font-bold text-white tracking-tight">
              Análise Profunda do Projeto
            </h2>

            {/* Persona Tabs */}
            <div className="flex rounded-lg bg-[#0f172a] p-1 border border-[#1f293d]">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("business");
                  setPersona("business");
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  activeTab === "business"
                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" />
                Visão de Negócio
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("technical");
                  setPersona("technical");
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  activeTab === "technical"
                    ? "bg-sky-500/20 text-sky-300 border border-sky-500/40 font-bold"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
                Visão Técnica
              </button>
            </div>
          </div>

          {/* BUSINESS VIEW */}
          {activeTab === "business" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in duration-150">
              {/* Pitch */}
              <div className="rounded-xl bg-[#0f172a] border border-[#1f293d] p-6 space-y-3">
                <div className="flex items-center gap-2 text-amber-400">
                  <Zap className="w-4 h-4" />
                  <h3 className="text-sm font-bold uppercase tracking-wider font-mono">
                    Pitch Executivo
                  </h3>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {businessCopy?.pitch || "Pitch executivo focado em eficiência e valor sustentável."}
                </p>
              </div>

              {/* Problem Solved */}
              <div className="rounded-xl bg-[#0f172a] border border-[#1f293d] p-6 space-y-3">
                <div className="flex items-center gap-2 text-amber-400">
                  <Target className="w-4 h-4" />
                  <h3 className="text-sm font-bold uppercase tracking-wider font-mono">
                    Problema Resolvido
                  </h3>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {businessCopy?.problem_solved || "Eliminação de gargalos operacionais e redução de custos."}
                </p>
              </div>

              {/* Business Value */}
              <div className="rounded-xl bg-[#0f172a] border border-[#1f293d] p-6 space-y-3">
                <div className="flex items-center gap-2 text-amber-400">
                  <Briefcase className="w-4 h-4" />
                  <h3 className="text-sm font-bold uppercase tracking-wider font-mono">
                    Valor de Negócio Gerado
                  </h3>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {businessCopy?.business_value || "Aumento de produtividade, governança e conformidade técnica."}
                </p>
              </div>

              {/* Target Audience */}
              <div className="rounded-xl bg-[#0f172a] border border-[#1f293d] p-6 space-y-3">
                <div className="flex items-center gap-2 text-amber-400">
                  <Layers className="w-4 h-4" />
                  <h3 className="text-sm font-bold uppercase tracking-wider font-mono">
                    Público-Alvo
                  </h3>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {businessCopy?.target_audience || "Equipes de engenharia, lideranças de produto e operações enterprise."}
                </p>
              </div>
            </div>
          )}

          {/* TECHNICAL VIEW */}
          {activeTab === "technical" && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Architecture Summary */}
                <div className="rounded-xl bg-[#0f172a] border border-[#1f293d] p-6 space-y-3">
                  <div className="flex items-center gap-2 text-sky-400">
                    <Cpu className="w-4 h-4" />
                    <h3 className="text-sm font-bold uppercase tracking-wider font-mono">
                      Sumário de Arquitetura
                    </h3>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {technicalCopy?.architecture_summary || "Arquitetura distribuída com baixo acoplamento e alta coesão."}
                  </p>
                </div>

                {/* Trade-offs */}
                <div className="rounded-xl bg-[#0f172a] border border-[#1f293d] p-6 space-y-3">
                  <div className="flex items-center gap-2 text-sky-400">
                    <Layers className="w-4 h-4" />
                    <h3 className="text-sm font-bold uppercase tracking-wider font-mono">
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
                <div className="rounded-xl bg-[#0f172a] border border-[#1f293d] p-6 space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider font-mono text-slate-200">
                    Padrões-Chave de Engenharia
                  </h3>
                  {keyPatterns.length > 0 ? (
                    <ul className="space-y-2 text-xs text-slate-300 font-mono">
                      {keyPatterns.map((pat, idx) => (
                        <li key={idx} className="flex items-start gap-2">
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
                <div className="rounded-xl bg-[#0f172a] border border-[#1f293d] p-6 space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider font-mono text-slate-200">
                    Destaques Técnicos & Desempenho
                  </h3>
                  {techHighlights.length > 0 ? (
                    <ul className="space-y-2 text-xs text-slate-300 font-mono">
                      {techHighlights.map((high, idx) => (
                        <li key={idx} className="flex items-start gap-2">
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

        {/* ========================================================= */}
        {/* SAFE MERMAID ARCHITECTURE DIAGRAM                         */}
        {/* ========================================================= */}
        {project.mermaid_diagram && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-white tracking-tight">
              Diagrama de Arquitetura do Sistema
            </h2>
            <MermaidDiagram
              chart={project.mermaid_diagram}
              title={`Arquitetura: ${project.title}`}
            />
          </section>
        )}

        {/* ========================================================= */}
        {/* DETECTED TECH STACK                                      */}
        {/* ========================================================= */}
        <section className="rounded-xl bg-[#0f172a] border border-[#1f293d] p-6 space-y-4">
          <h2 className="text-lg font-bold text-white tracking-tight">
            Stack Tecnológica & Ferramental
          </h2>
          <div className="flex flex-wrap gap-2">
            {project.detected_stack.map((tech) => (
              <span
                key={tech}
                className="text-xs font-mono px-3 py-1.5 rounded-lg bg-[#090d16] text-sky-300 border border-slate-800"
              >
                {tech}
              </span>
            ))}
          </div>
        </section>

        {/* ========================================================= */}
        {/* LINKED REFERENCES / TESTIMONIALS                         */}
        {/* ========================================================= */}
        <section className="space-y-6">
          <div className="flex items-center justify-between border-b border-[#1f293d] pb-4">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                Recomendações Ligadas a Este Projeto
              </h2>
              <p className="text-xs text-slate-400">
                Depoimentos de colaboradores que atuaram ou revisaram esta entrega.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRefModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Recomendar Este Projeto
            </button>
          </div>

          {references.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-[#0f172a] border border-[#1f293d] space-y-2">
              <MessageSquare className="w-6 h-6 text-slate-500 mx-auto" />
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {references.map((ref) => (
                <div
                  key={ref.id}
                  className="rounded-xl bg-[#0f172a] border border-[#1f293d] p-5 space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-white overflow-hidden shrink-0">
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
                  <p className="text-xs text-slate-300 leading-relaxed italic">
                    &ldquo;{ref.content}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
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
