/**
 * Pure bounded helper to derive compact preview diagrams for project covers.
 * Fail-closed grammar, bounded execution ceilings, and non-overlapping linear segment geometry.
 *
 * Invariants:
 * - Pure helper, zero external dependencies, 100% frontend.
 * - Narrow fail-closed subset; unsupported syntax yields honest null fallback.
 * - Entire input has strict character, line, node, and edge ceilings before processing.
 * - Rejects RL/BT (does NOT map them as LR/TD).
 * - Extracts a simple directed linear segment of 2–3 source nodes along direct source edges.
 * - Self-loops (from === to) are excluded; requires distinct endpoints.
 * - Node IDs starting with directive prefixes (Click, Style, etc.) are properly parsed.
 * - Nested opening brackets in unquoted labels are rejected.
 * - Genuine excess of nodes or edges returns null (fail closed).
 * - Preserves verbatim label word order with glyph-safe clipping; single-line legible labels.
 * - Generous safe drawing zone (y: 56–196 in 480x270) ensuring a physical gap to badges at 375px.
 */

export type DiagramSourceType = "mermaid" | "stack" | "single_node";
export type DiagramDirection = "TD" | "LR";

export interface DiagramNode {
  id: string;
  rawLabel: string;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isRoot?: boolean;
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
  style: "solid" | "dotted";
  path: string;
  labelPosition?: { x: number; y: number };
}

export interface ProjectCoverDiagramData {
  sourceType: DiagramSourceType;
  direction: DiagramDirection;
  viewBox: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  nodeCount: number;
  edgeCount: number;
  totalSourceNodes: number;
  totalSourceEdges: number;
  badgeKey: "cover.architecture_preview" | "cover.stack_topology" | "cover.single_node";
}

// Bounded ceilings to guard against pathological inputs
const MAX_MERMAID_CHARS = 2000;
const MAX_LINES = 40;
const MAX_NODES = 20;
const MAX_EDGES = 30;

interface RawNode {
  id: string;
  label: string;
}

interface RawEdge {
  from: string;
  to: string;
  label?: string;
  style: "solid" | "dotted";
}

interface ParsedMermaid {
  direction: DiagramDirection;
  nodes: Map<string, RawNode>;
  edges: RawEdge[];
}

/**
 * Format label as a legible single-line title.
 * Preserves strict word order and clips cleanly with ellipsis.
 */
export function formatNodeLabel(raw: string): { title: string } {
  const cleaned = raw.trim();
  const beforeParen = cleaned.split("(")[0].trim();
  const candidate = beforeParen.length > 0 ? beforeParen : cleaned;
  return {
    title: candidate.length > 20 ? candidate.slice(0, 19) + "…" : candidate,
  };
}

/**
 * Parse a node token strictly: ID["Label"], ID[Label], or bare ID.
 * Rejects nested opening [ in unquoted bracket matching.
 */
