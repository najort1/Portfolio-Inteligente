"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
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
import { PortfolioHero } from "@/components/public/portfolio-hero";
import { AboutSection } from "@/components/public/about-section";
import { StackSection } from "@/components/public/stack-section";
import { ContactSection } from "@/components/public/contact-section";
import { Footer } from "@/components/public/footer";
import { Reveal } from "@/components/ui/reveal";
import { exchangeAuthCode } from "@/lib/api-client";
import {
  FolderGit2,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  ChevronRight,
  Filter,
  X,
  Star,
  GitFork,
  ArrowRight,
  CheckCircle2,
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
  const { isBusiness } = usePersona();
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

  // Neutral fallback only: a missing owner name must never become a fabricated person.
  const ownerName = settings?.owner_name?.trim() || t("nav.brand");
  const previewProject = projects.find((project) => project.is_featured) ?? projects[0];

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

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 lg:py-20 space-y-16 sm:space-y-24">
        <PortfolioHero ownerName={ownerName} settings={settings} project={previewProject} />

        {/* ========================================================= */}
        {/* INTERACTIVE OBSIDIAN GRAPH SECTION                       */}
        {/* ========================================================= */}
        <Reveal direction="up" delay={100}>
          <section id="graph" className="scroll-mt-24 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1f293d] pb-4">
              <div>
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
