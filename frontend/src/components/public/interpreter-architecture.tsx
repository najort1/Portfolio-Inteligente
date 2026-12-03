"use client";

import { useId } from "react";

const interpreterChart = `flowchart TD
WA["WhatsApp (Baileys)"] --> IN["Ingestão e Filas (engine)"]
IN --> PARSERS["Parsers e Resolvers (engine/resolvers)"]
PARSERS --> FLOW["Motor de Fluxos (.tmb) e Comandos"]
FLOW --> OUT["Envio e Guardas (sender / outboundGuard)"]
OUT --> WA
FLOW --> DB["Camada de Dados (SQLite / db)"]
FUN["Módulo Fun (Jogos e Economia)"] --> FUNDB["SQLite Fun (fun/db)"]
FUN --> WA
DB --> DASH["Dashboard e WebSockets (dashboard / tmb_dashboard)"]
FUN --> FUNDASH["Painel Web Fun (fun_dashboard)"]`;

export function matchesInterpreterArchitecture(chart: string) {
  return chart.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).join("\n") === interpreterChart;
}

const labels = {
  WA: { name: ["WhatsApp"], details: ["Baileys"] },
  IN: { name: ["Ingestão e Filas"], details: ["engine"] },
  PARSERS: { name: ["Parsers e Resolvers"], details: ["engine/resolvers"] },
  FLOW: { name: ["Motor de Fluxos", "e Comandos"], details: [".tmb"] },
  OUT: { name: ["Envio e Guardas"], details: ["sender", "outboundGuard"] },
  DB: { name: ["Camada de Dados"], details: ["SQLite / db"] },
  DASH: { name: ["Dashboard e", "WebSockets"], details: ["dashboard", "tmb_dashboard"] },
  FUN: { name: ["Módulo Fun"], details: ["Jogos e Economia"] },
  FUNDB: { name: ["SQLite Fun"], details: ["fun/db"] },
  FUNDASH: { name: ["Painel Web Fun"], details: ["fun_dashboard"] },
} satisfies Record<string, { name: string[]; details: string[] }>;

type Node = keyof typeof labels;
type Bounds = [x: number, y: number, width: number, height: number];
type Edge =
  | "FUN-FUNDB" | "FUN-FUNDASH" | "FUN-WA"
  | "WA-IN" | "IN-PARSERS" | "PARSERS-FLOW"
  | "FLOW-OUT" | "OUT-WA" | "FLOW-DB" | "DB-DASH";

interface DiagramLayout {
  width: number;
  height: number;
  boxes: Record<Node, Bounds>;
  edges: Record<Edge, string>;
}

const desktop: DiagramLayout = {
  width: 1018,
  height: 328,
  boxes: {
    FUN: [24, 20, 170, 54],
    FUNDB: [224, 20, 170, 54],
    FUNDASH: [424, 20, 170, 54],
    WA: [24, 132, 170, 60],
    IN: [224, 132, 170, 60],
    PARSERS: [424, 132, 170, 60],
    FLOW: [624, 132, 170, 60],
    DB: [824, 132, 170, 60],
    OUT: [624, 226, 170, 70],
    DASH: [824, 226, 170, 82],
  },
  edges: {
    "FUN-FUNDB": "M194 47 H224",
    "FUN-FUNDASH": "M151 74 V93 Q151 101 159 101 H501 Q509 101 509 93 V74",
    "FUN-WA": "M109 74 V132",
    "WA-IN": "M194 162 H224",
    "IN-PARSERS": "M394 162 H424",
    "PARSERS-FLOW": "M594 162 H624",
    "FLOW-OUT": "M709 192 V226",
    "OUT-WA": "M624 258 H123 Q109 258 109 244 V192",
    "FLOW-DB": "M794 162 H824",
    "DB-DASH": "M909 192 V226",
  },
};

