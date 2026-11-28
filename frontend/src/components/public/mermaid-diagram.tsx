"use client";

import React, { useEffect, useId, useState } from "react";
import { AlertCircle, Code, Eye, RefreshCw } from "lucide-react";

interface MermaidDiagramProps {
  chart: string;
  title?: string;
  className?: string;
}

/**
 * Sanitizes generated SVG to eliminate script tags or inline handlers
 */
function sanitizeSvg(svg: string): string {
  return svg
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/on\w+="[^"]*"/gi, "")
    .replace(/javascript:/gi, "");
}

export function MermaidDiagram({
  chart,
  title = "Diagrama de Arquitetura",
  className = "",
}: MermaidDiagramProps) {
  const [svgContent, setSvgContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showSource, setShowSource] = useState(false);
  const [isRendering, setIsRendering] = useState(true);

  const uniqueId = useId().replace(/:/g, "mermaid_");

  useEffect(() => {
    let isCancelled = false;

    async function renderChart() {
      if (!chart || !chart.trim()) {
        setError("Nenhum código de diagrama fornecido.");
        setIsRendering(false);
        return;
      }

      setIsRendering(true);
      setError(null);

      try {
        const mermaid = (await import("mermaid")).default;

        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "dark",
          darkMode: true,
          fontFamily: "ui-monospace, monospace",
          themeVariables: {
            darkMode: true,
            background: "#090d16",
            primaryColor: "#0284c7",
            primaryTextColor: "#f8fafc",
            primaryBorderColor: "#38bdf8",
            lineColor: "#64748b",
            secondaryColor: "#1e293b",
            tertiaryColor: "#0f172a",
          },
        });

        const renderId = `${uniqueId}_${Date.now()}`;
        const { svg } = await mermaid.render(renderId, chart.trim());

        if (!isCancelled) {
          setSvgContent(sanitizeSvg(svg));
          setIsRendering(false);
        }
      } catch (err: any) {
        if (!isCancelled) {
          console.warn("Falha segura ao renderizar diagrama Mermaid:", err);
          setError(
            err?.message ||
              "Sintaxe Mermaid inválida ou erro interno do motor de renderização."
          );
          setIsRendering(false);
        }
      }
    }

    renderChart();

    return () => {
      isCancelled = true;
    };
  }, [chart, uniqueId]);

  return (
    <div
      className={`rounded-xl bg-[#0f172a] border border-[#1f293d] overflow-hidden shadow-sm ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 bg-[#0a0f1d] px-3 py-2 border-b border-[#1f293d] sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span aria-hidden="true" className="w-2 h-2 shrink-0 rounded-full bg-sky-400" />
          <p className="text-xs font-mono font-semibold text-slate-200 uppercase tracking-wider [overflow-wrap:anywhere]">
            {title}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowSource(!showSource)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded px-2.5 text-xs font-mono text-slate-300 transition-colors hover:bg-slate-800 hover:text-sky-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300"
          title={showSource ? "Ocultar código fonte" : "Ver código fonte Mermaid"}
        >
          {showSource ? (
            <>
              <Eye className="w-3.5 h-3.5" />
              <span>Ver Gráfico</span>
            </>
          ) : (
            <>
              <Code className="w-3.5 h-3.5" />
              <span>Código Bruto</span>
            </>
          )}
        </button>
      </div>

      {/* Body */}
      <div className="p-4 overflow-x-auto min-h-[140px] flex items-center justify-center">
        {showSource ? (
          <div className="w-full">
            <div className="text-xs font-mono text-slate-400 mb-2">
              Código-fonte Mermaid:
            </div>
            <pre className="p-3 rounded-lg bg-[#050811] text-sky-300 font-mono text-xs overflow-x-auto border border-slate-800/80 whitespace-pre">
              {chart}
            </pre>
          </div>
        ) : isRendering ? (
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400 py-6">
            <RefreshCw className="w-4 h-4 animate-spin text-sky-400" />
            <span>Renderizando arquitetura com segurança...</span>
          </div>
        ) : error ? (
          <div className="w-full p-4 rounded-lg bg-rose-950/20 border border-rose-900/40 text-left">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-rose-300">
                  Não foi possível renderizar o diagrama de arquitetura
                </p>
                <p className="text-xs text-rose-400/80">
                  {error}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setShowSource(true)}
                    className="text-xs font-mono text-sky-400 hover:underline"
                  >
                    Exibir código-fonte Mermaid &rarr;
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : svgContent ? (
          <div
            className="w-full flex justify-center [&>svg]:max-w-full [&>svg]:h-auto"
            dangerouslySetInnerHTML={{ __html: svgContent }}
          />
        ) : (
          <div className="text-xs font-mono text-slate-500 py-4">
            Diagrama indisponível.
          </div>
        )}
      </div>
    </div>
  );
}
