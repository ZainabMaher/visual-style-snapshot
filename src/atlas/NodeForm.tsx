import { t, useLocale } from "./i18n";
import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ImagePlus, Paperclip, Trash2, X, Shapes } from "lucide-react";
import { shapes } from "./CanvasElements";
import { toast } from "sonner";
import { CUSTOM_ICONS, KINDS, PALETTE, isValidUrl, type FieldDef } from "./config";
import { NODE_KINDS, type AtlasNodeData, type AttachmentRef, type NodeKind, type ShapeKind } from "./types";
import { deleteFile, putFile, validateFile, MAX_FILE_MB } from "./storage";
import { useFileUrl } from "./useFileUrl";

interface Props {
  open: boolean;
  initial?: AtlasNodeData | null;
  onClose: () => void;
  onSave: (data: AtlasNodeData) => void;
  onShape: (shape: ShapeKind) => void;
  onImage: (file: File) => void;
}

type Values = Record<string, string>;
const STRING_KEYS = ["title", "description", "color", "url", "role", "author", "year", "status", "priority", "notes", "source", "resourceType", "icon"];

function toValues(d?: AtlasNodeData | null): Values {
  const v: Values = {};
  STRING_KEYS.forEach((k) => { if (typeof d?.[k] === "string") v[k] = d[k] as string; });
  return v;
}