function parseNodeTokenStrict(token: string): RawNode | null {
  const t = token.trim();
  if (!t || t.length > 100) return null;

  // Cylinder: ID[("...")] or ID[(...)]
  const cylMatch = t.match(/^([A-Za-z0-9_]+)\[\("?([^"\[\]\)]+?)"?\)\]$/);
  if (cylMatch) {
    return { id: cylMatch[1], label: cylMatch[2].trim() };
  }

  // Quoted bracket: ID["..."]
  const quotedMatch = t.match(/^([A-Za-z0-9_]+)\["([^"]+)"\]$/);
  if (quotedMatch) {
    return { id: quotedMatch[1], label: quotedMatch[2].trim() };
  }

  // Unquoted bracket: ID[...] - strictly rejects nested opening [
  const unquotedMatch = t.match(/^([A-Za-z0-9_]+)\[([^"\[\]]+)\]$/);
  if (unquotedMatch) {
    return { id: unquotedMatch[1], label: unquotedMatch[2].trim() };
  }

  // Round label: ID("...") or ID(...) - strictly rejects nested [
  const roundMatch = t.match(/^([A-Za-z0-9_]+)\("?([^"\[\]\)]+?)"?\)$/);
  if (roundMatch) {
    return { id: roundMatch[1], label: roundMatch[2].trim() };
  }

  // Bare ID only: alphanumeric + underscore
  if (/^[A-Za-z0-9_]+$/.test(t)) {
    return { id: t, label: t };
  }

  return null;
}

/**
 * Strict fail-closed parser for Mermaid flowchart TD/TB/LR.
 * Rejects RL, BT, sequenceDiagram, pie, and any unsupported statement.
 * Guaranteed bounded cost.
 */
export function parseMermaidSubset(mermaidText?: string | null): ParsedMermaid | null {
  if (!mermaidText || typeof mermaidText !== "string") return null;
  if (mermaidText.length > MAX_MERMAID_CHARS) return null;

  const rawLines = mermaidText.split(/\r?\n/);
  if (rawLines.length > MAX_LINES) return null;

  const lines = rawLines
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("%%"));

  if (lines.length === 0) return null;

  // Header must strictly be flowchart or graph with TD, TB, or LR
  // Explicitly reject RL and BT (fail closed, no false mapping)
  const headerMatch = lines[0].match(/^(?:flowchart|graph)\s+(TD|TB|LR)\s*$/i);
  if (!headerMatch) return null;

  const dirCode = headerMatch[1].toUpperCase();
  const direction: DiagramDirection = dirCode === "LR" ? "LR" : "TD";

  const nodes = new Map<string, RawNode>();
  const edges: RawEdge[] = [];

  function registerOrUpdateNode(node: RawNode): boolean {
    if (nodes.has(node.id)) {
      // Update label if the existing one is bare ID and the new one has rich label
      const existing = nodes.get(node.id)!;
      if (existing.label === existing.id && node.label !== node.id) {
        nodes.set(node.id, node);
      }
      return true;
    }
    if (nodes.size >= MAX_NODES) {
      return false; // Genuine excess -> fail closed
    }
    nodes.set(node.id, node);
    return true;
  }

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];

    // 1. Check edge match first so node IDs like Click[...] or Style[...] are not confused with directives
    const edgeMatch = line.match(/^(.+?)\s*(?:(-->|-\.->)(?:\|([^|]+)\|)?)\s*(.+)$/);
    if (edgeMatch) {
      const leftStr = edgeMatch[1];
      const op = edgeMatch[2];
      const edgeLabel = edgeMatch[3] ? edgeMatch[3].trim() : undefined;
      const rightStr = edgeMatch[4];

      const leftNode = parseNodeTokenStrict(leftStr);
      const rightNode = parseNodeTokenStrict(rightStr);

      if (!leftNode || !rightNode) {
        return null; // Malformed node syntax -> fail closed
      }

      if (!registerOrUpdateNode(leftNode) || !registerOrUpdateNode(rightNode)) {
        return null; // Genuine excess of nodes -> fail closed
      }

      if (edges.length >= MAX_EDGES) {
        return null; // Genuine excess of edges -> fail closed
      }

      edges.push({
        from: leftNode.id,
        to: rightNode.id,
        label: edgeLabel,
        style: op === "-.->" ? "dotted" : "solid",
      });
      continue;
    }

    // 2. Check single node definition line: e.g. Node1["Label"] or Click["Action"]
    const singleNode = parseNodeTokenStrict(line);
    if (singleNode) {
      if (!registerOrUpdateNode(singleNode)) {
        return null; // Genuine excess of nodes -> fail closed
      }
      continue;
    }

    // 3. Check allowed styling directives (strict syntax, e.g. classDef name styles, style id styles)
    if (/^(?:classDef\s+[A-Za-z0-9_]+\s+|style\s+[A-Za-z0-9_]+\s+|class\s+[A-Za-z0-9_,\s]+\s+|linkStyle\s+\d+\s+)/i.test(line)) {
      continue;
    }

    // Any other line is unrecognized -> fail closed
    return null;
  }

  // Must have at least 1 edge and 2 nodes
  if (edges.length === 0 || nodes.size < 2) {
    return null;
  }

  return { direction, nodes, edges };
}

/**
 * Extract a simple directed linear segment of 2 to 3 nodes along direct source edges.
 * Deterministic, strictly bounded, and guarantees:
 * - ONLY direct edges from the source connecting DISTINCT endpoints.
 * - Zero self-loops (from === to excluded), zero back-facing edges, zero intersections.
 */
