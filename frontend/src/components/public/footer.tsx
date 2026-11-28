"use client";

import React from "react";
import Link from "next/link";
import { SiteSettings } from "@/lib/types";
import { useLocale } from "@/context/locale-context";
import { ownerInitials } from "@/lib/portfolio-brand";
import {
  Code,
  Github,
  Linkedin,
  Mail,
  ShieldAlert,
  Terminal,
  ArrowUp,
} from "lucide-react";

interface FooterProps {
  settings: SiteSettings | null;
  onOpenCommandPalette?: () => void;
}

export function Footer({ settings, onOpenCommandPalette }: FooterProps) {
  const { t, localized } = useLocale();
  const currentYear = new Date().getFullYear();
  // Neutral brand instead of a fabricated person when no owner is configured.
  const ownerName = settings?.owner_name?.trim() || t("nav.brand");
  const ownerTitle = localized(settings?.owner_title, settings?.translations, "owner_title");

  const scrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <footer className="border-t border-[#1f293d] bg-[#07090e] pt-12 pb-8 mt-24 text-slate-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start justify-between">
          {/* Brand & Trajectory */}
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <span aria-hidden="true" className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-xs font-mono font-bold text-white shadow-lg">
                {ownerInitials(settings?.owner_name) || <Code className="h-4 w-4" />}
              </span>
              <span className="font-bold text-base text-white tracking-tight">
                {ownerName}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              {ownerTitle || t("footer.desc")}
            </p>
          </div>

          {/* Quick Anchor Navigation */}
          <div className="md:col-span-4 space-y-2.5">
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300">
              Navegação
            </div>
            <ul className="grid grid-cols-2 gap-2 text-xs font-mono">
              <li>
                <Link href="/#projects" className="hover:text-sky-400 transition-colors">
                  {t("nav.projects")}
                </Link>
              </li>
              <li>
                <Link href="/#about" className="hover:text-sky-400 transition-colors">
                  {t("nav.about")}
                </Link>
              </li>
              <li>
                <Link href="/#stack" className="hover:text-sky-400 transition-colors">
                  {t("nav.stack")}
                </Link>
              </li>
              <li>
                <Link href="/#contact" className="hover:text-sky-400 transition-colors">
                  {t("nav.contact")}
                </Link>
              </li>
              <li>
                <Link
                  href="/cemetery"
                  className="text-rose-400 hover:text-rose-300 transition-colors flex items-center gap-1"
                >
                  <ShieldAlert className="w-3 h-3" />
                  {t("nav.cemetery")}
                </Link>
              </li>
              <li>
                <Link href="/admin" className="text-slate-500 hover:text-slate-300 transition-colors">
                  {t("nav.admin")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Social Profiles & Back to Top */}
          <div className="md:col-span-3 space-y-3 md:text-right">
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300">
              Conexões
            </div>
            <div className="flex items-center md:justify-end gap-3 pt-1">
              {settings?.github_url && (
                <a
                  href={settings.github_url}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-lg bg-[#0d121f] hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white transition-colors"
                  aria-label="GitHub Profile"
                >
                  <Github className="w-4 h-4" />
                </a>
              )}
              {settings?.linkedin_url && (
                <a
                  href={settings.linkedin_url}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-lg bg-[#0d121f] hover:bg-slate-800 border border-slate-800 hover:border-sky-500/40 text-slate-400 hover:text-sky-400 transition-colors"
                  aria-label="LinkedIn Profile"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
              )}
              {settings?.email && (
                <a
                  href={`mailto:${settings.email}`}
                  className="p-2 rounded-lg bg-[#0d121f] hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/40 text-slate-400 hover:text-emerald-400 transition-colors"
                  aria-label="Send direct email"
                >
                  <Mail className="w-4 h-4" />
                </a>
              )}
              <button
                type="button"
                onClick={scrollToTop}
                className="p-2 rounded-lg bg-[#0d121f] hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition-colors ml-1"
                title="Voltar ao Topo"
                aria-label="Voltar ao Topo da Página"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Baseline */}
        <div className="pt-6 border-t border-[#1f293d] flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] font-mono text-slate-500">
          <div>
            &copy; {currentYear} {ownerName} &bull; {t("footer.rights")}
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                if (onOpenCommandPalette) {
                  onOpenCommandPalette();
                } else if (typeof window !== "undefined") {
                  window.dispatchEvent(new CustomEvent("open-command-palette"));
                }
              }}
              className="hover:text-sky-400 transition-colors flex items-center gap-1.5"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Terminal Híbrido (Ctrl+K)</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