const mobile: DiagramLayout = {
  width: 330,
  height: 696,
  boxes: {
    FUN: [92, 12, 146, 56],
    FUNDB: [18, 94, 138, 56],
    FUNDASH: [174, 94, 138, 56],
    WA: [92, 178, 146, 56],
    IN: [92, 260, 146, 56],
    PARSERS: [92, 342, 146, 56],
    FLOW: [92, 424, 146, 60],
    OUT: [18, 520, 138, 70],
    DB: [174, 520, 138, 60],
    DASH: [174, 606, 138, 78],
  },
  edges: {
    "FUN-FUNDB": "M128 68 V74 Q128 81 121 81 H94 Q87 81 87 88 V94",
    "FUN-FUNDASH": "M202 68 V74 Q202 81 209 81 H236 Q243 81 243 88 V94",
    "FUN-WA": "M165 68 V178",
    "WA-IN": "M165 234 V260",
    "IN-PARSERS": "M165 316 V342",
    "PARSERS-FLOW": "M165 398 V424",
    "FLOW-OUT": "M128 484 V494 Q128 502 120 502 H95 Q87 502 87 510 V520",
    "OUT-WA": "M18 555 H15 Q7 555 7 547 V215 Q7 206 16 206 H92",
    "FLOW-DB": "M202 484 V494 Q202 502 210 502 H235 Q243 502 243 510 V520",
    "DB-DASH": "M243 580 V606",
  },
};

function ArchitectureSvg({
  layout,
  className,
  accessibleName,
  accessibleDescription,
}: {
  layout: DiagramLayout;
  className: string;
  accessibleName: string;
  accessibleDescription: string;
}) {
  const id = useId();
  const marker = `${id}-arrow`;

  return (
    <svg viewBox={`0 0 ${layout.width} ${layout.height}`} className={className} role="img" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}>
      <title id={`${id}-title`}>{accessibleName}</title>
      <desc id={`${id}-description`}>{accessibleDescription}</desc>
      <defs>
        <marker id={marker} viewBox="0 0 7 7" refX="6.5" refY="3.5" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto">
          <path d="M0 0 L7 3.5 L0 7 Z" fill="var(--muted)" />
        </marker>
      </defs>
      <g fill="none" stroke="var(--muted)" strokeWidth="1.25">
        {Object.entries(layout.edges).map(([edge, path]) => (
          <path key={edge} data-edge={edge} d={path} markerEnd={`url(#${marker})`} />
        ))}
      </g>
      {Object.entries(layout.boxes).map(([node, [x, y, width, height]]) => {
        const label = labels[node as Node];
        const lineHeight = 16;
        const labelHeight = (label.name.length + label.details.length - 1) * lineHeight;
        return (
          <g key={node} data-node={node}>
            <rect x={x} y={y} width={width} height={height} rx="7" fill="var(--card)" stroke="var(--border)" />
            <text x={x + width / 2} y={y + (height - labelHeight) / 2} textAnchor="middle" dominantBaseline="central">
              {label.name.map((line, index) => (
                <tspan key={line} x={x + width / 2} dy={index === 0 ? 0 : lineHeight} fontSize="14" fontWeight="600" fill="var(--foreground)">{line}</tspan>
              ))}
              {label.details.map((line) => (
                <tspan key={line} x={x + width / 2} dy={lineHeight} fontSize="14" fill="var(--muted)">{line}</tspan>
              ))}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function InterpreterArchitecture({ isEn }: { isEn: boolean }) {
  const accessibleName = isEn ? "TooManyBots Interpreter flow" : "Fluxo do TooManyBots Interpreter";
  const accessibleDescription = isEn
    ? "WhatsApp messages move through ingestion and queues, parsers and resolvers, then the flow and command engine. The engine sends responses back to WhatsApp and writes to SQLite, which feeds the WebSockets dashboard. The Fun module connects to WhatsApp, its own SQLite database, and its web dashboard."
    : "As mensagens do WhatsApp passam pela ingestão e filas, pelos parsers e resolvers e pelo motor de fluxos e comandos. O motor envia respostas ao WhatsApp e grava no SQLite, que alimenta o dashboard com WebSockets. O módulo Fun se conecta ao WhatsApp, ao próprio banco SQLite e ao seu painel web.";

  return (
    <>
      <ArchitectureSvg layout={desktop} accessibleName={accessibleName} accessibleDescription={accessibleDescription} className="mx-auto hidden h-auto w-full max-w-[1018px] lg:block" />
      <ArchitectureSvg layout={mobile} accessibleName={accessibleName} accessibleDescription={accessibleDescription} className="mx-auto block h-auto w-full max-w-[330px] lg:hidden" />
    </>
  );
}