export function selectCompactSubset(parsed: ParsedMermaid, maxNodes: number = 3): {
  selectedNodes: RawNode[];
  selectedEdges: RawEdge[];
  totalSourceNodes: number;
  totalSourceEdges: number;
} {
  const allNodes = Array.from(parsed.nodes.values());
  const totalSourceNodes = allNodes.length;
  const totalSourceEdges = parsed.edges.length;

  // Filter edges to only contiguous edges with distinct endpoints
  const validEdges = parsed.edges.filter((e) => e.from !== e.to);
  if (validEdges.length === 0) {
    return { selectedNodes: [], selectedEdges: [], totalSourceNodes, totalSourceEdges };
  }

  const inDegree = new Map<string, number>();
  const outDegree = new Map<string, number>();
  const adj = new Map<string, Array<{ to: string; edge: RawEdge }>>();

  for (const n of allNodes) {
    inDegree.set(n.id, 0);
    outDegree.set(n.id, 0);
    adj.set(n.id, []);
  }

  for (const e of validEdges) {
    inDegree.set(e.to, (inDegree.get(e.to) || 0) + 1);
    outDegree.set(e.from, (outDegree.get(e.from) || 0) + 1);
    adj.get(e.from)?.push({ to: e.to, edge: e });
  }

  // Candidate start nodes: prefer lowest in-degree, then highest out-degree
  const sortedStarts = [...allNodes].sort((a, b) => {
    const inA = inDegree.get(a.id) || 0;
    const inB = inDegree.get(b.id) || 0;
    if (inA !== inB) return inA - inB;
    return (outDegree.get(b.id) || 0) - (outDegree.get(a.id) || 0);
  });

  let bestSegment: string[] = [];

  for (const start of sortedStarts) {
    const path: string[] = [start.id];
    const visited = new Set<string>([start.id]);

    let curr = start.id;
    while (path.length < maxNodes) {
      const neighbors = adj.get(curr) || [];
      const nextCand = neighbors
        .filter((item) => !visited.has(item.to))
        .sort((a, b) => (outDegree.get(b.to) || 0) - (outDegree.get(a.to) || 0))[0];

      if (!nextCand) break;
      path.push(nextCand.to);
      visited.add(nextCand.to);
      curr = nextCand.to;
    }

    if (path.length > bestSegment.length) {
      bestSegment = path;
      if (bestSegment.length >= maxNodes) break;
    }
  }

  if (bestSegment.length < 2) {
    const firstEdge = validEdges[0];
    if (firstEdge) {
      bestSegment = [firstEdge.from, firstEdge.to];
    }
  }

  if (bestSegment.length < 2) {
    return { selectedNodes: [], selectedEdges: [], totalSourceNodes, totalSourceEdges };
  }

  const selectedNodes = bestSegment.map((id) => parsed.nodes.get(id)!).filter(Boolean);

  // Keep ONLY direct source edges between adjacent nodes along the linear segment
  const selectedEdges: RawEdge[] = [];
  for (let i = 0; i < bestSegment.length - 1; i++) {
    const u = bestSegment[i];
    const v = bestSegment[i + 1];
    const directEdge = validEdges.find((e) => e.from === u && e.to === v);
    if (directEdge) {
      selectedEdges.push(directEdge);
    }
  }

  return { selectedNodes, selectedEdges, totalSourceNodes, totalSourceEdges };
}

/**
 * Layout helper for clean, non-overlapping linear segment geometry.
 * Safe bounds:
 * - 16:9 card: y in [56, 196] (leaves a clear 15px gap to card badges at 375px)
 * - 21:9 hero: y in [48, 192]
 * Single-line text centered vertically in each box.
 */
