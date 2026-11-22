import React from "react";
import Link from "next/link";
import { getPublicCemetery } from "@/lib/api-client";
import { Navbar } from "@/components/public/navbar";
import { Reveal } from "@/components/ui/reveal";
import {
  ShieldAlert,
  ArrowLeft,
  Skull,
  ExternalLink,
  Flame,
  AlertTriangle,
  Github,
  Sparkles,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CrudCemeteryPage() {
  const rejectedProjects = await getPublicCemetery();

  return (
    <div className="min-h-screen flex flex-col bg-[#07090e] text-[#f3f4f6] tech-grid-pattern selection:bg-rose-500/30 selection:text-white">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12">
        {/* Navigation Back */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-mono text-slate-400 hover:text-rose-400 transition-colors py-1 px-2.5 rounded-lg hover:bg-slate-800/50"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para o Portfólio Principal</span>
          </Link>
        </div>

        {/* Cemetery Header */}
        <Reveal direction="down" delay={50}>
          <section className="relative rounded-3xl bg-gradient-to-b from-rose-950/40 via-[#0d121f] to-[#07090e] border border-rose-900/50 p-6 sm:p-12 space-y-5 overflow-hidden shadow-2xl">
            <div className="absolute top-0 right-0 w-96 h-96 bg-rose-600/10 rounded-full blur-[100px] pointer-events-none" />

            <div className="flex items-center gap-3.5">
              <div className="p-3.5 rounded-2xl bg-rose-950/90 border border-rose-800 text-rose-400 shadow-xl">
                <Skull className="w-7 h-7 animate-pulse" />
              </div>
              <div>
                <div className="text-[11px] font-mono text-rose-400 uppercase tracking-widest font-bold">
                  // MEMORIAL_DOS_REPOSITORIOS_COMUNS
                </div>
                <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
                  Cemitério de CRUD
                </h1>
              </div>
            </div>

            <p className="text-sm sm:text-base text-slate-300 max-w-3xl leading-relaxed">
              Aqui jazem os repositórios que não atingiram a nota de corte mínima (Score &ge; 7.0/10)
              definida pelo Juiz de Arquitetura Autônomo. Projetos de tutoriais, clones genéricos,
              boilerplate sem concorrência real ou código sem tratamento de resiliência descansam em paz neste memorial.
            </p>

            <div className="flex flex-wrap items-center gap-5 text-xs font-mono text-rose-300/80 pt-2 border-t border-rose-900/40">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                Critério de Rejeição: Score &lt; 7.0/10
              </span>
              <span>&bull; Avaliação 100% Autônoma por IA</span>
              <span>&bull; Total no Memorial: {rejectedProjects.length} repositórios</span>
            </div>
          </section>
        </Reveal>

        {/* Repositories List */}
        <Reveal direction="up" delay={150}>
          <section className="space-y-6">
            <div className="flex items-center justify-between border-b border-[#1f293d] pb-4">
              <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-400" />
                <span>Repositórios Rejeitados ({rejectedProjects.length})</span>
              </h2>
              <span className="text-xs font-mono text-slate-500">
                Ordenado por data de avaliação
              </span>
            </div>

            {rejectedProjects.length === 0 ? (
              <div className="p-16 text-center rounded-3xl bg-[#0d121f] border border-[#1f293d] space-y-3">
                <Skull className="w-10 h-10 text-slate-600 mx-auto" />
                <h3 className="text-base font-bold text-slate-300">
                  O Cemitério está Vazio
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Nenhum repositório foi rejeitado até o momento ou a sincronização do Juiz ainda não foi executada.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {rejectedProjects.map((proj) => (
                  <article
                    key={proj.id}
                    className="rounded-2xl bg-[#0d121f] border border-rose-900/30 hover:border-rose-700/60 p-6 sm:p-7 flex flex-col justify-between space-y-6 transition-all duration-300 shadow-xl shadow-black/50 hover:-translate-y-1"
                  >
                    <div className="space-y-4">
                      {/* Top Row: Score & Badges */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-bold px-3 py-1 rounded-lg bg-rose-950/90 border border-rose-800 text-rose-300 flex items-center gap-1.5 shadow-md">
                          <Skull className="w-3.5 h-3.5" />
                          <span>Score {proj.ai_score !== null && proj.ai_score !== undefined ? proj.ai_score.toFixed(1) : "0.0"}/10 &bull; REJEITADO</span>
                        </span>

                        {proj.primary_language && (
                          <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-md bg-slate-800 text-slate-400">
                            {proj.primary_language}
                          </span>
                        )}
                      </div>

                      {/* Title & Github link */}
                      <div className="space-y-1.5">
                        <h3 className="text-xl font-bold text-white">
                          {proj.title}
                        </h3>
                        {proj.github_repo_name && (
                          <div className="text-xs font-mono text-slate-400 flex items-center gap-2">
                            <Github className="w-3.5 h-3.5 text-slate-500" />
                            <span>{proj.github_repo_name}</span>
                            {proj.github_repo_url && (
                              <a
                                href={proj.github_repo_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-sky-400 hover:underline inline-flex items-center gap-0.5"
                              >
                                <span>Ver Repo</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Technical Justification */}
                      <div className="space-y-2 p-4 rounded-xl bg-[#070a12] border border-slate-800/80 shadow-inner">
                        <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-mono font-semibold uppercase">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                          <span>Justificativa Técnica do Juiz</span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {proj.technical_justification ||
                            "Repositório identificado como boilerplate genérico ou CRUD convencional sem diferenciais arquiteturais comprovados."}
                        </p>
                      </div>

                      {/* Rejection Roast */}
                      {proj.rejection_roast && (
                        <div className="space-y-2 p-4 rounded-xl bg-rose-950/20 border border-rose-900/40 shadow-inner">
                          <div className="flex items-center gap-1.5 text-rose-400 text-[11px] font-mono font-semibold uppercase">
                            <Flame className="w-3.5 h-3.5 text-rose-500" />
                            <span>O Roast do Juiz IA</span>
                          </div>
                          <p className="text-xs text-rose-200/90 leading-relaxed italic border-l-2 border-rose-500/40 pl-2.5">
                            &ldquo;{proj.rejection_roast}&rdquo;
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Stack */}
                    <div className="pt-3 border-t border-[#1f293d] flex flex-wrap gap-1.5">
                      {proj.detected_stack.map((t) => (
                        <span
                          key={t}
                          className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800/60 text-slate-400 border border-slate-700/50"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </Reveal>
      </main>
    </div>
  );
}
