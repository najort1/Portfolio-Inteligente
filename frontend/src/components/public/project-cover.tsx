"use client";

import React, { useState } from "react";
import Image from "next/image";
import { getProjectCover, ProjectCoverMeta } from "@/lib/project-covers";
import { Layers } from "lucide-react";

interface ProjectCoverProps {
  slug?: string | null;
  primaryLanguage?: string | null;
  stack?: string[];
  title?: string;
  className?: string;
  aspectRatio?: "video" | "wide" | "hero";
  priority?: boolean;
}

export function ProjectCover({
  slug,
  primaryLanguage,
  stack = [],
  title,
  className = "",
  aspectRatio = "video",
  priority = false,
}: ProjectCoverProps) {
  const coverMeta = getProjectCover(slug, primaryLanguage, stack);
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const aspectClass =
    aspectRatio === "hero"
      ? "h-56 sm:h-72 md:h-80 w-full"
      : aspectRatio === "wide"
      ? "aspect-[21/9] w-full"
      : "aspect-[16/9] w-full";

  return (
    <div
      className={`relative overflow-hidden bg-[#07090e] select-none ${aspectClass} ${className}`}
    >
      {/* Background Gradient Mesh / Skeleton */}
      <div
        className={`absolute inset-0 bg-gradient-to-br ${coverMeta.gradient} opacity-40 transition-opacity duration-500`}
      />

      {/* Image with fallback */}
      {!hasError ? (
        <Image
          src={coverMeta.url}
          alt={coverMeta.alt || title || "Capa do projeto de engenharia"}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          priority={priority}
          onLoad={() => setIsLoading(false)}
          onError={() => {
            setHasError(true);
            setIsLoading(false);
          }}
          className={`object-cover object-center transition-all duration-700 ease-out group-hover:scale-105 group-hover:filter group-hover:brightness-110 ${
            isLoading ? "scale-105 blur-sm opacity-60" : "scale-100 blur-0 opacity-85"
          }`}
        />
      ) : (
        /* Fallback Art if image fails */
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-sky-950 via-[#0d121f] to-[#07090e] p-4 text-center">
          <div className="space-y-1">
            <Layers className="w-8 h-8 text-sky-400/60 mx-auto" />
            <span className="text-[11px] font-mono text-slate-400 block">
              {coverMeta.category}
            </span>
          </div>
        </div>
      )}

      {/* Subtle Vignette & Gradient Readability Scrim */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0d121f] via-[#0d121f]/40 to-transparent pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0d121f]/60 via-transparent to-transparent pointer-events-none" />

      {/* Category Monospace Micro-Badge */}
      <div className="absolute top-3 left-3 z-10 pointer-events-none">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-[#07090e]/80 text-sky-300 backdrop-blur-md border border-sky-500/30 shadow-lg">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
          {coverMeta.category}
        </span>
      </div>
    </div>
  );
}
