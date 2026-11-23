"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { GraphData, GraphLink, GraphNode } from "@/lib/types";
import { MobileGraphFallback } from "./mobile-graph-fallback";
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Filter,
  Sparkles,
  Layers,
  X,
} from "lucide-react";

interface InteractiveGraphProps {
  graphData: GraphData;
  selectedTech: string | null;
  onSelectTech: (tech: string | null) => void;
  onSelectProject?: (slug: string) => void;
  className?: string;
}

interface SimNode extends GraphNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  isHovered?: boolean;
}

interface SimLink {
  source: SimNode;
  target: SimNode;
  relationship: string;
}

export function InteractiveGraph({
  graphData,
  selectedTech,
  onSelectTech,
  onSelectProject,
  className = "",
}: InteractiveGraphProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isMobile, setIsMobile] = useState(false);
  const [viewMode, setViewMode] = useState<"canvas" | "list">("canvas");
  const [hoveredNode, setHoveredNode] = useState<SimNode | null>(null);

  // Transform (pan & zoom)
  const transformRef = useRef({ x: 0, y: 0, scale: 1 });
  const isDraggingCanvasRef = useRef(false);
  const draggedNodeRef = useRef<SimNode | null>(null);
  const lastMousePosRef = useRef({ x: 0, y: 0 });
  const dragStartMousePosRef = useRef({ x: 0, y: 0 });

  // Simulation state
  const nodesRef = useRef<SimNode[]>([]);
  const linksRef = useRef<SimLink[]>([]);
  const animFrameRef = useRef<number | null>(null);
  const alphaRef = useRef(1.0);

  // Check screen size
  useEffect(() => {
    function checkMobile() {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) {
        setViewMode("list");
      } else {
        setViewMode("canvas");
      }
    }
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Initialize nodes and links
  const initSimulation = useCallback(() => {
    if (!canvasRef.current) return;
    const width = canvasRef.current.width / (window.devicePixelRatio || 1);
    const height = canvasRef.current.height / (window.devicePixelRatio || 1);

    const nodeMap = new Map<string, SimNode>();

    const simNodes: SimNode[] = graphData.nodes.map((n, i) => {
      // Circular initial distribution around center
      const angle = (i / Math.max(1, graphData.nodes.length)) * 2 * Math.PI;
      const dist = n.group === "project" ? 120 + Math.random() * 40 : 200 + Math.random() * 60;
      const simNode: SimNode = {
        ...n,
        x: width / 2 + Math.cos(angle) * dist,
        y: height / 2 + Math.sin(angle) * dist,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        radius: n.group === "project" ? 13 : 8,
      };
      nodeMap.set(n.id, simNode);
      return simNode;
    });

    const simLinks: SimLink[] = [];
    graphData.links.forEach((l) => {
      const s = nodeMap.get(l.source);
      const t = nodeMap.get(l.target);
      if (s && t) {
        simLinks.push({ source: s, target: t, relationship: l.relationship });
      }
    });

    nodesRef.current = simNodes;
    linksRef.current = simLinks;
    alphaRef.current = 1.0;
  }, [graphData]);

  // Handle Resize and Canvas Setup
  useEffect(() => {
    if (viewMode !== "canvas") return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    function resize() {
      if (!canvas || !container) return;
      const dpr = window.devicePixelRatio || 1;
      const rect = container.getBoundingClientRect();
      const w = Math.floor(rect.width);
      const h = Math.max(460, Math.floor(w * 0.55));

      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;

      initSimulation();
    }

    const observer = new ResizeObserver(() => resize());
    observer.observe(container);
    resize();

    return () => {
      observer.disconnect();
    };
  }, [viewMode, initSimulation]);

  // Main simulation & render loop
  useEffect(() => {
    if (viewMode !== "canvas") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let isRunning = true;

    function tick() {
      if (!isRunning || !canvas || !ctx) return;

      const dpr = window.devicePixelRatio || 1;
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;
      const centerX = width / 2;
      const centerY = height / 2;

      // 1. Physical Simulation step (decaying alpha)
      if (alphaRef.current > 0.005) {
        const nodes = nodesRef.current;
        const links = linksRef.current;
        const alpha = alphaRef.current;

        // Centering force
        nodes.forEach((n) => {
          n.vx += (centerX - n.x) * 0.0006 * alpha;
          n.vy += (centerY - n.y) * 0.0006 * alpha;
        });

        // Repulsive forces between nodes
        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i];
          for (let j = i + 1; j < nodes.length; j++) {
            const b = nodes[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const distSq = dx * dx + dy * dy || 1;
            const dist = Math.sqrt(distSq);
            const minDist = (a.radius + b.radius) * 3;

            if (dist < 320) {
              const force = (minDist * 16) / distSq;
              const fx = (dx / dist) * force * alpha;
              const fy = (dy / dist) * force * alpha;
              a.vx -= fx;
              a.vy -= fy;
              b.vx += fx;
              b.vy += fy;
            }
          }
        }

        // Spring attraction along links
        links.forEach((link) => {
          const dx = link.target.x - link.source.x;
          const dy = link.target.y - link.source.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const targetDist = 90;
          const force = (dist - targetDist) * 0.03 * alpha;
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;

          link.source.vx += fx;
          link.source.vy += fy;
          link.target.vx -= fx;
          link.target.vy -= fy;
        });

        // Update positions with damping
        const damping = 0.85;
        nodes.forEach((n) => {
          if (draggedNodeRef.current === n) return; // Don't move actively dragged node
          n.vx *= damping;
          n.vy *= damping;
          n.x += n.vx;
          n.y += n.vy;

          // Keep in bounds
          const margin = 20;
          n.x = Math.max(margin, Math.min(width - margin, n.x));
          n.y = Math.max(margin, Math.min(height - margin, n.y));
        });

        alphaRef.current *= 0.992;
      }

      // 2. Render Frame
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Background subtle grid
      ctx.strokeStyle = "rgba(31, 41, 61, 0.4)";
      ctx.lineWidth = 0.5;
      const gridSize = 40;
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Apply zoom & pan transform
      const { x: panX, y: panY, scale } = transformRef.current;
      ctx.save();
      ctx.translate(panX, panY);
      ctx.scale(scale, scale);

      // Identify active/connected nodes if filtering
      const activeTech = selectedTech?.toLowerCase();
      const connectedNodeIds = new Set<string>();

      if (activeTech) {
        const matchingTechNode = nodesRef.current.find(
          (n) => n.group === "technology" && n.name.toLowerCase() === activeTech
        );
        if (matchingTechNode) {
          connectedNodeIds.add(matchingTechNode.id);
          linksRef.current.forEach((l) => {
            if (l.target.id === matchingTechNode.id) connectedNodeIds.add(l.source.id);
            if (l.source.id === matchingTechNode.id) connectedNodeIds.add(l.target.id);
          });
        }
      }

      // Draw Links
      linksRef.current.forEach((link) => {
        const isConnectedToSelected =
          activeTech &&
          (connectedNodeIds.has(link.source.id) && connectedNodeIds.has(link.target.id));

        ctx.beginPath();
        ctx.moveTo(link.source.x, link.source.y);
        ctx.lineTo(link.target.x, link.target.y);

        if (isConnectedToSelected) {
          ctx.strokeStyle = "rgba(56, 189, 248, 0.8)";
          ctx.lineWidth = 2.0;
        } else if (activeTech) {
          ctx.strokeStyle = "rgba(51, 65, 85, 0.2)";
          ctx.lineWidth = 0.5;
        } else {
          ctx.strokeStyle = "rgba(100, 116, 139, 0.35)";
          ctx.lineWidth = 1.0;
        }
        ctx.stroke();
      });

      // Draw Nodes
      nodesRef.current.forEach((node) => {
        const isProject = node.group === "project";
        const isHovered = hoveredNode?.id === node.id;
        const isSelected =
          (activeTech && node.name.toLowerCase() === activeTech) ||
          connectedNodeIds.has(node.id);
        const isDimmed = activeTech && !isSelected;

        ctx.save();
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius * (isHovered ? 1.25 : 1), 0, 2 * Math.PI);

        // Glow halo
        if (isSelected || isHovered) {
          ctx.shadowColor = isProject ? "#10b981" : "#38bdf8";
          ctx.shadowBlur = 12;
        }

        // Fill color
        if (isDimmed) {
          ctx.fillStyle = "rgba(71, 85, 105, 0.3)";
        } else if (isProject) {
          ctx.fillStyle = isSelected ? "#34d399" : "#10b981";
        } else {
          ctx.fillStyle = isSelected ? "#38bdf8" : "#818cf8";
        }
        ctx.fill();

        // Node border
        ctx.strokeStyle = isHovered ? "#ffffff" : isProject ? "#059669" : "#6366f1";
        ctx.lineWidth = isHovered ? 2 : 1;
        ctx.stroke();
        ctx.restore();

        // Node text label
        const shouldShowLabel =
          isProject ||
          isHovered ||
          isSelected ||
          scale > 1.1 ||
          nodesRef.current.length < 35;

        if (shouldShowLabel && !isDimmed) {
          ctx.font = `${isProject ? "bold 11px" : "10px"} ui-monospace, monospace`;
          ctx.fillStyle = isHovered ? "#ffffff" : isProject ? "#e2e8f0" : "#94a3b8";
          ctx.textAlign = "center";
          ctx.fillText(node.name, node.x, node.y + node.radius + 12);
        }
      });

      ctx.restore(); // Restore pan/zoom
      ctx.restore(); // Restore dpr

      animFrameRef.current = requestAnimationFrame(tick);
    }

    animFrameRef.current = requestAnimationFrame(tick);

    return () => {
      isRunning = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [viewMode, selectedTech, hoveredNode]);

  // Pointer interactions
  const getCanvasCoords = (
    e: React.MouseEvent<HTMLCanvasElement>
  ): { simX: number; simY: number; mouseX: number; mouseY: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { simX: 0, simY: 0, mouseX: 0, mouseY: 0 };
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Invert pan & zoom
    const { x: panX, y: panY, scale } = transformRef.current;
    const simX = (mouseX - panX) / (scale || 1);
    const simY = (mouseY - panY) / (scale || 1);
    return { simX, simY, mouseX, mouseY };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { simX, simY, mouseX, mouseY } = getCanvasCoords(e);
    lastMousePosRef.current = { x: mouseX, y: mouseY };
    dragStartMousePosRef.current = { x: mouseX, y: mouseY };

    // Find clicked node
    const clickedNode = nodesRef.current.find((n) => {
      const dx = n.x - simX;
      const dy = n.y - simY;
      return Math.sqrt(dx * dx + dy * dy) <= n.radius + 4;
    });

    if (clickedNode) {
      draggedNodeRef.current = clickedNode;
      alphaRef.current = 0.5; // Wake up physics
    } else {
      isDraggingCanvasRef.current = true;
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { simX, simY, mouseX, mouseY } = getCanvasCoords(e);

    // Pan canvas
    if (isDraggingCanvasRef.current) {
      const dx = mouseX - lastMousePosRef.current.x;
      const dy = mouseY - lastMousePosRef.current.y;
      transformRef.current.x += dx;
      transformRef.current.y += dy;
      lastMousePosRef.current = { x: mouseX, y: mouseY };
      return;
    }

    // Drag node
    if (draggedNodeRef.current) {
      draggedNodeRef.current.x = simX;
      draggedNodeRef.current.y = simY;
      alphaRef.current = 0.4;
      return;
    }

    // Hover check
    const hovered = nodesRef.current.find((n) => {
      const dx = n.x - simX;
      const dy = n.y - simY;
      return Math.sqrt(dx * dx + dy * dy) <= n.radius + 4;
    });

    setHoveredNode(hovered || null);
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { mouseX, mouseY } = getCanvasCoords(e);

    if (draggedNodeRef.current) {
      const n = draggedNodeRef.current;
      // Calculate cursor displacement on screen to distinguish drag from click
      const dx = mouseX - dragStartMousePosRef.current.x;
      const dy = mouseY - dragStartMousePosRef.current.y;
      const dragDist = Math.sqrt(dx * dx + dy * dy);

      // Only navigate or select tech if the user clicked without dragging (distance < 6px)
      if (dragDist < 6) {
        if (n.group === "technology") {
          onSelectTech(selectedTech?.toLowerCase() === n.name.toLowerCase() ? null : n.name);
        } else if (n.group === "project") {
          if (onSelectProject && n.slug) {
            onSelectProject(n.slug);
          } else if (n.slug) {
            window.location.href = `/projects/${n.slug}`;
          }
        }
      }
    }

    draggedNodeRef.current = null;
    isDraggingCanvasRef.current = false;
  };

  const handleMouseLeave = () => {
    draggedNodeRef.current = null;
    isDraggingCanvasRef.current = false;
    setHoveredNode(null);
  };

  // Native non-passive wheel listener on canvas to prevent page scroll leak
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || viewMode !== "canvas") return;

    const handleWheelNative = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
      const currentScale = transformRef.current.scale;
      const newScale = Math.min(2.5, Math.max(0.4, currentScale * zoomFactor));
      transformRef.current.scale = newScale;
    };

    canvas.addEventListener("wheel", handleWheelNative, { passive: false });
    return () => {
      canvas.removeEventListener("wheel", handleWheelNative);
    };
  }, [viewMode]);

  const resetView = () => {
    transformRef.current = { x: 0, y: 0, scale: 1 };
    alphaRef.current = 0.8;
  };

  return (
    <div
      ref={containerRef}
      className={`rounded-xl bg-[#0f172a] border border-[#1f293d] overflow-hidden shadow-md flex flex-col ${className}`}
    >
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between px-4 py-3 bg-[#0a0f1d] border-b border-[#1f293d] gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-sky-400" />
          <h3 className="text-sm font-semibold text-white">
            Grafo Interativo de Engenharia & Tecnologias
          </h3>
          <span className="hidden sm:inline text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
            Obsidian Style Force Graph
          </span>
        </div>

        <div className="flex items-center gap-2">
          {selectedTech && (
            <button
              type="button"
              onClick={() => onSelectTech(null)}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-rose-950/40 border border-rose-800 text-rose-300 text-xs font-mono hover:bg-rose-900/50 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              <span>Filtro: {selectedTech}</span>
            </button>
          )}

          {/* Toggle between Canvas and List */}
          <div className="flex rounded-lg bg-[#090d16] p-0.5 border border-slate-800">
            <button
              type="button"
              onClick={() => setViewMode("canvas")}
              className={`px-2.5 py-1 rounded text-xs font-mono transition-colors ${
                viewMode === "canvas"
                  ? "bg-sky-500/20 text-sky-300 font-bold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Grafo 2D
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`px-2.5 py-1 rounded text-xs font-mono transition-colors ${
                viewMode === "list"
                  ? "bg-sky-500/20 text-sky-300 font-bold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Lista / Tags
            </button>
          </div>

          {viewMode === "canvas" && (
            <div className="hidden sm:flex items-center gap-1 border-l border-slate-800 pl-2">
              <button
                type="button"
                onClick={() => {
                  transformRef.current.scale = Math.min(2.5, transformRef.current.scale * 1.15);
                }}
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800"
                title="Aumentar Zoom"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  transformRef.current.scale = Math.max(0.4, transformRef.current.scale * 0.85);
                }}
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800"
                title="Diminuir Zoom"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={resetView}
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800"
                title="Resetar Visualização"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main View Area */}
      {viewMode === "canvas" ? (
        <div className="relative w-full h-[460px] bg-[#090d16] cursor-grab active:cursor-grabbing select-none overflow-hidden">
          <canvas
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseLeave}
            className="w-full h-full block"
          />

          {/* Canvas Legend */}
          <div className="absolute bottom-3 left-3 flex items-center gap-4 bg-[#0f172a]/90 backdrop-blur px-3 py-1.5 rounded-lg border border-[#1f293d] text-[11px] font-mono text-slate-300 pointer-events-none">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              <span>Projeto (clique para abrir)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
              <span>Tecnologia (clique para filtrar)</span>
            </div>
          </div>

          {/* Hover Tooltip */}
          {hoveredNode && (
            <div className="absolute top-3 right-3 bg-[#0f172a]/95 backdrop-blur px-3 py-2 rounded-lg border border-sky-500/50 text-xs font-mono text-white pointer-events-none shadow-xl">
              <div className="font-bold text-sky-300">{hoveredNode.name}</div>
              <div className="text-[10px] text-slate-400">
                Tipo: {hoveredNode.group === "project" ? "Projeto" : "Tecnologia"}
              </div>
            </div>
          )}
        </div>
      ) : (
        <MobileGraphFallback
          graphData={graphData}
          selectedTech={selectedTech}
          onSelectTech={onSelectTech}
          onSelectProject={onSelectProject}
        />
      )}
    </div>
  );
}
