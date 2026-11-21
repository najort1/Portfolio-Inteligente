"use client";

import React, { useEffect, useState } from "react";
import { SiteSettingsAdmin } from "@/lib/types";
import { getAdminSiteSettings, updateAdminSiteSettings } from "@/lib/api-client";
import {
  Save,
  Globe,
  Briefcase,
  Cpu,
  User,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from "lucide-react";

interface SiteSettingsTabProps {
  token?: string;
  onRefresh?: () => void;
}

export function SiteSettingsTab({ token, onRefresh }: SiteSettingsTabProps) {
  const [settings, setSettings] = useState<SiteSettingsAdmin | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form State
  const [ownerName, setOwnerName] = useState("");
  const [ownerTitle, setOwnerTitle] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [email, setEmail] = useState("");

  const [businessHeadline, setBusinessHeadline] = useState("");
  const [businessBio, setBusinessBio] = useState("");
  const [businessSummary, setBusinessSummary] = useState("");

  const [technicalHeadline, setTechnicalHeadline] = useState("");
  const [technicalBio, setTechnicalBio] = useState("");
  const [technicalSummary, setTechnicalSummary] = useState("");

  useEffect(() => {
    async function loadSettings() {
      setLoading(true);
      const data = await getAdminSiteSettings(token);
      if (data) {
        setSettings(data);
        setOwnerName(data.owner_name || "");
        setOwnerTitle(data.owner_title || "");
        setAvatarUrl(data.avatar_url || "");
        setGithubUrl(data.github_url || "");
        setLinkedinUrl(data.linkedin_url || "");
        setEmail(data.email || "");

        setBusinessHeadline(data.business_headline || "");
        setBusinessBio(data.business_bio || "");
        setBusinessSummary(data.business_summary || "");

        setTechnicalHeadline(data.technical_headline || "");
        setTechnicalBio(data.technical_bio || "");
        setTechnicalSummary(data.technical_summary || "");
      }
      setLoading(false);
    }
    loadSettings();
  }, [token]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    const payload: Partial<SiteSettingsAdmin> = {
      owner_name: ownerName.trim(),
      owner_title: ownerTitle.trim(),
      avatar_url: avatarUrl.trim() || null,
      github_url: githubUrl.trim() || null,
      linkedin_url: linkedinUrl.trim() || null,
      email: email.trim() || null,

      business_headline: businessHeadline.trim(),
      business_bio: businessBio.trim(),
      business_summary: businessSummary.trim(),

      technical_headline: technicalHeadline.trim(),
      technical_bio: technicalBio.trim(),
      technical_summary: technicalSummary.trim(),
    };

    const res = await updateAdminSiteSettings(payload, token);
    setSaving(false);

    if (res.data) {
      setSuccessMsg("Textos globais do CMS atualizados com sucesso!");
      setSettings(res.data);
      if (onRefresh) onRefresh();
    } else {
      setErrorMsg(res.error || "Erro ao salvar configurações do site.");
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-xs font-mono text-slate-400 flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
        <span>Carregando textos do Headless CMS...</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-8 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#1f293d] pb-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Globe className="w-5 h-5 text-sky-400" />
            Textos Globais (Headless CMS Dual-Persona)
          </h2>
          <p className="text-xs text-slate-400">
            Altere os textos centrais do portfólio. As mudanças são refletidas instantaneamente sem necessidade de novo deploy.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 text-white text-xs font-semibold shadow-md transition-colors"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Salvar Alterações
        </button>
      </div>

      {/* Basic Profile Identity */}
      <section className="rounded-xl bg-[#0f172a] border border-[#1f293d] p-6 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <User className="w-4 h-4 text-sky-400" />
          Identidade do Engenheiro / Perfil
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300 block">
              Nome do Proprietário:
            </label>
            <input
              type="text"
              required
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300 block">
              Cargo / Título Profissional:
            </label>
            <input
              type="text"
              required
              value={ownerTitle}
              onChange={(e) => setOwnerTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300 block">
              URL do Avatar / Foto:
            </label>
            <input
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300 block">
              E-mail de Contato:
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu-email@dominio.com"
              className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300 block">
              URL do GitHub:
            </label>
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/..."
              className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300 block">
              URL do LinkedIn:
            </label>
            <input
              type="url"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/..."
              className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>
      </section>

      {/* Business Persona CMS */}
      <section className="rounded-xl bg-[#0f172a] border border-amber-900/30 p-6 space-y-4">
        <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-amber-400" />
          Textos Globais &bull; Visão de Negócio & Produto
        </h3>

        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300 block">
              Headline de Negócio (Hero):
            </label>
            <input
              type="text"
              required
              value={businessHeadline}
              onChange={(e) => setBusinessHeadline(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300 block">
              Bio Executiva (Visão de Negócio):
            </label>
            <textarea
              rows={3}
              required
              value={businessBio}
              onChange={(e) => setBusinessBio(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white leading-relaxed focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300 block">
              Sumário de Impacto Comercial:
            </label>
            <textarea
              rows={2}
              required
              value={businessSummary}
              onChange={(e) => setBusinessSummary(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white font-mono leading-relaxed focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>
      </section>

      {/* Technical Persona CMS */}
      <section className="rounded-xl bg-[#0f172a] border border-sky-900/30 p-6 space-y-4">
        <h3 className="text-sm font-bold text-sky-300 flex items-center gap-2">
          <Cpu className="w-4 h-4 text-sky-400" />
          Textos Globais &bull; Visão Técnica & Arquitetura
        </h3>

        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300 block">
              Headline Técnica (Hero):
            </label>
            <input
              type="text"
              required
              value={technicalHeadline}
              onChange={(e) => setTechnicalHeadline(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300 block">
              Bio de Engenharia (Visão Técnica):
            </label>
            <textarea
              rows={3}
              required
              value={technicalBio}
              onChange={(e) => setTechnicalBio(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white leading-relaxed focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300 block">
              Sumário Arquitetural & Resiliência:
            </label>
            <textarea
              rows={2}
              required
              value={technicalSummary}
              onChange={(e) => setTechnicalSummary(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-slate-800 text-xs text-white font-mono leading-relaxed focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>
      </section>

      {/* Feedback Alert */}
      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Bottom Save Button */}
      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 text-white text-xs font-semibold shadow-md transition-colors"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Salvar Alterações
        </button>
      </div>
    </form>
  );
}
