"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePersona } from "@/context/persona-context";
import {
  GraphData,
  ProjectPublic,
  ReferencePublic,
  SiteSettings,
} from "@/lib/types";
import { Navbar } from "@/components/public/navbar";
import { InteractiveGraph } from "@/components/public/graph/interactive-graph";
import { CommandPalette } from "@/components/public/terminal/command-palette";
import { ReferenceModal } from "@/components/public/reference-modal";
import { exchangeAuthCode } from "@/lib/api-client";
import {
  Briefcase,
  Cpu,
  FolderGit2,
  Github,
  Linkedin,
  Mail,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  ExternalLink,
  ChevronRight,
  Filter,
  X,
  Star,
  GitFork,
  ArrowRight,
} from "lucide-react";

interface HomeClientProps {
  settings: SiteSettings | null;
  projects: ProjectPublic[];
  graphData: GraphData;
  references: ReferencePublic[];
}

export function HomeClient({
  settings,
  projects,
  graphData,
  references: initialReferences,
}: HomeClientProps) {
  const { persona, isBusiness, togglePersona } = usePersona();

  const [selectedTech, setSelectedTech] = useState<string | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [referenceModalOpen, setReferenceModalOpen] = useState(false);
  const [references, setReferences] = useState<ReferencePublic[]>(initialReferences);

  // Handle OAuth callback token handoff on mount (via auth_code or oauth_token)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const authCode = urlParams.get("auth_code");
      const oauthToken = urlParams.get("oauth_token");

      if (authCode) {
        urlParams.delete("auth_code");
        const newSearch = urlParams.toString();
        const newUrl = window.location.pathname + (newSearch ? `?${newSearch}` : "");
        window.history.replaceState({}, "", newUrl);

        exchangeAuthCode(authCode).then((res) => {
          if (res) {
            localStorage.setItem("visitor_auth_token", res.token);
            setReferenceModalOpen(true);
          }
        });
      } else if (oauthToken) {
        localStorage.setItem("visitor_auth_token", oauthToken);
        urlParams.delete("oauth_token");
        const newSearch = urlParams.toString();
        const newUrl = window.location.pathname + (newSearch ? `?${newSearch}` : "");
        window.history.replaceState({}, "", newUrl);
        // Automatically open the reference submission modal for returning OAuth users
        setReferenceModalOpen(true);
      }
    }
  }, []);

  // Dynamic Headline, Bio, and Summary based on active Persona
  const headline = isBusiness
    ? settings?.business_headline || "Engenharia de Software de Alto Impacto"
    : settings?.technical_headline || "Arquitetura Distribuída & Sistemas Resilientes";

  const bio = isBusiness
    ? settings?.business_bio || "Foco em entrega contínua de valor de negócio, arquitetura orientada ao domínio e otimização de custos."
    : settings?.technical_bio || "Especializado em concorrência assíncrona, tolerância a falhas, contratos estritos e engenharia autônoma.";

  const summary = isBusiness
    ? settings?.business_summary || "Liderança técnica alinhada a objetivos estratégicos de produto e escala sustentável."
    : settings?.technical_summary || "Design de microsserviços orientados a eventos, observabilidade profunda e padrões de resiliência.";

  const ownerName = settings?.owner_name || "Portfólio de Engenharia";
  const ownerTitle = settings?.owner_title || "Autonomous Software Engineer";

  // Filter projects by selected technology from Obsidian Graph
  const filteredProjects = selectedTech
    ? projects.filter((p) =>
        p.detected_stack.some(
          (t) => t.toLowerCase() === selectedTech.toLowerCase()
        )
      )
    : projects;

  const handleReferenceCreated = (newRef: ReferencePublic) => {
    // Add to local state if approved or notify user
    setReferences((prev) => [newRef, ...prev]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090d16] text-[#f3f4f6]">
      {/* Top Navbar */}
      <Navbar
        ownerName={ownerName}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-20">
        {/* ========================================================= */}
        {/* HERO SECTION (Dual-Persona Reactive)                     */}
        {/* ========================================================= */}
        <section className="relative rounded-2xl bg-gradient-to-b from-[#0f172a]/90 via-[#0a0f1d]/80 to-[#090d16] border border-[#1f293d] p-6 sm:p-10 md:p-12 overflow-hidden shadow-2xl">
          {/* Subtle background glow */}
          <div
            className={`absolute -top-24 -right-24 w-96 h-96 rounded-full blur-3xl opacity-20 pointer-events-none transition-colors duration-500 ${
              isBusiness ? "bg-amber-500" : "bg-sky-500"
            }`}
          />

          <div className="relative z-10 space-y-6 max-w-4xl">
            {/* System Status Pill */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono bg-sky-950/60 text-sky-400 border border-sky-800/50">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                SISTEMA AUTÔNOMO ATIVO &bull; FASTAPI + NEXT.JS 15
              </div>

              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold transition-all ${
                  isBusiness
                    ? "bg-amber-500/10 text-amber-300 border border-amber-500/30"
                    : "bg-sky-500/10 text-sky-300 border border-sky-500/30"
                }`}
              >
                {isBusiness ? <Briefcase className="w-3.5 h-3.5" /> : <Cpu className="w-3.5 h-3.5" />}
                {isBusiness ? "MODO ATIVO: VISÃO DE NEGÓCIO" : "MODO ATIVO: VISÃO TÉCNICA"}
              </div>
            </div>

            {/* Profile Intro */}
            <div className="space-y-2">
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
                {ownerName}
              </h1>
              <p className="text-lg sm:text-xl font-medium text-sky-400">
                {ownerTitle}
              </p>
            </div>

            {/* Persona Reactive Headline & Bio */}
            <div className="space-y-4 pt-2">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-100 leading-snug">
                {headline}
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-3xl">
                {bio}
              </p>
              <div className="p-4 rounded-xl bg-[#090d16]/80 border border-[#1f293d] text-xs sm:text-sm text-slate-400 font-mono leading-relaxed">
                <span className="text-slate-200 font-bold">Sumário Executivo: </span>
                {summary}
              </div>
            </div>

            {/* Social & Action Links */}
            <div className="flex flex-wrap items-center gap-3 pt-4">
              {settings?.github_url && (
                <a
                  href={settings.github_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0f172a] hover:bg-[#1e293b] border border-[#1f293d] text-xs font-semibold text-slate-200 hover:text-white transition-all shadow-sm"
                >
                  <Github className="w-4 h-4 text-slate-400" />
                  GitHub
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              )}

              {settings?.linkedin_url && (
                <a
                  href={settings.linkedin_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0f172a] hover:bg-[#1e293b] border border-[#1f293d] text-xs font-semibold text-slate-200 hover:text-white transition-all shadow-sm"
                >
                  <Linkedin className="w-4 h-4 text-sky-400" />
                  LinkedIn
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              )}

              {settings?.email && (
                <a
                  href={`mailto:${settings.email}`}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0f172a] hover:bg-[#1e293b] border border-[#1f293d] text-xs font-semibold text-slate-200 hover:text-white transition-all shadow-sm"
                >
                  <Mail className="w-4 h-4 text-emerald-400" />
                  Contato Direto
                </a>
              )}

              <button
                type="button"
                onClick={togglePersona}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition-colors ml-auto"
              >
                Alternar Visão ({isBusiness ? "Ver Técnico" : "Ver Negócio"})
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* INTERACTIVE OBSIDIAN GRAPH SECTION                       */}
        {/* ========================================================= */}
        <section id="graph" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-2xl font-bold text-white tracking-tight">
                Grafo de Conhecimento & Tecnologias
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Explore a malha de projetos e tecnologias em física 2D. Clique em uma tecnologia para filtrar os projetos conectados.
              </p>
            </div>
          </div>

          <InteractiveGraph
            graphData={graphData}
            selectedTech={selectedTech}
            onSelectTech={(tech) => setSelectedTech(tech)}
          />
        </section>

        {/* ========================================================= */}
        {/* FEATURED & APPROVED PROJECTS GRID                         */}
        {/* ========================================================= */}
        <section id="projects" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1f293d] pb-4">
            <div>
              <div className="flex items-center gap-2">
                <FolderGit2 className="w-5 h-5 text-sky-400" />
                <h2 className="text-2xl font-bold text-white tracking-tight">
                  Projetos Aprovados em Destaque
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Avaliados rigorosamente pelo Juiz de Arquitetura por complexidade, resiliência e valor.
              </p>
            </div>

            <div className="flex items-center gap-3">
              {selectedTech && (
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-950/60 border border-sky-800 text-sky-300 text-xs font-mono">
                  <Filter className="w-3 h-3 text-sky-400" />
                  <span>Filtrado por: <strong>{selectedTech}</strong></span>
                  <button
                    type="button"
                    onClick={() => setSelectedTech(null)}
                    className="ml-1 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <Link
                href="/cemetery"
                className="flex items-center gap-1.5 text-xs font-mono text-rose-400 hover:text-rose-300 px-3 py-1.5 rounded-lg bg-rose-950/20 border border-rose-900/40 hover:bg-rose-950/40 transition-colors"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                Cemitério de CRUD &rarr;
              </Link>
            </div>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="p-12 text-center rounded-xl bg-[#0f172a] border border-[#1f293d] space-y-3">
              <FolderGit2 className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-sm text-slate-300">
                Nenhum projeto encontrado para o filtro atual.
              </p>
              {selectedTech && (
                <button
                  type="button"
                  onClick={() => setSelectedTech(null)}
                  className="text-xs font-mono text-sky-400 hover:underline"
                >
                  Limpar filtro de tecnologia
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredProjects.map((project) => {
                const pitch =
                  project.business_copy?.pitch ||
                  project.business_copy?.problem_solved;
                const techSummary =
                  project.technical_copy?.architecture_summary ||
                  project.technical_copy?.trade_offs;

                const displayCopy = isBusiness
                  ? pitch || techSummary || "Solução de engenharia de alta performance."
                  : techSummary || pitch || "Arquitetura resiliente e concorrente.";

                return (
                  <article
                    key={project.id}
                    className="group rounded-xl bg-[#0f172a] border border-[#1f293d] hover:border-sky-500/50 p-6 flex flex-col justify-between transition-all duration-200 hover:shadow-xl hover:shadow-sky-500/5"
                  >
                    <div className="space-y-4">
                      {/* Top Badges */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[11px] font-mono px-2 py-0.5 rounded font-semibold ${
                              project.source === "MANUAL"
                                ? "bg-amber-950/70 text-amber-300 border border-amber-800/50"
                                : "bg-sky-950/70 text-sky-300 border border-sky-800/50"
                            }`}
                          >
                            {project.source === "MANUAL"
                              ? "CASE ENTERPRISE"
                              : "OPEN SOURCE"}
                          </span>

                          {project.primary_language && (
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                              {project.primary_language}
                            </span>
                          )}
                        </div>

                        {project.ai_score !== null && project.ai_score !== undefined && (
                          <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/70 border border-emerald-800/50 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                            <Sparkles className="w-3 h-3" />
                            Score {project.ai_score.toFixed(1)}/10
                          </span>
                        )}
                      </div>

                      {/* Project Title */}
                      <h3 className="text-xl font-bold text-white group-hover:text-sky-300 transition-colors">
                        <Link href={`/projects/${project.slug}`}>
                          {project.title}
                        </Link>
                      </h3>

                      {/* Dual-Persona Dynamic Pitch / Architecture */}
                      <p className="text-sm text-slate-300 leading-relaxed line-clamp-3">
                        {displayCopy}
                      </p>
                    </div>

                    <div className="pt-5 mt-5 border-t border-[#1f293d] space-y-4">
                      {/* Stack Tags */}
                      <div className="flex flex-wrap gap-1.5">
                        {project.detected_stack.slice(0, 6).map((tech) => (
                          <button
                            key={tech}
                            type="button"
                            onClick={() => setSelectedTech(tech)}
                            className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#090d16] hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-sky-500/50 transition-colors"
                          >
                            {tech}
                          </button>
                        ))}
                      </div>

                      {/* Footer Actions & Telemetry */}
                      <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                        <div className="flex items-center gap-3 font-mono">
                          {project.stars > 0 && (
                            <span className="flex items-center gap-1">
                              <Star className="w-3.5 h-3.5 text-amber-400" />
                              {project.stars}
                            </span>
                          )}
                          {project.forks > 0 && (
                            <span className="flex items-center gap-1">
                              <GitFork className="w-3.5 h-3.5 text-slate-400" />
                              {project.forks}
                            </span>
                          )}
                        </div>

                        <Link
                          href={`/projects/${project.slug}`}
                          className="flex items-center gap-1 font-semibold text-sky-400 group-hover:translate-x-1 transition-transform"
                        >
                          Ver Detalhes da Arquitetura
                          <ChevronRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* ========================================================= */}
        {/* REFERENCES & TESTIMONIALS SECTION                        */}
        {/* ========================================================= */}
        <section id="references" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1f293d] pb-4">
            <div>
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-sky-400" />
                <h2 className="text-2xl font-bold text-white tracking-tight">
                  Recomendações & Depoimentos Técnicos
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Avaliações auditadas de pares, líderes técnicos e recrutadores via OAuth.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setReferenceModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-md transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Deixar Recomendação
            </button>
          </div>

          {references.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-[#0f172a] border border-[#1f293d] space-y-3">
              <MessageSquare className="w-6 h-6 text-slate-500 mx-auto" />
              <p className="text-xs text-slate-400">
                Nenhuma recomendação publicada ainda. Seja o primeiro a recomendar!
              </p>
              <button
                type="button"
                onClick={() => setReferenceModalOpen(true)}
                className="text-xs font-mono text-sky-400 hover:underline"
              >
                Deixar Recomendação agora &rarr;
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {references.map((ref) => (
                <div
                  key={ref.id}
                  className="rounded-xl bg-[#0f172a] border border-[#1f293d] p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-white overflow-hidden shrink-0">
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
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-white truncate">
                          {ref.author_name}
                        </h4>
                        <p className="text-[11px] text-sky-400 font-mono truncate">
                          {ref.relationship_type}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed italic">
                      &ldquo;{ref.content}&rdquo;
                    </p>
                  </div>

                  <div className="text-[10px] text-slate-500 font-mono pt-2 border-t border-[#1f293d]">
                    {new Date(ref.created_at).toLocaleDateString("pt-BR")}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ========================================================= */}
        {/* CRUD CEMETERY TEASER BANNER                               */}
        {/* ========================================================= */}
        <section className="rounded-xl bg-gradient-to-r from-rose-950/40 via-[#0f172a] to-rose-950/20 border border-rose-900/40 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-800/50 text-rose-400 shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">
                O Cemitério de CRUD (Repositórios Rejeitados pela IA)
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                Repositórios comuns sem complexidade arquitetural foram sumariamente rejeitados pelo Juiz com roasts bem-humorados e justificativas técnicas objetivas.
              </p>
            </div>
          </div>

          <Link
            href="/cemetery"
            className="shrink-0 flex items-center gap-2 px-5 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition-colors shadow-lg shadow-rose-950/50 font-mono"
          >
            Visitar Cemitério
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#1f293d] bg-[#090d16] py-8 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-slate-500">
          <div>
            &copy; {new Date().getFullYear()} {ownerName} &bull; Autonomous Portfolio Architecture
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="hover:text-sky-400 transition-colors"
            >
              Terminal (Ctrl+K)
            </button>
            <Link href="/admin" className="hover:text-sky-400 transition-colors">
              Painel Admin
            </Link>
          </div>
        </div>
      </footer>

      {/* Command Palette Modal */}
      <CommandPalette
        projects={projects}
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
      />

      {/* Reference Submission Modal */}
      <ReferenceModal
        isOpen={referenceModalOpen}
        onClose={() => setReferenceModalOpen(false)}
        onSuccess={handleReferenceCreated}
      />
    </div>
  );
}