export function layoutMermaidDiagram(
  subset: { selectedNodes: RawNode[]; selectedEdges: RawEdge[]; totalSourceNodes: number; totalSourceEdges: number },
  direction: DiagramDirection,
  aspectRatio: "video" | "wide" | "hero" = "video"
): ProjectCoverDiagramData {
  const isWide = aspectRatio === "wide";
  const viewBoxWidth = isWide ? 560 : 480;
  const viewBoxHeight = isWide ? 240 : 270;
  const viewBox = `0 0 ${viewBoxWidth} ${viewBoxHeight}`;

  // Safe vertical corridor guaranteeing zero badge overlap
  const minY = isWide ? 48 : 56;
  const maxY = isWide ? 192 : 196;
  const minX = 36;
  const maxX = viewBoxWidth - 36;
  const usableWidth = maxX - minX;
  const usableHeight = maxY - minY;

  const nodeMap = new Map<string, DiagramNode>();
  const count = subset.selectedNodes.length;

  if (direction === "TD") {
    // Vertical Top-to-Bottom segment
    const nodeHeight = 30;
    const yStep = count > 1 ? (usableHeight - nodeHeight) / (count - 1) : 0;
    const nodeWidth = isWide ? 220 : 190;
    const centerX = viewBoxWidth / 2;

    subset.selectedNodes.forEach((rawNode, i) => {
      const y = count === 1 ? minY + (usableHeight - nodeHeight) / 2 : minY + i * yStep;
      const x = centerX - nodeWidth / 2;
      const { title } = formatNodeLabel(rawNode.label);

      nodeMap.set(rawNode.id, {
        id: rawNode.id,
        rawLabel: rawNode.label,
        title,
        x,
        y,
        width: nodeWidth,
        height: nodeHeight,
        isRoot: i === 0,
      });
    });
  } else {
    // Horizontal Left-to-Right segment
    const nodeHeight = 32;
    const centerY = minY + (usableHeight - nodeHeight) / 2;
    const nodeWidth = count >= 3 ? 100 : 120;
    const xStep = count > 1 ? (usableWidth - nodeWidth) / (count - 1) : 0;

    subset.selectedNodes.forEach((rawNode, i) => {
      const x = count === 1 ? minX + (usableWidth - nodeWidth) / 2 : minX + i * xStep;
      const y = centerY;
      const { title } = formatNodeLabel(rawNode.label);

      nodeMap.set(rawNode.id, {
        id: rawNode.id,
        rawLabel: rawNode.label,
        title,
        x,
        y,
        width: nodeWidth,
        height: nodeHeight,
        isRoot: i === 0,
      });
    });
  }

  // Construct straight non-intersecting edges
  const edges: DiagramEdge[] = [];

  for (const e of subset.selectedEdges) {
    const fromNode = nodeMap.get(e.from);
    const toNode = nodeMap.get(e.to);
    if (!fromNode || !toNode) continue;

    let path = "";
    let labelPos: { x: number; y: number } | undefined;

    if (direction === "TD") {
      const cx = fromNode.x + fromNode.width / 2;
      const y1 = fromNode.y + fromNode.height;
      const y2 = toNode.y;
      path = `M ${cx} ${y1} L ${cx} ${y2}`;
      labelPos = { x: cx, y: (y1 + y2) / 2 };
    } else {
      const cy = fromNode.y + fromNode.height / 2;
      const x1 = fromNode.x + fromNode.width;
      const x2 = toNode.x;
      path = `M ${x1} ${cy} L ${x2} ${cy}`;
      labelPos = { x: (x1 + x2) / 2, y: cy };
    }

    edges.push({
      from: e.from,
      to: e.to,
      label: e.label,
      style: e.style,
      path,
      labelPosition: labelPos,
    });
  }

  return {
    sourceType: "mermaid",
    direction,
    viewBox,
    nodes: Array.from(nodeMap.values()),
    edges,
    nodeCount: nodeMap.size,
    edgeCount: edges.length,
    totalSourceNodes: subset.totalSourceNodes,
    totalSourceEdges: subset.totalSourceEdges,
    badgeKey: "cover.architecture_preview",
  };
}

/**
 * Fallback association diagram from real unique stack.
 * Real project name + real unique stack items only.
 * NO ARROWS and NO invented technologies.
 */
