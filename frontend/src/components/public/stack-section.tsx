"use client";

import React from "react";
import { SiteSettings, StackGroup } from "@/lib/types";
import { useLocale } from "@/context/locale-context";
import { Reveal } from "@/components/ui/reveal";
import {
  Cpu,
  Database,
  Globe,
  Layers,
  Server,
  ShieldCheck,
  Terminal,
} from "lucide-react";

interface StackSectionProps {
  settings: SiteSettings | null;
}

const DEFAULT_STACK_GROUPS: StackGroup[] = [
  {
    domain: "Backend & Concorrência",
    items: [
      "Go (Golang)",
      "Python 3.12+",
      "Rust",
      "FastAPI",
      "AsyncIO Concurrency",
      "gRPC & Protobuf",
      "Pydantic v2",
      "Domain-Driven Design",
    ],
  },
  {
    domain: "Frontend & Interfaces",
    items: [
      "Next.js 15 (App Router)",
      "React 19",
      "TypeScript 5",
      "Tailwind CSS",
      "HTML5 2D Canvas",
      "Server Components (RSC)",
      "Responsive UI / a11y",
      "Mermaid.js Integration",
    ],
  },
  {
    domain: "Dados & Mensageria",
    items: [
      "PostgreSQL",
      "Apache Kafka",
      "Redis (Cache & PubSub)",
      "RabbitMQ",
      "SQLAlchemy 2.0 Async",
      "Alembic Migrations",
      "Transactional Outbox",
      "Event Sourcing Patterns",
    ],
  },
  {
    domain: "Infraestrutura & Cloud",
    items: [
      "Docker & Containers",
      "Kubernetes (K8s)",
      "AWS (ECS, RDS, S3)",
      "GitHub Actions CI/CD",
      "Terraform",
      "Zero-Trust OAuth (JWT)",
      "OpenTelemetry",
      "Prometheus & Grafana",
    ],
  },
];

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
  const { t, isEn } = useLocale();

  const groups: StackGroup[] =
    settings?.stack_groups && settings.stack_groups.length > 0
      ? settings.stack_groups
      : DEFAULT_STACK_GROUPS;

  return (
    <section id="stack" className="scroll-mt-24 space-y-10">
      <Reveal direction="up" delay={50}>
        <div className="border-b border-[#1f293d] pb-4">
          <div className="text-[11px] font-mono text-sky-400 tracking-wider uppercase font-semibold mb-1">
            {t("stack.section_tag")}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {t("stack.title")}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-3xl leading-relaxed">
            {t("stack.subtitle")}
          </p>
        </div>
      </Reveal>

      {/* 4 Grouped Domain Columns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {groups.map((group, idx) => {
          let localizedDomain = group.domain;
          if (isEn) {
            const low = group.domain.toLowerCase();
            if (low.includes("back")) localizedDomain = "Backend & Concurrency";
            else if (low.includes("front")) localizedDomain = "Frontend & Interfaces";
            else if (low.includes("dado") || low.includes("data")) localizedDomain = "Data & Messaging";
            else if (low.includes("infra") || low.includes("cloud")) localizedDomain = "Infrastructure & Cloud";
          }

          return (
            <Reveal key={group.domain + idx} direction="up" delay={100 + idx * 50}>
              <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] hover:border-slate-700 p-6 flex flex-col justify-between space-y-5 h-full transition-all duration-300 hover:-translate-y-1 hover:shadow-xl shadow-md">
                <div className="space-y-4">
                  <div className="flex items-center gap-3 pb-3 border-b border-[#1f293d]">
                    <div className="p-2.5 rounded-xl bg-[#07090e] border border-slate-800">
                      {getDomainIcon(group.domain)}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white tracking-tight">
                        {localizedDomain}
                      </h3>
                      <span className="text-[10px] font-mono text-slate-500">
                        {group.items.length} tecnologias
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

                <div className="pt-2 border-t border-slate-800/60 text-[10px] font-mono text-slate-500 flex items-center justify-between">
                  <span>Domínio verificado</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
