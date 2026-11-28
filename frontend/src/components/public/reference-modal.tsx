"use client";

import React, { useEffect, useState } from "react";
import { AuthUser, ReferenceCreate, ReferencePublic } from "@/lib/types";
import { devLogin, getCurrentUser, getOAuthLoginUrl, submitPublicReference } from "@/lib/api-client";
import { useLocale } from "@/context/locale-context";
import {
  MessageSquarePlus,
  X,
  Github,
  Linkedin,
  UserCheck,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Loader2,
  Lock,
} from "lucide-react";

interface ReferenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (ref: ReferencePublic) => void;
  projectId?: string;
  projectTitle?: string;
}

const RELATIONSHIP_OPTIONS_PT = [
  "Colega de Equipe / Engenheiro Par",
  "Líder Técnico / Engineering Manager",
  "Tech Lead / Arquiteto",
  "Cliente / Contratante",
  "Recrutador / Tech Recruiter",
  "Colaborador Open Source",
];

const RELATIONSHIP_OPTIONS_EN = [
  "Team Member / Peer Engineer",
  "Engineering Manager / Technical Leader",
  "Tech Lead / Architect",
  "Client / Stakeholder",
  "Tech Recruiter / Talent Leader",
  "Open Source Collaborator",
];

export function ReferenceModal({
  isOpen,
  onClose,
  onSuccess,
  projectId,
  projectTitle,
}: ReferenceModalProps) {
  const { isEn } = useLocale();
  const relationshipOptions = isEn ? RELATIONSHIP_OPTIONS_EN : RELATIONSHIP_OPTIONS_PT;

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(false);

  const [relationshipType, setRelationshipType] = useState(relationshipOptions[0]);
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Load auth state from storage or /api/auth/me
  useEffect(() => {
    if (!isOpen) return;

    setSuccessMsg(null);
    setErrorMsg(null);

    const storedToken =
      typeof window !== "undefined"
        ? localStorage.getItem("visitor_auth_token") || localStorage.getItem("admin_auth_token")
        : null;

    if (storedToken) {
      setAuthToken(storedToken);
      setLoadingAuth(true);
      getCurrentUser(storedToken)
        .then((user) => {
          if (user) {
            setCurrentUser(user);
          }
        })
        .finally(() => setLoadingAuth(false));
    }
  }, [isOpen]);

  const handleClose = () => {
    setSuccessMsg(null);
    setErrorMsg(null);
    onClose();
  };

  const handleDevLogin = async () => {
    setLoadingAuth(true);
    setErrorMsg(null);
    try {
      const demoUsername = `dev_reviewer_${Math.floor(100 + Math.random() * 900)}`;
      const result = await devLogin(demoUsername, "guest");
      if (result) {
        setAuthToken(result.token);
        setCurrentUser(result.user);
        localStorage.setItem("visitor_auth_token", result.token);
      } else {
        setErrorMsg("Não foi possível autenticar a conta de teste na API.");
      }
    } catch {
      setErrorMsg("Falha ao autenticar com conta demo local.");
    } finally {
      setLoadingAuth(false);
    }
  };

  const handleOAuthLogin = (provider: "github" | "linkedin") => {
    // Shared helper keeps the same-origin/absolute decision in one place.
    window.location.href = getOAuthLoginUrl(provider);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || content.trim().length < 10) {
      setErrorMsg("O depoimento deve ter no mínimo 10 caracteres.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const payload: ReferenceCreate = {
      relationship_type: relationshipType,
      content: content.trim(),
      project_id: projectId || null,
    };

    const res = await submitPublicReference(payload, authToken || undefined);

    setSubmitting(false);

    if (res.status === 409) {
      setErrorMsg(
        "Você já enviou um depoimento com esta conta. Apenas uma recomendação por usuário é permitida para garantir a integridade do portfólio."
      );
      return;
    }

    if (!res.success) {
      setErrorMsg(res.error || "Ocorreu um erro ao enviar a recomendação. Tente novamente.");
      return;
    }

    setSuccessMsg(
      "Recomendação enviada com sucesso! Seu depoimento foi recebido e aguarda aprovação pelo moderador."
    );
    setContent("");

    if (res.data && onSuccess) {
      onSuccess(res.data);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg rounded-xl bg-[#090d16] border border-[#1f293d] shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#0f172a] border-b border-[#1f293d]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-sky-950/60 border border-sky-800/50 text-sky-400">
              <MessageSquarePlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Deixar Recomendação / Depoimento
              </h3>
              {projectTitle ? (
                <p className="text-xs text-sky-400 font-mono">
                  Referente a: {projectTitle}
                </p>
              ) : (
                <p className="text-xs text-slate-400">
                  Avaliação profissional de engenharia e liderança
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          {successMsg ? (
            <div className="py-6 text-center space-y-3">
              <div className="inline-flex p-3 rounded-full bg-emerald-950/70 border border-emerald-800/60 text-emerald-400">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-base font-bold text-white">
                Muito Obrigado pelo Depoimento!
              </h4>
              <p className="text-xs text-slate-300 max-w-sm mx-auto leading-relaxed">
                {successMsg}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors"
                >
                  Concluir
                </button>
              </div>
            </div>
          ) : !currentUser ? (
            /* Visitor Authentication Step */
            <div className="space-y-4 py-2">
              <div className="text-center space-y-1">
                <p className="text-xs text-slate-300">
                  Para prevenir spam e garantir a autenticidade das referências técnicas,
                  identifique-se com sua conta profissional:
                </p>
              </div>

              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => handleOAuthLogin("github")}
                  className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-lg bg-[#161b22] hover:bg-[#21262d] text-white border border-slate-700 text-xs font-semibold transition-colors shadow-sm"
                >
                  <Github className="w-4 h-4" />
                  Autenticar com GitHub
                </button>

                {process.env.NEXT_PUBLIC_ENABLE_LINKEDIN_OAUTH === "true" && (
                  <button
                    type="button"
                    onClick={() => handleOAuthLogin("linkedin")}
                    className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-lg bg-[#0077b5] hover:bg-[#006396] text-white text-xs font-semibold transition-colors shadow-sm"
                  >
                    <Linkedin className="w-4 h-4" />
                    Autenticar com LinkedIn
                  </button>
                )}

                <div className="relative py-2">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-[#1f293d]" />
                  </div>
                  <div className="relative flex justify-center text-[10px] uppercase font-mono">
                    <span className="bg-[#090d16] px-2 text-slate-500">
                      Ambiente Local / Demonstração
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDevLogin}
                  disabled={loadingAuth}
                  className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-slate-800/80 hover:bg-slate-750 text-slate-300 border border-slate-700/80 text-xs font-mono transition-colors"
                >
                  {loadingAuth ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  )}
                  Simular Login Rápido (Visitante Dev)
                </button>
              </div>
            </div>
          ) : (
            /* Submission Form */
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Authenticated user badge */}
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#0f172a] border border-[#1f293d]">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-sky-900 border border-sky-700 flex items-center justify-center text-xs font-bold text-sky-200 overflow-hidden">
                    {currentUser.author_avatar_url ? (
                      <img
                        src={currentUser.author_avatar_url}
                        alt={currentUser.author_name || currentUser.username}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      (currentUser.author_name || currentUser.username).slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="text-left">
                    <div className="text-xs font-bold text-white">
                      {currentUser.author_name || currentUser.username}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      @{currentUser.username} &bull; Autenticado
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem("visitor_auth_token");
                    setCurrentUser(null);
                    setAuthToken(null);
                  }}
                  className="text-[10px] font-mono text-slate-400 hover:text-rose-400 transition-colors"
                >
                  Trocar Conta
                </button>
              </div>

              {/* Relationship Type */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 block">
                  Relação Profissional:
                </label>
                <select
                  value={relationshipType}
                  onChange={(e) => setRelationshipType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-[#1f293d] text-xs text-white focus:outline-none focus:border-sky-500"
                >
                  {relationshipOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* Testimonial Content */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300">
                    Seu Depoimento:
                  </label>
                  <span className="text-[10px] font-mono text-slate-500">
                    {content.length}/1500 caracteres (mínimo 10)
                  </span>
                </div>
                <textarea
                  rows={4}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  maxLength={1500}
                  placeholder="Escreva sobre sua experiência trabalhando em conjunto, capacidade técnica, liderança ou impacto do projeto..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-[#1f293d] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 resize-none leading-relaxed"
                />
              </div>

              {/* Error Message */}
              {errorMsg && (
                <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-900/50 flex items-start gap-2 text-rose-300 text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Submit Button */}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting || content.trim().length < 10}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold transition-colors shadow-sm"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Enviar Depoimento
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
