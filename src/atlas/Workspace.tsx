import { ElementPanel } from "./CanvasElements";
import { canConnectItems } from "./canvasRules";
import { toFlowEdge, toStoredEdge } from "./relationships";
import { t, useLocale } from "./i18n";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ReactFlow, ReactFlowProvider, Background, BackgroundVariant, MiniMap, Panel, useReactFlow, applyNodeChanges, applyEdgeChanges,
  ConnectionMode, getNodesBounds, getViewportForBounds, type Node, type Edge, type NodeChange, type EdgeChange, type Connection,
} from "@xyflow/react";
import { Maximize, MousePointerSquareDashed, Plus, ZoomIn, ZoomOut, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { toPng } from "html-to-image";
import { Button } from "@/components/ui/button";
import { nodeTypes } from "./nodes";
import { NodeForm } from "./NodeForm";
import { RelationDialog } from "./RelationDialog";
import { EdgePanel, NodePanel } from "./SidePanel";
import { Toolbar } from "./Toolbar";
import { BoardSettingsBar, useBoardPrefs } from "./BoardSettings";
import { RELATION_COLORS } from "./config";
import { createSampleMap, createAutomationMap } from "./sample";
import { createBlankMap, deleteMap, getCurrentId, loadIndex, loadMap, parseMap, saveMap, setCurrentId, uid, putFile, validateFile } from "./storage";
import type { AtlasMap, AtlasNodeData, MapMeta, SaveStatus, StoredEdge, ShapeKind } from "./types";

type ANode = Node<AtlasNodeData>;
/** Bootstraps map list & current map; never overwrites existing user data. */
function bootstrap(): { maps: MapMeta[]; map: AtlasMap } {
  let maps = loadIndex();
  const cur = getCurrentId();
  let map = (cur && maps.some((m) => m.id === cur) && loadMap(cur)) || (maps[0] && loadMap(maps[0].id)) || null;
  if (!map) { map = createBlankMap(t("خريطتي الأولى")); try { saveMap(map); } catch { /* shown on save */ } maps = loadIndex(); }
  setCurrentId(map.id);
  return { maps, map };
}

export function Workspace() {
  const { dir } = useLocale();
  const [state, setState] = useState<{ maps: MapMeta[]; map: AtlasMap } | null>(null);
  useEffect(() => setState(bootstrap()), []);
  if (!state) return <div className="flex h-screen items-center justify-center text-muted-foreground">{t("جارٍ التحميل...")}</div>;

  const refresh = (map: AtlasMap) => { setCurrentId(map.id); setState({ maps: loadIndex(), map }); };
  return (
    <ReactFlowProvider>
      <MapEditor key={state.map.id} initial={state.map} maps={state.maps}
        onMapsChanged={() => setState((s) => s && { ...s, maps: loadIndex() })}
        onOpen={(id) => { const m = loadMap(id); if (m) refresh(m); else toast.error(t("تعذّر فتح الخريطة: البيانات تالفة أو مفقودة")); }}
        onCreate={(m) => { try { saveMap(m); refresh(m); } catch { toast.error(t("تعذّر إنشاء الخريطة: مساحة التخزين ممتلئة")); } }}
        onDeleted={(id) => {
          deleteMap(id);
          const rest = loadIndex();
          const next = (rest[0] && loadMap(rest[0].id)) || createBlankMap();
          if (!rest.length) saveMap(next);
          refresh(next);
          toast.success(t("تم حذف الخريطة"));
        }}
      />
    </ReactFlowProvider>
  );
}

interface EditorProps { initial: AtlasMap; maps: MapMeta[]; onMapsChanged: () => void; onOpen: (id: string) => void; onCreate: (m: AtlasMap) => void; onDeleted: (id: string) => void }

function MapEditor({ initial, maps, onMapsChanged, onOpen, onCreate, onDeleted }: EditorProps) {
  const { dir } = useLocale();
  const rf = useReactFlow();
  const [title, setTitle] = useState(initial.title);
  const [nodes, setNodes] = useState<ANode[]>(() => initial.nodes.map((n) => ({ ...n })));
  const [edges, setEdges] = useState<Edge[]>(() => initial.edges.map(e => toFlowEdge(e)));
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [form, setForm] = useState<{ open: boolean; editId?: string }>({ open: false });
  const [pendingConn, setPendingConn] = useState<Connection | null>(null);

  /* ---------- history ---------- */
  const nodesRef = useRef(nodes); nodesRef.current = nodes;
  const edgesRef = useRef(edges); edgesRef.current = edges;
  const past = useRef<{ n: ANode[]; e: Edge[] }[]>([]);
  const future = useRef<{ n: ANode[]; e: Edge[] }[]>([]);
  const lastPush = useRef(0);
  const [, force] = useState(0);
  const pushHistory = useCallback(() => {
    const now = Date.now(); if (now - lastPush.current < 60) return; lastPush.current = now;
    past.current.push({ n: nodesRef.current, e: edgesRef.current });
    if (past.current.length > 100) past.current.shift();
    future.current = []; force((x) => x + 1);
  }, []);
  const undo = useCallback(() => {
    const s = past.current.pop(); if (!s) return;
    future.current.push({ n: nodesRef.current, e: edgesRef.current });
    setNodes(s.n); setEdges(s.e); force((x) => x + 1);
  }, []);
  const redo = useCallback(() => {
    const s = future.current.pop(); if (!s) return;
    past.current.push({ n: nodesRef.current, e: edgesRef.current });
    setNodes(s.n); setEdges(s.e); force((x) => x + 1);
  }, []);

  /* ---------- autosave ---------- */
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    setStatus("saving");
    const timer = setTimeout(() => {
      try {
        saveMap({
          id: initial.id, title, createdAt: initial.createdAt, updatedAt: Date.now(),
          nodes: nodes.map((n) => ({ id: n.id, type: n.data.kind, position: { x: Math.round(n.position.x), y: Math.round(n.position.y) }, data: n.data, ...(n.width ? { width: n.width } : {}), ...(n.height ? { height: n.height } : {}) })),
          edges: edges.map(toStoredEdge),
        });
        setStatus("saved"); onMapsChanged();
      } catch (e) { console.error(e); setStatus("error"); toast.error(t("فشل الحفظ التلقائي"), { description: t("قد تكون مساحة التخزين في المتصفح ممتلئة.") }); }
    }, 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, edges, title]);

  /* ---------- keyboard ---------- */
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input,textarea,[contenteditable=true],[role=dialog]")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
      else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey))) { e.preventDefault(); redo(); }
      else if (e.key === "Escape") deselect();
    };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  });

  /* ---------- flow handlers ---------- */
  const onNodesChange = useCallback((ch: NodeChange<ANode>[]) => {
    if (ch.some((c) => c.type === "remove" || (c.type === "dimensions" && c.resizing))) pushHistory();
    setNodes((ns) => applyNodeChanges(ch, ns));
  }, [pushHistory]);
  const onEdgesChange = useCallback((ch: EdgeChange[]) => {
    if (ch.some((c) => c.type === "remove")) pushHistory();
    setEdges((es) => applyEdgeChanges(ch, es));
  }, [pushHistory]);
  const isValidConnection = useCallback((c: Connection | Edge) => {
    return canConnectItems(nodesRef.current, c.source, c.target);
  }, []);
  const onConnect = useCallback((c: Connection) => {
    if (c.source === c.target) return;
    setPendingConn(c);
  }, []);
  const confirmConnection = (details: StoredEdge) => {
    const c = pendingConn; setPendingConn(null);
    if (!c) return;
    const lbl = details.label || t("مرتبط بـ");
    if (edges.some((e) => e.source === c.source && e.target === c.target && String(e.label) === lbl)) { toast.info(t("هذه العلاقة موجودة بالفعل")); return; }
    pushHistory();
    setEdges((es) => [...es.map((e) => ({ ...e, selected: false })), { ...toFlowEdge({ ...details, id: uid("e"), source: c.source, target: c.target, sourceHandle: c.sourceHandle, targetHandle: c.targetHandle, label: lbl }), selected: true }]);
    setNodes((ns) => ns.map((n) => n.selected ? { ...n, selected: false } : n));
  };

  const selectedNode = nodes.find((n) => n.selected);
  const selectedEdge = !selectedNode ? edges.find((e) => e.selected) : undefined;
  const deselect = () => { setNodes((ns) => ns.map((n) => n.selected ? { ...n, selected: false } : n)); setEdges((es) => es.map((e) => e.selected ? { ...e, selected: false } : e)); };

  const focusNode = (id: string) => {
    const n = nodesRef.current.find((x) => x.id === id); if (!n) return;
    setNodes((ns) => ns.map((x) => ({ ...x, selected: x.id === id })));
    setEdges((es) => es.map((e) => e.selected ? { ...e, selected: false } : e));
    const w = n.measured?.width ?? 200, h = n.measured?.height ?? 100;
    rf.setCenter(n.position.x + w / 2, n.position.y + h / 2, { zoom: Math.max(rf.getZoom(), 1.1), duration: 500 });
  };

  /* ---------- node CRUD ---------- */
  const saveNode = (data: AtlasNodeData) => {
    pushHistory();
    if (form.editId) {
      const id = form.editId;
      setNodes((ns) => ns.map((n) => n.id === id ? { ...n, type: data.kind, data } : n));
    } else {
      const vp = document.querySelector(".react-flow")?.getBoundingClientRect();
      const center = rf.screenToFlowPosition({ x: (vp?.left ?? 0) + (vp?.width ?? 800) / 2, y: (vp?.top ?? 0) + (vp?.height ?? 600) / 2 });
      const jitter = (nodes.length % 5) * 24;
      const node: ANode = { id: uid("n"), type: data.kind, position: { x: center.x - 100 + jitter, y: center.y - 60 + jitter }, data, selected: true };
      setNodes((ns) => [...ns.map((n) => ({ ...n, selected: false })), node]);
    }
    setForm({ open: false });
    toast.success(form.editId ? t("تم حفظ التعديلات") : t("تمت إضافة العنصر"));
  };
  const duplicate = (n: ANode) => {
    pushHistory();
    // Duplicates share no binary refs to avoid one deletion breaking the other.
    const { imageId: _i, attachments: _a, ...rest } = n.data;
    const copy: ANode = { ...(n.width ? { width: n.width } : {}), ...(n.height ? { height: n.height } : {}), id: uid("n"), type: n.type, position: { x: n.position.x + 40, y: n.position.y + 40 }, data: n.data.kind === "floatingImage" ? { ...n.data } : { ...rest } as AtlasNodeData, selected: true };
    setNodes((ns) => [...ns.map((x) => ({ ...x, selected: false })), copy]);
    if (n.data.kind !== "floatingImage" && (n.data.imageId || n.data.attachments?.length)) toast.info(t("تم التكرار بدون الصور والمرفقات"));
  };
  const removeNode = (id: string) => {
    if (!window.confirm(t("هل تريد حذف هذا العنصر؟"))) return;
    pushHistory();
    setNodes((ns) => ns.filter((n) => n.id !== id));
    setEdges((es) => es.filter((e) => e.source !== id && e.target !== id));
  };

  const addElement = (data: AtlasNodeData, width: number, height: number, position?: { x: number; y: number }) => {
    const rect = document.querySelector(".react-flow")?.getBoundingClientRect();
    const center = rf.screenToFlowPosition({ x: (rect?.left ?? 0) + (rect?.width ?? 800) / 2, y: (rect?.top ?? 0) + (rect?.height ?? 600) / 2 });
    pushHistory();
    setNodes(ns => [...ns.map(n => ({ ...n, selected: false })), { id: uid("element"), type: data.kind, data, width, height, position: position ?? { x: center.x - width / 2, y: center.y - height / 2 }, selected: true }]);
    setEdges(es => es.map(e => ({ ...e, selected: false })));
  };
  const addShape = (shape: ShapeKind) => addElement({ kind: "shape", title: "", shape }, shape === "rectangle" || shape === "roundedRectangle" ? 240 : 160, 160);
  const addImage = async (file: File, position?: { x: number; y: number }) => {
    const error = validateFile(file, true); if (error) { toast.error(error); return; }
    let temporary = "";
    try {
      temporary = URL.createObjectURL(file);
      const size = await new Promise<{ width: number; height: number }>((resolve, reject) => { const image = new Image(); image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight }); image.onerror = reject; image.src = temporary; });
      const ratio = size.width / size.height;
      const width = Math.min(size.width, 360), height = width / ratio;
      const imageId = await putFile(file);
      addElement({ kind: "floatingImage", title: file.name, imageId, aspectRatio: ratio, rotation: 0 }, width, height, position);
    } catch { toast.error(t("تعذّر إضافة الصورة")); }
    finally { if (temporary) URL.revokeObjectURL(temporary); }
  };
  const flushMap = () => {
    try { saveMap({ id: initial.id, title, createdAt: initial.createdAt, updatedAt: Date.now(), nodes: nodes.map(n => ({ id: n.id, type: n.data.kind, position: n.position, data: n.data, ...(n.width ? { width: n.width } : {}), ...(n.height ? { height: n.height } : {}) })), edges: edges.map(toStoredEdge) }); return true; }
    catch { toast.error(t("فشل الحفظ")); return false; }
  };

  /* ---------- import/export ---------- */
  const exportJson = () => {
    const payload = {
      format: "concept-atlas", version: 2, exportedAt: new Date().toISOString(),
      note: "يحتوي هذا الملف على معرّفات المرفقات فقط؛ الصور والملفات نفسها محفوظة في متصفحك ولا تُضمَّن في الملف.",
      map: { id: initial.id, title, createdAt: initial.createdAt, updatedAt: Date.now(),
        nodes: nodes.map((n) => ({ id: n.id, type: n.data.kind, position: n.position, data: n.data, ...(n.width ? { width: n.width } : {}), ...(n.height ? { height: n.height } : {}) })), edges: edges.map(toStoredEdge) },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `${title.replace(/[\\/:*?"<>|]/g, "_") || "atlas"}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    const hasFiles = nodes.some((n) => n.data.imageId || n.data.attachments?.length);
    toast.success(t("تم تصدير الخريطة"), { description: hasFiles ? t("ملاحظة: الصور والمرفقات لا تُضمَّن في ملف JSON، بل مراجعها فقط.") : undefined });
  };
  const [prefs, updatePrefs] = useBoardPrefs();
  const [exporting, setExporting] = useState(false);
  const exportPng = async () => {
    if (!nodes.length) { toast.info(t("الخريطة فارغة")); return; }
    const vpEl = document.querySelector<HTMLElement>(".react-flow__viewport");
    if (!vpEl) return;
    setExporting(true);
    try {
      const bounds = getNodesBounds(nodes.map(n => { if (n.data.kind !== "floatingImage" || !n.data.rotation) return n; const angle = n.data.rotation * Math.PI / 180; const width = n.width ?? 360, height = n.height ?? 180; const rotatedWidth = Math.abs(width * Math.cos(angle)) + Math.abs(height * Math.sin(angle)); const rotatedHeight = Math.abs(width * Math.sin(angle)) + Math.abs(height * Math.cos(angle)); return { ...n, position: { x: n.position.x + (width - rotatedWidth) / 2, y: n.position.y + (height - rotatedHeight) / 2 }, measured: { width: rotatedWidth, height: rotatedHeight } }; }));
      const pad = 60, scale = 3;
      const w = Math.min(Math.ceil(bounds.width + pad * 2), 6000), h = Math.min(Math.ceil(bounds.height + pad * 2), 6000);
      const vp = getViewportForBounds(bounds, w, h, 0.05, 2, 0);
      const bg = getComputedStyle(document.documentElement).getPropertyValue("--canvas").trim();
      const url = await toPng(vpEl, {
        backgroundColor: bg || "#f7f8fa", width: w, height: h, pixelRatio: scale,
        style: { width: `${w}px`, height: `${h}px`, transform: `translate(${vp.x}px, ${vp.y}px) scale(${vp.zoom})` },
        filter: (el) => !(el instanceof HTMLElement && (el.classList?.contains("react-flow__handle") || el.classList?.contains("react-flow__resize-control"))),
      });
      const a = document.createElement("a"); a.href = url;
      a.download = `${title.replace(/[\\/:*?"<>|]/g, "_") || "atlas"}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      toast.success(t("تم تصدير اللوحة كصورة عالية الدقة"));
    } catch (e) {
      console.error(e); toast.error(t("تعذّر تصدير الصورة"));
    } finally { setExporting(false); }
  };
  const importJson = async (f: File) => {
    try {
      const raw = JSON.parse(await f.text());
      const m = parseMap(raw?.map ?? raw);
      if (!m) throw new Error("schema");
      const idMap = new Map(m.nodes.map((n) => [n.id, uid("n")]));
      const imported: AtlasMap = {
        ...m, id: uid("map"), title: `${m.title} (مستورد)`, createdAt: Date.now(), updatedAt: Date.now(),
        nodes: m.nodes.map((n) => ({ ...n, id: idMap.get(n.id) ?? n.id })),
        edges: m.edges.map((e) => ({ ...e, id: uid("e"), source: idMap.get(e.source) ?? e.source, target: idMap.get(e.target) ?? e.target })),
      };
      onCreate(imported);
      toast.success(t("تم الاستيراد كخريطة جديدة"), { description: t("الصور غير الموجودة في هذا المتصفح ستظهر كغير متاحة.") });
    } catch {
      toast.error(t("ملف غير صالح"), { description: t("تأكد من اختيار ملف JSON مُصدَّر من أطلس المفاهيم.") });
    }
  };

  const editingNode = form.editId ? nodes.find((n) => n.id === form.editId)?.data ?? null : null;
  const flowNodeTypes = useMemo(() => nodeTypes, []);

  return (
    <div className="flex h-dvh flex-col" dir={dir}>
      <Toolbar title={title} maps={maps} currentId={initial.id} status={status} nodes={nodes}
        canUndo={past.current.length > 0} canRedo={future.current.length > 0}
        onRename={setTitle} onSwitch={id => { if (flushMap()) onOpen(id); }} onNew={() => { if (flushMap()) onCreate(createBlankMap(t("خريطة جديدة"))); }}
        onSample={() => { if (flushMap()) onCreate(createSampleMap()); }} onAutomationSample={() => { if (flushMap()) onCreate(createAutomationMap()); }} onDelete={() => onDeleted(initial.id)}
        onShape={addShape} onImage={addImage} onAdd={() => setForm({ open: true })} onUndo={undo} onRedo={redo} onExport={exportJson} onExportPng={exportPng} exportingPng={exporting} onImport={importJson} onFocusNode={focusNode} />

      <div className="relative min-h-0 flex-1" dir="ltr" onDragOver={e => { if (e.dataTransfer.types.includes("Files")) e.preventDefault(); }} onDrop={e => { if (!e.dataTransfer.files.length) return; e.preventDefault(); const position = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY }); Array.from(e.dataTransfer.files).forEach((file, i) => void addImage(file, { x: position.x + i * 24, y: position.y + i * 24 })); }}>
        <div className="absolute inset-0 isolate z-0"><ReactFlow
          nodes={nodes} edges={edges.map(e => ({ ...e, label: prefs.labels ? e.data?.["label"] as string : undefined }))} nodeTypes={flowNodeTypes} colorMode={prefs.theme}
          onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect}
          isValidConnection={isValidConnection} connectionMode={ConnectionMode.Loose}
          onNodeDragStart={pushHistory} onNodeDoubleClick={(_, n) => { if (n.data.kind !== "shape" && n.data.kind !== "floatingImage") setForm({ open: true, editId: n.id }); }}
          onPaneClick={deselect} deleteKeyCode={["Delete", "Backspace"]} onBeforeDelete={async () => window.confirm(t("هل تريد حذف هذا العنصر؟"))}
          fitView fitViewOptions={{ padding: 0.25, maxZoom: 1.2 }} minZoom={0.15} maxZoom={2.5}
          defaultEdgeOptions={{ interactionWidth: 20 }} proOptions={{ hideAttribution: true }}
        >
          <Panel position="top-right"><div dir={dir} className="flex items-center gap-3 rounded-md border bg-card/95 px-3 py-2 text-xs text-muted-foreground"><span>{nodes.length} {t("عناصر")}</span><span className="h-3 w-px bg-border" /><span>{edges.length} {t("علاقات")}</span></div></Panel>
          {prefs.background !== "none" && <Background key={prefs.background}
            variant={prefs.background === "lines" ? BackgroundVariant.Lines : prefs.background === "cross" ? BackgroundVariant.Cross : BackgroundVariant.Dots}
            gap={prefs.background === "dots" ? 22 : 28} size={prefs.background === "cross" ? 6 : 1.4} color="var(--canvas-dot)" />}
          <Panel position="bottom-center"><BoardSettingsBar prefs={prefs} update={updatePrefs} /></Panel>
          {prefs.minimap && <MiniMap pannable zoomable className="!hidden md:!block" nodeColor={(n) => ((n.data as AtlasNodeData).color as string) || "var(--muted-foreground)"} maskColor="color-mix(in oklab, var(--canvas) 70%, transparent)" />}
          <Panel position="bottom-left">
            <div className="flex flex-col gap-1 rounded-lg border bg-card p-1 shadow-node" dir={dir}>
              <Button size="icon" variant="ghost" aria-label={t("تكبير")} title={t("تكبير")} onClick={() => rf.zoomIn({ duration: 200 })}><ZoomIn className="size-4" /></Button>
              <Button size="icon" variant="ghost" aria-label={t("تصغير")} title={t("تصغير")} onClick={() => rf.zoomOut({ duration: 200 })}><ZoomOut className="size-4" /></Button>
              <Button size="icon" variant="ghost" aria-label={t("ملاءمة العرض")} title={t("ملاءمة العرض")} onClick={() => rf.fitView({ padding: 0.25, duration: 400, maxZoom: 1.2 })}><Maximize className="size-4" /></Button>
              <Button size="icon" variant="ghost" aria-label={t("إلغاء التحديد")} title={t("إلغاء التحديد")} onClick={deselect}><MousePointerSquareDashed className="size-4" /></Button>
            </div>
          </Panel>
        </ReactFlow></div>

        {nodes.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6" dir={dir}>
            <div className="pointer-events-auto w-full max-w-md text-center">
              <svg className="atlas-empty-art mx-auto mb-7 h-32 w-56" viewBox="0 0 224 128" aria-hidden="true">
                <path className="art-line" d="M64 37H92Q112 37 112 64T132 91H160M112 64H171" />
                <rect className="art-muted" x="5" y="15" width="68" height="44" rx="7" />
                <rect className="art-accent" x="88" y="43" width="49" height="43" rx="7" />
                <rect className="art-muted" x="154" y="72" width="64" height="41" rx="7" />
                <circle className="art-accent" cx="185" cy="30" r="17" />
                <path className="art-line" d="M21 31H56M21 41H44M101 64H124M112 53V75M169 88H204M169 98H190M177 30H193M185 22V38" />
              </svg>
              <h2 className="text-2xl font-bold">{t("مساحتك فارغة")}</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t("كل فكرة كبيرة تبدأ بنقطة.")}</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button onClick={() => setForm({ open: true })}><Plus className="size-4" />{t("أضف أول عنصر")}</Button>
                <Button variant="outline" onClick={() => onCreate(createSampleMap())}><Sparkles className="size-4" />{t("افتح مثالاً")}</Button>
              </div>
            </div>
          </div>
        )}

        <div dir={dir}>
          {selectedNode && (selectedNode.data.kind === "shape" || selectedNode.data.kind === "floatingImage") && <ElementPanel node={selectedNode} onClose={deselect} onChange={data => { pushHistory(); setNodes(ns => ns.map(n => n.id === selectedNode.id ? { ...n, data } : n)); }} onDuplicate={() => duplicate(selectedNode)} onDelete={() => removeNode(selectedNode.id)} />}
          {selectedNode && selectedNode.data.kind !== "shape" && selectedNode.data.kind !== "floatingImage" && <NodePanel node={selectedNode} onClose={deselect} onEdit={() => setForm({ open: true, editId: selectedNode.id })} onDuplicate={() => duplicate(selectedNode)} onDelete={() => removeNode(selectedNode.id)} />}
          {selectedEdge && <EdgePanel edge={selectedEdge} nodes={nodes} onClose={deselect}
            onChange={details => { pushHistory(); setEdges(es => es.map(e => e.id === selectedEdge.id ? { ...toFlowEdge(details), selected: true } : e)); }}
            onReverse={() => { pushHistory(); setEdges((es) => es.map((e) => e.id === selectedEdge.id ? ({ ...toFlowEdge({ ...toStoredEdge(e), source: e.target, target: e.source, sourceHandle: e.targetHandle ?? null, targetHandle: e.sourceHandle ?? null, updatedAt: Date.now() }), selected: true }) : e)); }}
            onDelete={() => { if (!window.confirm(t("هل تريد حذف هذا العنصر؟"))) return; pushHistory(); setEdges((es) => es.filter((e) => e.id !== selectedEdge.id)); }} />}
        </div>
      </div>

      <NodeForm open={form.open} initial={editingNode} onClose={() => setForm({ open: false })} onSave={saveNode} onShape={addShape} onImage={addImage} />
      <RelationDialog open={!!pendingConn} onCancel={() => setPendingConn(null)} onConfirm={confirmConnection} />
    </div>
  );
}
