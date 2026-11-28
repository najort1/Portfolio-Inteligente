"use client";

import React from "react";
import { SiteSettings } from "@/lib/types";
import { useLocale } from "@/context/locale-context";
import { Reveal } from "@/components/ui/reveal";
import {
  Database,
  Globe,
  Server,
  ShieldCheck,
} from "lucide-react";

interface StackSectionProps {
  settings: SiteSettings | null;
}

function getDomainIcon(domain: string) {
  const d = domain.toLowerCase();
  if (d.includes("back") || d.includes("server")) {
    return <Server className="w-5 h-5 text-sky-400" />;
  }
  if (d.includes("front") || d.includes("ui") || d.includes("interface")) {
    return <Globe className="w-5 h-5 text-indigo-400" />;
  }
  if (d.includes("data") || d.includes("dado") || d.includes("mensag")) {
    return <Database className="w-5 h-5 text-cyan-400" />;
  }
  return <ShieldCheck className="w-5 h-5 text-emerald-400" />;
}

export function StackSection({ settings }: StackSectionProps) {
  const { t, locale } = useLocale();

  const groups = settings?.stack_groups ?? [];
  const translatedGroups = settings?.translations?.[locale]?.stack_groups;

  return (
    <section id="stack" className="scroll-mt-24 space-y-10">
      <Reveal direction="up" delay={50}>
        <div className="border-b border-[#1f293d] pb-4">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {t("stack.title")}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-3xl leading-relaxed">
            {t(groups.length ? "stack.subtitle" : "stack.empty")}
          </p>
        </div>
      </Reveal>

      {/* 4 Grouped Domain Columns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {groups.map((group, idx) => {
          const translatedDomain = Array.isArray(translatedGroups) && translatedGroups[idx]?.domain;
          const domain = typeof translatedDomain === "string" && translatedDomain.trim() ? translatedDomain : group.domain;

          return (
            <Reveal key={group.domain + idx} direction="up" delay={100 + idx * 50}>
              <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] hover:border-slate-700 p-6 h-full transition-all duration-300 hover:-translate-y-1 hover:shadow-xl shadow-md">
                <div className="space-y-4">
                  <div className="flex items-center gap-3 pb-3 border-b border-[#1f293d]">
                    <div className="p-2.5 rounded-xl bg-[#07090e] border border-slate-800">
                      {getDomainIcon(group.domain)}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white tracking-tight">
                        {domain}
                      </h3>
                      <span className="text-[10px] font-mono text-slate-500">
                        {group.items.length} {t("stack.technologies")}
                      </span>
                    </div>
                  </div>

                  {/* Clean Tech Pills - NO PERCENTAGE BARS */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {group.items.map((tech) => (
                      <span
                        key={tech}
                        className="text-xs font-mono px-3 py-1.5 rounded-lg bg-[#07090e] hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800/90 hover:border-sky-500/40 transition-colors shadow-sm select-none"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
