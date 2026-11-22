"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { usePersona } from "@/context/persona-context";
import { useLocale } from "@/context/locale-context";
import { ProjectPublic } from "@/lib/types";
import {
  Terminal,
  X,
  Search,
  Command,
  CornerDownLeft,
  Briefcase,
  Cpu,
  ShieldAlert,
  FolderGit2,
  Lock,
} from "lucide-react";

interface CommandPaletteProps {
  projects?: ProjectPublic[];
  isOpen?: boolean;
  onClose?: () => void;
}

interface TerminalLog {
  id: string;
  type: "input" | "output" | "error" | "system";
  text: string;
}

export function CommandPalette({
  projects = [],
  isOpen: controlledIsOpen,
  onClose: controlledOnClose,
}: CommandPaletteProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalOpen;

  const { persona, togglePersona, isBusiness } = usePersona();
  const { isEn } = useLocale();
  const router = useRouter();

  const [inputVal, setInputVal] = useState("");
  const [logs, setLogs] = useState<TerminalLog[]>([
    {
      id: "init-1",
      type: "system",
      text: "Portfólio de Engenharia Autônoma v2.0.0 — Digite 'help' para comandos disponíveis.",
    },
  ]);

  // Update initial system log if locale changes
  useEffect(() => {
    setLogs((prev) => [
      ...prev,
      {
        id: `locale-init-${Date.now()}`,
        type: "system",
        text: isEn
          ? "Autonomous Engineering Portfolio v2.0.0 — Type 'help' for available commands."
          : "Portfólio de Engenharia Autônoma v2.0.0 — Digite 'help' para comandos disponíveis.",
      },
    ]);
  }, [isEn]);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const handleClose = () => {
    if (controlledOnClose) {
      controlledOnClose();
    } else {
      setInternalOpen(false);
    }
  };

  // Keyboard shortcut listener (Ctrl+K / Cmd+K)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (controlledIsOpen !== undefined) {
          if (controlledIsOpen && controlledOnClose) controlledOnClose();
        } else {
          setInternalOpen((prev) => !prev);
        }
      } else if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        handleClose();
      }
    }

    function onCustomOpen() {
      if (controlledIsOpen === undefined) {
        setInternalOpen(true);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("open-command-palette", onCustomOpen);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("open-command-palette", onCustomOpen);
    };
  }, [isOpen, controlledIsOpen, controlledOnClose]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  // Scroll to bottom on new log
  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs, isOpen]);

  const addLog = (type: TerminalLog["type"], text: string) => {
    setLogs((prev) => [
      ...prev,
      { id: `${Date.now()}_${Math.random()}`, type, text },
    ]);
  };

  const handleCommand = (cmd: string) => {
    const raw = cmd.trim();
    if (!raw) return;

    addLog("input", `guest@portfolio:~$ ${raw}`);
    setInputVal("");

    const parts = raw.split(/\s+/);
    const primary = parts[0].toLowerCase();
    const arg = parts.slice(1).join(" ");

    switch (primary) {
      case "help":
      case "ajuda":
      case "?":
        addLog(
          "system",
          [
            "Comandos disponíveis no Terminal:",
            "  ls | projetos          - Listar projetos aprovados",
            "  open <slug>            - Abrir página de detalhes do projeto",
            "  persona                - Alternar entre Visão de Negócio e Técnica",
            "  cemetery | crud        - Navegar para o Cemitério de CRUD",
            "  references             - Ver seção de depoimentos e recomendações",
            "  admin                  - Abrir painel administrativo (/admin)",
            "  clear | cls            - Limpar histórico do terminal",
            "  exit | quit            - Fechar o terminal",
          ].join("\n")
        );
        break;

      case "ls":
      case "projetos":
      case "dir":
        if (projects.length === 0) {
          addLog("output", "Nenhum projeto encontrado ou lista ainda não carregada.");
        } else {
          const listText = projects
            .map(
              (p) =>
                `• [${p.slug}] ${p.title} (${p.source}) - Score ${p.ai_score ? p.ai_score.toFixed(1) : "N/A"}/10`
            )
            .join("\n");
          addLog("output", `Projetos disponíveis:\n${listText}\n\nUse 'open <slug>' para inspecionar.`);
        }
        break;

      case "open":
      case "ver":
      case "cat":
        if (!arg) {
          addLog("error", "Erro: informe o slug do projeto. Exemplo: open portfolio-autonomous");
          return;
        }
        const found = projects.find(
          (p) => p.slug.toLowerCase() === arg.toLowerCase()
        );
        if (found) {
          addLog("output", `Navegando para detalhes de: ${found.title}...`);
          setTimeout(() => {
            handleClose();
            router.push(`/projects/${found.slug}`);
          }, 300);
        } else {
          // If not in local array, still attempt navigation
          addLog("output", `Tentando abrir rota /projects/${arg}...`);
          setTimeout(() => {
            handleClose();
            router.push(`/projects/${arg}`);
          }, 300);
        }
        break;

      case "persona":
      case "modo":
        togglePersona();
        addLog(
          "output",
          `Persona alternada com sucesso. Modo atual: ${
            !isBusiness ? "Visão de Negócio 💼" : "Visão Técnica ⚡"
          }`
        );
        break;

      case "cemetery":
      case "cemiterio":
      case "crud":
        addLog("output", "Abrindo Cemitério de CRUD...");
        setTimeout(() => {
          handleClose();
          router.push("/cemetery");
        }, 300);
        break;

      case "references":
      case "depoimentos":
      case "recomendacoes":
        addLog("output", "Rolando para Recomendações...");
        setTimeout(() => {
          handleClose();
          router.push("/#references");
        }, 300);
        break;

      case "admin":
        addLog("output", "Abrindo Painel Administrativo...");
        setTimeout(() => {
          handleClose();
          router.push("/admin");
        }, 300);
        break;

      case "clear":
      case "cls":
        setLogs([]);
        break;

      case "exit":
      case "quit":
      case "q":
        handleClose();
        break;

      default:
        addLog(
          "error",
          `Comando não reconhecido: '${raw}'. Digite 'help' para ver a lista de comandos suportados.`
        );
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className="w-full max-w-2xl rounded-xl bg-[#090d16] border border-[#1f293d] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Terminal Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#0f172a] border-b border-[#1f293d]">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-rose-500/80 inline-block" />
            <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block" />
            <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
            <span className="ml-2 font-mono text-xs text-slate-300 font-semibold flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-sky-400" />
              Terminal Híbrido & Paleta de Comandos
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700">
              ESC para sair
            </span>
            <button
              type="button"
              onClick={handleClose}
              className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Quick Clickable Actions */}
        <div className="px-4 py-2 bg-[#0c1222] border-b border-[#1f293d] flex flex-wrap gap-2 text-xs font-mono">
          <button
            type="button"
            onClick={() => handleCommand("ls")}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800/80 text-sky-300 hover:bg-slate-700 transition-colors"
          >
            <FolderGit2 className="w-3 h-3" />
            ls
          </button>
          <button
            type="button"
            onClick={() => handleCommand("persona")}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800/80 text-amber-300 hover:bg-slate-700 transition-colors"
          >
            {isBusiness ? <Cpu className="w-3 h-3" /> : <Briefcase className="w-3 h-3" />}
            alternar persona
          </button>
          <button
            type="button"
            onClick={() => handleCommand("cemetery")}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800/80 text-rose-300 hover:bg-slate-700 transition-colors"
          >
            <ShieldAlert className="w-3 h-3" />
            cemitério CRUD
          </button>
          <button
            type="button"
            onClick={() => handleCommand("admin")}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800/80 text-indigo-300 hover:bg-slate-700 transition-colors"
          >
            <Lock className="w-3 h-3" />
            /admin
          </button>
        </div>

        {/* Logs Output */}
        <div className="flex-1 p-4 overflow-y-auto space-y-2 font-mono text-xs select-text">
          {logs.map((log) => {
            if (log.type === "input") {
              return (
                <div key={log.id} className="text-slate-200 font-bold">
                  {log.text}
                </div>
              );
            }
            if (log.type === "error") {
              return (
                <div key={log.id} className="text-rose-400 whitespace-pre-wrap">
                  {log.text}
                </div>
              );
            }
            if (log.type === "system") {
              return (
                <div key={log.id} className="text-sky-400/90 whitespace-pre-wrap">
                  {log.text}
                </div>
              );
            }
            return (
              <div key={log.id} className="text-slate-300 whitespace-pre-wrap">
                {log.text}
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Command Input Prompt */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleCommand(inputVal);
          }}
          className="flex items-center gap-2 px-4 py-3 bg-[#0c1222] border-t border-[#1f293d]"
        >
          <span className="font-mono text-xs text-sky-400 font-bold shrink-0">
            guest@portfolio:~$
          </span>
          <input
            ref={inputRef}
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder="digite um comando (ou 'help')..."
            className="flex-1 bg-transparent font-mono text-xs text-white placeholder-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            className="p-1 rounded bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
            title="Executar comando"
          >
            <CornerDownLeft className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
