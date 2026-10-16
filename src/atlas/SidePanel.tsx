import { useEffect, useState } from "react";
import type { Edge, Node } from "@xyflow/react";
import { Copy, ExternalLink, Paperclip, Pencil, Repeat, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KINDS, RELATION_COLORS, RELATION_PRESETS } from "./config";
import type { AtlasNodeData } from "./types";
import { getFile } from "./storage";
import { useFileUrl } from "./useFileUrl";

const LABELS: Record<string, string> = { role: "الدور", author: "المؤلف/القائل", year: "السنة", status: "الحالة", priority: "الأولوية", notes: "ملاحظات", source: "المصدر", resourceType: "نوع المورد" };

function PanelShell({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <aside className="absolute inset-x-2 bottom-2 z-10 max-h-[55vh] overflow-y-auto rounded-2xl border bg-card p-4 shadow-panel md:inset-x-auto md:bottom-auto md:top-3 md:start-3 md:max-h-[calc(100%-1.5rem)] md:w-80 animate-in fade-in slide-in-from-right-2">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-bold text-muted-foreground">{title}</h2>
        <Button size="icon" variant="ghost" aria-label="إلغاء التحديد" onClick={onClose}><X className="size-4" /></Button>
      </div>
      {children}
    </aside>
  );
}

export function NodePanel({ node, onEdit, onDuplicate, onDelete, onClose }: {
  node: Node<AtlasNodeData>; onEdit: () => void; onDuplicate: () => void; onDelete: () => void; onClose: () => void;
}) {
  const d = node.data; const K = KINDS[d.kind];
  const img = useFileUrl(d.imageId);
  const open = async (id: string) => {
    const b = await getFile(id).catch(() => undefined);
    if (!b) return alert("الملف غير متاح في هذا المتصفح");
    window.open(URL.createObjectURL(b), "_blank");
  };
  return (
    <PanelShell title={K.label} onClose={onClose}>
      {img && <img src={img} alt="" className="mb-3 max-h-48 w-full rounded-lg object-cover" />}
      <div className="flex items-start gap-2"><K.icon className="mt-1 size-4 shrink-0 text-primary" /><h3 className="text-lg font-bold leading-snug break-words">{d.title}</h3></div>
      {d.description && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{d.description}</p>}
      <dl className="mt-3 space-y-1 text-sm">
        {Object.entries(LABELS).map(([k, l]) => d[k] ? <div key={k} className="flex gap-2"><dt className="text-muted-foreground">{l}:</dt><dd className="font-semibold break-words">{String(d[k])}</dd></div> : null)}
      </dl>
      {d.url && <a href={d.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline" dir="ltr"><ExternalLink className="size-3.5" />فتح الرابط</a>}
      {!!d.attachments?.length && (
        <div className="mt-3 space-y-1">
          {d.attachments.map((a) => <button key={a.id} onClick={() => open(a.id)} className="flex w-full items-center gap-2 rounded-md border px-2 py-1 text-start text-xs hover:bg-secondary"><Paperclip className="size-3.5" /><span className="truncate" dir="auto">{a.name}</span></button>)}
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" onClick={onEdit}><Pencil className="size-4" />تعديل</Button>
        <Button size="sm" variant="outline" onClick={onDuplicate}><Copy className="size-4" />تكرار</Button>
        <Button size="sm" variant="outline" className="text-destructive" onClick={onDelete}><Trash2 className="size-4" />حذف</Button>
      </div>
    </PanelShell>
  );
}

export function EdgePanel({ edge, nodes, onChange, onReverse, onDelete, onClose }: {
  edge: Edge; nodes: Node<AtlasNodeData>[]; onChange: (label: string, color?: string) => void; onReverse: () => void; onDelete: () => void; onClose: () => void;
}) {
  const [label, setLabel] = useState(String(edge.label ?? ""));
  useEffect(() => setLabel(String(edge.label ?? "")), [edge.id]);
  const color = (edge.data?.["color"] as string) || RELATION_COLORS[0];
  const name = (id: string) => nodes.find((n) => n.id === id)?.data.title ?? "؟";
  return (
    <PanelShell title="علاقة" onClose={onClose}>
      <p className="text-sm"><b>{name(edge.source)}</b> <span className="text-muted-foreground">←</span> <b>{name(edge.target)}</b></p>
      <label className="mt-3 block text-sm font-semibold" htmlFor="edge-label">وصف العلاقة</label>
      <Input id="edge-label" className="mt-1" value={label} onChange={(e) => setLabel(e.target.value)} onBlur={() => onChange(label.trim(), color)} onKeyDown={(e) => e.key === "Enter" && onChange(label.trim(), color)} />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {RELATION_PRESETS.map((p) => <button key={p} onClick={() => { setLabel(p); onChange(p, color); }} className="rounded-full border px-2.5 py-0.5 text-xs font-semibold hover:bg-secondary">{p}</button>)}
      </div>
      <div className="mt-3 text-sm font-semibold">اللون</div>
      <div className="mt-1 flex gap-2">
        {RELATION_COLORS.map((c) => <button key={c} aria-label={`لون ${c}`} onClick={() => onChange(label.trim(), c)} className={`size-6 rounded-full border-2 ${c === color ? "border-foreground" : "border-card"}`} style={{ background: c }} />)}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={onReverse}><Repeat className="size-4" />عكس الاتجاه</Button>
        <Button size="sm" variant="outline" className="text-destructive" onClick={onDelete}><Trash2 className="size-4" />حذف العلاقة</Button>
      </div>
    </PanelShell>
  );
}
