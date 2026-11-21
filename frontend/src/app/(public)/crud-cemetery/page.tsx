import React from "react";
import Link from "next/link";
import { getPublicCemetery } from "@/lib/api-client";
import { Navbar } from "@/components/public/navbar";
import {
  ShieldAlert,
  ArrowLeft,
  Skull,
  ExternalLink,
  Flame,
  AlertTriangle,
  Github,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CrudCemeteryPage() {
  const rejectedProjects = await getPublicCemetery();

  return (
    <div className="min-h-screen flex flex-col bg-[#07090e] text-[#f3f4f6]">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12">
        {/* Navigation Back */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-mono text-slate-400 hover:text-rose-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para o Portfólio Principal
          </Link>
        </div>

        {/* Cemetery Header */}
        <section className="relative rounded-2xl bg-gradient-to-b from-rose-950/40 via-[#0d111c] to-[#07090e] border border-rose-900/40 p-6 sm:p-10 space-y-4 overflow-hidden">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-400">
              <Skull className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="text-[11px] font-mono text-rose-400 uppercase tracking-widest font-bold">
                Memorial dos Repositórios Comuns
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                Cemitério de CRUD
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-300 max-w-3xl leading-relaxed">
            Aqui jazem os repositórios que não atingiram a nota de corte mínima (Score &ge; 7.0)
            definida pelo Juiz de Arquitetura Autônomo. Projetos de tutoriais, clones genéricos,
            boilerplate sem concorrência real ou código sem tratamento de resiliência descansam em paz neste memorial.
          </p>

          <div className="flex items-center gap-4 text-xs font-mono text-rose-300/80 pt-2">
            <span>&bull; Critério de Rejeição: Score &lt; 7.0/10</span>
            <span>&bull; Avaliação 100% Autônoma por IA</span>
          </div>
        </section>

        {/* Repositories List */}
        <section className="space-y-6">
          <div className="flex items-center justify-between border-b border-[#1f293d] pb-3">
            <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              Repositórios Rejeitados ({rejectedProjects.length})
            </h2>
            <span className="text-xs font-mono text-slate-500">
              Ordenado por data de avaliação
            </span>
          </div>

          {rejectedProjects.length === 0 ? (
            <div className="p-12 text-center rounded-xl bg-[#0f172a] border border-[#1f293d] space-y-3">
              <Skull className="w-8 h-8 text-slate-600 mx-auto" />
              <h3 className="text-sm font-bold text-slate-300">
                O Cemitério está Vazio
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Nenhum repositório foi rejeitado até o momento ou a sincronização do Juiz ainda não foi executada.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {rejectedProjects.map((proj) => (
                <article
                  key={proj.id}
                  className="rounded-xl bg-[#0d121f] border border-rose-900/30 hover:border-rose-700/60 p-6 flex flex-col justify-between space-y-5 transition-all shadow-lg shadow-black/40"
                >
                  <div className="space-y-4">
                    {/* Top Row: Score & Badges */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-rose-950/80 border border-rose-800 text-rose-300 flex items-center gap-1">
                        <Skull className="w-3 h-3" />
                        Score {proj.ai_score !== null && proj.ai_score !== undefined ? proj.ai_score.toFixed(1) : "0.0"}/10 &bull; REJEITADO
                      </span>

                      {proj.primary_language && (
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                          {proj.primary_language}
                        </span>
                      )}
                    </div>

                    {/* Title & Github link */}
                    <div className="space-y-1">
                      <h3 className="text-lg font-bold text-white">
                        {proj.title}
                      </h3>
                      {proj.github_repo_name && (
                        <div className="text-xs font-mono text-slate-400 flex items-center gap-1.5">
                          <Github className="w-3.5 h-3.5" />
                          <span>{proj.github_repo_name}</span>
                          {proj.github_repo_url && (
                            <a
                              href={proj.github_repo_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-sky-400 hover:underline"
                            >
                              <ExternalLink className="w-3 h-3 inline ml-0.5" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Technical Justification */}
                    <div className="space-y-1.5 p-3 rounded-lg bg-[#070a12] border border-slate-800/80">
                      <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-mono font-semibold uppercase">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                        Justificativa Técnica do Juiz
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {proj.technical_justification ||
                          "Repositório identificado como boilerplate genérico ou CRUD convencional sem diferenciais arquiteturais comprovados."}
                      </p>
                    </div>

                    {/* Rejection Roast */}
                    {proj.rejection_roast && (
                      <div className="space-y-1.5 p-3 rounded-lg bg-rose-950/20 border border-rose-900/40">
                        <div className="flex items-center gap-1.5 text-rose-400 text-[11px] font-mono font-semibold uppercase">
                          <Flame className="w-3.5 h-3.5 text-rose-500" />
                          O Roast do Juiz IA
                        </div>
                        <p className="text-xs text-rose-200/90 leading-relaxed italic">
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
      </main>
    </div>
  );
}
