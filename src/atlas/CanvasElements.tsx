import { useEffect, useState } from "react";
import { NodeResizer, useReactFlow, type NodeProps, type Node } from "@xyflow/react";
import { useFileUrl } from "./useFileUrl";
import { RelationshipHandles } from "./NodeControls";
import { t, useLocale } from "./i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Copy, Trash2, X } from "lucide-react";
import type { AtlasNodeData, ShapeKind } from "./types";
export const shapes: Record<ShapeKind, string> = { circle: "دائرة", square: "مربع", rectangle: "مستطيل", roundedRectangle: "مستطيل مستدير" };
export function ElementNode({ id, data, selected }: NodeProps<Node<AtlasNodeData>>) {
  useLocale();
  const url = useFileUrl(data.imageId);
  const rf = useReactFlow();
  const image = data.kind === "floatingImage";
  const locked = image || data.shape === "circle" || data.shape === "square";
  return <>
    <NodeResizer isVisible={selected} minWidth={40} minHeight={40} keepAspectRatio={locked} onResizeEnd={(_, p) => rf.updateNode(id, { width: p.width, height: p.height })} />
    <RelationshipHandles />
    <div className="atlas-element" style={{ width: "100%", height: "100%", transform: `rotate(${data.rotation ?? 0}deg)`, borderRadius: data.shape === "circle" ? "50%" : data.shape === "roundedRectangle" ? 8 : 0, background: image ? "transparent" : data.fill || "var(--accent)", border: image ? undefined : `${data.borderWidth ?? 2}px solid ${data.borderColor || "var(--ring)"}` }}>
      {image && (url ? <img src={url} alt={data.title} draggable={false} className="h-full w-full object-contain" /> : <span className="text-xs text-muted-foreground">{t("الصورة غير متاحة")}</span>)}
    </div>
  </>;
}
export function ElementPanel({ node, onChange, onDuplicate, onDelete, onClose }: { node: Node<AtlasNodeData>; onChange: (data: AtlasNodeData) => void; onDuplicate: () => void; onDelete: () => void; onClose: () => void }) {
  const { dir } = useLocale();
  const d = node.data;
  const [colors, setColors] = useState({ fill: "", borderColor: "" });
  useEffect(() => { const css = getComputedStyle(document.documentElement); setColors({ fill: css.getPropertyValue("--element-fill").trim(), borderColor: css.getPropertyValue("--element-border").trim() }); }, []);
  return <aside dir={dir} className="absolute end-3 top-3 z-10 w-64 max-w-[calc(100%-1.5rem)] rounded-lg border bg-card p-4 shadow-panel">
    <div className="flex items-center justify-between"><h2 className="font-bold">{t(d.kind === "shape" ? shapes[d.shape ?? "rectangle"] : "صورة مستقلة")}</h2><Button variant="ghost" size="icon" aria-label={t("إلغاء التحديد")} onClick={onClose}><X className="size-4" /></Button></div>
    {d.kind === "shape" && <>
      {([['fill', 'التعبئة'], ['borderColor', 'لون الإطار']] as const).map(([key, label]) => <label key={key} className="mt-3 flex items-center justify-between text-sm">{t(label)}<Input aria-label={t(label)} type="color" className="w-14" value={d[key] || colors[key]} onChange={e => onChange({ ...d, [key]: e.target.value })} /></label>)}
      <label className="mt-3 block text-sm">{t("سماكة الإطار")}<Input type="number" min={0} max={20} value={d.borderWidth ?? 2} onChange={e => onChange({ ...d, borderWidth: Math.max(0, Math.min(20, Number(e.target.value))) })} /></label>
    </>}
    {d.kind === "floatingImage" && <label className="mt-3 block text-sm">{t("زاوية الدوران")}<Input aria-label={t("زاوية الدوران")} type="number" min={-180} max={180} value={d.rotation ?? 0} onChange={e => onChange({ ...d, rotation: Math.max(-180, Math.min(180, Number(e.target.value))) })} /></label>}
    <div className="mt-4 flex gap-2"><Button variant="outline" size="sm" onClick={onDuplicate}><Copy className="size-4" />{t("تكرار")}</Button><Button variant="outline" size="sm" className="text-destructive" onClick={onDelete}><Trash2 className="size-4" />{t("حذف")}</Button></div>
  </aside>;
}
