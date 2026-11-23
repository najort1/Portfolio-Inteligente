"use client";

import React, { useState } from "react";
import { ProjectAdmin, ProjectStatus, ProjectUpdateInput } from "@/lib/types";
import {
  deleteAdminProject,
  resetAdminProjectOverrides,
  updateAdminProject,
} from "@/lib/api-client";
import { MermaidDiagram } from "@/components/public/mermaid-diagram";
import {
  Lock,
  Unlock,
  RotateCcw,
  Edit3,
  Trash2,
  Check,
  X,
  AlertTriangle,
  Sparkles,
  Layers,
  Code,
  Eye,
  CheckCircle2,
  Loader2,
} from "lucide-react";

interface ProjectsTabProps {
  projects: ProjectAdmin[];
  token?: string;
  onRefresh: () => void;
}

export function ProjectsTab({ projects, token, onRefresh }: ProjectsTabProps) {
  const [editingProject, setEditingProject] = useState<ProjectAdmin | null>(null);
  const [formData, setFormData] = useState<ProjectUpdateInput>({});
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const startEdit = (proj: ProjectAdmin) => {
    setEditingProject(proj);
    setSaveSuccess(null);
    setSaveError(null);
    setFormData({
      title: proj.title,
      status: proj.status,
      is_locked: proj.is_locked,
      is_featured: proj.is_featured,
      display_order: proj.display_order,
      detected_stack: [...proj.detected_stack],
      business_copy: proj.business_copy ? { ...proj.business_copy } : null,
      technical_copy: proj.technical_copy ? { ...proj.technical_copy } : null,
      mermaid_diagram: proj.mermaid_diagram || "",
    });
  };

  const handleToggleLock = async (proj: ProjectAdmin) => {
    const nextLocked = !proj.is_locked;
    await updateAdminProject(proj.id, { is_locked: nextLocked }, token);
    onRefresh();
  };

  const handleQuickStatusChange = async (
    proj: ProjectAdmin,
    newStatus: ProjectStatus
  ) => {
    await updateAdminProject(proj.id, { status: newStatus }, token);
    onRefresh();
  };

  const handleResetOverrides = async (projId: string) => {
    if (
      !confirm(
        "Tem certeza que deseja restaurar o original gerado pela IA? Todas as alterações manuais neste projeto serão removidas."
      )
    ) {
      return;
    }
    const res = await resetAdminProjectOverrides(projId, token);
    if (res.data) {
      if (editingProject?.id === projId) {
        setEditingProject(null);
      }
      onRefresh();
    } else {
      alert(`Falha ao restaurar overrides: ${res.error}`);
    }
  };

  const handleDeleteProject = async (proj: ProjectAdmin) => {
    const confirmed = window.confirm(
      `Tem certeza de que deseja excluir permanentemente o projeto "${proj.title}" (${proj.slug})? Esta ação não pode ser desfeita.`
    );
    if (!confirmed) return;

    setDeletingId(proj.id);
    try {
      const res = await deleteAdminProject(proj.id, token);
      if (res.success) {
        if (editingProject?.id === proj.id) {
          setEditingProject(null);
        }
        onRefresh();
      } else {
        alert(`Falha ao excluir o projeto: ${res.error || "Erro desconhecido"}`);
      }
    } catch (err) {
      alert(
        `Erro inesperado ao excluir o projeto: ${
          err instanceof Error ? err.message : String(err)
        }`
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;

    setIsSaving(true);
    setSaveSuccess(null);
    setSaveError(null);

    const res = await updateAdminProject(editingProject.id, formData, token);
    setIsSaving(false);

    if (res.data) {
      setSaveSuccess("Alterações salvas com sucesso!");
      setTimeout(() => {
        setEditingProject(null);
        setSaveSuccess(null);
        onRefresh();
      }, 700);
    } else {
      setSaveError(res.error || "Erro ao salvar alterações no projeto.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1f293d] pb-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            Projetos & Overrides (IA vs. Humano)
          </h2>
          <p className="text-xs text-slate-400">
            Compare o output bruto da IA com intervenções humanas. Use a Trava Manual para impedir que futuras sincronizações sobrescrevam edições.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-400">
          Total de Projetos: {projects.length}
        </div>
      </div>

      {/* Projects Table / Card List */}
      <div className="space-y-4">
        {projects.map((proj) => {
          const hasOverrides =
            proj.human_overrides && Object.keys(proj.human_overrides).length > 0;

          return (
            <div
              key={proj.id}
              className={`rounded-xl border p-5 transition-all ${
                proj.is_locked
                  ? "bg-[#0b101d] border-amber-800/40"
                  : "bg-[#0f172a] border-[#1f293d]"
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Info Column */}
                <div className="space-y-2 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded ${
                        proj.source === "MANUAL"
                          ? "bg-amber-950/70 text-amber-300 border border-amber-800/50"
                          : "bg-sky-950/70 text-sky-300 border border-sky-800/50"
                      }`}
                    >
                      {proj.source}
                    </span>

                    <span
                      className={`text-[11px] font-mono px-2 py-0.5 rounded font-bold ${
                        proj.status === "APPROVED"
                          ? "bg-emerald-950/70 text-emerald-300 border border-emerald-800"
                          : proj.status === "REJECTED"
                          ? "bg-rose-950/70 text-rose-300 border border-rose-800"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {proj.status}
                    </span>

                    {proj.ai_score !== null && proj.ai_score !== undefined && (
                      <span className="text-[11px] font-mono text-emerald-400 font-semibold">
                        Score IA: {proj.ai_score.toFixed(1)}/10
                      </span>
                    )}

                    {hasOverrides && (
                      <span className="text-[10px] font-mono bg-indigo-950/70 text-indigo-300 border border-indigo-800/60 px-2 py-0.5 rounded">
                        HUMAN OVERRIDES ATIVOS ({Object.keys(proj.human_overrides).length})
                      </span>
                    )}

                    {proj.is_locked && (
                      <span className="text-[10px] font-mono bg-amber-950/70 text-amber-300 border border-amber-800/60 px-2 py-0.5 rounded flex items-center gap-1 font-semibold">
                        <Lock className="w-3 h-3 text-amber-400" />
                        TRAVA MANUAL ATIVA
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-white">
                    {proj.title}{" "}
                    <span className="text-xs font-mono font-normal text-slate-400">
                      ({proj.slug})
                    </span>
                  </h3>

                  <div className="text-xs text-slate-300 line-clamp-2">
                    {proj.business_copy?.pitch ||
                      proj.technical_copy?.architecture_summary ||
                      "Sem sumário disponível."}
                  </div>

                  {/* Stack tags */}
                  <div className="flex flex-wrap gap-1 pt-1">
                    {proj.detected_stack.map((tech) => (
                      <span
                        key={tech}
                        className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-400"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Actions Column */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {/* Status Dropdown */}
                  <select
                    value={proj.status}
                    onChange={(e) =>
                      handleQuickStatusChange(proj, e.target.value as ProjectStatus)
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-[#090d16] border border-[#1f293d] text-xs font-mono text-slate-200 focus:outline-none"
                  >
                    <option value="APPROVED">APPROVED</option>
                    <option value="REJECTED">REJECTED</option>
                    <option value="HIDDEN">HIDDEN</option>
                    <option value="DRAFT">DRAFT</option>
                    <option value="PENDING">PENDING</option>
                  </select>

                  {/* Toggle Lock Button */}
                  <button
                    type="button"
                    onClick={() => handleToggleLock(proj)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition-colors ${
                      proj.is_locked
                        ? "bg-amber-600 hover:bg-amber-500 text-white font-bold"
                        : "bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
                    }`}
                    title={
                      proj.is_locked
                        ? "Destravar projeto (permitirá novas atualizações da IA)"
                        : "Travar projeto contra novas sobrescritas da IA"
                    }
                  >
                    {proj.is_locked ? (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        Travado
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3.5 h-3.5" />
                        Destravado
                      </>
                    )}
                  </button>

                  {/* Edit Overrides Button */}
                  <button
                    type="button"
                    onClick={() => startEdit(proj)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Editar Overrides
                  </button>

                  {/* Reset to AI Button */}
                  {proj.source === "GITHUB_AI" && hasOverrides && (
                    <button
                      type="button"
                      onClick={() => handleResetOverrides(proj.id)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/50 border border-rose-800 text-rose-300 text-xs font-mono transition-colors"
                      title="Restaurar o texto e diagrama originais da IA"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restaurar IA
                    </button>
                  )}

                  {/* Delete Project Button */}
                  <button
                    type="button"
                    disabled={deletingId === proj.id}
                    onClick={() => handleDeleteProject(proj)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800 text-rose-300 text-xs font-mono transition-colors disabled:opacity-50"
                    title="Excluir projeto permanentemente"
                  >
                    {deletingId === proj.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                    Excluir
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Override Editor Modal / Overlay */}
      {editingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-4xl rounded-xl bg-[#090d16] border border-[#1f293d] shadow-2xl overflow-hidden my-8">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-[#0f172a] border-b border-[#1f293d]">
              <div>
                <h3 className="text-base font-bold text-white">
                  Editar Overrides Humanos &bull; {editingProject.title}
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  Modificações salvas sobrepõem os valores originais da IA na camada de resolução do Core Resolver.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingProject(null)}
                className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSaveEdit} className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {/* Basic Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-semibold text-slate-300 block">
                    Título do Projeto:
                  </label>
                  <input
                    type="text"
                    value={formData.title || ""}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-[#1f293d] text-xs text-white focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300 block">
                    Ordem de Exibição:
                  </label>
                  <input
                    type="number"
                    value={formData.display_order ?? 0}
                    onChange={(e) =>
                      setFormData({ ...formData, display_order: parseInt(e.target.value, 10) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-[#1f293d] text-xs text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              {/* Toggles */}
              <div className="flex flex-wrap items-center gap-6 p-4 rounded-xl bg-[#0f172a] border border-[#1f293d]">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-200">
                  <input
                    type="checkbox"
                    checked={formData.is_locked ?? false}
                    onChange={(e) => setFormData({ ...formData, is_locked: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-800 text-sky-500 focus:ring-0"
                  />
                  <span>Trava Manual (is_locked)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-200">
                  <input
                    type="checkbox"
                    checked={formData.is_featured ?? false}
                    onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-800 text-sky-500 focus:ring-0"
                  />
                  <span>Destacar na Página Inicial (is_featured)</span>
                </label>

                <div className="flex items-center gap-2 ml-auto">
                  <span className="text-xs font-medium text-slate-300">Status:</span>
                  <select
                    value={formData.status || "APPROVED"}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value as ProjectStatus })
                    }
                    className="px-2.5 py-1 rounded bg-[#090d16] border border-[#1f293d] text-xs font-mono text-white"
                  >
                    <option value="APPROVED">APPROVED</option>
                    <option value="REJECTED">REJECTED</option>
                    <option value="HIDDEN">HIDDEN</option>
                    <option value="DRAFT">DRAFT</option>
                  </select>
                </div>
              </div>

              {/* Stack Tags */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300 block">
                  Stack Tecnológica (separada por vírgula):
                </label>
                <input
                  type="text"
                  value={formData.detected_stack?.join(", ") || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      detected_stack: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-[#1f293d] text-xs text-white font-mono focus:outline-none focus:border-sky-500"
                />
              </div>

              {/* Visão de Negócio Editor */}
              <div className="space-y-3 p-4 rounded-xl bg-[#0f172a] border border-[#1f293d]">
                <h4 className="text-xs font-bold font-mono uppercase text-amber-400">
                  Visão de Negócio (Business Copy)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400 block">Pitch Comercial:</label>
                    <textarea
                      rows={3}
                      value={formData.business_copy?.pitch || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          business_copy: {
                            ...formData.business_copy!,
                            pitch: e.target.value,
                            problem_solved: formData.business_copy?.problem_solved || "",
                            business_value: formData.business_copy?.business_value || "",
                            target_audience: formData.business_copy?.target_audience || "",
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400 block">Problema Resolvido:</label>
                    <textarea
                      rows={3}
                      value={formData.business_copy?.problem_solved || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          business_copy: {
                            ...formData.business_copy!,
                            pitch: formData.business_copy?.pitch || "",
                            problem_solved: e.target.value,
                            business_value: formData.business_copy?.business_value || "",
                            target_audience: formData.business_copy?.target_audience || "",
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400 block">Valor de Negócio:</label>
                    <textarea
                      rows={2}
                      value={formData.business_copy?.business_value || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          business_copy: {
                            ...formData.business_copy!,
                            pitch: formData.business_copy?.pitch || "",
                            problem_solved: formData.business_copy?.problem_solved || "",
                            business_value: e.target.value,
                            target_audience: formData.business_copy?.target_audience || "",
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400 block">Público-Alvo:</label>
                    <textarea
                      rows={2}
                      value={formData.business_copy?.target_audience || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          business_copy: {
                            ...formData.business_copy!,
                            pitch: formData.business_copy?.pitch || "",
                            problem_solved: formData.business_copy?.problem_solved || "",
                            business_value: formData.business_copy?.business_value || "",
                            target_audience: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Visão Técnica Editor */}
              <div className="space-y-3 p-4 rounded-xl bg-[#0f172a] border border-[#1f293d]">
                <h4 className="text-xs font-bold font-mono uppercase text-sky-400">
                  Visão Técnica (Technical Copy)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400 block">Sumário de Arquitetura:</label>
                    <textarea
                      rows={3}
                      value={formData.technical_copy?.architecture_summary || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          technical_copy: {
                            ...formData.technical_copy!,
                            architecture_summary: e.target.value,
                            key_patterns: formData.technical_copy?.key_patterns || "",
                            tech_highlights: formData.technical_copy?.tech_highlights || "",
                            trade_offs: formData.technical_copy?.trade_offs || "",
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400 block">Trade-offs & Decisões:</label>
                    <textarea
                      rows={3}
                      value={formData.technical_copy?.trade_offs || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          technical_copy: {
                            ...formData.technical_copy!,
                            architecture_summary: formData.technical_copy?.architecture_summary || "",
                            key_patterns: formData.technical_copy?.key_patterns || "",
                            tech_highlights: formData.technical_copy?.tech_highlights || "",
                            trade_offs: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400 block">Padrões-Chave:</label>
                    <textarea
                      rows={2}
                      value={
                        Array.isArray(formData.technical_copy?.key_patterns)
                          ? formData.technical_copy.key_patterns.join("\n")
                          : formData.technical_copy?.key_patterns || ""
                      }
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          technical_copy: {
                            ...formData.technical_copy!,
                            architecture_summary: formData.technical_copy?.architecture_summary || "",
                            key_patterns: e.target.value,
                            tech_highlights: formData.technical_copy?.tech_highlights || "",
                            trade_offs: formData.technical_copy?.trade_offs || "",
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400 block">Destaques Técnicos:</label>
                    <textarea
                      rows={2}
                      value={
                        Array.isArray(formData.technical_copy?.tech_highlights)
                          ? formData.technical_copy.tech_highlights.join("\n")
                          : formData.technical_copy?.tech_highlights || ""
                      }
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          technical_copy: {
                            ...formData.technical_copy!,
                            architecture_summary: formData.technical_copy?.architecture_summary || "",
                            key_patterns: formData.technical_copy?.key_patterns || "",
                            tech_highlights: e.target.value,
                            trade_offs: formData.technical_copy?.trade_offs || "",
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Mermaid Diagram with Live Preview */}
              <div className="space-y-3 p-4 rounded-xl bg-[#0f172a] border border-[#1f293d]">
                <h4 className="text-xs font-bold font-mono uppercase text-sky-300">
                  Diagrama Mermaid de Arquitetura (com Pré-visualização Segura)
                </h4>
                <textarea
                  rows={5}
                  value={formData.mermaid_diagram || ""}
                  onChange={(e) => setFormData({ ...formData, mermaid_diagram: e.target.value })}
                  placeholder="graph TD;&#10;  A[Frontend] --> B[FastAPI];&#10;  B --> C[(PostgreSQL)];"
                  className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-sky-300 font-mono focus:outline-none"
                />

                {formData.mermaid_diagram && formData.mermaid_diagram.trim() && (
                  <div className="pt-2">
                    <div className="text-[10px] font-mono text-slate-400 mb-1">
                      Pré-visualização do Diagrama:
                    </div>
                    <MermaidDiagram
                      chart={formData.mermaid_diagram}
                      title="Pré-visualização do Diagrama"
                    />
                  </div>
                )}
              </div>

              {/* Feedback Alert */}
              {saveSuccess && (
                <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{saveSuccess}</span>
                </div>
              )}
              {saveError && (
                <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  <span>{saveError}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#1f293d]">
                <button
                  type="button"
                  disabled={deletingId === editingProject.id}
                  onClick={() => handleDeleteProject(editingProject)}
                  className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800 text-rose-300 text-xs font-semibold transition-colors disabled:opacity-50"
                  title="Excluir este projeto permanentemente"
                >
                  {deletingId === editingProject.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  Excluir Projeto
                </button>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingProject(null)}
                    className="px-4 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-md transition-colors"
                  >
                    {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Salvar Overrides Humanos
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
