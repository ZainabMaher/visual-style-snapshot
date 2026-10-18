import { MarkerType, type Edge } from "@xyflow/react";
import type { StoredEdge } from "./types";
export const relationshipTypes = { causes: "يسبب", partOf: "جزء من", dependsOn: "يعتمد على", supports: "يدعم", contradicts: "يناقض", similarTo: "يشبه", differentFrom: "يختلف عن", influences: "يؤثر في", leadsTo: "يؤدي إلى", custom: "مخصص" } as const;
export function normalizeRelationship(e: StoredEdge): StoredEdge {
  return { ...e, relationshipType: e.relationshipType && e.relationshipType in relationshipTypes ? e.relationshipType : "custom", direction: e.direction === "bidirectional" || e.direction === "undirected" ? e.direction : "directed", lineStyle: e.lineStyle === "dashed" || e.lineStyle === "dotted" ? e.lineStyle : "solid", arrowStyle: e.arrowStyle === "open" || e.arrowStyle === "none" ? e.arrowStyle : "closed", ...(typeof e.confidence === "number" && Number.isFinite(e.confidence) ? { confidence: Math.max(0, Math.min(100, e.confidence)) } : {}) };
}
export function toFlowEdge(raw: StoredEdge, labels = true): Edge {
  const e = normalizeRelationship(raw);
  const color = e.color || "var(--muted-foreground)";
  const marker = e.arrowStyle === "none" ? undefined : { type: e.arrowStyle === "open" ? MarkerType.Arrow : MarkerType.ArrowClosed, color, width: 18, height: 18 };
  return { id: e.id, source: e.source, target: e.target, sourceHandle: e.sourceHandle ?? null, targetHandle: e.targetHandle ?? null, label: labels ? e.label : undefined, data: { ...e }, style: { stroke: color, strokeWidth: 1.75, strokeDasharray: e.lineStyle === "dashed" ? "8 5" : e.lineStyle === "dotted" ? "2 5" : undefined }, ...(e.direction !== "undirected" && marker ? { markerEnd: marker } : {}), ...(e.direction === "bidirectional" && marker ? { markerStart: marker } : {}), labelBgPadding: [6, 3], labelBgBorderRadius: 6 };
}
export function toStoredEdge(e: Edge): StoredEdge {
  return normalizeRelationship({ ...e.data, id: e.id, source: e.source, target: e.target, sourceHandle: e.sourceHandle ?? null, targetHandle: e.targetHandle ?? null, label: typeof e.data?.["label"] === "string" ? e.data["label"] : String(e.label ?? "") });
}