export function NodeForm({ open, initial, onClose, onSave, onShape, onImage }: Props) {
  const { dir } = useLocale();
  const [kind, setKind] = useState<NodeKind>(initial && NODE_KINDS.includes(initial.kind as NodeKind) ? initial.kind as NodeKind : "idea");
  const [values, setValues] = useState<Values>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [imageId, setImageId] = useState<string | undefined>();
  const [pendingImage, setPendingImage] = useState<{ file: File; url: string } | null>(null);
  const [attachments, setAttachments] = useState<AttachmentRef[]>([]);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const imgInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const floatingInput = useRef<HTMLInputElement>(null);
  const existingImg = useFileUrl(imageId);

  useEffect(() => {
    if (!open) return;
    setKind(initial && NODE_KINDS.includes(initial.kind as NodeKind) ? initial.kind as NodeKind : "idea");
    setValues(toValues(initial));
    setImageId(initial?.imageId);
    setAttachments(initial?.attachments ?? []);
    setPendingImage(null); setPendingFiles([]); setErrors({});
  }, [open, initial]);

  useEffect(() => () => { if (pendingImage) URL.revokeObjectURL(pendingImage.url); }, [pendingImage]);

  const fields = KINDS[kind].fields;
  const set = (k: string, v: string) => { setValues((s) => ({ ...s, [k]: v })); setErrors((e) => ({ ...e, [k]: "" })); };

  const changeKind = (k: NodeKind) => {
    if (k === kind) return;
    const nextKeys = new Set(KINDS[k].fields.map((f) => f.key));
    const lost = KINDS[kind].fields.filter((f) => !nextKeys.has(f.key) && (
      f.key === "imageId" ? !!(imageId || pendingImage) : f.key === "attachments" ? attachments.length + pendingFiles.length > 0 : !!values[f.key]?.trim()
    ));
    if (lost.length && !window.confirm(`${t("النوع الجديد لا يحتوي على:")} ${lost.map((f) => t(f.label)).join(", ")}.\n${t("ستُحذف هذه البيانات عند الحفظ. هل تريد المتابعة؟")}`)) return;
    setKind(k); setErrors({});
  };

  const pickImage = (f?: File) => {
    if (!f) return;
    const err = validateFile(f, true);
    if (err) { setErrors((e) => ({ ...e, imageId: err })); return; }
    setErrors((e) => ({ ...e, imageId: "" }));
    setPendingImage({ file: f, url: URL.createObjectURL(f) });
  };
  const pickFiles = (list: FileList | null) => {
    if (!list) return;
    const ok: File[] = [];
    for (const f of Array.from(list)) {
      const err = validateFile(f, false);
      if (err) { setErrors((e) => ({ ...e, attachments: `${f.name}: ${err}` })); continue; }
      ok.push(f);
    }
    setPendingFiles((p) => [...p, ...ok]);
  };

  const submit = async () => {
    const errs: Record<string, string> = {};
    for (const f of fields) {
      const v = values[f.key]?.trim() ?? "";
      if (f.required && !v) errs[f.key] = t("هذا الحقل مطلوب");
      if (f.type === "url" && v && !isValidUrl(v)) errs[f.key] = t("أدخل رابطاً صحيحاً يبدأ بـ http:// أو https://");
      if (f.type === "year" && v && !/^-?\d{1,4}$/.test(v)) errs[f.key] = t("أدخل سنة صحيحة");
    }
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) return;

    setSaving(true);
    try {
      const keys = new Set(fields.map((f) => f.key));
      const data: AtlasNodeData = { kind, title: (values["title"] ?? "").trim() };
      for (const k of STRING_KEYS) if (k !== "title" && keys.has(k) && values[k]?.trim()) (data as any)[k] = values[k].trim();

      if (keys.has("imageId")) {
        if (pendingImage) {
          data.imageId = await putFile(pendingImage.file);

        } else if (imageId) data.imageId = imageId;

      }

      if (keys.has("attachments")) {
        const added: AttachmentRef[] = [];
        for (const f of pendingFiles) added.push({ id: await putFile(f), name: f.name, mime: f.type, size: f.size });
        const all = [...attachments, ...added];
        if (all.length) data.attachments = all;

      }

      onSave(data);
    } catch (e) {
      toast.error(t("تعذّر حفظ الملف في مساحة التخزين المحلية"), { description: e instanceof Error ? e.message : String(e) });
    } finally { setSaving(false); }
  };

  const renderField = (f: FieldDef) => {
    const id = `f-${f.key}`;
    const err = errors[f.key];
    let control: React.ReactNode;
    switch (f.type) {
      case "textarea":
        control = <Textarea id={id} value={values[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} rows={3} />; break;
      case "select":
        control = (
          <div className="flex flex-wrap gap-1.5">
            {(f.options ?? []).map((o) => (
              <button type="button" key={o} onClick={() => set(f.key, values[f.key] === o ? "" : o)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${values[f.key] === o ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary"}`}>{t(o)}</button>
            ))}
          </div>
        ); break;
      case "color":
        control = (
          <div className="flex flex-wrap gap-2">
            {PALETTE.map((c) => (
              <button type="button" key={c} aria-label={`${t("اللون")} ${c}`} onClick={() => set("color", c)}
                className={`size-7 rounded-full border-2 transition ${(values["color"] || KINDS[kind].defaultColor) === c ? "border-foreground scale-110" : "border-card"}`} style={{ background: c }} />
            ))}
          </div>
        ); break;
      case "icon":
        control = (
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(CUSTOM_ICONS).map(([k, I]) => (
              <button type="button" key={k} aria-label={k} onClick={() => set("icon", k)}
                className={`flex size-9 items-center justify-center rounded-lg border transition ${(values["icon"] || "shapes") === k ? "border-primary bg-accent text-accent-foreground" : "bg-card hover:bg-secondary"}`}><I className="size-4" /></button>
            ))}
          </div>
        ); break;
      case "image": {
        const preview = pendingImage?.url ?? existingImg;
        const has = !!(pendingImage || imageId);
        control = (
          <div className="flex items-center gap-3">
            <div className={`flex w-24 items-center justify-center overflow-hidden rounded-lg border bg-muted ${preview ? "" : "h-20"}`}>
              {preview ? <img src={preview} alt={t("معاينة")} className="block h-auto w-full" /> : has ? <span className="p-1 text-center text-[10px] text-muted-foreground">{t("الصورة غير متاحة")}</span> : <ImagePlus className="size-6 text-muted-foreground" />}
            </div>
            <div className="flex flex-col gap-1.5">
              <Button type="button" size="sm" variant="outline" onClick={() => imgInput.current?.click()}>{has ? t("استبدال الصورة") : t("اختيار صورة")}</Button>
              {has && <Button type="button" size="sm" variant="ghost" className="text-destructive" onClick={() => { setPendingImage(null); setImageId(undefined); }}><Trash2 className="size-4" />{t("إزالة")}</Button>}
              <span className="text-[11px] text-muted-foreground">{t("حتى")} {MAX_FILE_MB} {t("ميغابايت")}</span>
            </div>
            <input ref={imgInput} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => { pickImage(e.target.files?.[0]); e.target.value = ""; }} />
          </div>
        ); break;
      }
      case "attachments":
        control = (
          <div className="space-y-2">
            {[...attachments.map((a) => ({ key: a.id, name: a.name, rm: () => setAttachments((l) => l.filter((x) => x.id !== a.id)) })),
              ...pendingFiles.map((f, i) => ({ key: `p${i}`, name: `${f.name} (${t("جديد")})`, rm: () => setPendingFiles((l) => l.filter((_, j) => j !== i)) }))].map((a) => (
              <div key={a.key} className="flex items-center gap-2 rounded-md border bg-muted/50 px-2 py-1 text-xs">
                <Paperclip className="size-3.5 shrink-0" /><span className="flex-1 truncate" dir="auto">{a.name}</span>
                <button type="button" aria-label={t("إزالة المرفق")} onClick={a.rm}><X className="size-3.5" /></button>
              </div>
            ))}
            <Button type="button" size="sm" variant="outline" onClick={() => fileInput.current?.click()}><Paperclip className="size-4" />{t("إضافة مرفق")}</Button>
            <input ref={fileInput} type="file" multiple hidden onChange={(e) => { pickFiles(e.target.files); e.target.value = ""; }} />
          </div>
        ); break;
      default:
        control = <Input id={id} value={values[f.key] ?? ""} dir={f.type === "url" ? "ltr" : undefined} inputMode={f.type === "year" ? "numeric" : undefined}
          placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") submit(); }} />;
    }
    return (
      <div key={f.key} className="space-y-1.5">
        <Label htmlFor={id} className="text-sm font-semibold">{t(f.label)}{f.required && <span className="text-destructive"> *</span>}</Label>
        {control}
        {err && <p className="text-xs font-medium text-destructive">{err}</p>}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir={dir} className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader className="text-start">
          <DialogTitle>{initial ? t("تعديل العنصر") : t("إضافة عنصر جديد")}</DialogTitle>
          <DialogDescription>{t("اختر نوع العنصر ثم املأ الحقول المناسبة.")}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-5 gap-1.5">
          {NODE_KINDS.map((k) => {
            const { icon: I, label } = KINDS[k];
            return (
              <button type="button" key={k} onClick={() => changeKind(k)}
                className={`flex flex-col items-center gap-1 rounded-lg border px-1 py-2 text-[11px] font-semibold transition ${kind === k ? "border-primary bg-accent text-accent-foreground" : "bg-card hover:bg-secondary"}`}>
                <I className="size-4" />{t(label)}
              </button>
            );
          })}
        </div>
        {!initial && <div className="flex flex-wrap gap-2 border-b pb-3">
          {Object.entries(shapes).map(([key, label]) => <Button key={key} variant="outline" size="sm" onClick={() => { onShape(key as ShapeKind); onClose(); }}><Shapes className="size-4" />{t(label)}</Button>)}
          <Button variant="outline" size="sm" onClick={() => floatingInput.current?.click()}><ImagePlus className="size-4" />{t("صورة مستقلة")}</Button>
          <input ref={floatingInput} aria-label={t("صورة مستقلة")} type="file" hidden accept="image/png,image/jpeg,image/webp,image/gif" onChange={e => { const file = e.target.files?.[0]; if (file) { onImage(file); onClose(); } e.target.value = ""; }} />
        </div>}
        <div className="space-y-4">{fields.map(renderField)}</div>
        <DialogFooter className="gap-2 sm:justify-start">
          <Button onClick={submit} disabled={saving}>{saving ? t("جارٍ الحفظ...") : initial ? t("حفظ التغييرات") : t("إضافة")}</Button>
          <Button variant="outline" onClick={onClose}>{t("إلغاء")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
