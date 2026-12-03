"use client";

import { type ReactNode, useEffect, useId, useState } from "react";
import { Code, Eye } from "lucide-react";
import { useLocale } from "@/context/locale-context";

interface MermaidDiagramProps {
  chart: string;
  title?: string;
  className?: string;
  visualization?: ReactNode;
}

function sanitizeSvg(svg: string): string {
  return svg
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/on\w+="[^"]*"/gi, "")
    .replace(/javascript:/gi, "");
}

export function MermaidDiagram({
  chart,
  title,
  className = "",
  visualization,
}: MermaidDiagramProps) {
  const { t, isEn } = useLocale();
  const [svgContent, setSvgContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showSource, setShowSource] = useState(false);
  const [isRendering, setIsRendering] = useState(true);

  const uniqueId = useId().replace(/[^\w-]/g, "_");
  const hasVisualization = Boolean(visualization);
  const caption = title ?? t("project_detail.diagram_title");

  useEffect(() => {
    if (hasVisualization) return;

    let cancelled = false;

    async function renderChart() {
      setIsRendering(true);
      setError(null);

      try {
        const mermaid = (await import("mermaid")).default;
        if (cancelled) return;

        const tokens = getComputedStyle(document.body);
        const background = tokens.getPropertyValue("--background").trim();
        const card = tokens.getPropertyValue("--card").trim();
        const foreground = tokens.getPropertyValue("--foreground").trim();
        const border = tokens.getPropertyValue("--border").trim();
        const muted = tokens.getPropertyValue("--muted").trim();

        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "base",
          look: "classic",
          darkMode: true,
          htmlLabels: false,
          fontFamily: tokens.fontFamily,
          themeVariables: {
            background,
            fontSize: "14px",
            primaryColor: card,
            primaryTextColor: foreground,
            primaryBorderColor: border,
            lineColor: muted,
            textColor: foreground,
            nodeBorder: border,
            mainBkg: card,
            edgeLabelBackground: background,
          },
          themeCSS: ".flowchart-link { stroke-width: 1.25px; } .node .label-container { filter: none; }",
          flowchart: {
            curve: "rounded",
            diagramPadding: 16,
            nodeSpacing: 22,
            rankSpacing: 29,
            padding: 12,
            useMaxWidth: false,
          },
        });

        const { svg } = await mermaid.render(`diagram_${uniqueId}_${Date.now()}`, chart.trim());
        if (!cancelled) setSvgContent(sanitizeSvg(svg));
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : "");
      } finally {
        if (!cancelled) setIsRendering(false);
      }
    }

    void renderChart();
    return () => { cancelled = true; };
  }, [chart, hasVisualization, uniqueId]);

  return (
    <figure className={`grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 rounded-lg border border-[var(--border)] bg-[var(--background)] ${className}`}>
      <figcaption className="flex min-h-12 items-center py-2 pl-3 text-sm font-semibold text-[var(--foreground)] [overflow-wrap:anywhere] sm:pl-5">
        {caption}
      </figcaption>
      <button
        type="button"
        onClick={() => setShowSource(!showSource)}
        aria-controls={uniqueId}
        className="mr-1 inline-flex min-h-11 items-center gap-2 rounded-sm px-2 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--foreground)] sm:mr-3"
      >
        {showSource ? (
          <>
            <Eye aria-hidden="true" className="h-4 w-4" />
            {isEn ? "View diagram" : "Ver diagrama"}
          </>
        ) : (
          <>
            <Code aria-hidden="true" className="h-4 w-4" />
            {isEn ? "View source" : "Ver código"}
          </>
        )}
      </button>

      <div id={uniqueId} className="col-span-2 min-w-0 border-t border-[var(--border)]">
        {showSource ? (
          <pre className="max-w-full overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-300 sm:p-5" tabIndex={0} aria-label="Mermaid">
            {chart}
          </pre>
        ) : visualization ?? (isRendering ? (
          <p role="status" className="px-4 py-10 text-center text-sm text-[var(--muted)]">
            {isEn ? "Loading diagram…" : "Carregando diagrama…"}
          </p>
        ) : error !== null ? (
          <div role="status" className="space-y-2 p-4 text-sm text-[var(--muted)] sm:p-5">
            <p className="font-semibold text-[var(--foreground)]">
              {isEn ? "Could not render this diagram." : "Não foi possível renderizar o diagrama."}
            </p>
            {error && <p className="[overflow-wrap:anywhere]">{error}</p>}
          </div>
        ) : svgContent && (
          <div
            role="region"
            aria-label={isEn ? "Diagram canvas" : "Área do diagrama"}
            tabIndex={0}
            className="overflow-x-auto rounded-b-lg focus-visible:outline-offset-[-2px]"
          >
            <div className="flex w-max min-w-full justify-center" dangerouslySetInnerHTML={{ __html: svgContent }} />
          </div>
        ))}
      </div>
    </figure>
  );
}
