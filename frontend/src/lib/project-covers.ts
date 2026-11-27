export interface ProjectCoverMeta {
  url: string;
  alt: string;
  category: string;
  gradient: string;
}

const BANK_MIGRATION_COVER: ProjectCoverMeta = {
  url: "/images/project-covers/bank-migration.png",
  alt: "Diagrama de migração bancária: roteamento entre mainframe e microsserviços, com replicação Debezium para PostgreSQL",
  category: "Enterprise & Resiliência",
  gradient: "from-amber-950/40 via-slate-900/60 to-[#07090e]",
};

const GENERIC_FALLBACKS = {
  distributedTelemetry: {
    url: "/images/project-covers/distributed-telemetry.png",
    alt: "Diagrama ilustrativo: OpenTelemetry coleta métricas e traces de serviços para um painel de saúde",
    category: "Observabilidade & Sistemas Distribuídos",
    gradient: "from-sky-950/40 via-slate-900/60 to-[#07090e]",
  },
  apiThroughput: {
    url: "/images/project-covers/api-throughput.png",
    alt: "Diagrama ilustrativo: o gateway roteia requisições ao serviço, que consulta cache e banco de dados",
    category: "APIs & Engenharia de Software",
    gradient: "from-indigo-950/40 via-slate-900/60 to-[#07090e]",
  },
} satisfies Record<string, ProjectCoverMeta>;

export const DEFAULT_PROJECT_COVER: ProjectCoverMeta = GENERIC_FALLBACKS.distributedTelemetry;

const PROJECT_COVERS_MAP: Record<string, ProjectCoverMeta> = {
  "legacy-bank-core-migration": BANK_MIGRATION_COVER,
  "legacy-bank-migration": BANK_MIGRATION_COVER,
  "aurora-event-engine": {
    url: "/images/project-covers/event-pipeline.png",
    alt: "Diagrama do pipeline Aurora: FastAPI, outbox em PostgreSQL, relay para Kafka e deduplicação no Redis",
    category: "Event-Driven & Concorrência",
    gradient: "from-sky-950/40 via-slate-900/60 to-[#07090e]",
  },
  "sentinel-guard-mesh": {
    url: "/images/project-covers/policy-mesh.png",
    alt: "Diagrama do Sentinel: Envoy consulta o sidecar, que avalia políticas com OPA em Wasm e sincroniza com o servidor de políticas",
    category: "Zero-Trust & Segurança",
    gradient: "from-emerald-950/40 via-slate-900/60 to-[#07090e]",
  },
  "pulse-metric-stream": {
    url: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80",
    alt: "Painel de análise de métricas com gráficos",
    category: "Observabilidade & Alta Vazão",
    gradient: "from-cyan-600/40 via-blue-900/50 to-[#07090e]",
  },
  // Technical themes for new catalogue entries without a dedicated cover.
  "distributed-telemetry": GENERIC_FALLBACKS.distributedTelemetry,
  "api-throughput": GENERIC_FALLBACKS.apiThroughput,
};

export function getDedicatedProjectCover(slug?: string | null): ProjectCoverMeta | null {
  const normalizedSlug = (slug || "").toLowerCase().trim();
  if (
    normalizedSlug === "legacy-bank-core-migration" ||
    normalizedSlug === "legacy-bank-migration" ||
    normalizedSlug === "aurora-event-engine" ||
    normalizedSlug === "sentinel-guard-mesh" ||
    normalizedSlug === "pulse-metric-stream"
  ) {
    return PROJECT_COVERS_MAP[normalizedSlug] ?? null;
  }
  return null;
}

export function getProjectCover(
  slug?: string | null,
  primaryLanguage?: string | null,
  stack: string[] = []
): ProjectCoverMeta {
  const normalizedSlug = (slug || "").toLowerCase().trim();

  if (!normalizedSlug) {
    return DEFAULT_PROJECT_COVER;
  }

  // Prefer an exact project or theme match before falling back to keywords.
  if (Object.prototype.hasOwnProperty.call(PROJECT_COVERS_MAP, normalizedSlug)) {
    return PROJECT_COVERS_MAP[normalizedSlug];
  }

  if (/pulse|metric/.test(normalizedSlug)) {
    return PROJECT_COVERS_MAP["pulse-metric-stream"];
  }
  if (/aurora|event|stream/.test(normalizedSlug)) {
    return PROJECT_COVERS_MAP["aurora-event-engine"];
  }
  if (/sentinel|guard|security|auth/.test(normalizedSlug)) {
    return PROJECT_COVERS_MAP["sentinel-guard-mesh"];
  }
  if (/bank|finance|legacy|migration/.test(normalizedSlug)) {
    return BANK_MIGRATION_COVER;
  }
  if (/telemetry|observability|distributed/.test(normalizedSlug)) {
    return GENERIC_FALLBACKS.distributedTelemetry;
  }

  const lowerLang = (primaryLanguage || "").toLowerCase();
  const lowerStack = stack.map((s) => s.toLowerCase());

  if (
    /(?:^|-)api(?:-|$)|gateway|throughput/.test(normalizedSlug) ||
    /^(?:typescript|javascript|python)$/.test(lowerLang) ||
    lowerStack.some((tech) => /^(?:react|next\.js|fastapi)$/.test(tech))
  ) {
    return GENERIC_FALLBACKS.apiThroughput;
  }

  return DEFAULT_PROJECT_COVER;
}
