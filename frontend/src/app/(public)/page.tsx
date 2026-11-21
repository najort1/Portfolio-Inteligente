import React from "react";
import Link from "next/link";
import { SiteSettings, ProjectPublic } from "@/lib/types";

async function getSiteSettings(): Promise<SiteSettings | null> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
  try {
    const res = await fetch(`${apiUrl}/api/public/site-settings`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function getApprovedProjects(): Promise<ProjectPublic[]> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
  try {
    const res = await fetch(`${apiUrl}/api/public/projects?status=APPROVED`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const settings = await getSiteSettings();
  const projects = await getApprovedProjects();

  const ownerName = settings?.owner_name || "Lucas Vasconcelos";
  const ownerTitle =
    settings?.owner_title || "Principal Software Engineer & Cloud Architect";
  const businessHeadline =
    settings?.business_headline ||
    "Engenharia de Software Estratégica voltada a Impacto de Negócio e Escala";
  const technicalHeadline =
    settings?.technical_headline ||
    "Arquitetura Distribuída, Sistemas Event-Driven e Engenharia Concorrente";

  return (
    <main className="max-w-6xl mx-auto px-4 py-12 md:py-20">
      {/* Hero Header */}
      <header className="mb-16 border-b border-[#1f293d] pb-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono bg-sky-950/60 text-sky-400 border border-sky-800/50 mb-4">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              SISTEMA ATIVO &bull; SLICE 1 WALKING SKELETON
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white mb-2">
              {ownerName}
            </h1>
            <p className="text-xl text-sky-400 font-medium">{ownerTitle}</p>
          </div>
          <div className="flex gap-3">
            {settings?.github_url && (
              <a
                href={settings.github_url}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 text-sm font-medium rounded-lg bg-[#0f172a] hover:bg-[#1e293b] border border-[#1f293d] transition-colors"
              >
                GitHub
              </a>
            )}
            {settings?.linkedin_url && (
              <a
                href={settings.linkedin_url}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 text-sm font-medium rounded-lg bg-[#0f172a] hover:bg-[#1e293b] border border-[#1f293d] transition-colors"
              >
                LinkedIn
              </a>
            )}
          </div>
        </div>

        {/* Dual Persona Snapshot */}
        <div className="grid md:grid-cols-2 gap-6 mt-10">
          <div className="p-6 rounded-xl bg-[#0f172a]/80 border border-[#1f293d]">
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-amber-400">
              Visão de Negócios & Produto
            </span>
            <h3 className="text-lg font-bold text-white mt-2 mb-3">
              {businessHeadline}
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              {settings?.business_summary ||
                "Foco em redução drástica de time-to-market, eficiência de custos em nuvem e governança de dados segura."}
            </p>
          </div>

          <div className="p-6 rounded-xl bg-[#0f172a]/80 border border-[#1f293d]">
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-sky-400">
              Visão Técnica & Arquitetura
            </span>
            <h3 className="text-lg font-bold text-white mt-2 mb-3">
              {technicalHeadline}
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              {settings?.technical_summary ||
                "Foco em concorrência assíncrona, tolerância a falhas, particionamento de dados e contratos estritos de APIs."}
            </p>
          </div>
        </div>
      </header>

      {/* Projects Showcase */}
      <section className="mb-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-white">
              Projetos em Destaque & Engenharia
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Avaliados e aprovados pelo Juiz de Arquitetura Autônomo com score &ge; 7.0
            </p>
          </div>
          <Link
            href="/cemetery"
            className="text-xs font-mono text-rose-400 hover:text-rose-300 transition-colors"
          >
            Ver Cemitério de CRUD &rarr;
          </Link>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {projects.map((proj) => (
            <article
              key={proj.id}
              className="p-6 rounded-xl bg-[#0f172a] border border-[#1f293d] flex flex-col justify-between hover:border-sky-500/40 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {proj.source === "MANUAL" ? "CASE ENTERPRISE" : "OPEN SOURCE"}
                  </span>
                  {proj.ai_score && (
                    <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-2 py-0.5 rounded">
                      Score {proj.ai_score.toFixed(1)}/10
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{proj.title}</h3>
                <p className="text-sm text-slate-300 line-clamp-3 mb-4">
                  {proj.business_copy?.pitch ||
                    proj.technical_copy?.architecture_summary ||
                    "Projeto de arquitetura distribuída resiliente."}
                </p>
              </div>

              <div>
                <div className="flex flex-wrap gap-1.5 mt-4 pt-4 border-t border-[#1f293d]">
                  {proj.detected_stack.slice(0, 5).map((tech) => (
                    <span
                      key={tech}
                      className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800/80 text-sky-300 border border-slate-700/50"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