export function layoutStackDiagram(
  stack: string[],
  projectTitle: string,
  aspectRatio: "video" | "wide" | "hero" = "video"
): ProjectCoverDiagramData {
  const isWide = aspectRatio === "wide";
  const viewBoxWidth = isWide ? 560 : 480;
  const viewBoxHeight = isWide ? 240 : 270;
  const viewBox = `0 0 ${viewBoxWidth} ${viewBoxHeight}`;

  const centerX = viewBoxWidth / 2;
  const centerY = isWide ? 120 : 126;

  const uniqueStack = Array.from(new Set(stack.map((s) => s.trim()).filter(Boolean)));
  const primaryStack = uniqueStack.slice(0, 4);

  const cleanTitle = projectTitle.trim() || "Projeto";
  const { title } = formatNodeLabel(cleanTitle);

  const centerNodeWidth = Math.min(180, Math.max(130, title.length * 9));
  const centerNodeHeight = 30;

  const nodes: DiagramNode[] = [
    {
      id: "project_center",
      rawLabel: cleanTitle,
      title,
      x: centerX - centerNodeWidth / 2,
      y: centerY - centerNodeHeight / 2,
      width: centerNodeWidth,
      height: centerNodeHeight,
      isRoot: true,
    },
  ];

  const edges: DiagramEdge[] = [];

  const slots = [
    { x: centerX - 145, y: centerY - 44 },
    { x: centerX + 145, y: centerY - 44 },
    { x: centerX - 145, y: centerY + 44 },
    { x: centerX + 145, y: centerY + 44 },
  ];

  primaryStack.forEach((tech, idx) => {
    const slot = slots[idx] || slots[0];
    const techWidth = Math.min(110, Math.max(75, tech.length * 8 + 14));
    const techHeight = 24;
    const nodeId = `stack_${idx}`;

    nodes.push({
      id: nodeId,
      rawLabel: tech,
      title: tech.length > 15 ? tech.slice(0, 14) + "…" : tech,
      x: slot.x - techWidth / 2,
      y: slot.y - techHeight / 2,
      width: techWidth,
      height: techHeight,
    });

    // Associative dotted connector (NO ARROWS)
    edges.push({
      from: "project_center",
      to: nodeId,
      style: "dotted",
      path: `M ${centerX} ${centerY} L ${slot.x} ${slot.y}`,
    });
  });

  return {
    sourceType: "stack",
    direction: "TD",
    viewBox,
    nodes,
    edges,
    nodeCount: nodes.length,
    edgeCount: edges.length,
    totalSourceNodes: nodes.length,
    totalSourceEdges: edges.length,
    badgeKey: "cover.stack_topology",
  };
}

/**
 * Fallback for truly empty data: a single, accurately labeled project node.
 */
export function layoutSingleNodeDiagram(
  projectTitle: string,
  aspectRatio: "video" | "wide" | "hero" = "video"
): ProjectCoverDiagramData {
  const isWide = aspectRatio === "wide";
  const viewBoxWidth = isWide ? 560 : 480;
  const viewBoxHeight = isWide ? 240 : 270;
  const viewBox = `0 0 ${viewBoxWidth} ${viewBoxHeight}`;

  const centerX = viewBoxWidth / 2;
  const centerY = isWide ? 120 : 126;

  const cleanTitle = projectTitle.trim() || "Projeto";
  const { title } = formatNodeLabel(cleanTitle);
  const width = Math.min(190, Math.max(130, title.length * 9));
  const height = 32;

  const nodes: DiagramNode[] = [
    {
      id: "project_single",
      rawLabel: cleanTitle,
      title,
      x: centerX - width / 2,
      y: centerY - height / 2,
      width,
      height,
      isRoot: true,
    },
  ];

  return {
    sourceType: "single_node",
    direction: "TD",
    viewBox,
    nodes,
    edges: [],
    nodeCount: 1,
    edgeCount: 0,
    totalSourceNodes: 1,
    totalSourceEdges: 0,
    badgeKey: "cover.single_node",
  };
}

/**
 * Main entry point: derive a truthful dynamic cover diagram.
 * Selects Mermaid diagram if usable, else Stack association, else Single node.
 */
export function deriveProjectCoverDiagram(params: {
  mermaidDiagram?: string | null;
  stack?: string[];
  title?: string;
  slug?: string | null;
  aspectRatio?: "video" | "wide" | "hero";
}): ProjectCoverDiagramData {
  const { mermaidDiagram, stack = [], title, slug, aspectRatio = "video" } = params;
  const effectiveTitle = title || slug || "Projeto";

  // 1. Try Mermaid (strict fail-closed subset)
  if (mermaidDiagram && typeof mermaidDiagram === "string") {
    const parsed = parseMermaidSubset(mermaidDiagram);
    if (parsed && parsed.nodes.size >= 2 && parsed.edges.length >= 1) {
      const subset = selectCompactSubset(parsed, 3);
      if (subset.selectedNodes.length >= 2 && subset.selectedEdges.length >= 1) {
        return layoutMermaidDiagram(subset, parsed.direction, aspectRatio);
      }
    }
  }

  // 2. Try Stack association
  const cleanStack = (stack || []).map((s) => s.trim()).filter(Boolean);
  if (cleanStack.length > 0) {
    return layoutStackDiagram(cleanStack, effectiveTitle, aspectRatio);
  }

  // 3. Fallback to single project node
  return layoutSingleNodeDiagram(effectiveTitle, aspectRatio);
}
