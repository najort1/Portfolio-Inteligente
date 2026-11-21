"use client";

import React, { useState } from "react";
import { ProjectAdmin, ProjectCreateInput, ProjectStatus } from "@/lib/types";
import { createAdminProject, deleteAdminProject } from "@/lib/api-client";
import { MermaidDiagram } from "@/components/public/mermaid-diagram";
import {
  PlusCircle,
  Trash2,
  Lock,
  Sparkles,
  Layers,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  FolderPlus,
} from "lucide-react";

interface ManualProjectsTabProps {
  projects: ProjectAdmin[];
  token?: string;
  onRefresh: () => void;
}

export function ManualProjectsTab({
  projects,
  token,
  onRefresh,
}: ManualProjectsTabProps) {
  const manualProjects = projects.filter((p) => p.source === "MANUAL");

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("APPROVED");
  const [isFeatured, setIsFeatured] = useState(false);
  const [displayOrder, setDisplayOrder] = useState(0);
  const [stackInput, setStackInput] = useState("");

  const [pitch, setPitch] = useState("");
  const [problemSolved, setProblemSolved] = useState("");
  const [businessValue, setBusinessValue] = useState("");
  const [targetAudience, setTargetAudience] = useState("");

  const [archSummary, setArchSummary] = useState("");
  const [keyPatterns, setKeyPatterns] = useState("");
  const [techHighlights, setTechHighlights] = useState("");
  const [tradeOffs, setTradeOffs] = useState("");

  const [mermaidDiagram, setMermaidDiagram] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const resetForm = () => {
    setTitle("");
    setSlug("");
    setStatus("APPROVED");
    setIsFeatured(false);
    setDisplayOrder(0);
    setStackInput("");
    setPitch("");
    setProblemSolved("");
    setBusinessValue("");
    setTargetAudience("");
    setArchSummary("");
    setKeyPatterns("");
    setTechHighlights("");
    setTradeOffs("");
    setMermaidDiagram("");
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg("O título do projeto é obrigatório.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const generatedSlug =
      slug.trim() ||
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const payload: ProjectCreateInput = {
      title: title.trim(),
      slug: generatedSlug,
      source: "MANUAL",
      status,
      is_locked: true, // Manual projects default locked
      is_featured: isFeatured,
      display_order: displayOrder,
      detected_stack: stackInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      business_copy: {
        pitch: pitch.trim(),
        problem_solved: problemSolved.trim(),
        business_value: businessValue.trim(),
        target_audience: targetAudience.trim(),
      },
      technical_copy: {
        architecture_summary: archSummary.trim(),
        key_patterns: keyPatterns.trim(),
        tech_highlights: techHighlights.trim(),
        trade_offs: tradeOffs.trim(),
      },
      mermaid_diagram: mermaidDiagram.trim() || null,
    };

    const res = await createAdminProject(payload, token);
    setIsSubmitting(false);

    if (res.data) {
      setSuccessMsg(`Projeto manual '${title}' criado com sucesso!`);
      resetForm();
      onRefresh();
    } else {
      setErrorMsg(res.error || "Erro ao criar projeto manual.");
    }
  };

  const handleDelete = async (id: string, projTitle: string) => {
    if (
      !confirm(
        `Tem certeza que deseja excluir permanentemente o projeto '${projTitle}'?`
      )
    ) {
      return;
    }

    const res = await deleteAdminProject(id, token);
    if (res.success) {
      onRefresh();
    } else {
      alert(`Falha ao excluir projeto: ${res.error}`);
    }
  };

  return (
    <div className="space-y-10">
      {/* Existing Manual Projects List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#1f293d] pb-3">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              Projetos Manuais & Cases Enterprise ({manualProjects.length})
            </h2>
            <p className="text-xs text-slate-400">
              Projetos privados, freelance, sob NDA ou não hospedados no GitHub, integrados com a mesma estrutura e paridade técnica.
            </p>
          </div>
        </div>

        {manualProjects.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#0f172a] border border-[#1f293d] text-center text-xs text-slate-400">
            Nenhum projeto manual cadastrado ainda. Preencha o formulário abaixo para adicionar um novo case.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {manualProjects.map((proj) => (
              <div
                key={proj.id}
                className="rounded-xl bg-[#0f172a] border border-amber-900/30 p-5 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-800/60 font-semibold">
                      MANUAL / ENTERPRISE
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      Status: {proj.status}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white">{proj.title}</h3>
                  <p className="text-xs text-slate-300 line-clamp-2">
                    {proj.business_copy?.pitch || proj.technical_copy?.architecture_summary}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#1f293d] flex items-center justify-between">
                  <div className="text-[11px] font-mono text-slate-500">
                    slug: {proj.slug}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(proj.id, proj.title)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-rose-950/40 hover:bg-rose-900/50 border border-rose-800 text-rose-300 text-xs font-mono transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Excluir
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* New Manual Project Form */}
      <section className="rounded-2xl bg-[#0f172a] border border-[#1f293d] p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-2.5 border-b border-[#1f293d] pb-4">
          <FolderPlus className="w-5 h-5 text-amber-400" />
          <div>
            <h3 className="text-lg font-bold text-white">
              Cadastrar Novo Projeto Manual (Case Enterprise / NDA)
            </h3>
            <p className="text-xs text-slate-400">
              Todos os campos alimentam as visões de Negócio e Técnica com suporte total ao Grafo e Diagramas Mermaid.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreate} className="space-y-6">
          {/* Title & Slug */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300 block">
                Título do Projeto: *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Motor de Liquidação Financeira Distribuído"
                className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300 block">
                Slug (URL única, gerado automaticamente se vazio):
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="Ex.: motor-liquidacao-financeira"
                className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          {/* Options */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-[#090d16] border border-slate-800">
            <div className="space-y-1">
              <label className="text-xs text-slate-400 block">Status Inicial:</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="w-full px-2.5 py-1.5 rounded bg-[#0f172a] border border-slate-700 text-xs text-white"
              >
                <option value="APPROVED">APPROVED (Visível)</option>
                <option value="DRAFT">DRAFT (Rascunho)</option>
                <option value="HIDDEN">HIDDEN (Oculto)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-slate-400 block">Ordem de Exibição:</label>
              <input
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(parseInt(e.target.value, 10) || 0)}
                className="w-full px-2.5 py-1.5 rounded bg-[#0f172a] border border-slate-700 text-xs text-white"
              />
            </div>

            <div className="flex items-center pt-5">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-800 text-sky-500"
                />
                <span>Destacar na Página Inicial</span>
              </label>
            </div>
          </div>

          {/* Tech Stack */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300 block">
              Stack Tecnológica (separada por vírgula):
            </label>
            <input
              type="text"
              value={stackInput}
              onChange={(e) => setStackInput(e.target.value)}
              placeholder="Go, Kafka, PostgreSQL, Redis, Docker, Kubernetes"
              className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
            />
          </div>

          {/* Visão de Negócio */}
          <div className="space-y-3 p-4 rounded-xl bg-[#090d16] border border-slate-800">
            <h4 className="text-xs font-bold font-mono uppercase text-amber-400">
              Visão de Negócio (Business Copy)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400 block">Pitch Comercial:</label>
                <textarea
                  rows={2}
                  value={pitch}
                  onChange={(e) => setPitch(e.target.value)}
                  placeholder="Proposta de valor e impacto central..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-850 text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400 block">Problema Resolvido:</label>
                <textarea
                  rows={2}
                  value={problemSolved}
                  onChange={(e) => setProblemSolved(e.target.value)}
                  placeholder="Qual dor crítica o projeto resolveu..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-850 text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400 block">Valor de Negócio:</label>
                <textarea
                  rows={2}
                  value={businessValue}
                  onChange={(e) => setBusinessValue(e.target.value)}
                  placeholder="ROI, redução de custos, conformidade..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-850 text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400 block">Público-Alvo:</label>
                <textarea
                  rows={2}
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  placeholder="Instituições financeiras, fintechs..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-850 text-xs text-white"
                />
              </div>
            </div>
          </div>

          {/* Visão Técnica */}
          <div className="space-y-3 p-4 rounded-xl bg-[#090d16] border border-slate-800">
            <h4 className="text-xs font-bold font-mono uppercase text-sky-400">
              Visão Técnica (Technical Copy)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400 block">Sumário de Arquitetura:</label>
                <textarea
                  rows={2}
                  value={archSummary}
                  onChange={(e) => setArchSummary(e.target.value)}
                  placeholder="Pipeline event-driven com processamento out-of-order idempotente..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-850 text-xs text-white font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400 block">Trade-offs & Decisões:</label>
                <textarea
                  rows={2}
                  value={tradeOffs}
                  onChange={(e) => setTradeOffs(e.target.value)}
                  placeholder="Compensação entre latência e persistência garantida..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-850 text-xs text-white font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400 block">Padrões-Chave (linha por linha):</label>
                <textarea
                  rows={2}
                  value={keyPatterns}
                  onChange={(e) => setKeyPatterns(e.target.value)}
                  placeholder="Outbox Pattern&#10;CQRS&#10;Circuit Breaker"
                  className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-850 text-xs text-white font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400 block">Destaques Técnicos:</label>
                <textarea
                  rows={2}
                  value={techHighlights}
                  onChange={(e) => setTechHighlights(e.target.value)}
                  placeholder="Capacidade de 45.000 req/s em p99 < 12ms..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-850 text-xs text-white font-mono"
                />
              </div>
            </div>
          </div>

          {/* Mermaid Diagram with Live Preview */}
          <div className="space-y-3 p-4 rounded-xl bg-[#090d16] border border-slate-800">
            <h4 className="text-xs font-bold font-mono uppercase text-sky-300">
              Diagrama Mermaid de Arquitetura (Opcional)
            </h4>
            <textarea
              rows={4}
              value={mermaidDiagram}
              onChange={(e) => setMermaidDiagram(e.target.value)}
              placeholder="graph TD;&#10;  Gateway --> ServiceA;&#10;  ServiceA --> Kafka;"
              className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-850 text-xs text-sky-300 font-mono focus:outline-none"
            />

            {mermaidDiagram.trim() && (
              <div className="pt-2">
                <div className="text-[10px] font-mono text-slate-400 mb-1">
                  Pré-visualização:
                </div>
                <MermaidDiagram chart={mermaidDiagram} title="Diagrama do Case Manual" />
              </div>
            )}
          </div>

          {/* Feedback Messages */}
          {successMsg && (
            <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{successMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-slate-800 text-white font-semibold text-xs transition-colors shadow-md"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <PlusCircle className="w-4 h-4" />
              )}
              Criar Projeto Manual
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
