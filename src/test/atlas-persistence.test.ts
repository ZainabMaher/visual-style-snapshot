import { describe, expect, it, beforeEach } from "vitest";
import { parseMap, saveMap, loadMap, validateFile } from "@/atlas/storage";
import { toFlowEdge, toStoredEdge } from "@/atlas/relationships";
import type { AtlasMap, StoredEdge } from "@/atlas/types";
import { NODE_KINDS } from "@/atlas/types";
import { canConnectItems } from "@/atlas/canvasRules";
import { createAutomationMap } from "@/atlas/sample";
const legacy: AtlasMap = { id: "old-map", title: "أفكاري / My ideas", createdAt: 10, updatedAt: 20, nodes: [{ id: "one", type: "idea", position: { x: 12, y: 34 }, data: { kind: "idea", title: "  الحرية  ", notes: "Keep exactly" } }, { id: "two", type: "book", position: { x: 300, y: 50 }, data: { kind: "book", title: "Book" } }], edges: [{ id: "edge", source: "one", target: "two", sourceHandle: "r", targetHandle: "l", label: "يدعم", color: "#2563eb" }] };
beforeEach(() => localStorage.clear());
describe("Atlas Phase 1 persistence", () => {
  it("allows shapes and floating images to participate in relationships", () => {
    const nodes = [{ id: "shape", data: { kind: "shape" as const, title: "" } }, { id: "image", data: { kind: "floatingImage" as const, title: "photo" } }, ...legacy.nodes];
    expect(canConnectItems(nodes, "shape", "image")).toBe(true);
    expect(canConnectItems(nodes, "image", "one")).toBe(true);
    expect(canConnectItems(nodes, "shape", "shape")).toBe(false);
    expect(canConnectItems(nodes, "shape", "missing")).toBe(false);
    saveMap({ ...legacy, nodes, edges: [{ id: "mixed", source: "shape", target: "image", label: "يدعم" }] } as AtlasMap);
    expect(loadMap(legacy.id)?.edges[0]?.source).toBe("shape");
    expect(loadMap(legacy.id)?.edges[0]?.target).toBe("image");
  });
  it.each(NODE_KINDS)("preserves resized dimensions for %s", kind => {
    saveMap({ ...legacy, nodes: [{ id: "resized", type: kind, data: { kind, title: "unchanged" }, position: { x: 0, y: 0 }, width: 320, height: 240 }] });
    expect(loadMap(legacy.id)?.nodes[0]?.width).toBe(320);
    expect(loadMap(legacy.id)?.nodes[0]?.height).toBe(240);
    expect(loadMap(legacy.id)?.nodes[0]?.data.title).toBe("unchanged");
  });
  it("opens an independent complete AI and automation example without overwriting saved maps", () => {
    saveMap(legacy);
    const map = createAutomationMap(); saveMap(map);
    expect(map.nodes.find(n => n.id === "ai")?.data.title).toBe("الذكاء الاصطناعي");
    expect(map.nodes.find(n => n.id === "automation")?.data.title).toBe("الأتمتة");
    expect(map.edges.some(e => e.source === "ai" && e.target === "automation")).toBe(true);
    expect(map.edges.every(e => map.nodes.some(n => n.id === e.source) && map.nodes.some(n => n.id === e.target) && e.explanation && e.example)).toBe(true);
    expect(loadMap(legacy.id)?.nodes).toEqual(legacy.nodes);
    expect(loadMap(map.id)?.nodes).toEqual(map.nodes);
  });
  it("preserves legacy map IDs, coordinates and user text exactly", () => { const parsed = parseMap(legacy); expect(parsed?.id).toBe("old-map"); expect(parsed?.nodes).toEqual(legacy.nodes); expect(parsed?.edges[0]?.label).toBe("يدعم"); expect(parsed?.edges[0]?.direction).toBe("directed"); });
  it("persists empty shapes and independent image references with dimensions", () => { const m: AtlasMap = { ...legacy, nodes: [...legacy.nodes, { id: "shape", type: "shape", position: { x: 1, y: 2 }, width: 240, height: 160, data: { kind: "shape", title: "", shape: "rectangle" } }, { id: "image", type: "floatingImage", position: { x: 80, y: 90 }, width: 300, height: 150, data: { kind: "floatingImage", title: "image.png", imageId: "file-stable", rotation: 25, aspectRatio: 2 } }] }; saveMap(m); expect(loadMap(m.id)?.nodes).toEqual(m.nodes); });
  it("retains every rich relationship field through conversion and reload", () => { const edge: StoredEdge = { ...legacy.edges[0] as StoredEdge, relationshipType: "supports", direction: "bidirectional", explanation: "Explanation", example: "Example", notes: "Notes", sourceUrl: "https://example.com", confidence: 75, lineStyle: "dashed", arrowStyle: "open", createdAt: 100, updatedAt: 200 }; saveMap({ ...legacy, edges: [toStoredEdge(toFlowEdge(edge))] }); expect(loadMap(legacy.id)?.edges[0]).toEqual(edge); });
  it.each([['directed', false, true], ['bidirectional', true, true], ['undirected', false, false]] as const)("renders %s arrows", (direction, start, end) => { const edge = toFlowEdge({ ...legacy.edges[0] as StoredEdge, direction }); expect(Boolean(edge.markerStart)).toBe(start); expect(Boolean(edge.markerEnd)).toBe(end); });
  it("hides labels without removing stored content", () => { const flow = toFlowEdge(legacy.edges[0] as StoredEdge, false); expect(flow.label).toBeUndefined(); expect(toStoredEdge(flow).label).toBe("يدعم"); });
  it("enforces the existing 5 MB image limit and supported formats", () => { expect(validateFile(new File([new Uint8Array(5 * 1024 * 1024)], "ok.png", { type: "image/png" }), true)).toBeNull(); expect(validateFile(new File([new Uint8Array(5 * 1024 * 1024 + 1)], "large.png", { type: "image/png" }), true)).not.toBeNull(); expect(validateFile(new File(["invalid"], "bad.svg", { type: "image/svg+xml" }), true)).not.toBeNull(); });
});
