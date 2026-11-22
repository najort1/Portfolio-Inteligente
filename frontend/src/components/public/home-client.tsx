"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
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
import { ProjectCover } from "@/components/public/project-cover";
import { Reveal } from "@/components/ui/reveal";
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
  CheckCircle2,
  Terminal,
  ShieldCheck,
  Flame,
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
        setReferenceModalOpen(true);
      }
    }
  }, []);

  // Dynamic Headline, Bio, and Summary based on active Persona
  const headline = isBusiness
    ? settings?.business_headline || "Engenharia de Software Estratégica voltada a Impacto de Negócio e Escala"
    : settings?.technical_headline || "Arquitetura Distribuída, Sistemas Event-Driven e Engenharia Concorrente";

  const bio = isBusiness
    ? settings?.business_bio || "Liderança técnica focada em redução drástica de time-to-market, eficiência de custos em nuvem e governança de dados segura com garantia de ROI."
    : settings?.technical_bio || "Especialista em concorrência assíncrona de alto throughput, resiliência tolerante a falhas, particionamento distribuído e contratos estritos de APIs.";

  const summary = isBusiness
    ? settings?.business_summary || "Foco em ROI mensurável, arquitetura alinhada ao domínio (DDD) e mitigação de risco regulatório."
    : settings?.technical_summary || "Foco em concorrência assíncrona, tolerância a falhas com Circuit Breakers e particionamento de dados com latência p99 < 15ms.";

  const ownerName = settings?.owner_name || "Lucas Vasconcelos";
  const ownerTitle = settings?.owner_title || "Principal Software Engineer & Cloud Architect";
  
  // Professional fallback portrait when settings.avatar_url is empty
  const avatarUrl =
    settings?.avatar_url && settings.avatar_url.trim() !== ""
      ? settings.avatar_url
      : "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80";

  // Filter projects by selected technology from Obsidian Graph
  const filteredProjects = selectedTech
    ? projects.filter((p) =>
        p.detected_stack.some(
          (t) => t.toLowerCase() === selectedTech.toLowerCase()
        )
      )
    : projects;

  const handleReferenceCreated = (newRef: ReferencePublic) => {
    setReferences((prev) => [newRef, ...prev]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#07090e] text-[#f3f4f6] tech-grid-pattern selection:bg-sky-500/30 selection:text-white">
      {/* Top Navbar */}
      <Navbar
        ownerName={ownerName}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-24">
        {/* ========================================================= */}
        {/* HERO SECTION (Dual-Persona Reactive with Avatar & Glow)  */}
        {/* ========================================================= */}
        <Reveal direction="down" delay={50}>
          <section className="relative rounded-3xl bg-gradient-to-b from-[#0d121f]/95 via-[#090d16]/90 to-[#07090e] border border-[#1f293d]/90 p-6 sm:p-10 md:p-14 overflow-hidden shadow-2xl backdrop-blur-xl">
            {/* Animated Ambient Glowing Orbs */}
            <div
              className={`absolute -top-32 -right-32 w-[420px] h-[420px] rounded-full blur-[110px] pointer-events-none transition-all duration-700 ${
                isBusiness
                  ? "bg-amber-500/20 opacity-80"
                  : "bg-sky-500/20 opacity-80"
              }`}
            />
            <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-indigo-600/15 blur-[100px] pointer-events-none" />

            {/* Subtle grid lines background overlay */}
            <div className="absolute inset-0 tech-dot-pattern opacity-30 pointer-events-none" />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              {/* Left Column: Headlines & Dual-Persona Pitch */}
              <div className="lg:col-span-8 space-y-6">
                {/* System Status Pill */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-mono bg-sky-950/70 text-sky-400 border border-sky-800/60 shadow-inner">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>AUTONOMOUS ENGINE v2.0 &bull; FASTAPI + NEXT.JS 15</span>
                  </div>

                  <div
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold transition-all duration-300 shadow-sm ${
                      isBusiness
                        ? "bg-amber-500/15 text-amber-300 border border-amber-500/40"
                        : "bg-sky-500/15 text-sky-300 border border-sky-500/40"
                    }`}
                  >
                    {isBusiness ? <Briefcase className="w-3.5 h-3.5" /> : <Cpu className="w-3.5 h-3.5" />}
                    <span>{isBusiness ? "VISÃO DE NEGÓCIO ATIVA" : "VISÃO TÉCNICA ATIVA"}</span>
                  </div>
                </div>

                {/* Profile Title with Radiant Gradient */}
                <div className="space-y-2">
                  <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight">
                    {ownerName}
                  </h1>
                  <p className="text-xl sm:text-2xl font-semibold bg-gradient-to-r from-sky-400 via-indigo-300 to-sky-200 bg-clip-text text-transparent">
                    {ownerTitle}
                  </p>
                </div>

                {/* Persona-Reactive Headline & Bio */}
                <div className="space-y-4 pt-1">
                  <h2
                    key={persona + "-head"}
                    className="text-xl sm:text-2xl font-bold text-slate-100 leading-snug animate-in fade-in duration-300"
                  >
                    {headline}
                  </h2>
                  <p
                    key={persona + "-bio"}
                    className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl animate-in fade-in duration-300"
                  >
                    {bio}
                  </p>

                  {/* Terminal-style Executive Summary */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#070a12]/90 border border-[#1f293d] text-xs sm:text-sm text-slate-300 font-mono leading-relaxed shadow-inner">
                    <div className="flex items-center gap-2 text-slate-400 mb-2 pb-2 border-b border-slate-800/80 text-[11px]">
                      <Terminal className="w-3.5 h-3.5 text-sky-400" />
                      <span className="font-bold text-white uppercase tracking-wider">
                        {isBusiness ? "Sumário Estratégico de Valor" : "Sumário de Arquitetura & SLA"}
                      </span>
                    </div>
                    <p className="text-slate-300">{summary}</p>
                  </div>
                </div>

                {/* Actions & Social Links */}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {settings?.github_url && (
                    <a
                      href={settings.github_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0d121f] hover:bg-[#1a2236] border border-[#1f293d] hover:border-sky-500/40 text-xs font-semibold text-slate-200 hover:text-white transition-all shadow-md group"
                    >
                      <Github className="w-4 h-4 text-slate-400 group-hover:text-white transition-colors" />
                      <span>GitHub</span>
                      <ExternalLink className="w-3 h-3 text-slate-500 group-hover:text-sky-400 transition-colors" />
                    </a>
                  )}

                  {settings?.linkedin_url && (
                    <a
                      href={settings.linkedin_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0d121f] hover:bg-[#1a2236] border border-[#1f293d] hover:border-sky-500/40 text-xs font-semibold text-slate-200 hover:text-white transition-all shadow-md group"
                    >
                      <Linkedin className="w-4 h-4 text-sky-400" />
                      <span>LinkedIn</span>
                      <ExternalLink className="w-3 h-3 text-slate-500 group-hover:text-sky-400 transition-colors" />
                    </a>
                  )}

                  {settings?.email && (
                    <a
                      href={`mailto:${settings.email}`}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0d121f] hover:bg-[#1a2236] border border-[#1f293d] hover:border-emerald-500/40 text-xs font-semibold text-slate-200 hover:text-white transition-all shadow-md group"
                    >
                      <Mail className="w-4 h-4 text-emerald-400" />
                      <span>Contato</span>
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={togglePersona}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 hover:border-slate-500 transition-all shadow-md ml-auto"
                  >
                    <span>Alternar para {isBusiness ? "Visão Técnica ⚡" : "Visão de Negócio 💼"}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-sky-400" />
                  </button>
                </div>
              </div>

              {/* Right Column: Visual Portrait Badge & Architecture Telemetry */}
              <div className="lg:col-span-4 flex flex-col items-center justify-center">
                <div className="relative group">
                  {/* Outer Glowing Halo */}
                  <div
                    className={`absolute -inset-1 rounded-3xl blur-xl opacity-60 group-hover:opacity-100 transition-all duration-700 ${
                      isBusiness
                        ? "bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600"
                        : "bg-gradient-to-r from-sky-500 via-indigo-500 to-cyan-400"
                    }`}
                  />

                  {/* Card Container */}
                  <div className="relative w-64 sm:w-72 rounded-3xl bg-[#090d16] border border-[#1f293d] p-4 shadow-2xl flex flex-col items-center space-y-4">
                    {/* Avatar Image with Overlay Badge */}
                    <div className="relative w-48 h-48 sm:w-56 sm:h-56 rounded-2xl overflow-hidden bg-slate-800 shadow-inner">
                      <Image
                        src={avatarUrl}
                        alt={ownerName}
                        fill
                        sizes="(max-width: 768px) 250px, 280px"
                        priority
                        className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#090d16] via-transparent to-transparent opacity-80" />

                      {/* Online Status Pill */}
                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-center gap-2 px-2.5 py-1 rounded-full bg-[#07090e]/85 backdrop-blur-md border border-emerald-500/40 text-[10px] font-mono text-emerald-300 shadow-lg">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                        <span className="font-semibold tracking-wide">ENGENHARIA DISPONÍVEL</span>
                      </div>
                    </div>

                    {/* Quick Specs telemetry */}
                    <div className="w-full space-y-2 pt-1 font-mono text-[11px] text-slate-400">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                        <span className="text-slate-500">Localização:</span>
                        <span className="text-slate-200">São Paulo, BR (UTC-3)</span>
                      </div>
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                        <span className="text-slate-500">Core Stack:</span>
                        <span className="text-sky-300">Go &bull; Python &bull; TS</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Arquitetura:</span>
                        <span className="text-emerald-400">Distribuída &bull; Resiliente</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </Reveal>

        {/* ========================================================= */}
        {/* INTERACTIVE OBSIDIAN GRAPH SECTION                       */}
        {/* ========================================================= */}
        <Reveal direction="up" delay={100}>
          <section id="graph" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1f293d] pb-4">
              <div>
                <div className="text-[11px] font-mono text-sky-400 tracking-wider uppercase font-semibold mb-1">
                  // 01. ECOSSISTEMA_TECNOLOGICO_E_GRAFO
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  Grafo de Conhecimento & Tecnologias
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Topologia de forças em Canvas 2D interativo conectando projetos e tecnologias. Clique em nós de tecnologia para filtrar os projetos relacionados.
                </p>
              </div>
            </div>

            <InteractiveGraph
              graphData={graphData}
              selectedTech={selectedTech}
              onSelectTech={(tech) => setSelectedTech(tech)}
            />
          </section>
        </Reveal>

        {/* ========================================================= */}
        {/* FEATURED & APPROVED PROJECTS GRID (With Covers & Badges)  */}
        {/* ========================================================= */}
        <Reveal direction="up" delay={150}>
          <section id="projects" className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1f293d] pb-4">
              <div>
                <div className="text-[11px] font-mono text-sky-400 tracking-wider uppercase font-semibold mb-1">
                  // 02. PROJETOS_DE_ENGENHARIA_E_CASES
                </div>
                <div className="flex items-center gap-2.5">
                  <FolderGit2 className="w-6 h-6 text-sky-400" />
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    Projetos Aprovados em Destaque
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Avaliados rigorosamente pelo Juiz de Arquitetura Autônomo com nota de aprovação &ge; 7.0/10.
                </p>
              </div>

              <div className="flex items-center gap-3">
                {selectedTech && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-950/70 border border-sky-800 text-sky-300 text-xs font-mono shadow-sm">
                    <Filter className="w-3 h-3 text-sky-400" />
                    <span>Filtro: <strong>{selectedTech}</strong></span>
                    <button
                      type="button"
                      onClick={() => setSelectedTech(null)}
                      className="ml-1 text-slate-400 hover:text-white"
                      title="Remover filtro"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <Link
                  href="/cemetery"
                  className="flex items-center gap-1.5 text-xs font-mono text-rose-400 hover:text-rose-300 px-3.5 py-2 rounded-xl bg-rose-950/20 border border-rose-900/50 hover:bg-rose-950/40 transition-colors shadow-sm"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Cemitério de CRUD &rarr;</span>
                </Link>
              </div>
            </div>

            {filteredProjects.length === 0 ? (
              <div className="p-16 text-center rounded-2xl bg-[#0d121f] border border-[#1f293d] space-y-3">
                <FolderGit2 className="w-10 h-10 text-slate-500 mx-auto" />
                <h3 className="text-base font-bold text-white">Nenhum projeto encontrado</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Nenhum projeto no catálogo corresponde ao filtro de tecnologia &quot;{selectedTech}&quot;.
                </p>
                {selectedTech && (
                  <button
                    type="button"
                    onClick={() => setSelectedTech(null)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors mt-2"
                  >
                    Limpar Filtro de Tecnologia
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {filteredProjects.map((project, idx) => {
                  const pitch =
                    project.business_copy?.pitch ||
                    project.business_copy?.problem_solved;
                  const techSummary =
                    project.technical_copy?.architecture_summary ||
                    project.technical_copy?.trade_offs;

                  const displayCopy = isBusiness
                    ? pitch || techSummary || "Solução de engenharia de alta performance e disponibilidade."
                    : techSummary || pitch || "Arquitetura concorrente, desacoplada e resiliente.";

                  return (
                    <article
                      key={project.id}
                      className="group rounded-2xl bg-[#0d121f] border border-[#1f293d] hover:border-sky-500/50 flex flex-col justify-between overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-sky-500/10"
                    >
                      {/* Project Cover Image */}
                      <Link href={`/projects/${project.slug}`} className="block relative">
                        <ProjectCover
                          slug={project.slug}
                          primaryLanguage={project.primary_language}
                          stack={project.detected_stack}
                          title={project.title}
                          aspectRatio="video"
                          priority={idx < 2}
                        />

                        {/* Badges Overlaid on Image */}
                        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 z-10 pointer-events-none">
                          <span
                            className={`text-[10px] font-mono px-2.5 py-0.5 rounded-md font-bold uppercase tracking-wider backdrop-blur-md shadow-md ${
                              project.source === "MANUAL"
                                ? "bg-amber-950/80 text-amber-300 border border-amber-700/60"
                                : "bg-sky-950/80 text-sky-300 border border-sky-700/60"
                            }`}
                          >
                            {project.source === "MANUAL"
                              ? "CASE ENTERPRISE"
                              : "OPEN SOURCE"}
                          </span>

                          {project.ai_score !== null && project.ai_score !== undefined && (
                            <span className="text-[11px] font-mono font-bold text-emerald-300 bg-emerald-950/85 backdrop-blur-md border border-emerald-700/60 px-2.5 py-0.5 rounded-md flex items-center gap-1 shadow-md">
                              <Sparkles className="w-3 h-3 text-emerald-400" />
                              Score {project.ai_score.toFixed(1)}/10
                            </span>
                          )}
                        </div>
                      </Link>

                      {/* Card Body */}
                      <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between space-y-5">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            {project.primary_language && (
                              <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-sky-400" />
                                {project.primary_language}
                              </span>
                            )}
                            <span className="text-[10px] font-mono text-slate-500">
                              slug: {project.slug}
                            </span>
                          </div>

                          <h3 className="text-xl sm:text-2xl font-bold text-white group-hover:text-sky-300 transition-colors leading-snug">
                            <Link href={`/projects/${project.slug}`}>
                              {project.title}
                            </Link>
                          </h3>

                          {/* Dynamic Dual-Persona Copy */}
                          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-3">
                            {displayCopy}
                          </p>
                        </div>

                        {/* Tech Stack & Telemetry Footer */}
                        <div className="pt-4 border-t border-[#1f293d] space-y-4">
                          {/* Stack Tags */}
                          <div className="flex flex-wrap gap-1.5">
                            {project.detected_stack.slice(0, 6).map((tech) => (
                              <button
                                key={tech}
                                type="button"
                                onClick={() => setSelectedTech(tech)}
                                className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-[#07090e] hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-sky-500/50 hover:text-sky-300 transition-all"
                              >
                                {tech}
                              </button>
                            ))}
                          </div>

                          {/* Action & Stats */}
                          <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                            <div className="flex items-center gap-3 font-mono">
                              {project.stars > 0 && (
                                <span className="flex items-center gap-1 text-slate-300">
                                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400/40" />
                                  {project.stars}
                                </span>
                              )}
                              {project.forks > 0 && (
                                <span className="flex items-center gap-1 text-slate-300">
                                  <GitFork className="w-3.5 h-3.5 text-slate-400" />
                                  {project.forks}
                                </span>
                              )}
                            </div>

                            <Link
                              href={`/projects/${project.slug}`}
                              className="inline-flex items-center gap-1.5 font-semibold text-sky-400 hover:text-sky-300 group-hover:translate-x-1 transition-all"
                            >
                              <span>Ver Arquitetura</span>
                              <ChevronRight className="w-4 h-4" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </Reveal>

        {/* ========================================================= */}
        {/* REFERENCES & TESTIMONIALS SECTION                        */}
        {/* ========================================================= */}
        <Reveal direction="up" delay={200}>
          <section id="references" className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1f293d] pb-4">
              <div>
                <div className="text-[11px] font-mono text-sky-400 tracking-wider uppercase font-semibold mb-1">
                  // 03. RECOMENDACOES_AUDITADAS
                </div>
                <div className="flex items-center gap-2.5">
                  <MessageSquare className="w-6 h-6 text-sky-400" />
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    Recomendações & Depoimentos Técnicos
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Depoimentos auditados de engenheiros, tech leads e gestores autenticados via OAuth.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setReferenceModalOpen(true)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-lg shadow-sky-600/20 transition-all hover:scale-[1.02]"
              >
                <Sparkles className="w-3.5 h-3.5 text-sky-200" />
                <span>Deixar Recomendação</span>
              </button>
            </div>

            {references.length === 0 ? (
              <div className="p-12 text-center rounded-2xl bg-[#0d121f] border border-[#1f293d] space-y-3">
                <MessageSquare className="w-8 h-8 text-slate-500 mx-auto" />
                <h3 className="text-sm font-bold text-white">Nenhum depoimento publicado ainda</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Autentique-se com sua conta GitHub ou LinkedIn para registrar a primeira recomendação técnica.
                </p>
                <button
                  type="button"
                  onClick={() => setReferenceModalOpen(true)}
                  className="text-xs font-mono text-sky-400 hover:underline inline-block pt-1"
                >
                  Deixar recomendação agora &rarr;
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {references.map((ref) => (
                  <div
                    key={ref.id}
                    className="rounded-2xl bg-[#0d121f] border border-[#1f293d] hover:border-slate-700 p-6 flex flex-col justify-between space-y-4 shadow-lg transition-all hover:-translate-y-1"
                  >
                    <div className="space-y-4">
                      {/* Author Header */}
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-white overflow-hidden shrink-0 shadow-inner">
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

                      {/* Content */}
                      <p className="text-xs text-slate-300 leading-relaxed italic border-l-2 border-sky-500/40 pl-3">
                        &ldquo;{ref.content}&rdquo;
                      </p>
                    </div>

                    <div className="text-[10px] text-slate-500 font-mono pt-3 border-t border-[#1f293d] flex items-center justify-between">
                      <span>{new Date(ref.created_at).toLocaleDateString("pt-BR")}</span>
                      <span className="text-emerald-400/80 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Verificado
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </Reveal>

        {/* ========================================================= */}
        {/* CRUD CEMETERY TEASER BANNER (Gothic Cyberpunk Polish)     */}
        {/* ========================================================= */}
        <Reveal direction="up" delay={250}>
          <section className="relative rounded-3xl bg-gradient-to-r from-rose-950/40 via-[#0d121f] to-rose-950/30 border border-rose-900/50 p-6 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6 overflow-hidden shadow-2xl">
            <div className="absolute top-0 right-0 w-80 h-80 bg-rose-600/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 flex items-start gap-4">
              <div className="p-3.5 rounded-2xl bg-rose-950/80 border border-rose-800 text-rose-400 shrink-0 shadow-lg">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono text-rose-400 font-semibold uppercase tracking-wider">
                  // 04. CEMITERIO_DE_CRUD &bull; IA REJEITADOS
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  O Cemitério de CRUD
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                  Repositórios comuns, clones genéricos e código sem complexidade arquitetural foram sumariamente rejeitados pelo Juiz de IA com roasts bem-humorados e justificativas técnicas objetivas.
                </p>
              </div>
            </div>

            <Link
              href="/cemetery"
              className="relative z-10 shrink-0 flex items-center gap-2 px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition-all shadow-lg shadow-rose-950/60 font-mono hover:scale-105"
            >
              <span>Visitar Cemitério</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </section>
        </Reveal>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#1f293d] bg-[#07090e] py-10 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-slate-500">
          <div>
            &copy; {new Date().getFullYear()} {ownerName} &bull; Autonomous Portfolio Architecture
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="hover:text-sky-400 transition-colors flex items-center gap-1.5"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Terminal (Ctrl+K)</span>
            </button>
            <Link href="/admin" className="hover:text-sky-400 transition-colors">
              Painel Admin (/admin)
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
