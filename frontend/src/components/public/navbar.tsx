"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePersona } from "@/context/persona-context";
import { Briefcase, Cpu, Terminal, Menu, X, ShieldAlert, Sparkles } from "lucide-react";

interface NavbarProps {
  ownerName?: string;
  onOpenCommandPalette?: () => void;
}

export function Navbar({ ownerName, onOpenCommandPalette }: NavbarProps) {
  const { persona, togglePersona, isBusiness } = usePersona();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const triggerPalette = () => {
    if (onOpenCommandPalette) {
      onOpenCommandPalette();
    } else {
      // Dispatch custom event for command palette
      window.dispatchEvent(new CustomEvent("open-command-palette"));
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-[#090d16]/85 border-b border-[#1f293d] transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand / Logo */}
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 group font-semibold text-white tracking-tight"
          >
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-xs font-mono font-bold text-white shadow-lg shadow-sky-500/20 group-hover:scale-105 transition-transform">
              AE
            </span>
            <span className="hidden sm:inline font-mono text-sm text-slate-200 group-hover:text-white transition-colors">
              {ownerName || "Autonomous Portfolio"}
            </span>
          </Link>
        </div>

        {/* Global Dual-Persona Switch (Center/Right) */}
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex items-center p-1 rounded-xl bg-[#0f172a] border border-[#1f293d] shadow-inner">
            <button
              type="button"
              onClick={togglePersona}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                isBusiness
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
              title="Alternar para Visão de Negócio (Impacto, ROI e Estratégia)"
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Visão de </span>Negócio
            </button>

            <button
              type="button"
              onClick={togglePersona}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                !isBusiness
                  ? "bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
              title="Alternar para Visão Técnica (Arquitetura, Padrões e Concorrência)"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Visão </span>Técnica
            </button>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-5 text-xs font-medium text-slate-300">
            <Link
              href="/"
              className="hover:text-sky-400 transition-colors"
            >
              Início
            </Link>
            <Link
              href="/#projects"
              className="hover:text-sky-400 transition-colors"
            >
              Projetos
            </Link>
            <Link
              href="/#graph"
              className="hover:text-sky-400 transition-colors"
            >
              Grafo
            </Link>
            <Link
              href="/cemetery"
              className="flex items-center gap-1 text-rose-400 hover:text-rose-300 transition-colors font-mono"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Cemitério CRUD
            </Link>
            <Link
              href="/#references"
              className="hover:text-sky-400 transition-colors"
            >
              Recomendações
            </Link>
            <Link
              href="/admin"
              className="px-2.5 py-1 rounded bg-[#1e293b]/70 hover:bg-[#1e293b] border border-slate-700/60 text-slate-200 transition-colors"
            >
              Admin
            </Link>
          </nav>

          {/* Command Palette / Hybrid Terminal Trigger */}
          <button
            type="button"
            onClick={triggerPalette}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#0f172a] hover:bg-[#1e293b] border border-[#1f293d] text-slate-400 hover:text-sky-400 transition-all text-xs font-mono"
            title="Abrir Terminal / Paleta de Comandos (Ctrl+K)"
          >
            <Terminal className="w-4 h-4 text-sky-400" />
            <span className="hidden sm:inline text-[11px] text-slate-500">Terminal</span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-400 border border-slate-700">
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
        <div className="lg:hidden border-t border-[#1f293d] bg-[#090d16] px-4 pt-3 pb-6 space-y-3">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-sm font-medium text-slate-200 hover:bg-[#0f172a]"
          >
            Início
          </Link>
          <Link
            href="/#projects"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-sm font-medium text-slate-200 hover:bg-[#0f172a]"
          >
            Projetos em Destaque
          </Link>
          <Link
            href="/#graph"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-sm font-medium text-slate-200 hover:bg-[#0f172a]"
          >
            Grafo Obsidian de Tecnologias
          </Link>
          <Link
            href="/cemetery"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-sm font-medium text-rose-400 hover:bg-rose-950/20 font-mono"
          >
            Cemitério de CRUD
          </Link>
          <Link
            href="/#references"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-sm font-medium text-slate-200 hover:bg-[#0f172a]"
          >
            Recomendações & Depoimentos
          </Link>
          <Link
            href="/admin"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-sm font-medium text-sky-400 hover:bg-sky-950/20 font-mono"
          >
            Painel Administrativo (/admin)
          </Link>
        </div>
      )}
    </header>
  );
}
