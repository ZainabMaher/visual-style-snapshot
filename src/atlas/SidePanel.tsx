import { RelationshipEditor } from "./RelationshipEditor";
import { toStoredEdge } from "./relationships";
import { t, useLocale } from "./i18n";
import { useEffect, useState } from "react";
import type { Edge, Node } from "@xyflow/react";
import { Copy, ExternalLink, Paperclip, Pencil, Repeat, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KINDS, RELATION_COLORS, RELATION_PRESETS } from "./config";
import type { AtlasNodeData, NodeKind, StoredEdge } from "./types";
import { getFile } from "./storage";
import { useFileUrl } from "./useFileUrl";

const LABELS: Record<string, string> = { role: t("الدور"), author: t("المؤلف/القائل"), year: t("السنة"), status: t("الحالة"), priority: t("الأولوية"), notes: t("ملاحظات"), source: t("المصدر"), resourceType: t("نوع المورد") };

function PanelShell({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const { dir } = useLocale();
  return (
    <aside className="absolute inset-x-2 bottom-2 z-30 max-h-[55vh] overflow-y-auto rounded-lg border bg-card p-5 shadow-panel md:inset-x-auto md:bottom-auto md:top-3 md:start-3 md:max-h-[calc(100%-1.5rem)] md:w-[340px] animate-in fade-in slide-in-from-right-2">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-bold text-muted-foreground">{title}</h2>
        <Button size="icon" variant="ghost" aria-label={t("إلغاء التحديد")} onClick={onClose}><X className="size-4" /></Button>
      </div>
      {children}
    </aside>
  );
}

export function NodePanel({ node, onEdit, onDuplicate, onDelete, onClose }: {
  node: Node<AtlasNodeData>; onEdit: () => void; onDuplicate: () => void; onDelete: () => void; onClose: () => void;
}) {
  const { dir } = useLocale();
  const d = node.data; const K = KINDS[d.kind as NodeKind];
  const img = useFileUrl(d.imageId);
  const open = async (id: string) => {
    const b = await getFile(id).catch(() => undefined);
    if (!b) return alert(t("الملف غير متاح في هذا المتصفح"));
    window.open(URL.createObjectURL(b), "_blank");
  };
  return (
    <PanelShell title={t(K.label)} onClose={onClose}>
      {img && <img src={img} alt="" className="mb-3 block h-auto w-full rounded-lg" />}
      <div className="flex items-start gap-2"><K.icon className="mt-1 size-4 shrink-0 text-primary" /><h3 className="text-lg font-bold leading-snug break-words">{d.title}</h3></div>
      {d.description && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{d.description}</p>}
      <dl className="mt-3 space-y-1 text-sm">
        {Object.entries(LABELS).map(([k, l]) => d[k] ? <div key={k} className="flex gap-2"><dt className="text-muted-foreground">{t(l)}:</dt><dd className="font-semibold break-words">{String(d[k])}</dd></div> : null)}
      </dl>
      {d.url && <a href={d.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline" dir="ltr"><ExternalLink className="size-3.5" />{t("فتح الرابط")}</a>}
      {!!d.attachments?.length && (
        <div className="mt-3 space-y-1">
          {d.attachments.map((a) => <button key={a.id} onClick={() => open(a.id)} className="flex w-full items-center gap-2 rounded-md border px-2 py-1 text-start text-xs hover:bg-secondary"><Paperclip className="size-3.5" /><span className="truncate" dir="auto">{a.name}</span></button>)}
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" onClick={onEdit}><Pencil className="size-4" />{t("تعديل")}</Button>
        <Button size="sm" variant="outline" onClick={onDuplicate}><Copy className="size-4" />{t("تكرار")}</Button>
        <Button size="sm" variant="outline" className="text-destructive" onClick={onDelete}><Trash2 className="size-4" />{t("حذف")}</Button>
      </div>
    </PanelShell>
  );
}

export function EdgePanel({ edge, nodes, onChange, onReverse, onDelete, onClose }: {
  edge: Edge; nodes: Node<AtlasNodeData>[]; onChange: (edge: StoredEdge) => void; onReverse: () => void; onDelete: () => void; onClose: () => void;
}) {
  useLocale();
  const [dirty, setDirty] = useState(false);
  const close = () => { if (!dirty || window.confirm(t("هل تريد تجاهل التعديلات غير المحفوظة؟"))) onClose(); };
  const name = (id: string) => nodes.find(n => n.id === id)?.data.title ?? "?";
  return <PanelShell title={t("علاقة")} onClose={close}>
    <p className="mb-3 text-sm break-words">{name(edge.source)} ↔ {name(edge.target)}</p>
    <RelationshipEditor key={edge.id + String(edge.data?.["updatedAt"])} initial={toStoredEdge(edge)} onSave={details => { setDirty(false); onChange(details); }} onCancel={onClose} onDirty={setDirty} />
    <div className="mt-4 flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={onReverse}><Repeat className="size-4" />{t("عكس الاتجاه")}</Button><Button variant="outline" size="sm" className="text-destructive" onClick={onDelete}><Trash2 className="size-4" />{t("حذف العلاقة")}</Button></div>
  </PanelShell>;
}
