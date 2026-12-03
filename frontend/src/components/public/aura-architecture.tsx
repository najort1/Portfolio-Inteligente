import { ArrowDown, ArrowRight, Boxes, BrainCircuit, Database, FileInput, Monitor, ShieldCheck } from "lucide-react";

const componentStyles = {
  source: { Icon: FileInput, color: "text-amber-200" },
  service: { Icon: Boxes, color: "text-teal-200" },
  model: { Icon: BrainCircuit, color: "text-violet-200" },
  storage: { Icon: Database, color: "text-sky-200" },
  application: { Icon: Monitor, color: "text-blue-200" },
  agent: { Icon: ShieldCheck, color: "text-emerald-200" },
};

type ComponentKind = keyof typeof componentStyles;
type Step = [ComponentKind, name: string, detail: string];

interface DiagramPath {
  title: string;
  summary: string;
  steps: Step[];
}

const paths = {
  pt: [
    {
      title: "Preparação offline",
      summary: "Fontes públicas calibram a base sintética usada para gerar os resultados analíticos.",
      steps: [
        ["source", "Dados de entrada", "Agregados ANAC e população sintética"],
        ["service", "Transformações", "DuckDB e dbt com corte temporal"],
        ["model", "Modelos de retenção", "CLV, evasão e explicações SHAP"],
        ["storage", "Camada analítica", "Indicadores e recomendações em Parquet"],
      ],
    },
    {
      title: "Consulta analítica",
      summary: "O cockpit lê os artefatos para montar a carteira e a visão de cliente.",
      steps: [
        ["application", "Cockpit Next.js", "Rotas de carteira e cliente"],
        ["storage", "Parquet analítico", "Scores, histórico e fatores das previsões"],
      ],
    },
    {
      title: "Chat e registro de decisões",
      summary: "O agente consulta regras versionadas por RAG. As ferramentas passam pelo SafetyEngine antes de registrar uma decisão.",
      steps: [
        ["application", "Chat do cockpit", "Rota /api/concierge/chat"],
        ["service", "Ponte Python", "Processo assíncrono"],
        ["agent", "Aura Concierge", "Ferramentas, RAG e alçadas"],
        ["storage", "Diário de decisões", "decisions.jsonl"],
      ],
    },
  ],
  en: [
    {
      title: "Offline preparation",
      summary: "Public sources calibrate the synthetic dataset used to generate the analytics output.",
      steps: [
        ["source", "Input data", "ANAC aggregates and synthetic population"],
        ["service", "Transformations", "DuckDB and dbt with a time cutoff"],
        ["model", "Retention models", "CLV, churn, and SHAP explanations"],
        ["storage", "Analytics layer", "Indicators and recommendations in Parquet"],
      ],
    },
    {
      title: "Analytics reads",
      summary: "The cockpit reads the artifacts to build portfolio and customer views.",
      steps: [
        ["application", "Next.js cockpit", "Portfolio and customer routes"],
        ["storage", "Analytics Parquet", "Scores, history, and forecast factors"],
      ],
    },
    {
      title: "Chat and decision logging",
      summary: "The agent retrieves versioned rules with RAG. Tools go through SafetyEngine before a decision is recorded.",
      steps: [
        ["application", "Cockpit chat", "/api/concierge/chat route"],
        ["service", "Python bridge", "Asynchronous process"],
        ["agent", "Aura Concierge", "Tools, RAG, and autonomy levels"],
        ["storage", "Decision log", "decisions.jsonl"],
      ],
    },
  ],
} satisfies Record<"pt" | "en", DiagramPath[]>;

export function AuraArchitecture({ isEn }: { isEn: boolean }) {
  return (
    <figure id="case-diagram" className="mt-6 min-w-0 scroll-mt-24 rounded-2xl bg-[var(--card)] p-4 sm:p-6">
      <figcaption className="text-base font-semibold text-[var(--foreground)]">
        {isEn ? "Aura architecture diagram" : "Diagrama de arquitetura do Aura"}
      </figcaption>
      <div className="mt-6 space-y-7">
        {(isEn ? paths.en : paths.pt).map((path) => (
          <div key={path.title}>
            <h3 className="text-sm font-semibold text-[var(--primary)]">{path.title}</h3>
            <ol className={`mt-3 grid gap-x-6 gap-y-7 ${path.steps.length === 4 ? "md:grid-cols-4" : "md:grid-cols-2"}`}>
              {path.steps.map(([kind, title, detail], index) => {
                const { Icon, color } = componentStyles[kind];
                return (
                  <li key={title} className="relative min-w-0 rounded-lg bg-[var(--surface-raised)] p-3 [overflow-wrap:anywhere]">
                    {index > 0 && (
                      <>
                        <ArrowDown aria-hidden="true" className="absolute -top-6 left-1/2 h-4 w-4 -translate-x-1/2 text-[var(--muted)] md:hidden" />
                        <ArrowRight aria-hidden="true" className="absolute -left-5 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-[var(--muted)] md:block" />
                      </>
                    )}
                    <Icon aria-hidden="true" className={`mb-2 h-4 w-4 ${color}`} />
                    <span className="block text-sm font-semibold leading-snug text-[var(--foreground)]">{title}</span>
                    <span className="mt-1 block text-sm leading-snug text-[var(--muted)]">{detail}</span>
                  </li>
                );
              })}
            </ol>
            <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{path.summary}</p>
          </div>
        ))}
      </div>
    </figure>
  );
}
