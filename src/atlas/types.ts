export const NODE_KINDS = [
  "person", "book", "idea", "question", "project", "goal", "quote", "problem", "resource", "custom",
] as const;
export type NodeKind = (typeof NODE_KINDS)[number];

export interface AttachmentRef { id: string; name: string; mime: string; size: number }

export interface AtlasNodeData {
  kind: NodeKind;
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
  [key: string]: unknown;
}

export interface StoredNode { id: string; type: NodeKind; position: { x: number; y: number }; data: AtlasNodeData }
export interface StoredEdge {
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
