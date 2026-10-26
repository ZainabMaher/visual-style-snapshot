import { t } from "./i18n";
import { normalizeRelationship } from "./relationships";
import { NODE_KINDS, type AtlasMap, type MapMeta, type StoredEdge, type StoredNode } from "./types";

const INDEX_KEY = "atlas:index";
const CURRENT_KEY = "atlas:current";
const mapKey = (id: string) => `atlas:map:${id}`;

export const uid = (p = "id") => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function loadIndex(): MapMeta[] {
  try {
    const raw = JSON.parse(localStorage.getItem(INDEX_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((m) => m && typeof m.id === "string" && typeof m.title === "string");
  } catch { return []; }
}
function saveIndex(list: MapMeta[]) { localStorage.setItem(INDEX_KEY, JSON.stringify(list)); }

export const getCurrentId = () => localStorage.getItem(CURRENT_KEY);
export const setCurrentId = (id: string) => { try { localStorage.setItem(CURRENT_KEY, id); } catch { /* ignore */ } };

/** Validates & normalises unknown data into a map. Returns null if not a valid map. */
export function parseMap(raw: unknown): AtlasMap | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as any;
  if (typeof r.title !== "string" || !Array.isArray(r.nodes) || !Array.isArray(r.edges)) return null;
  const nodes: StoredNode[] = [];
  for (const n of r.nodes as any[]) {
    if (!n || typeof n.id !== "string" || !n.data || typeof n.data.title !== "string") return null;
    const kind = n.data.kind === "shape" || n.data.kind === "floatingImage" ? n.data.kind : NODE_KINDS.includes(n.data.kind) ? n.data.kind : NODE_KINDS.includes(n.type) ? n.type : "custom";
    const x = Number(n.position?.x), y = Number(n.position?.y);
    nodes.push({ id: n.id, type: kind, position: { x: isFinite(x) ? x : 0, y: isFinite(y) ? y : 0 }, data: { ...n.data, kind }, ...(Number(n.width) > 0 ? { width: Number(n.width) } : {}), ...(Number(n.height) > 0 ? { height: Number(n.height) } : {}) });
  }
  const ids = new Set(nodes.map((n) => n.id));
  const edges: StoredEdge[] = [];
  for (const e of r.edges as any[]) {
    if (!e || typeof e.id !== "string" || typeof e.source !== "string" || typeof e.target !== "string") return null;
    if (!ids.has(e.source) || !ids.has(e.target)) continue; // drop dangling edges
    edges.push(normalizeRelationship({ ...e, id: e.id, source: e.source, target: e.target, sourceHandle: e.sourceHandle ?? null, targetHandle: e.targetHandle ?? null, label: typeof e.label === "string" ? e.label : "", color: typeof e.color === "string" ? e.color : undefined }));
  }
  return {
    id: typeof r.id === "string" ? r.id : uid("map"),
    title: r.title, nodes, edges,
    createdAt: Number(r.createdAt) || Date.now(), updatedAt: Number(r.updatedAt) || Date.now(),
  };
}

export function loadMap(id: string): AtlasMap | null {
  try {
    const raw = localStorage.getItem(mapKey(id));
    return raw ? parseMap(JSON.parse(raw)) : null;
  } catch { return null; }
}

/** Throws on failure so callers can show an accurate error state. */
export function saveMap(map: AtlasMap) {
  localStorage.setItem(mapKey(map.id), JSON.stringify(map));
  const idx = loadIndex();
  const meta = { id: map.id, title: map.title, updatedAt: map.updatedAt };
  const i = idx.findIndex((m) => m.id === map.id);
  if (i >= 0) idx[i] = meta; else idx.push(meta);
  saveIndex(idx);
  try { window.dispatchEvent(new CustomEvent("atlas:saved", { detail: map.id })); } catch { /* non-browser */ }
}

export function deleteMap(id: string) {
  const map = loadMap(id);
  localStorage.removeItem(mapKey(id));
  saveIndex(loadIndex().filter((m) => m.id !== id));

}

export function createBlankMap(title = "خريطة جديدة"): AtlasMap {
  const now = Date.now();
  return { id: uid("map"), title, createdAt: now, updatedAt: now, nodes: [], edges: [] };
}

/* ---------------- IndexedDB file store ---------------- */
const DB = "concept-atlas"; const STORE = "files";
let dbPromise: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((res, rej) => {
      if (typeof indexedDB === "undefined") return rej(new Error(t("IndexedDB غير متاح في هذا المتصفح")));
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => res(req.result);
      req.onerror = () => { dbPromise = null; rej(req.error); };
    });
  }
  return dbPromise;
}
function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return db().then((d) => new Promise<T>((res, rej) => {
    const transaction = d.transaction(STORE, mode);
    const r = fn(transaction.objectStore(STORE));
    transaction.oncomplete = () => res(r.result);
    transaction.onerror = () => rej(transaction.error);
    transaction.onabort = () => rej(transaction.error ?? new Error(t("تم إلغاء العملية")));
  }));
}
export async function putFile(file: Blob): Promise<string> {
  const id = uid("file");
  await tx("readwrite", (s) => s.put(file, id));
  return id;
}
export const getFile = (id: string) => tx<Blob | undefined>("readonly", (s) => s.get(id));
export const deleteFile = (id: string) => tx("readwrite", (s) => s.delete(id)).then(() => undefined);

export const MAX_FILE_MB = 5;
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
export function validateFile(f: File, imageOnly: boolean): string | null {
  if (f.size > MAX_FILE_MB * 1024 * 1024) return `${t("حجم الملف أكبر من")} ${MAX_FILE_MB} ${t("ميغابايت")}`;
  if (imageOnly && !IMAGE_TYPES.includes(f.type)) return t("نوع الصورة غير مدعوم (PNG أو JPG أو WEBP أو GIF)");
  if (!imageOnly && !(IMAGE_TYPES.includes(f.type) || /pdf|text|word|document|sheet|presentation|msword|excel|powerpoint/.test(f.type)))
    return t("نوع الملف غير مدعوم (صور، PDF، مستندات نصية أو مكتبية)");
  return null;
}
