"use client";

import { useState, useId } from "react";
import Image from "next/image";
import { Layers } from "lucide-react";
import { useLocale } from "@/context/locale-context";
import { getProjectCover, getDedicatedProjectCover } from "@/lib/project-covers";
import type { ProjectCoverMeta } from "@/lib/project-covers";
import {
  deriveProjectCoverDiagram,
  ProjectCoverDiagramData,
} from "@/lib/project-cover-diagram";

interface ProjectCoverProps {
  slug?: string | null;
  primaryLanguage?: string | null;
  stack?: string[];
  title?: string;
  className?: string;
  aspectRatio?: "video" | "wide" | "hero";
  priority?: boolean;
  mermaidDiagram?: string | null;
}

function CoverArtwork({
  cover,
  title,
  priority,
  fitDiagram,
}: {
  cover: ProjectCoverMeta;
  title?: string;
  priority: boolean;
  fitDiagram: boolean;
}) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");
  const isDiagram = cover.url.startsWith("/images/project-covers/");

  return (
    <>
      {status !== "loaded" && (
        <div aria-hidden="true" className={`absolute inset-0 grid place-items-center bg-gradient-to-br ${cover.gradient}`}>
          <div className="tech-grid-pattern absolute inset-0" />
          <svg
            viewBox="0 0 320 116"
            className="relative h-1/2 w-4/5 max-w-[560px] text-sky-300/70"
          >
            <path d="M72 58H125M195 58H221V28H248M221 58V88H248" fill="none" stroke="currentColor" strokeWidth="2" />
            <g fill="#111b2a" stroke="currentColor" strokeWidth="1.5">
              <rect x="12" y="39" width="60" height="38" rx="7" />
              <rect x="125" y="36" width="70" height="44" rx="7" />
              <rect x="248" y="12" width="60" height="32" rx="7" />
              <rect x="248" y="72" width="60" height="32" rx="7" />
            </g>
            <path d="M26 58H58M262 28H294M262 88H294" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <Layers className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 text-sky-300" />
        </div>
      )}

      {status !== "error" && (
        <Image
          src={cover.url}
          alt={cover.alt || title || "Capa do projeto de engenharia"}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          priority={priority}
          onLoad={() => setStatus("loaded")}
          onError={() => setStatus("error")}
          className={`object-center transition-[opacity,transform] duration-500 motion-reduce:transition-none ${
            isDiagram && fitDiagram ? "object-contain" : "object-cover"
          } ${
            status === "loading"
              ? "opacity-0"
              : isDiagram
                ? "bg-[#0a1019] opacity-100"
                : "opacity-[0.85] motion-safe:group-hover:scale-105"
          }`}
        />
      )}

      {!isDiagram && status === "loaded" && (
        <>
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d121f] via-[#0d121f]/40 to-transparent pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0d121f]/60 via-transparent to-transparent pointer-events-none" />
        </>
      )}
    </>
  );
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
  primaryLanguage,
  stack = [],
  title,
  className = "",
  aspectRatio = "video",
  priority = false,
  mermaidDiagram,
}: ProjectCoverProps) {
  const { t } = useLocale();

  // 1. Exact dedicated artwork check
  const dedicatedCover = getDedicatedProjectCover(slug);

  const aspectClass =
    aspectRatio === "hero"
      ? "h-56 sm:h-72 md:h-80 w-full"
      : aspectRatio === "wide"
      ? "aspect-[21/9] w-full"
      : "aspect-[16/9] w-full";

  if (dedicatedCover) {
    return (
      <div
        className={`relative isolate overflow-hidden bg-[#0a1019] select-none ${aspectClass} ${className}`}
      >
        <CoverArtwork
          key={dedicatedCover.url}
          cover={dedicatedCover}
          title={title}
          priority={priority}
          fitDiagram={aspectRatio === "hero"}
        />

        <div className="absolute top-3 left-3 z-10 pointer-events-none">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-[#07090e]/80 text-sky-300 backdrop-blur-md border border-sky-500/30 shadow-lg">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-sky-400" />
            {dedicatedCover.category}
          </span>
        </div>
      </div>
    );
  }

  // 2. Dynamic diagram derivation for projects without dedicated artwork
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
