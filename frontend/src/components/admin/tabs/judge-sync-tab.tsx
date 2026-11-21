"use client";

import React, { useEffect, useState } from "react";
import { JudgeConfig, SiteSettingsAdmin, SyncRun } from "@/lib/types";
import {
  getAdminSiteSettings,
  getAdminSyncRuns,
  triggerAdminSync,
  updateAdminSiteSettings,
} from "@/lib/api-client";
import {
  Cpu,
  RefreshCw,
  Save,
  Play,
  CheckCircle2,
  AlertTriangle,
  Clock,
  History,
  Activity,
  Loader2,
  Sparkles,
} from "lucide-react";

interface JudgeSyncTabProps {
  token?: string;
  onRefresh?: () => void;
}

export function JudgeSyncTab({ token, onRefresh }: JudgeSyncTabProps) {
  const [judgeConfig, setJudgeConfig] = useState<JudgeConfig>({
    system_prompt: "",
    min_score_approval: 7.0,
    ignored_repos: [],
    max_tokens_per_repo: 12000,
    ai_provider: "gemini",
  });
  const [ignoredReposInput, setIgnoredReposInput] = useState("");
  const [syncRuns, setSyncRuns] = useState<SyncRun[]>([]);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configSuccess, setConfigSuccess] = useState<string | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);

  // Sync Trigger State
  const [fullRescan, setFullRescan] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const loadData = async () => {
    setLoadingConfig(true);
    const [settings, runs] = await Promise.all([
      getAdminSiteSettings(token),
      getAdminSyncRuns(token),
    ]);

    if (settings?.judge_config) {
      setJudgeConfig(settings.judge_config);
      setIgnoredReposInput(settings.judge_config.ignored_repos?.join(", ") || "");
    }
    setSyncRuns(runs || []);
    setLoadingConfig(false);
  };

  useEffect(() => {
    loadData();
  }, [token]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setConfigSuccess(null);
    setConfigError(null);

    const updatedConfig: JudgeConfig = {
      ...judgeConfig,
      min_score_approval: Number(judgeConfig.min_score_approval) || 7.0,
      max_tokens_per_repo: Number(judgeConfig.max_tokens_per_repo) || 12000,
      ignored_repos: ignoredReposInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };

    const res = await updateAdminSiteSettings(
      { judge_config: updatedConfig },
      token
    );
    setSavingConfig(false);

    if (res.data) {
      setConfigSuccess("Configurações do Juiz IA salvas com sucesso!");
      setJudgeConfig(updatedConfig);
      if (onRefresh) onRefresh();
    } else {
      setConfigError(res.error || "Erro ao salvar configuração do Juiz.");
    }
  };

  const handleTriggerSync = async () => {
    setSyncing(true);
    setSyncResult(null);
    setSyncError(null);

    const res = await triggerAdminSync({ full_rescan: fullRescan }, token);
    setSyncing(false);

    if (res.success) {
      setSyncResult(
        "Sincronização iniciada com sucesso no backend! Os repositórios do GitHub estão sendo avaliados."
      );
      // Refresh sync runs list after brief pause
      setTimeout(() => {
        loadData();
      }, 1500);
    } else {
      setSyncError(res.error || "Erro ao acionar a sincronização.");
    }
  };

  if (loadingConfig) {
    return (
      <div className="p-12 text-center text-xs font-mono text-slate-400 flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
        <span>Carregando telemetria do Juiz IA...</span>
      </div>
    );
  }

  return (
    <div className="space-y-10 max-w-5xl">
      {/* ========================================================= */}
      {/* SYNC TRIGGER CARD                                         */}
      {/* ========================================================= */}
      <section className="rounded-2xl bg-gradient-to-r from-sky-950/40 via-[#0f172a] to-[#0f172a] border border-sky-800/40 p-6 sm:p-8 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-sky-950/80 border border-sky-800 text-sky-400">
              <RefreshCw className={`w-6 h-6 ${syncing ? "animate-spin" : ""}`} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                Sincronização Autônoma do GitHub & Avaliação IA
              </h2>
              <p className="text-xs text-slate-300">
                Dispara o pipeline assíncrono para ler repositórios, avaliar complexidade via LLM e resolver o catálogo.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={syncing}
            onClick={handleTriggerSync}
            className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 text-white font-semibold text-xs shadow-md transition-all shrink-0"
          >
            {syncing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            Acionar Sincronização Agora
          </button>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <label className="flex items-center gap-2 text-xs font-mono text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={fullRescan}
              onChange={(e) => setFullRescan(e.target.checked)}
              className="rounded border-slate-700 bg-slate-800 text-sky-500"
            />
            <span>Rescan Completo (forçar reavaliação de repositórios mesmo sem novos commits)</span>
          </label>
        </div>

        {syncResult && (
          <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{syncResult}</span>
          </div>
        )}
        {syncError && (
          <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{syncError}</span>
          </div>
        )}
      </section>

      {/* ========================================================= */}
      {/* JUDGE CONFIGURATION EDITOR                                */}
      {/* ========================================================= */}
      <section className="rounded-2xl bg-[#0f172a] border border-[#1f293d] p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-2.5 border-b border-[#1f293d] pb-4">
          <Cpu className="w-5 h-5 text-sky-400" />
          <div>
            <h3 className="text-lg font-bold text-white">
              Configuração dos Critérios do Juiz de Arquitetura IA
            </h3>
            <p className="text-xs text-slate-400">
              Parametrize o System Prompt, nota de corte para aprovação, repositórios ignorados e limites de tokens.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveConfig} className="space-y-5">
          {/* System Prompt */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 block">
              System Prompt do Juiz IA:
            </label>
            <textarea
              rows={6}
              value={judgeConfig.system_prompt}
              onChange={(e) =>
                setJudgeConfig({ ...judgeConfig, system_prompt: e.target.value })
              }
              placeholder="Você é o Juiz de Arquitetura de Software... Avalie o repositório..."
              className="w-full px-3 py-2.5 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-slate-200 font-mono leading-relaxed focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Min Score Approval */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300 block">
                Nota Mínima de Aprovação (0 a 10):
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                value={judgeConfig.min_score_approval}
                onChange={(e) =>
                  setJudgeConfig({
                    ...judgeConfig,
                    min_score_approval: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
              />
              <span className="text-[10px] text-slate-500 font-mono block">
                Repositórios &lt; {judgeConfig.min_score_approval} vão para o Cemitério de CRUD.
              </span>
            </div>

            {/* Max Tokens Per Repo */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300 block">
                Máximo de Tokens por Repo:
              </label>
              <input
                type="number"
                value={judgeConfig.max_tokens_per_repo}
                onChange={(e) =>
                  setJudgeConfig({
                    ...judgeConfig,
                    max_tokens_per_repo: parseInt(e.target.value, 10) || 12000,
                  })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* AI Provider */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300 block">
                Provedor de IA (LLM):
              </label>
              <select
                value={judgeConfig.ai_provider}
                onChange={(e) =>
                  setJudgeConfig({ ...judgeConfig, ai_provider: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
              >
                <option value="gemini">Google Gemini</option>
                <option value="openai">OpenAI (GPT-4o)</option>
                <option value="claude">Anthropic Claude</option>
              </select>
            </div>
          </div>

          {/* Ignored Repos */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300 block">
              Repositórios Ignorados (separados por vírgula):
            </label>
            <input
              type="text"
              value={ignoredReposInput}
              onChange={(e) => setIgnoredReposInput(e.target.value)}
              placeholder="repo-privado, dotfiles, playground-temp"
              className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
            />
            <span className="text-[10px] text-slate-500 font-mono block">
              Estes repositórios serão ignorados no escaneamento automático do GitHub.
            </span>
          </div>

          {/* Feedback Messages */}
          {configSuccess && (
            <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{configSuccess}</span>
            </div>
          )}
          {configError && (
            <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              <span>{configError}</span>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingConfig}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 text-white font-semibold text-xs shadow-md transition-colors"
            >
              {savingConfig ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Salvar Configuração do Juiz
            </button>
          </div>
        </form>
      </section>

      {/* ========================================================= */}
      {/* SYNC RUNS TELEMETRY TABLE                                 */}
      {/* ========================================================= */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#1f293d] pb-3">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-sky-400" />
            <h3 className="text-lg font-bold text-white">
              Histórico de Execuções de Sincronização (Telemetry)
            </h3>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="text-xs font-mono text-sky-400 hover:text-sky-300 flex items-center gap-1"
          >
            <RefreshCw className="w-3 h-3" />
            Atualizar
          </button>
        </div>

        {syncRuns.length === 0 ? (
          <div className="p-8 rounded-xl bg-[#0f172a] border border-[#1f293d] text-center text-xs text-slate-400">
            Nenhuma execução de sincronização registrada no histórico.
          </div>
        ) : (
          <div className="rounded-xl bg-[#0f172a] border border-[#1f293d] overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-[#0a0f1d] border-b border-[#1f293d] text-slate-400">
                <tr>
                  <th className="px-4 py-3">Início</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Escaneados</th>
                  <th className="px-4 py-3">Aprovados</th>
                  <th className="px-4 py-3">Rejeitados</th>
                  <th className="px-4 py-3">Erros</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f293d]">
                {syncRuns.map((run) => (
                  <tr key={run.id} className="hover:bg-slate-800/40">
                    <td className="px-4 py-3 text-slate-300">
                      {new Date(run.started_at).toLocaleString("pt-BR")}
                    </td>
                    <td className="px-4 py-3 text-slate-400">
                      {run.trigger_type}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded font-bold ${
                          run.status === "SUCCESS"
                            ? "bg-emerald-950/70 text-emerald-300 border border-emerald-800/60"
                            : run.status === "RUNNING"
                            ? "bg-sky-950/70 text-sky-300 border border-sky-800/60 animate-pulse"
                            : "bg-rose-950/70 text-rose-300 border border-rose-800/60"
                        }`}
                      >
                        {run.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      {run.repos_scanned} ({run.repos_analyzed_llm} LLM)
                    </td>
                    <td className="px-4 py-3 text-emerald-400 font-bold">
                      {run.repos_approved}
                    </td>
                    <td className="px-4 py-3 text-rose-400 font-bold">
                      {run.repos_rejected}
                    </td>
                    <td className="px-4 py-3 text-slate-400 truncate max-w-xs">
                      {run.error_summary || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
