import type { AtlasNodeData } from "./types";

/** Every existing canvas item may participate, but never connect to itself. */
export function canConnectItems(nodes: { id: string; data: AtlasNodeData }[], source: string, target: string): boolean {
  return source !== target && nodes.some(n => n.id === source) && nodes.some(n => n.id === target);
}