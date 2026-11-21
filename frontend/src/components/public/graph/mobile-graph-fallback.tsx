"use client";

import React from "react";
import { GraphData, GraphNode } from "@/lib/types";
import { Cpu, FolderGit2, Sparkles, Filter, X } from "lucide-react";

interface MobileGraphFallbackProps {
  graphData: GraphData;
  selectedTech: string | null;
  onSelectTech: (tech: string | null) => void;
  onSelectProject?: (slug: string) => void;
}

export function MobileGraphFallback({
  graphData,
  selectedTech,
  onSelectTech,
  onSelectProject,
}: MobileGraphFallbackProps) {
  const techNodes = graphData.nodes.filter((n) => n.group === "technology");
  const projectNodes = graphData.nodes.filter((n) => n.group === "project");

  // Calculate degree (connections) for each tech node
  const techConnectionCounts: Record<string, number> = {};
  graphData.links.forEach((l) => {
    techConnectionCounts[l.target] = (techConnectionCounts[l.target] || 0) + 1;
    techConnectionCounts[l.source] = (techConnectionCounts[l.source] || 0) + 1;
  });

  // Sort tech nodes by connection count
  const sortedTech = [...techNodes].sort((a, b) => {
    const countA = techConnectionCounts[a.id] || 0;
    const countB = techConnectionCounts[b.id] || 0;
    return countB - countA;
  });

  return (
    <div className="rounded-xl bg-[#0f172a] border border-[#1f293d] p-4 sm:p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-sky-400" />
          <h3 className="text-sm font-semibold text-white">
            Explorador de Grafo Tecnológico (Modo Mobile)
          </h3>
        </div>
        {selectedTech && (
          <button
            type="button"
            onClick={() => onSelectTech(null)}
            className="flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 font-mono"
          >
            <X className="w-3.5 h-3.5" />
            Limpar Filtro
          </button>
        )}
      </div>

      <p className="text-xs text-slate-400">
        Toque em uma tecnologia para filtrar os projetos conectados no ecossistema:
      </p>

      {/* Technology Pills */}
      <div className="flex flex-wrap gap-2">
        {sortedTech.map((tech) => {
          const isSelected = selectedTech?.toLowerCase() === tech.name.toLowerCase();
          const count = techConnectionCounts[tech.id] || 0;

          return (
            <button
              key={tech.id}
              type="button"
              onClick={() => {
                if (isSelected) {
                  onSelectTech(null);
                } else {
                  onSelectTech(tech.name);
                }
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                isSelected
                  ? "bg-sky-500 text-white font-bold shadow-md shadow-sky-500/30 scale-105"
                  : "bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 border border-slate-700/60"
              }`}
            >
              <span>{tech.name}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  isSelected ? "bg-sky-700 text-sky-100" : "bg-slate-900 text-slate-400"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Quick stats */}
      <div className="pt-3 border-t border-[#1f293d] flex items-center justify-between text-[11px] text-slate-400 font-mono">
        <span>{projectNodes.length} projetos mapeados</span>
        <span>{techNodes.length} tecnologias interligadas</span>
      </div>
    </div>
  );
}
