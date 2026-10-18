export const NODE_KINDS = [
  "person", "book", "idea", "question", "project", "goal", "quote", "problem", "resource", "custom",
] as const;
export type NodeKind = (typeof NODE_KINDS)[number];
export type CanvasKind = NodeKind | "shape" | "floatingImage";
export type ShapeKind = "circle" | "square" | "rectangle" | "roundedRectangle";

export interface AttachmentRef { id: string; name: string; mime: string; size: number }

export interface AtlasNodeData {
  kind: CanvasKind;
  title: string;
  description?: string;
  color?: string;
  url?: string;
  role?: string;
  author?: string;
  year?: string;
  status?: string;
  priority?: string;
  notes?: string;
  source?: string;
  resourceType?: string;
  icon?: string;
  imageId?: string;
  attachments?: AttachmentRef[];
  shape?: ShapeKind;
  fill?: string;
  borderColor?: string;
  borderWidth?: number;
  rotation?: number;
  aspectRatio?: number;
  [key: string]: unknown;
}

export interface StoredNode { id: string; type: CanvasKind; position: { x: number; y: number }; data: AtlasNodeData; width?: number; height?: number }
export type RelationshipType = "causes" | "partOf" | "dependsOn" | "supports" | "contradicts" | "similarTo" | "differentFrom" | "influences" | "leadsTo" | "custom";
export interface RelationshipDetails {
  relationshipType?: RelationshipType;
  direction?: "directed" | "bidirectional" | "undirected";
  explanation?: string;
  example?: string;
  sourceUrl?: string;
  notes?: string;
  confidence?: number;
  lineStyle?: "solid" | "dashed" | "dotted";
  arrowStyle?: "closed" | "open" | "none";
  createdAt?: number;
  updatedAt?: number;
}
export interface StoredEdge extends RelationshipDetails {
  id: string; source: string; target: string;
  sourceHandle?: string | null; targetHandle?: string | null;
  label: string; color?: string | undefined;
}
export interface AtlasMap {
  id: string; title: string; createdAt: number; updatedAt: number;
  nodes: StoredNode[]; edges: StoredEdge[];
}
export interface MapMeta { id: string; title: string; updatedAt: number }
export type SaveStatus = "idle" | "saving" | "saved" | "error";
