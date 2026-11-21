"use client";

import React, { useEffect, useState } from "react";
import { ReferenceAdmin, ReferenceStatus } from "@/lib/types";
import {
  deleteAdminReference,
  getAdminReferences,
  updateAdminReference,
} from "@/lib/api-client";
import {
  MessageSquare,
  CheckCircle2,
  XCircle,
  Star,
  Trash2,
  Clock,
  ShieldCheck,
  Filter,
  Loader2,
  AlertTriangle,
} from "lucide-react";

interface ReferencesTabProps {
  token?: string;
}

export function ReferencesTab({ token }: ReferencesTabProps) {
  const [references, setReferences] = useState<ReferenceAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);

  const fetchRefs = async () => {
    setLoading(true);
    const filter = statusFilter === "ALL" ? undefined : statusFilter;
    const data = await getAdminReferences(token, filter);
    setReferences(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchRefs();
  }, [statusFilter, token]);

  const handleUpdateStatus = async (id: string, newStatus: ReferenceStatus) => {
    setActionInProgress(id);
    await updateAdminReference(id, { status: newStatus }, token);
    setActionInProgress(null);
    fetchRefs();
  };

  const handleToggleFeatured = async (id: string, currentFeatured: boolean) => {
    setActionInProgress(id);
    await updateAdminReference(id, { is_featured: !currentFeatured }, token);
    setActionInProgress(null);
    fetchRefs();
  };

  const handleDelete = async (id: string, author: string) => {
    if (!confirm(`Tem certeza que deseja excluir o depoimento de ${author}?`)) {
      return;
    }
    setActionInProgress(id);
    await deleteAdminReference(id, token);
    setActionInProgress(null);
    fetchRefs();
  };

  const pendingCount = references.filter((r) => r.status === "PENDING").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1f293d] pb-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-sky-400" />
            Moderação de Referências & Depoimentos
          </h2>
          <p className="text-xs text-slate-400">
            Aprove, rejeite ou destaque recomendações enviadas por visitantes autenticados via OAuth.
          </p>
        </div>

        {/* Status Filters */}
        <div className="flex rounded-lg bg-[#0f172a] p-1 border border-[#1f293d]">
          {["ALL", "PENDING", "PUBLISHED", "REJECTED"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-md text-xs font-mono transition-colors ${
                statusFilter === st
                  ? "bg-sky-600 text-white font-bold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {st === "ALL"
                ? "Todas"
                : st === "PENDING"
                ? `Pendentes (${pendingCount})`
                : st === "PUBLISHED"
                ? "Publicadas"
                : "Rejeitadas"}
            </button>
          ))}
        </div>
      </div>

      {/* References List */}
      {loading ? (
        <div className="p-12 text-center text-xs font-mono text-slate-400 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
          <span>Carregando referências...</span>
        </div>
      ) : references.length === 0 ? (
        <div className="p-12 rounded-xl bg-[#0f172a] border border-[#1f293d] text-center space-y-2">
          <MessageSquare className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400">
            Nenhuma referência encontrada para o filtro selecionado ({statusFilter}).
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {references.map((ref) => {
            const isPending = ref.status === "PENDING";
            const isPublished = ref.status === "PUBLISHED";
            const isBusy = actionInProgress === ref.id;

            return (
              <div
                key={ref.id}
                className={`rounded-xl border p-5 transition-all flex flex-col md:flex-row md:items-start justify-between gap-4 ${
                  isPending
                    ? "bg-[#111625] border-amber-800/50"
                    : "bg-[#0f172a] border-[#1f293d]"
                }`}
              >
                {/* Author & Testimonial Info */}
                <div className="space-y-3 max-w-2xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-white overflow-hidden shrink-0">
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
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-white">
                          {ref.author_name}
                        </h4>
                        <span className="text-[10px] font-mono px-2 py-0.2 rounded bg-slate-800 text-slate-400">
                          OAuth: {ref.oauth_provider}
                        </span>
                        {ref.is_featured && (
                          <span className="text-[10px] font-mono px-2 py-0.2 rounded bg-amber-950/70 text-amber-300 border border-amber-800/60 font-bold flex items-center gap-1">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            DESTAQUE
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-sky-400 font-mono">
                        {ref.relationship_type}
                      </p>
                    </div>
                  </div>

                  {/* Content */}
                  <p className="text-xs text-slate-300 leading-relaxed italic bg-[#090d16] p-3 rounded-lg border border-slate-800">
                    &ldquo;{ref.content}&rdquo;
                  </p>

                  <div className="text-[11px] font-mono text-slate-500">
                    Submetido em: {new Date(ref.created_at).toLocaleString("pt-BR")} &bull; ID: {ref.id.slice(0, 8)}...
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 md:pt-0">
                  {/* Status Badge */}
                  <span
                    className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md ${
                      ref.status === "PUBLISHED"
                        ? "bg-emerald-950/80 text-emerald-300 border border-emerald-800"
                        : ref.status === "PENDING"
                        ? "bg-amber-950/80 text-amber-300 border border-amber-800"
                        : "bg-rose-950/80 text-rose-300 border border-rose-800"
                    }`}
                  >
                    {ref.status}
                  </span>

                  {/* Approve */}
                  {ref.status !== "PUBLISHED" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleUpdateStatus(ref.id, "PUBLISHED")}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors shadow-sm"
                      title="Aprovar e Publicar Depoimento"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Aprovar
                    </button>
                  )}

                  {/* Reject */}
                  {ref.status !== "REJECTED" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleUpdateStatus(ref.id, "REJECTED")}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-950/50 hover:bg-rose-900 border border-rose-800 text-rose-300 text-xs font-semibold transition-colors"
                      title="Rejeitar Depoimento"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Rejeitar
                    </button>
                  )}

                  {/* Toggle Featured */}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleFeatured(ref.id, ref.is_featured)}
                    className={`p-1.5 rounded-lg border text-xs transition-colors ${
                      ref.is_featured
                        ? "bg-amber-500/20 text-amber-300 border-amber-500/50"
                        : "bg-slate-800 text-slate-400 border-slate-700 hover:text-white"
                    }`}
                    title={ref.is_featured ? "Remover destaque" : "Destacar na home"}
                  >
                    <Star className="w-4 h-4" />
                  </button>

                  {/* Delete */}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDelete(ref.id, ref.author_name)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/60 text-slate-400 hover:text-rose-300 border border-slate-700 transition-colors"
                    title="Excluir Depoimento"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
