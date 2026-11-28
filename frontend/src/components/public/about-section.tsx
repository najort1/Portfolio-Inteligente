"use client";

import React from "react";
import { SiteSettings } from "@/lib/types";
import { useLocale } from "@/context/locale-context";
import { Reveal } from "@/components/ui/reveal";
import { Compass, Layers, ShieldCheck, Target, Workflow } from "lucide-react";

interface AboutSectionProps {
  settings: SiteSettings | null;
}

const FOCUS_ICONS = [
  { Icon: Workflow, color: "text-sky-400" },
  { Icon: Layers, color: "text-indigo-400" },
  { Icon: ShieldCheck, color: "text-emerald-400" },
];

export function AboutSection({ settings }: AboutSectionProps) {
  const { t, localized } = useLocale();
  const translations = settings?.translations;

  const title = localized(settings?.about_title, translations, "about_title") || t("about.title_default");
  const body = localized(settings?.about_body, translations, "about_body") ||
    localized(settings?.business_bio, translations, "business_bio");
  const intro = localized(null, translations, "about_trajectory_desc");
  const interests = localized(null, translations, "about_challenges_desc");
  const focusAreas = FOCUS_ICONS.map(({ Icon, color }, index) => {
    const field = `about_pillar_${index + 1}`;
    return {
      Icon,
      color,
      field,
      title: localized(null, translations, `${field}_title`),
      description: localized(null, translations, `${field}_desc`),
    };
  }).filter((area) => area.title && area.description);

  return (
    <section id="about" className="scroll-mt-24 space-y-10">
      <Reveal direction="up" delay={50}>
        <div className="border-b border-[#1f293d] pb-4">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {title}
          </h2>
          {intro && <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-3xl leading-relaxed">{intro}</p>}
        </div>
      </Reveal>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {(body || interests) && (
          <div className={`${focusAreas.length ? "lg:col-span-7" : "lg:col-span-12"} space-y-6`}>
            {body && (
              <Reveal direction="up" delay={100}>
                <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-8 space-y-4 shadow-xl">
                  <div className="flex items-center gap-2.5 text-sky-400">
                    <Compass aria-hidden="true" className="w-5 h-5" />
                    <h3 className="text-base font-bold text-white tracking-tight">
                      {t("about.trajectory_title")}
                    </h3>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">{body}</p>
                </div>
              </Reveal>
            )}

            {interests && (
              <Reveal direction="up" delay={150}>
                <div className="rounded-2xl bg-gradient-to-r from-sky-950/30 via-[#0d121f] to-indigo-950/20 border border-sky-800/40 p-6 sm:p-7 space-y-3 shadow-xl">
                  <div className="flex items-center gap-2 text-sky-400">
                    <Target aria-hidden="true" className="w-4 h-4" />
                    <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-sky-300">
                      {t("about.challenges_title")}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{interests}</p>
                </div>
              </Reveal>
            )}
          </div>
        )}

        {focusAreas.length > 0 && (
          <div className={`${body || interests ? "lg:col-span-5" : "lg:col-span-12"} space-y-4`}>
            <Reveal direction="up" delay={100}>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 mb-2">
                {t("about.pillars_title")}
              </h3>
            </Reveal>

            {focusAreas.map(({ Icon, color, field, title, description }, index) => (
              <Reveal key={field} direction="up" delay={150 + index * 50}>
                <div className="rounded-xl bg-[#0d121f] border border-[#1f293d] hover:border-sky-500/40 p-5 space-y-2 transition-all hover:-translate-y-0.5">
                  <div className={`flex items-center gap-2.5 ${color}`}>
                    <Icon aria-hidden="true" className="w-4 h-4 shrink-0" />
                    <h4 className="text-sm font-bold text-white">{title}</h4>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed pl-6">{description}</p>
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
