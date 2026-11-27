import test, { describe, it } from "node:test";
import assert from "node:assert/strict";
import type * as DiagramModuleTypes from "../src/lib/project-cover-diagram";

const modulePath = "../src/lib/project-cover-diagram.ts";
const {
  parseMermaidSubset,
  selectCompactSubset,
  deriveProjectCoverDiagram,
  formatNodeLabel,
}: typeof DiagramModuleTypes = await import(modulePath);

const TOO_MANY_BOTS_MERMAID = `flowchart TD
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

const PROJETO_AURA_MERMAID = `flowchart TD
  PublicData["Fontes Públicas (ANAC / Regras)"] --> IngestSynth["Ingestão e Base Sintética"]
  IngestSynth --> DbtLayer["dbt (Curated -> Analytics)"]
  DbtLayer --> MlEngine["ML (CLV, Churn, SHAP, Fairness, Impact)"]
  MlEngine --> AgentCore["Aura Concierge (ReAct + RAG + SafetyEngine)"]
  AgentCore --> NextCockpit["Cockpit Next.js 15 (API Routes + UI)"]
  AgentCore --> StreamlitLegacy["Streamlit Legado (Arquivado)"]`;

describe("Project Cover Diagram Generator (Correction Suite)", () => {
  describe("AR-002 & AR-006: Fail-Closed Grammar & Bounded Ceilings", () => {
    it("rejects RL and BT headers honestly (no false mapping)", () => {
      assert.strictEqual(
        parseMermaidSubset("flowchart RL\n A --> B"),
        null,
        "Must return null for RL"
      );
      assert.strictEqual(
        parseMermaidSubset("flowchart BT\n A --> B"),
        null,
        "Must return null for BT"
      );
    });

    it("rejects diagrams exceeding character or line ceilings", () => {
      const hugeChars = "flowchart TD\n" + "A --> B\n".repeat(400);
      assert.strictEqual(parseMermaidSubset(hugeChars), null, "Must fail closed on oversized input");

      const tooManyLines = "flowchart TD\n" + Array.from({ length: 50 }, (_, i) => `N${i} --> N${i + 1}`).join("\n");
      assert.strictEqual(parseMermaidSubset(tooManyLines), null, "Must fail closed on line count ceiling");
    });

    it("rejects genuine excess of nodes (> 20) or edges (> 30)", () => {
      // 21 distinct nodes
      const tooManyNodes = "flowchart TD\n" + Array.from({ length: 21 }, (_, i) => `A${i} --> B`).join("\n");
      assert.strictEqual(parseMermaidSubset(tooManyNodes), null, "Must fail closed on > 20 nodes");

      // 31 distinct edges
      const tooManyEdges = "flowchart TD\n" + Array.from({ length: 31 }, (_, i) => `A --> B${i}`).join("\n");
      assert.strictEqual(parseMermaidSubset(tooManyEdges), null, "Must fail closed on > 30 edges");
    });

    it("correctly updates existing bare ID node labels through cap without increasing count", () => {
      const chartWithUpdates = `flowchart TD
        Router --> NewCore
        Router["API Gateway"]
        NewCore["Core Service"]`;

      const parsed = parseMermaidSubset(chartWithUpdates);
      assert.ok(parsed);
      assert.strictEqual(parsed.nodes.size, 2);
      assert.strictEqual(parsed.nodes.get("Router")?.label, "API Gateway");
      assert.strictEqual(parsed.nodes.get("NewCore")?.label, "Core Service");
    });

    it("does not swallow node IDs starting with directive prefixes like Click or Style", () => {
      const chartWithDirectiveNames = `flowchart TD
        Click["Click Handler"] --> Style["Style Engine"]
        Style --> Core["Core"]`;

      const parsed = parseMermaidSubset(chartWithDirectiveNames);
      assert.ok(parsed, "Must parse nodes named Click and Style");
      assert.strictEqual(parsed.nodes.size, 3);
      assert.strictEqual(parsed.nodes.get("Click")?.label, "Click Handler");
      assert.strictEqual(parsed.nodes.get("Style")?.label, "Style Engine");
      assert.strictEqual(parsed.edges.length, 2);
    });

    it("rejects unquoted labels with nested opening brackets", () => {
      const malformedBracket = `flowchart TD
        A[invalid [bracket] --> B`;
      assert.strictEqual(parseMermaidSubset(malformedBracket), null, "Must reject nested opening [");
    });

    it("rejects ambiguous circle connectors and unknown syntax statements", () => {
      const circleConnector = `flowchart TD
        A o--o B
        B --> C`;
      assert.strictEqual(parseMermaidSubset(circleConnector), null, "Must fail closed on unsupported circle connectors");

      const unknownSyntax = `flowchart TD
        A --> B
        stateDiagram-v2`;
      assert.strictEqual(parseMermaidSubset(unknownSyntax), null, "Must fail closed on unrecognized statement");
    });

    it("rejects diagrams with zero edges", () => {
      const noEdges = `flowchart TD
        NodeA["Solo Node"]`;
      assert.strictEqual(parseMermaidSubset(noEdges), null, "Must fail closed when no edges exist");
    });
  });

  describe("AR-006 part 1: Self-Loops and Unique Endpoints", () => {
    it("safely handles self-loop edges without creating [A,A] single box inward arrow", () => {
      const selfLoopChart = `flowchart TD
        A["Single Box"] --> A["Single Box"]
        B["Isolated"]`;

      const parsed = parseMermaidSubset(selfLoopChart);
      assert.ok(parsed);

      const subset = selectCompactSubset(parsed, 3);
      // Because the only edge is a self loop A->A, there are no valid contiguous distinct edges
      assert.strictEqual(subset.selectedNodes.length, 0);
      assert.strictEqual(subset.selectedEdges.length, 0);

      // deriveProjectCoverDiagram safely falls back to stack or single_node
      const diagram = deriveProjectCoverDiagram({
        mermaidDiagram: selfLoopChart,
        stack: ["Node.js"],
        title: "Self Loop Project",
        slug: "self-loop",
      });

      assert.strictEqual(diagram.sourceType, "stack", "Must safely fall back when only self-loops exist");
    });
  });

  describe("Real Mermaid Extraction: TooManyBots & PROJETO-AURA", () => {
    it("extracts a truthful 2-3 node linear segment for TooManyBots_Interpreter", () => {
      const parsed = parseMermaidSubset(TOO_MANY_BOTS_MERMAID);
      assert.ok(parsed);
      assert.strictEqual(parsed.direction, "TD");

      const subset = selectCompactSubset(parsed, 3);
      assert.ok(subset.selectedNodes.length >= 2 && subset.selectedNodes.length <= 3);

      // Verify every edge is a direct source edge
      const sourceEdgeSet = new Set(parsed.edges.map((e) => `${e.from}->${e.to}`));
      for (const edge of subset.selectedEdges) {
        assert.ok(sourceEdgeSet.has(`${edge.from}->${edge.to}`), `Edge ${edge.from}->${edge.to} must be in source`);
      }

      // Check full diagram layout
      const diagram = deriveProjectCoverDiagram({
        mermaidDiagram: TOO_MANY_BOTS_MERMAID,
        title: "TooManyBots_Interpreter",
        slug: "TooManyBots_Interpreter",
        aspectRatio: "video",
      });

      assert.strictEqual(diagram.sourceType, "mermaid");
      assert.strictEqual(diagram.direction, "TD");
      assert.strictEqual(diagram.badgeKey, "cover.architecture_preview");
      assert.ok(diagram.nodes.length >= 2 && diagram.nodes.length <= 3);

      // Verify mobile clearance: lowest node must be <= 196 in 270 (guaranteeing physical gap to badges)
      const lowestNodeBottom = Math.max(...diagram.nodes.map((n) => n.y + n.height));
      assert.ok(
        lowestNodeBottom <= 196,
        `Lowest node bottom (${lowestNodeBottom}) must be <= 196 to guarantee gap to badges on mobile`
      );

      // AR-005: Raw labels preserved for accessibility
      assert.ok(diagram.nodes.every((n) => typeof n.rawLabel === "string" && n.rawLabel.length > 0));
    });

    it("extracts a truthful 2-3 node linear segment for PROJETO-AURA", () => {
      const parsed = parseMermaidSubset(PROJETO_AURA_MERMAID);
      assert.ok(parsed);

      const subset = selectCompactSubset(parsed, 3);
      assert.ok(subset.selectedNodes.length >= 2 && subset.selectedNodes.length <= 3);

      const sourceEdgeSet = new Set(parsed.edges.map((e) => `${e.from}->${e.to}`));
      for (const edge of subset.selectedEdges) {
        assert.ok(sourceEdgeSet.has(`${edge.from}->${edge.to}`));
      }

      const diagram = deriveProjectCoverDiagram({
        mermaidDiagram: PROJETO_AURA_MERMAID,
        title: "Projeto Aura",
        slug: "PROJETO-AURA",
        aspectRatio: "wide",
      });

      assert.strictEqual(diagram.sourceType, "mermaid");
      assert.ok(diagram.nodes.length >= 2 && diagram.nodes.length <= 3);

      // Verify safe bounds in wide hero
      const lowestNodeBottom = Math.max(...diagram.nodes.map((n) => n.y + n.height));
      assert.ok(lowestNodeBottom <= 196);
    });
  });

  describe("AR-003: Non-Overlapping Linear Geometry", () => {
    it("ensures LR horizontal segments have strictly monotonic non-overlapping boxes", () => {
      const lrMermaid = `flowchart LR
        A["Gateway"] --> B["Sidecar"]
        B --> C["Policy"]`;

      const diagram = deriveProjectCoverDiagram({
        mermaidDiagram: lrMermaid,
        title: "Sentinel",
        slug: "sentinel",
        aspectRatio: "video",
      });

      assert.strictEqual(diagram.direction, "LR");
      assert.strictEqual(diagram.nodes.length, 3);

      // Check strictly monotonic X positions (no overlapping boxes)
      for (let i = 0; i < diagram.nodes.length - 1; i++) {
        const curr = diagram.nodes[i];
        const next = diagram.nodes[i + 1];
        assert.ok(
          curr.x + curr.width < next.x,
          `Box ${curr.id} (right: ${curr.x + curr.width}) must not overlap box ${next.id} (left: ${next.x})`
        );
      }
    });

    it("ensures TD vertical segments have strictly monotonic non-overlapping boxes with gap to badges", () => {
      const tdMermaid = `flowchart TD
        A["Client"] --> B["Server"]
        B --> C["Database"]`;

      const diagram = deriveProjectCoverDiagram({
        mermaidDiagram: tdMermaid,
        title: "App",
        slug: "app",
        aspectRatio: "video",
      });

      assert.strictEqual(diagram.direction, "TD");
      assert.strictEqual(diagram.nodes.length, 3);

      for (let i = 0; i < diagram.nodes.length - 1; i++) {
        const curr = diagram.nodes[i];
        const next = diagram.nodes[i + 1];
        assert.ok(
          curr.y + curr.height < next.y,
          `Box ${curr.id} (bottom: ${curr.y + curr.height}) must not overlap box ${next.id} (top: ${next.y})`
        );
      }

      // Safe bounds check
      assert.ok(diagram.nodes[0].y >= 54, "Top node must be below top badge");
      assert.ok(diagram.nodes[2].y + diagram.nodes[2].height <= 196, "Bottom node must have gap to bottom badges");
    });
  });

  describe("AR-004: Label Formatting & Word Order", () => {
    it("preserves verbatim word order and clips long labels safely", () => {
      const l1 = formatNodeLabel("WhatsApp (Baileys)");
      assert.strictEqual(l1.title, "WhatsApp");

      const l2 = formatNodeLabel("Motor de Fluxos (.tmb) e Comandos");
      assert.strictEqual(l2.title, "Motor de Fluxos");

      const l3 = formatNodeLabel("API Gateway Microservice Component");
      assert.ok(l3.title.startsWith("API Gateway"));
      assert.ok(l3.title.length <= 20);
    });
  });

  describe("AR-005: Fallbacks and Accessible Raw Labels", () => {
    it("falls back to stack topology with associative lines (no arrows) and preserves untruncated rawLabel", () => {
      const longTech = "Supercalifragilistic Framework";
      const diagram = deriveProjectCoverDiagram({
        mermaidDiagram: null,
        stack: ["TypeScript", "React", longTech],
        title: "Custom Project",
        slug: "custom",
      });

      assert.strictEqual(diagram.sourceType, "stack");
      assert.strictEqual(diagram.badgeKey, "cover.stack_topology");
      assert.strictEqual(diagram.nodes[0].id, "project_center");
      for (const e of diagram.edges) {
        assert.strictEqual(e.style, "dotted");
      }

      // Raw labels must be untruncated for accessibility
      const techNode = diagram.nodes.find((n) => n.id === "stack_2");
      assert.ok(techNode);
      assert.strictEqual(techNode.rawLabel, longTech, "rawLabel must remain untruncated for aria-label");
      assert.ok(techNode.title.endsWith("…"), "Visual title is clipped cleanly");
    });

    it("falls back to single node when empty", () => {
      const diagram = deriveProjectCoverDiagram({
        mermaidDiagram: "",
        stack: [],
        title: "Solo",
        slug: "solo",
      });

      assert.strictEqual(diagram.sourceType, "single_node");
      assert.strictEqual(diagram.badgeKey, "cover.single_node");
      assert.strictEqual(diagram.nodes.length, 1);
      assert.strictEqual(diagram.edges.length, 0);
    });
  });
});
