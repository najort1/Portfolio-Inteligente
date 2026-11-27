"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePersona } from "@/context/persona-context";
import { useLocale } from "@/context/locale-context";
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
import { AboutSection } from "@/components/public/about-section";
import { StackSection } from "@/components/public/stack-section";
import { ContactSection } from "@/components/public/contact-section";
import { Footer } from "@/components/public/footer";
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
  Download,
  Play,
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
  const { t, localized, isEn } = useLocale();

  const [selectedTech, setSelectedTech] = useState<string | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [referenceModalOpen, setReferenceModalOpen] = useState(false);
  const [references, setReferences] = useState<ReferencePublic[]>(initialReferences);

  // Handle OAuth callback token handoff on mount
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

  // Localized owner title
  const ownerTitle =
    localized(settings?.owner_title, settings?.translations, "owner_title") ||
    "Principal Software Engineer & Cloud Architect";

  // Dynamic Headline, Bio, and Summary based on active Persona and Locale
  const headlineKey = isBusiness ? "business_headline" : "technical_headline";
  const headlineDefault = isBusiness
    ? "Engenharia de Software Estratégica voltada a Impacto de Negócio e Escala"
    : "Arquitetura Distribuída, Sistemas Event-Driven e Engenharia Concorrente";
  const headline =
    localized(
      isBusiness ? settings?.business_headline : settings?.technical_headline,
      settings?.translations,
      headlineKey
    ) || headlineDefault;

  const bioKey = isBusiness ? "business_bio" : "technical_bio";
  const bioDefault = isBusiness
    ? "Liderança técnica focada em redução drástica de time-to-market, eficiência de custos em nuvem e governança de dados segura com garantia de ROI."
    : "Especialista em concorrência assíncrona de alto throughput, resiliência tolerante a falhas, particionamento distribuído e contratos estritos de APIs.";
  const bio =
    localized(
      isBusiness ? settings?.business_bio : settings?.technical_bio,
      settings?.translations,
      bioKey
    ) || bioDefault;

  const summaryKey = isBusiness ? "business_summary" : "technical_summary";
  const summaryDefault = isBusiness
    ? "Foco em ROI mensurável, arquitetura alinhada ao domínio (DDD) e mitigação de risco regulatório."
    : "Foco em concorrência assíncrona, tolerância a falhas com Circuit Breakers e particionamento de dados com latência p99 < 15ms.";
  const summary =
    localized(
      isBusiness ? settings?.business_summary : settings?.technical_summary,
      settings?.translations,
      summaryKey
    ) || summaryDefault;

  const ownerName = settings?.owner_name || "Lucas Vasconcelos";

  // Location string
  const locationString =
    localized(settings?.location, settings?.translations, "location") ||
    t("hero.specs_location_value");

  // Fallback portrait
  const avatarUrl =
    settings?.avatar_url && settings.avatar_url.trim() !== ""
      ? settings.avatar_url
      : "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80";

  // Filter projects by selected technology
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
              {/* Left Column: Headlines, Value Proposition & Dual CTAs */}
              <div className="lg:col-span-8 space-y-6">
                {/* System Status Pill */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-mono bg-sky-950/70 text-sky-400 border border-sky-800/60 shadow-inner">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>{t("hero.status")}</span>
                  </div>

                  <div
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold transition-all duration-300 shadow-sm ${
                      isBusiness
                        ? "bg-amber-500/15 text-amber-300 border border-amber-500/40"
                        : "bg-sky-500/15 text-sky-300 border border-sky-500/40"
                    }`}
                  >
                    {isBusiness ? <Briefcase className="w-3.5 h-3.5" /> : <Cpu className="w-3.5 h-3.5" />}
                    <span>{isBusiness ? t("persona.business_active") : t("persona.technical_active")}</span>
                  </div>
                </div>

                {/* Profile Title with 5-Second Value Proposition */}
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
                        {isBusiness ? t("hero.summary_business") : t("hero.summary_technical")}
                      </span>
                    </div>
                    <p className="text-slate-300">{summary}</p>
                  </div>
                </div>

                {/* HERO CTAs (Clear Primary, Secondary, Tertiary Buttons) */}
                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  {/* Primary CTA: Ver Projetos */}
                  <a
                    href="#projects"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-[#07090e] font-bold text-xs shadow-lg shadow-sky-500/25 transition-all hover:scale-105"
                  >
                    <FolderGit2 className="w-4 h-4" />
                    <span>{t("hero.cta_projects")}</span>
                  </a>

                  {/* Secondary CTA: Baixar CV */}
                  <a
                    href={settings?.cv_url || "/cv/lucas_vasconcelos_cv.pdf"}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0d121f] hover:bg-slate-800 border border-slate-700 hover:border-sky-500/50 text-white font-semibold text-xs shadow-md transition-all hover:scale-105"
                  >
                    <Download className="w-4 h-4 text-sky-400" />
                    <span>{t("hero.cta_cv")}</span>
                  </a>

                  {/* Tertiary CTA: Contato */}
                  <a
                    href="#contact"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-transparent hover:bg-slate-800/60 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white font-medium text-xs transition-colors"
                  >
                    <Mail className="w-4 h-4 text-emerald-400" />
                    <span>{t("hero.cta_contact")}</span>
                  </a>
                </div>

                {/* Social Links & Dual-Persona Switch */}
                <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#1f293d]/80">
                  {settings?.github_url && (
                    <a
                      href={settings.github_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0d121f] hover:bg-[#1a2236] border border-[#1f293d] hover:border-sky-500/40 text-xs font-semibold text-slate-200 hover:text-white transition-all shadow-md group"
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
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0d121f] hover:bg-[#1a2236] border border-[#1f293d] hover:border-sky-500/40 text-xs font-semibold text-slate-200 hover:text-white transition-all shadow-md group"
                    >
                      <Linkedin className="w-4 h-4 text-sky-400" />
                      <span>LinkedIn</span>
                      <ExternalLink className="w-3 h-3 text-slate-500 group-hover:text-sky-400 transition-colors" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={togglePersona}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 hover:border-slate-500 transition-all shadow-md ml-auto"
                  >
                    <span>
                      {t("persona.toggle_prefix")} {isBusiness ? t("persona.technical_full") : t("persona.business_full")}
                    </span>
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
                        <span className="font-semibold tracking-wide">{t("hero.online_status")}</span>
                      </div>
                    </div>

                    {/* Quick Specs telemetry */}
                    <div className="w-full space-y-2 pt-1 font-mono text-[11px] text-slate-400">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                        <span className="text-slate-500">{t("hero.specs_location_label")}</span>
                        <span className="text-slate-200">{locationString}</span>
                      </div>
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                        <span className="text-slate-500">{t("hero.specs_stack_label")}</span>
                        <span className="text-sky-300">{t("hero.specs_stack_value")}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">{t("hero.specs_arch_label")}</span>
                        <span className="text-emerald-400">{t("hero.specs_arch_value")}</span>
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
          <section id="graph" className="scroll-mt-24 space-y-4">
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
        {/* FEATURED & APPROVED PROJECTS GRID                         */}
        {/* ========================================================= */}
        <Reveal direction="up" delay={150}>
          <section id="projects" className="scroll-mt-24 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1f293d] pb-4">
              <div>
                <div className="text-[11px] font-mono text-sky-400 tracking-wider uppercase font-semibold mb-1">
                  {t("projects.section_tag")}
                </div>
                <div className="flex items-center gap-2.5">
                  <FolderGit2 className="w-6 h-6 text-sky-400" />
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    {t("projects.title")}
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  {t("projects.subtitle")}
                </p>
              </div>

              <div className="flex items-center gap-3">
                {selectedTech && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-950/70 border border-sky-800 text-sky-300 text-xs font-mono shadow-sm">
                    <Filter className="w-3 h-3 text-sky-400" />
                    <span>{t("projects.filter_active")} <strong>{selectedTech}</strong></span>
                    <button
                      type="button"
                      onClick={() => setSelectedTech(null)}
                      className="ml-1 text-slate-400 hover:text-white"
                      title={t("projects.clear_filter")}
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
                  <span>{t("projects.cemetery_link")}</span>
                </Link>
              </div>
            </div>

            {filteredProjects.length === 0 ? (
              <div className="p-16 text-center rounded-2xl bg-[#0d121f] border border-[#1f293d] space-y-3">
                <FolderGit2 className="w-10 h-10 text-slate-500 mx-auto" />
                <h3 className="text-base font-bold text-white">{t("projects.empty_title")}</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  {t("projects.empty_desc")}
                </p>
                {selectedTech && (
                  <button
                    type="button"
                    onClick={() => setSelectedTech(null)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors mt-2"
                  >
                    {t("projects.empty_btn")}
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {filteredProjects.map((project, idx) => {
                  const projectTitle =
                    localized(project.title, project.translations, "title") ||
                    project.title;

                  const enB = project.translations?.en?.business_copy;
                  const enT = project.translations?.en?.technical_copy;

                  const pitch = isEn && enB?.pitch
                    ? enB.pitch
                    : project.business_copy?.pitch || project.business_copy?.problem_solved;

                  const techSummary = isEn && enT?.architecture_summary
                    ? enT.architecture_summary
                    : project.technical_copy?.architecture_summary || project.technical_copy?.trade_offs;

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
                          title={projectTitle}
                          aspectRatio="video"
                          priority={idx < 2}
                          mermaidDiagram={project.mermaid_diagram}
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
                              ? t("projects.case_enterprise")
                              : t("projects.open_source")}
                          </span>

                          {project.ai_score !== null && project.ai_score !== undefined && (
                            <span className="text-[11px] font-mono font-bold text-emerald-300 bg-emerald-950/85 backdrop-blur-md border border-emerald-700/60 px-2.5 py-0.5 rounded-md flex items-center gap-1 shadow-md">
                              <Sparkles className="w-3 h-3 text-emerald-400" />
                              {t("projects.score_prefix")} {project.ai_score.toFixed(1)}/10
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
                              {projectTitle}
                            </Link>
                          </h3>

                          {/* Dynamic Dual-Persona Copy */}
                          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-3">
                            {displayCopy}
                          </p>
                        </div>

                        {/* Tech Stack & Action Strip */}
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

                          {/* Action Links & Stats */}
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

                            <div className="flex items-center gap-3">
                              {project.demo_url && (
                                <a
                                  href={project.demo_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-emerald-400 hover:text-emerald-300"
                                >
                                  <Play className="w-3 h-3 fill-emerald-400" />
                                  <span>{t("projects.view_demo")}</span>
                                </a>
                              )}

                              <Link
                                href={`/projects/${project.slug}`}
                                className="inline-flex items-center gap-1.5 font-semibold text-sky-400 hover:text-sky-300 group-hover:translate-x-1 transition-all"
                              >
                                <span>{t("projects.view_details")}</span>
                                <ChevronRight className="w-4 h-4" />
                              </Link>
                            </div>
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
        {/* ABOUT SECTION (#about)                                    */}
        {/* ========================================================= */}
        <AboutSection settings={settings} />

        {/* ========================================================= */}
        {/* STACK BY DOMAIN SECTION (#stack)                          */}
        {/* ========================================================= */}
        <StackSection settings={settings} />

        {/* ========================================================= */}
        {/* CONTACT SECTION (#contact)                                */}
        {/* ========================================================= */}
        <ContactSection settings={settings} />

        {/* ========================================================= */}
        {/* REFERENCES & TESTIMONIALS SECTION                        */}
        {/* ========================================================= */}
        <Reveal direction="up" delay={100}>
          <section id="references" className="scroll-mt-24 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1f293d] pb-4">
              <div>
                <div className="text-[11px] font-mono text-sky-400 tracking-wider uppercase font-semibold mb-1">
                  {t("references.section_tag")}
                </div>
                <div className="flex items-center gap-2.5">
                  <MessageSquare className="w-6 h-6 text-sky-400" />
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    {t("references.title")}
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  {t("references.subtitle")}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setReferenceModalOpen(true)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-lg shadow-sky-600/20 transition-all hover:scale-[1.02]"
              >
                <Sparkles className="w-3.5 h-3.5 text-sky-200" />
                <span>{t("references.leave_btn")}</span>
              </button>
            </div>

            {references.length === 0 ? (
              <div className="p-12 text-center rounded-2xl bg-[#0d121f] border border-[#1f293d] space-y-3">
                <MessageSquare className="w-8 h-8 text-slate-500 mx-auto" />
                <h3 className="text-sm font-bold text-white">{t("references.empty_title")}</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  {t("references.empty_desc")}
                </p>
                <button
                  type="button"
                  onClick={() => setReferenceModalOpen(true)}
                  className="text-xs font-mono text-sky-400 hover:underline inline-block pt-1"
                >
                  {t("references.empty_cta")}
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
                        {t("references.verified")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </Reveal>

        {/* ========================================================= */}
        {/* CRUD CEMETERY TEASER BANNER                               */}
        {/* ========================================================= */}
        <Reveal direction="up" delay={150}>
          <section className="relative rounded-3xl bg-gradient-to-r from-rose-950/40 via-[#0d121f] to-rose-950/30 border border-rose-900/50 p-6 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6 overflow-hidden shadow-2xl">
            <div className="absolute top-0 right-0 w-80 h-80 bg-rose-600/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 flex items-start gap-4">
              <div className="p-3.5 rounded-2xl bg-rose-950/80 border border-rose-800 text-rose-400 shrink-0 shadow-lg">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono text-rose-400 font-semibold uppercase tracking-wider">
                  {t("cemetery.teaser_tag")}
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  {t("cemetery.teaser_title")}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                  {t("cemetery.teaser_desc")}
                </p>
              </div>
            </div>

            <Link
              href="/cemetery"
              className="relative z-10 shrink-0 flex items-center gap-2 px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition-all shadow-lg shadow-rose-950/60 font-mono hover:scale-105"
            >
              <span>{t("cemetery.teaser_cta")}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </section>
        </Reveal>
      </main>

      {/* Semantic Footer */}
      <Footer
        settings={settings}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
      />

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
