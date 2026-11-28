"use client";

import { useId } from "react";
import { useLocale } from "@/context/locale-context";
import {
  deriveProjectCoverDiagram,
  ProjectCoverDiagramData,
} from "@/lib/project-cover-diagram";

interface ProjectCoverProps {
  slug?: string | null;
  stack?: string[];
  title?: string;
  className?: string;
  aspectRatio?: "video" | "wide" | "hero";
  mermaidDiagram?: string | null;
}

function DynamicCoverDiagram({
  diagram,
  ariaLabel,
}: {
  diagram: ProjectCoverDiagramData;
  ariaLabel: string;
}) {
  const rawId = useId();
  const markerId = `arrow-${rawId.replace(/:/g, "")}`;

  return (
    <div className="absolute inset-0 grid place-items-center bg-[#070b12] text-slate-200">
      <div className="tech-grid-pattern absolute inset-0 opacity-40 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#070b12] via-transparent to-[#070b12]/50 pointer-events-none" />

      <svg
        viewBox={diagram.viewBox}
        role="img"
        aria-label={ariaLabel}
        className="relative h-full w-full max-h-full max-w-full select-none"
      >
        <defs>
          <marker
            id={markerId}
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#38bdf8" />
          </marker>
        </defs>

        {/* Direct Edges */}
        <g aria-hidden="true">
          {diagram.edges.map((edge, idx) => (
            <g key={`${edge.from}-${edge.to}-${idx}`}>
              <path
                d={edge.path}
                fill="none"
                stroke={edge.style === "dotted" ? "#475569" : "#0284c7"}
                strokeWidth={edge.style === "dotted" ? "1.5" : "1.75"}
                strokeDasharray={edge.style === "dotted" ? "4 3" : undefined}
                markerEnd={diagram.sourceType === "mermaid" ? `url(#${markerId})` : undefined}
                className="transition-colors duration-300"
              />
              {edge.label && edge.labelPosition && (
                <text
                  x={edge.labelPosition.x}
                  y={edge.labelPosition.y - 4}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="8"
                  fontFamily="ui-monospace, monospace"
                  className="select-none"
                >
                  {edge.label.length > 20 ? edge.label.slice(0, 19) + "…" : edge.label}
                </text>
              )}
            </g>
          ))}
        </g>

        {/* Nodes (Plain rounded boxes) */}
        {diagram.nodes.map((node) => {
          const cx = node.x + node.width / 2;
          const cy = node.y + node.height / 2 + 4.5;

          return (
            <g key={node.id}>
              <rect
                x={node.x}
                y={node.y}
                width={node.width}
                height={node.height}
                rx="6"
                fill="#0d1527"
                stroke={node.isRoot ? "#0284c7" : "#1e293b"}
                strokeWidth={node.isRoot ? "1.5" : "1.25"}
              />
              <text
                x={cx}
                y={cy}
                textAnchor="middle"
                fill="#f8fafc"
                fontSize="12"
                fontWeight="700"
                fontFamily="system-ui, -apple-system, sans-serif"
                className="select-none tracking-tight pointer-events-none"
              >
                {node.title}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function ProjectCover({
  slug,
  stack = [],
  title,
  className = "",
  aspectRatio = "video",
  mermaidDiagram,
}: ProjectCoverProps) {
  const { t } = useLocale();

  const aspectClass =
    aspectRatio === "hero"
      ? "h-56 sm:h-72 md:h-80 w-full"
      : aspectRatio === "wide"
      ? "aspect-[21/9] w-full"
      : "aspect-[16/9] w-full";

  const diagramData = deriveProjectCoverDiagram({
    mermaidDiagram,
    stack,
    title,
    slug,
    aspectRatio,
  });

  const badgeText = t(diagramData.badgeKey);

  let ariaLabel = "";
  if (diagramData.sourceType === "mermaid") {
    const flowText = diagramData.nodes.map((n) => n.rawLabel).join(" → ");
    ariaLabel = `${badgeText}: ${flowText}`;
  } else if (diagramData.sourceType === "stack") {
    const centerNode = diagramData.nodes.find((n) => n.isRoot);
    const techNodes = diagramData.nodes.filter((n) => !n.isRoot);
    const projName = centerNode?.rawLabel || title || "Projeto";
    const techList = techNodes.map((n) => n.rawLabel).join(", ");
    ariaLabel = `${t("cover.technologies_of")} ${projName}: ${techList}`;
  } else {
    const projName = diagramData.nodes[0]?.rawLabel || title || "Projeto";
    ariaLabel = `${badgeText}: ${projName}`;
  }

  return (
    <div
      className={`relative isolate overflow-hidden bg-[#0a1019] select-none ${aspectClass} ${className}`}
    >
      <DynamicCoverDiagram diagram={diagramData} ariaLabel={ariaLabel} />

      <div className="absolute top-3 left-3 z-10 pointer-events-none">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-[#07090e]/80 text-sky-300 backdrop-blur-md border border-sky-500/30 shadow-lg">
          <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-sky-400" />
          {badgeText}
        </span>
      </div>
    </div>
  );
}
