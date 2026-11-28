"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AuthUser, ProjectAdmin } from "@/lib/types";
import {
  devLogin,
  exchangeAuthCode,
  getAdminProjects,
  getCurrentUser,
  getOAuthLoginUrl,
} from "@/lib/api-client";
import { ProjectsTab } from "@/components/admin/tabs/projects-tab";
import { ManualProjectsTab } from "@/components/admin/tabs/manual-projects-tab";
import { SiteSettingsTab } from "@/components/admin/tabs/site-settings-tab";
import { ReferencesTab } from "@/components/admin/tabs/references-tab";
import { JudgeSyncTab } from "@/components/admin/tabs/judge-sync-tab";
import {
  Lock,
  ShieldCheck,
  ShieldAlert,
  Github,
  Sparkles,
  Layers,
  Globe,
  MessageSquare,
  Cpu,
  LogOut,
  FolderPlus,
  ArrowLeft,
  Loader2,
} from "lucide-react";

type AdminTab =
  | "projects"
  | "manual"
  | "site-settings"
  | "references"
  | "judge-sync";

export default function AdminPage() {
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>("projects");
  const [projects, setProjects] = useState<ProjectAdmin[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);

  // Check auth on mount and handle ?auth_code= / ?oauth_token= redirect handoff
  useEffect(() => {
    let token = localStorage.getItem("admin_auth_token") || localStorage.getItem("visitor_auth_token");
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const authCode = urlParams.get("auth_code");
      const oauthToken = urlParams.get("oauth_token");

      if (authCode) {
        urlParams.delete("auth_code");
        const newSearch = urlParams.toString();
        const newUrl = window.location.pathname + (newSearch ? `?${newSearch}` : "");
        window.history.replaceState({}, "", newUrl);

        exchangeAuthCode(authCode)
          .then((res) => {
            if (res) {
              setAuthToken(res.token);
              setCurrentUser(res.user);
              localStorage.setItem("admin_auth_token", res.token);
            }
          })
          .finally(() => setLoadingAuth(false));
        return;
      } else if (oauthToken) {
        token = oauthToken;
        localStorage.setItem("admin_auth_token", oauthToken);
        urlParams.delete("oauth_token");
        const newSearch = urlParams.toString();
        const newUrl = window.location.pathname + (newSearch ? `?${newSearch}` : "");
        window.history.replaceState({}, "", newUrl);
      }
    }

    if (token) {
      setAuthToken(token);
      getCurrentUser(token)
        .then((user) => {
          if (user) {
            setCurrentUser(user);
          } else {
            setCurrentUser(null);
          }
        })
        .finally(() => setLoadingAuth(false));
    } else {
      setLoadingAuth(false);
    }
  }, []);

  // Fetch admin projects when authenticated as admin
  const refreshProjects = async () => {
    if (!authToken) return;
    setLoadingProjects(true);
    const data = await getAdminProjects(authToken);
    setProjects(data);
    setLoadingProjects(false);
  };

  useEffect(() => {
    if (currentUser?.role === "admin" && authToken) {
      refreshProjects();
    }
  }, [currentUser, authToken]);

  const handleDevAdminLogin = async () => {
    setLoadingAuth(true);
    setAuthError(null);
    try {
      const res = await devLogin("admin_developer", "admin");
      if (res) {
        setAuthToken(res.token);
        setCurrentUser(res.user);
        localStorage.setItem("admin_auth_token", res.token);
      } else {
        setAuthError("Não foi possível autenticar como administrador com a API.");
      }
    } catch {
      setAuthError("Erro ao autenticar com a conta de desenvolvedor.");
    } finally {
      setLoadingAuth(false);
    }
  };

  const handleOAuthLogin = () => {
    // Shared helper keeps the same-origin/absolute decision in one place.
    window.location.href = getOAuthLoginUrl("github");
  };

  const handleLogout = () => {
    localStorage.removeItem("admin_auth_token");
    localStorage.removeItem("visitor_auth_token");
    setAuthToken(null);
    setCurrentUser(null);
  };

  if (loadingAuth) {
    return (
      <div className="min-h-screen bg-[#090d16] flex items-center justify-center p-4">
        <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
          <span>Verificando permissões de administrador...</span>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // 1. UNAUTHENTICATED SCREEN (401)
  // -------------------------------------------------------------
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#090d16] flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-[#0f172a] border border-[#1f293d] p-8 space-y-6 shadow-2xl text-center">
          <div className="w-12 h-12 rounded-xl bg-sky-950/80 border border-sky-800 text-sky-400 mx-auto flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>

          <div className="space-y-1">
            <h1 className="text-xl font-bold text-white tracking-tight">
              Acesso ao Painel Administrativo
            </h1>
            <p className="text-xs text-slate-400">
              Esta área requer autenticação com privilégios de Administrador verificados via GitHub OAuth.
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-800 text-rose-300 text-xs">
              {authError}
            </div>
          )}

          <div className="space-y-3 pt-2">
            <button
              type="button"
              onClick={handleOAuthLogin}
              className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-lg bg-[#161b22] hover:bg-[#21262d] text-white border border-slate-700 text-xs font-semibold transition-colors shadow-sm"
            >
              <Github className="w-4 h-4" />
              Entrar com GitHub (OAuth)
            </button>

            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-[#1f293d]" />
              </div>
              <div className="relative flex justify-center text-[10px] uppercase font-mono">
                <span className="bg-[#0f172a] px-2 text-slate-500">
                  Ambiente de Desenvolvimento
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDevAdminLogin}
              className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 border border-slate-700 text-xs font-mono transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              Entrar como Administrador Dev (Ambiente Local)
            </button>
          </div>

          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-500 hover:text-slate-300 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Voltar para o Portfólio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // 2. FORBIDDEN SCREEN (403 Role !== 'admin')
  // -------------------------------------------------------------
  if (currentUser.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#090d16] flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-lg rounded-2xl bg-rose-950/20 border border-rose-900/50 p-8 space-y-6 shadow-2xl text-center">
          <div className="w-14 h-14 rounded-2xl bg-rose-950/80 border border-rose-800 text-rose-400 mx-auto flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-bold text-white tracking-tight">
              403 Acesso Negado &bull; ADMIN_GITHUB_ID
            </h1>
            <p className="text-xs text-rose-200/90 leading-relaxed max-w-md mx-auto">
              Esta conta GitHub (@{currentUser.username}) não possui permissão de Administrador (ADMIN_GITHUB_ID).
              Apenas o proprietário autorizado do portfólio tem permissão para editar projetos, configurações e avaliar o código.
            </p>
          </div>

          <div className="p-3 rounded-lg bg-[#090d16] border border-rose-900/40 text-xs font-mono text-slate-400 text-left space-y-1">
            <div>Usuário Autenticado: <span className="text-white font-bold">@{currentUser.username}</span></div>
            <div>Função Atual: <span className="text-amber-400 uppercase font-bold">{currentUser.role}</span></div>
            <div>Status: <span className="text-rose-400 font-bold">Acesso Administrativo Não Autorizado</span></div>
          </div>

          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sair / Trocar de Conta
            </button>
            <Link
              href="/"
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors"
            >
              Voltar ao Início
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // 3. AUTHENTICATED ADMIN DASHBOARD
  // -------------------------------------------------------------
  return (
    <div className="min-h-screen bg-[#090d16] text-[#f3f4f6] flex flex-col">
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-[#090d16]/90 border-b border-[#1f293d]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2 text-xs font-mono text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Ver Site</span>
            </Link>
            <span className="text-slate-600">|</span>
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-sky-600 flex items-center justify-center text-xs font-bold font-mono text-white">
                AD
              </span>
              <span className="font-bold text-sm text-white">
                Painel Administrativo
              </span>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-800">
                ADMIN CONECTADO
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold text-white">
                {currentUser.author_name || currentUser.username}
              </div>
              <div className="text-[10px] font-mono text-sky-400">
                @{currentUser.username}
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/60 hover:text-rose-300 text-slate-300 text-xs font-mono transition-colors"
              title="Encerrar sessão de administrador"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>

        {/* 5-Tab Navigation Bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex overflow-x-auto gap-1 border-t border-[#1f293d] py-2 scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab("projects")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              activeTab === "projects"
                ? "bg-sky-600 text-white font-bold shadow-sm"
                : "text-slate-400 hover:text-white hover:bg-slate-800"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            1. Projetos & Overrides (IA vs. Humano)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("manual")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              activeTab === "manual"
                ? "bg-amber-600 text-white font-bold shadow-sm"
                : "text-slate-400 hover:text-white hover:bg-slate-800"
            }`}
          >
            <FolderPlus className="w-3.5 h-3.5" />
            2. Novo Projeto Manual (MANUAL)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("site-settings")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              activeTab === "site-settings"
                ? "bg-indigo-600 text-white font-bold shadow-sm"
                : "text-slate-400 hover:text-white hover:bg-slate-800"
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            3. Textos Globais (CMS Dual-Persona)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("references")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              activeTab === "references"
                ? "bg-emerald-600 text-white font-bold shadow-sm"
                : "text-slate-400 hover:text-white hover:bg-slate-800"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            4. Moderação de Referências
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("judge-sync")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              activeTab === "judge-sync"
                ? "bg-purple-600 text-white font-bold shadow-sm"
                : "text-slate-400 hover:text-white hover:bg-slate-800"
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            5. Juiz IA & Sincronização
          </button>
        </div>
      </header>

      {/* Admin Tab Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === "projects" && (
          <ProjectsTab
            projects={projects}
            token={authToken || undefined}
            onRefresh={refreshProjects}
          />
        )}

        {activeTab === "manual" && (
          <ManualProjectsTab
            projects={projects}
            token={authToken || undefined}
            onRefresh={refreshProjects}
          />
        )}

        {activeTab === "site-settings" && (
          <SiteSettingsTab token={authToken || undefined} />
        )}

        {activeTab === "references" && (
          <ReferencesTab token={authToken || undefined} />
        )}

        {activeTab === "judge-sync" && (
          <JudgeSyncTab token={authToken || undefined} />
        )}
      </main>
    </div>
  );
}
