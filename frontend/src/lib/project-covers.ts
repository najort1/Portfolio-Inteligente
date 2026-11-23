/**
 * Curated, high-fidelity thematic visual cover assets for engineering projects.
 * Maps project slugs and architectural domains to optimized Unsplash CDN imagery.
 */

export interface ProjectCoverMeta {
  url: string;
  alt: string;
  category: string;
  gradient: string;
}

export const DEFAULT_PROJECT_COVER: ProjectCoverMeta = {
  url: "/images/default-project-cover.png",
  alt: "Visão técnica e arquitetura de engenharia de software e sistemas de alta performance",
  category: "Engenharia de Software & Sistemas",
  gradient: "from-sky-950/40 via-slate-900/60 to-[#07090e]",
};

const PROJECT_COVERS_MAP: Record<string, ProjectCoverMeta> = {
  "aurora-event-engine": {
    url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80",
    alt: "Fluxo abstrato de luzes e partículas neon representando processamento de eventos concorrente de alta velocidade",
    category: "Event-Driven & Concorrência",
    gradient: "from-sky-600/40 via-indigo-900/50 to-[#07090e]",
  },
  "sentinel-guard-mesh": {
    url: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80",
    alt: "Malha geométrica de segurança digital e criptografia em camadas",
    category: "Zero-Trust & Segurança",
    gradient: "from-emerald-600/40 via-slate-900/60 to-[#07090e]",
  },
  "pulse-metric-stream": {
    url: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80",
    alt: "Telemetria e ondas de dados em tempo real com alta taxa de amostragem",
    category: "Observabilidade & Alta Vazão",
    gradient: "from-cyan-600/40 via-blue-900/50 to-[#07090e]",
  },
  "legacy-bank-migration": {
    url: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80",
    alt: "Estrutura arquitetural enterprise moderna representando migração de sistemas bancários",
    category: "Enterprise & Resiliência",
    gradient: "from-amber-600/40 via-slate-900/60 to-[#07090e]",
  },
};

const GENERIC_FALLBACKS: ProjectCoverMeta[] = [
  {
    url: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80",
    alt: "Rede global de servidores e topologia de nuvem distribuída",
    category: "Cloud & Sistemas Distribuídos",
    gradient: "from-sky-600/30 via-indigo-950/60 to-[#07090e]",
  },
  {
    url: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80",
    alt: "Circuito microeletrônico e processador de baixa latência",
    category: "Alta Performance & Hardware",
    gradient: "from-purple-600/30 via-slate-950/60 to-[#07090e]",
  },
  {
    url: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80",
    alt: "Código fonte moderno de alta fidelidade em monitor escuro",
    category: "Fullstack & Engenharia",
    gradient: "from-blue-600/30 via-slate-950/60 to-[#07090e]",
  },
  {
    url: "https://images.unsplash.com/photo-1677442136019-21780efad99a?auto=format&fit=crop&w=1200&q=80",
    alt: "Rede neural e geometria generativa de inteligência artificial",
    category: "Engenharia de IA & LLMs",
    gradient: "from-emerald-600/30 via-indigo-950/60 to-[#07090e]",
  },
];

export function getProjectCover(
  slug?: string | null,
  primaryLanguage?: string | null,
  stack: string[] = []
): ProjectCoverMeta {
  const normalizedSlug = (slug || "").toLowerCase().trim();

  if (!normalizedSlug) {
    return DEFAULT_PROJECT_COVER;
  }

  // 1. Direct slug match
  if (PROJECT_COVERS_MAP[normalizedSlug]) {
    return PROJECT_COVERS_MAP[normalizedSlug];
  }

  // 2. Partial keyword matching
  if (normalizedSlug.includes("aurora") || normalizedSlug.includes("event") || normalizedSlug.includes("stream")) {
    return PROJECT_COVERS_MAP["aurora-event-engine"];
  }
  if (normalizedSlug.includes("sentinel") || normalizedSlug.includes("guard") || normalizedSlug.includes("security") || normalizedSlug.includes("auth")) {
    return PROJECT_COVERS_MAP["sentinel-guard-mesh"];
  }
  if (normalizedSlug.includes("pulse") || normalizedSlug.includes("metric") || normalizedSlug.includes("telemetry")) {
    return PROJECT_COVERS_MAP["pulse-metric-stream"];
  }
  if (normalizedSlug.includes("bank") || normalizedSlug.includes("finance") || normalizedSlug.includes("legacy") || normalizedSlug.includes("migration")) {
    return PROJECT_COVERS_MAP["legacy-bank-migration"];
  }

  // 3. Stack / Language based fallbacks
  const lowerLang = (primaryLanguage || "").toLowerCase();
  const lowerStack = stack.map((s) => s.toLowerCase());

  if (lowerLang.includes("python") || lowerStack.some((s) => s.includes("ai") || s.includes("torch") || s.includes("fastapi"))) {
    return GENERIC_FALLBACKS[3]; // AI / Python
  }
  if (lowerLang.includes("typescript") || lowerLang.includes("javascript") || lowerStack.includes("react") || lowerStack.includes("next.js")) {
    return GENERIC_FALLBACKS[2]; // TypeScript
  }
  if (lowerLang.includes("go") || lowerLang.includes("rust") || lowerStack.includes("docker") || lowerStack.includes("kubernetes")) {
    return GENERIC_FALLBACKS[0]; // Cloud / Distributed
  }

  // 4. Fallback principal
  return DEFAULT_PROJECT_COVER;
}
