import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { t, useLocale } from "./i18n";
import { relationshipTypes, normalizeRelationship } from "./relationships";
import { isValidUrl, RELATION_PRESETS } from "./config";
import type { StoredEdge } from "./types";
export function RelationshipEditor({ initial, onSave, onCancel, onDirty }: { initial: StoredEdge; onSave: (edge: StoredEdge) => void; onCancel: () => void; onDirty?: (dirty: boolean) => void }) {
  const { dir } = useLocale();
  const [draft, setDraft] = useState(() => normalizeRelationship(initial));
  const [defaultColor, setDefaultColor] = useState("");
  useEffect(() => setDefaultColor(getComputedStyle(document.documentElement).getPropertyValue("--relationship-color").trim()), []);
  useEffect(() => { onDirty?.(JSON.stringify(draft) !== JSON.stringify(normalizeRelationship(initial))); }, [draft, initial, onDirty]);
  const [error, setError] = useState("");
  const update = (key: string, value: unknown) => setDraft(s => ({ ...s, [key]: value }));
  const cancel = () => { if (JSON.stringify(draft) === JSON.stringify(normalizeRelationship(initial)) || window.confirm(t("هل تريد تجاهل التعديلات غير المحفوظة؟"))) onCancel(); };
  const select = (key: keyof StoredEdge, label: string, options: Record<string, string>) => <label className="block space-y-1 text-sm font-semibold">{t(label)}<select aria-label={t(label)} value={String(draft[key] ?? "")} className="h-9 w-full rounded-md border bg-background px-2 text-foreground" onChange={e => update(key, e.target.value)}>{Object.entries(options).map(([v, text]) => <option key={v} value={v}>{t(text)}</option>)}</select></label>;
  return <div dir={dir} className="space-y-3">
    {select("relationshipType", "نوع العلاقة", relationshipTypes)}
    {select("direction", "الاتجاه", { directed: "موجّهة", bidirectional: "ثنائية الاتجاه", undirected: "غير موجّهة" })}
    <label className="block space-y-1 text-sm font-semibold">{t("وصف العلاقة")}<Input aria-label={t("وصف العلاقة")} value={draft.label} onChange={e => update("label", e.target.value)} /></label>
    <div className="flex flex-wrap gap-1">{RELATION_PRESETS.map(preset => <Button key={preset} variant="outline" size="sm" onClick={() => update("label", t(preset))}>{t(preset)}</Button>)}</div>
    {([['explanation', 'الشرح'], ['example', 'مثال'], ['notes', 'ملاحظات']] as const).map(([key, label]) => <label key={key} className="block space-y-1 text-sm font-semibold">{t(label)}<Textarea aria-label={t(label)} rows={2} value={draft[key] ?? ""} onChange={e => update(key, e.target.value)} /></label>)}
    <label className="block space-y-1 text-sm font-semibold">{t("رابط مرجعي")}<Input dir="ltr" aria-label={t("رابط مرجعي")} value={draft.sourceUrl ?? ""} onChange={e => { update("sourceUrl", e.target.value); setError(""); }} /></label>
    <label className="block space-y-1 text-sm font-semibold">{t("القوة / الثقة")}<Input type="number" min={0} max={100} aria-label={t("القوة / الثقة")} value={draft.confidence ?? ""} onChange={e => update("confidence", e.target.value === "" ? undefined : Math.max(0, Math.min(100, Number(e.target.value))))} /></label>
    <label className="flex items-center justify-between text-sm font-semibold">{t("اللون")}<Input type="color" aria-label={t("اللون")} className="w-14" value={draft.color || defaultColor} onChange={e => update("color", e.target.value)} /></label>
    {select("lineStyle", "نمط الخط", { solid: "متصل", dashed: "متقطع", dotted: "منقّط" })}
    {select("arrowStyle", "نمط السهم", { closed: "مغلق", open: "مفتوح", none: "بلا سهم" })}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex gap-2"><Button onClick={() => { if (draft.sourceUrl && !isValidUrl(draft.sourceUrl)) { setError(t("أدخل رابطاً صحيحاً يبدأ بـ http:// أو https://")); return; } onSave({ ...draft, createdAt: draft.createdAt ?? Date.now(), updatedAt: Date.now() }); }}>{t("حفظ")}</Button><Button variant="outline" onClick={cancel}>{t("إلغاء")}</Button></div>
  </div>;
}
