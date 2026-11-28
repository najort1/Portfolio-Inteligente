"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePersona } from "@/context/persona-context";
import { useLocale } from "@/context/locale-context";
import { ownerInitials } from "@/lib/portfolio-brand";
import {
  Briefcase,
  Code,
  Cpu,
  Terminal,
  Menu,
  X,
  ShieldAlert,
} from "lucide-react";

interface NavbarProps {
  ownerName?: string;
  onOpenCommandPalette?: () => void;
}

export function Navbar({ ownerName, onOpenCommandPalette }: NavbarProps) {
  const { setPersona, isBusiness } = usePersona();
  const { t, setLocale, isPt, isEn } = useLocale();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const brandName = ownerName?.trim() || t("nav.brand");

  const triggerPalette = () => {
    if (onOpenCommandPalette) {
      onOpenCommandPalette();
    } else if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("open-command-palette"));
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-xl bg-[#07090e]/85 border-b border-[#1f293d] transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand / Logo */}
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            aria-label={brandName}
            className="flex min-w-0 items-center gap-2.5 group font-semibold text-white tracking-tight"
          >
            <span aria-hidden="true" className="w-8 h-8 shrink-0 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-xs font-mono font-bold text-white shadow-lg shadow-sky-500/20 group-hover:scale-105 transition-transform">
              {ownerInitials(ownerName) || <Code className="h-4 w-4" />}
            </span>
            <span className="hidden truncate sm:inline font-mono text-sm text-slate-200 group-hover:text-white transition-colors">
              {brandName}
            </span>
          </Link>
        </div>

        {/* Center / Right controls */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {/* Primary Anchor Navigation (Enxuto) */}
          <nav className="hidden lg:flex items-center gap-5 text-xs font-mono font-medium text-slate-300 pr-2">
            <Link
              href="/#projects"
              className="hover:text-sky-400 transition-colors py-1"
            >
              {t("nav.projects")}
            </Link>
            <Link
              href="/#about"
              className="hover:text-sky-400 transition-colors py-1"
            >
              {t("nav.about")}
            </Link>
            <Link
              href="/#stack"
              className="hover:text-sky-400 transition-colors py-1"
            >
              {t("nav.stack")}
            </Link>
            <Link
              href="/#contact"
              className="hover:text-sky-400 transition-colors py-1"
            >
              {t("nav.contact")}
            </Link>
            <Link
              href="/cemetery"
              className="flex items-center gap-1 text-rose-400/90 hover:text-rose-300 transition-colors py-1"
              title={t("nav.cemetery")}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
              <span>{t("nav.cemetery")}</span>
            </Link>
          </nav>

          {/* Global Dual-Persona Switch */}
          <div className="flex items-center p-0.5 rounded-xl bg-[#0d121f] border border-[#1f293d] shadow-inner">
            <button
              type="button"
              onClick={() => setPersona("business")}
              aria-pressed={isBusiness}
              aria-label={t("persona.business")}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                isBusiness
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm font-semibold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
              title={isBusiness ? "Visão de Negócio Ativa" : "Mudar para Visão de Negócio"}
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{t("persona.business")}</span>
            </button>

            <button
              type="button"
              onClick={() => setPersona("technical")}
              aria-pressed={!isBusiness}
              aria-label={t("persona.technical")}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                !isBusiness
                  ? "bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-sm font-semibold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
              title={!isBusiness ? "Visão Técnica Ativa" : "Mudar para Visão Técnica"}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{t("persona.technical")}</span>
            </button>
          </div>

          {/* Compact i18n PT / EN Toggle */}
          <div className="flex items-center p-0.5 rounded-xl bg-[#0d121f] border border-[#1f293d] shadow-inner">
            <button
              type="button"
              onClick={() => setLocale("pt")}
              className={`px-2 py-1 rounded-lg text-[11px] font-mono font-bold transition-all ${
                isPt
                  ? "bg-sky-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
              title="Português (Brasil)"
              aria-label="Selecionar idioma Português"
            >
              PT
            </button>
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={`px-2 py-1 rounded-lg text-[11px] font-mono font-bold transition-all ${
                isEn
                  ? "bg-sky-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
              title="English"
              aria-label="Select English language"
            >
              EN
            </button>
          </div>

          {/* Command Palette / Hybrid Terminal Trigger */}
          <button
            type="button"
            onClick={triggerPalette}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0d121f] hover:bg-slate-800 border border-[#1f293d] hover:border-sky-500/40 text-slate-400 hover:text-sky-400 transition-all text-xs font-mono shadow-sm"
            title="Abrir Terminal / Paleta de Comandos (Ctrl+K)"
          >
            <Terminal className="w-3.5 h-3.5 text-sky-400" />
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-slate-900 text-[10px] text-slate-400 border border-slate-800">
              Ctrl+K
            </kbd>
          </button>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 focus:outline-none"
            aria-label="Abrir menu de navegação"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#1f293d] bg-[#07090e] px-4 pt-3 pb-6 space-y-2.5 shadow-2xl animate-in slide-in-from-top-2 duration-150">
          <Link
            href="/#projects"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-[#0d121f]"
          >
            {t("nav.projects")}
          </Link>
          <Link
            href="/#about"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-[#0d121f]"
          >
            {t("nav.about")}
          </Link>
          <Link
            href="/#stack"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-[#0d121f]"
          >
            {t("nav.stack")}
          </Link>
          <Link
            href="/#contact"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-[#0d121f]"
          >
            {t("nav.contact")}
          </Link>
          <Link
            href="/cemetery"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-medium text-rose-400 hover:bg-rose-950/20 font-mono"
          >
            {t("nav.cemetery")}
          </Link>
          <Link
            href="/admin"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-medium text-sky-400 hover:bg-sky-950/20 font-mono"
          >
            {t("nav.admin")}
          </Link>
        </div>
      )}
    </header>
  );
}
