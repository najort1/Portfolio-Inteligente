"use client";

import React from "react";
import { SiteSettings } from "@/lib/types";
import { useLocale } from "@/context/locale-context";
import { Reveal } from "@/components/ui/reveal";
import {
  Compass,
  Cpu,
  Layers,
  ShieldCheck,
  Target,
  Workflow,
  Sparkles,
} from "lucide-react";

interface AboutSectionProps {
  settings: SiteSettings | null;
}

export function AboutSection({ settings }: AboutSectionProps) {
  const { t, localized } = useLocale();

  const title =
    localized(settings?.about_title, settings?.translations, "about_title") ||
    t("about.title_default");

  const body =
    localized(settings?.about_body, settings?.translations, "about_body") ||
    t("about.body_default");

  return (
    <section id="about" className="scroll-mt-24 space-y-10">
      <Reveal direction="up" delay={50}>
        <div className="border-b border-[#1f293d] pb-4">
          <div className="text-[11px] font-mono text-sky-400 tracking-wider uppercase font-semibold mb-1">
            {t("about.section_tag")}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-3xl leading-relaxed">
            {t("about.trajectory_desc")}
          </p>
        </div>
      </Reveal>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Trajectory Narrative */}
        <div className="lg:col-span-7 space-y-6">
          <Reveal direction="up" delay={100}>
            <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-8 space-y-4 shadow-xl">
              <div className="flex items-center gap-2.5 text-sky-400">
                <Compass className="w-5 h-5" />
                <h3 className="text-base font-bold text-white tracking-tight">
                  {t("about.trajectory_title")}
                </h3>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                {body}
              </p>
            </div>
          </Reveal>

          {/* Target Challenges Card */}
          <Reveal direction="up" delay={150}>
            <div className="rounded-2xl bg-gradient-to-r from-sky-950/30 via-[#0d121f] to-indigo-950/20 border border-sky-800/40 p-6 sm:p-7 space-y-3 shadow-xl">
              <div className="flex items-center gap-2 text-sky-400">
                <Target className="w-4 h-4" />
                <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-sky-300">
                  {t("about.challenges_title")}
                </h4>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {t("about.challenges_desc")}
              </p>
            </div>
          </Reveal>
        </div>

        {/* Engineering Pillars */}
        <div className="lg:col-span-5 space-y-4">
          <Reveal direction="up" delay={100}>
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 mb-2">
              {t("about.pillars_title")}
            </div>
          </Reveal>

          {/* Pillar 1 */}
          <Reveal direction="up" delay={150}>
            <div className="rounded-xl bg-[#0d121f] border border-[#1f293d] hover:border-sky-500/40 p-5 space-y-2 transition-all hover:-translate-y-0.5">
              <div className="flex items-center gap-2.5 text-sky-400">
                <Workflow className="w-4 h-4 shrink-0" />
                <h4 className="text-sm font-bold text-white">
                  {t("about.pillar_1_title")}
                </h4>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed pl-6">
                {t("about.pillar_1_desc")}
              </p>
            </div>
          </Reveal>

          {/* Pillar 2 */}
          <Reveal direction="up" delay={200}>
            <div className="rounded-xl bg-[#0d121f] border border-[#1f293d] hover:border-sky-500/40 p-5 space-y-2 transition-all hover:-translate-y-0.5">
              <div className="flex items-center gap-2.5 text-indigo-400">
                <Layers className="w-4 h-4 shrink-0" />
                <h4 className="text-sm font-bold text-white">
                  {t("about.pillar_2_title")}
                </h4>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed pl-6">
                {t("about.pillar_2_desc")}
              </p>
            </div>
          </Reveal>

          {/* Pillar 3 */}
          <Reveal direction="up" delay={250}>
            <div className="rounded-xl bg-[#0d121f] border border-[#1f293d] hover:border-sky-500/40 p-5 space-y-2 transition-all hover:-translate-y-0.5">
              <div className="flex items-center gap-2.5 text-emerald-400">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <h4 className="text-sm font-bold text-white">
                  {t("about.pillar_3_title")}
                </h4>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed pl-6">
                {t("about.pillar_3_desc")}
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
