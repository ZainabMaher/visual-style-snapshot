import { AccountAccess } from "./AccountAccess";
import { shapes } from "./CanvasElements";
import { t, useLocale } from "./i18n";
import { useRef, useState } from "react";
import { Check, Languages, Ellipsis, ChevronDown, CloudOff, ImageDown, Download, FilePlus2, Loader2, Map as MapIcon, Pencil, Plus, Redo2, Search, Sparkles, Trash2, Undo2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import type { Node } from "@xyflow/react";
import type { ShapeKind, NodeKind, AtlasNodeData, MapMeta, SaveStatus } from "./types";
import { KINDS, SEARCH_KEYS } from "./config";

interface Props {
  title: string; maps: MapMeta[]; currentId: string; status: SaveStatus;
  nodes: Node<AtlasNodeData>[];
  canUndo: boolean; canRedo: boolean;
  onRename: (t: string) => void; onSwitch: (id: string) => void; onNew: () => void; onSample: () => void; onDelete: () => void;
  onAdd: () => void; onUndo: () => void; onRedo: () => void; onExport: () => void; onExportPng: () => void; exportingPng: boolean; onImport: (f: File) => void;
  onShape: (shape: ShapeKind) => void; onImage: (file: File) => void;
  onAutomationSample: () => void;
  onFocusNode: (id: string) => void;
}

export function Toolbar(p: Props) {
  const { dir, language, setLanguage } = useLocale();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(p.title);
  const [q, setQ] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const imageRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const query = q.trim().toLowerCase();
  const results = query ? p.nodes.filter((n) => SEARCH_KEYS.some((k) => typeof n.data[k] === "string" && (n.data[k] as string).toLowerCase().includes(query))).slice(0, 8) : [];

  const commit = () => { const t = draft.trim(); if (t) p.onRename(t); else setDraft(p.title); setEditing(false); };

  return (
    <header className="z-20 shrink-0 bg-card">
      <div className="flex min-h-16 items-center gap-3 border-b px-4 sm:px-6">
      <div className="flex shrink-0 items-center gap-3 pe-2 sm:pe-5">
        <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground"><MapIcon className="size-4" /></span>
        <span className="hidden text-lg font-extrabold sm:inline">{t("أطلس المفاهيم")}</span>
      </div>

      <div className="flex min-w-0 items-center gap-1">
        {editing ? (
          <Input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") { setDraft(p.title); setEditing(false); } }} className="h-8 w-48" aria-label={t("اسم الخريطة")} />
        ) : (
          <Button variant="ghost" onClick={() => { setDraft(p.title); setEditing(true); }} className="flex max-w-[9rem] sm:max-w-[16rem] items-center gap-1 truncate rounded-md px-2 py-1 text-sm font-bold hover:bg-secondary" title={t("إعادة التسمية")}>
            <span className="truncate">{p.title}</span><Pencil className="size-3 shrink-0 text-muted-foreground" />
          </Button>
        )}
        <DropdownMenu dir={dir}>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="sm" aria-label={t("تبديل الخريطة")}><ChevronDown className="size-4" /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            <DropdownMenuLabel>{t("خرائطي")}</DropdownMenuLabel>
            {[...p.maps].sort((a, b) => b.updatedAt - a.updatedAt).map((m) => (
              <DropdownMenuItem key={m.id} onSelect={() => p.onSwitch(m.id)} className="justify-between">
                <span className="truncate">{m.title}</span>{m.id === p.currentId && <Check className="size-4" />}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={p.onNew}><FilePlus2 className="size-4" />{t("خريطة فارغة جديدة")}</DropdownMenuItem>
            <DropdownMenuItem onSelect={p.onSample}><Sparkles className="size-4" />{t("فتح خريطة المثال")}</DropdownMenuItem>
            <DropdownMenuItem onSelect={p.onAutomationSample}><Sparkles className="size-4" />{t("مثال: الذكاء الاصطناعي والأتمتة")}</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setConfirmDel(true)} className="text-destructive"><Trash2 className="size-4" />{t("حذف هذه الخريطة")}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="ms-auto flex items-center gap-2">
        <span className="hidden lg:inline-flex"><SaveBadge status={p.status} /></span>
        <Button variant="ghost" size="icon" aria-label={language === "ar" ? "English" : "العربية"} title={language === "ar" ? "English" : "العربية"} onClick={() => setLanguage(language === "ar" ? "en" : "ar")}><Languages className="size-4" /></Button>
        <AccountAccess />
      </div>
      </div>
      <div className="flex min-h-14 flex-wrap items-center gap-2 border-b px-4 py-2 sm:px-6">
        <Button size="sm" className="h-9" onClick={p.onAdd}><Plus className="size-4" />{t("إضافة عنصر")}</Button>
        <DropdownMenu dir={dir}><DropdownMenuTrigger asChild><Button variant="ghost" size="sm" className="h-9">{t("شكل")}<ChevronDown className="size-4" /></Button></DropdownMenuTrigger><DropdownMenuContent>{Object.entries(shapes).map(([key, label]) => <DropdownMenuItem key={key} onSelect={() => p.onShape(key as ShapeKind)}>{t(label)}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>
        <Button variant="ghost" size="sm" className="h-9" onClick={() => imageRef.current?.click()}><Upload className="size-4" /><span className="hidden sm:inline">{t("صورة مستقلة")}</span></Button>
        <input ref={imageRef} aria-label={t("صورة مستقلة")} type="file" hidden accept="image/png,image/jpeg,image/webp,image/gif" onChange={e => { const file = e.target.files?.[0]; if (file) p.onImage(file); e.target.value = ""; }} />
        <span className="mx-1 hidden h-5 w-px bg-border sm:block" />
        <Button size="icon" variant="ghost" aria-label={t("تراجع")} title={t("تراجع (Ctrl+Z)")} disabled={!p.canUndo} onClick={p.onUndo}><Undo2 className={dir === "rtl" ? "size-4 -scale-x-100" : "size-4"} /></Button>
        <Button size="icon" variant="ghost" aria-label={t("إعادة")} title={t("إعادة (Ctrl+Y)")} disabled={!p.canRedo} onClick={p.onRedo}><Redo2 className={dir === "rtl" ? "size-4 -scale-x-100" : "size-4"} /></Button>
      <div className="relative order-last w-full sm:order-none sm:ms-auto sm:w-52 xl:w-64">
        <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ابحث في الخريطة...")} className="h-9 bg-background ps-8" aria-label={t("بحث")}
          onKeyDown={(e) => { if (e.key === "Enter" && results[0]) { p.onFocusNode(results[0].id); setQ(""); } if (e.key === "Escape") setQ(""); }} />
        {query && (
          <div className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-lg border bg-popover shadow-panel">
            {results.length ? results.map((n) => { const I = (KINDS[n.data.kind as NodeKind] ?? KINDS.custom).icon; return (
              <Button variant="ghost" key={n.id} onClick={() => { p.onFocusNode(n.id); setQ(""); }} className="flex h-auto w-full justify-start gap-2 rounded-none px-3 py-2 text-start text-sm hover:bg-secondary">
                <I className="size-4 shrink-0 text-muted-foreground" /><span className="truncate">{n.data.title}</span>
              </Button>); }) : <div className="px-3 py-2 text-sm text-muted-foreground">{t("لا توجد نتائج")}</div>}
          </div>
        )}
      </div>

      <div className="ms-auto flex items-center gap-1 sm:ms-0">
        <Button size="icon" variant="ghost" aria-label={t("تصدير كصورة")} title={t("تصدير اللوحة كصورة PNG عالية الدقة")} disabled={p.exportingPng} onClick={p.onExportPng}>{p.exportingPng ? <Loader2 className="size-4 animate-spin" /> : <ImageDown className="size-4" />}</Button>
        <DropdownMenu dir={dir}>
          <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" aria-label={t("المزيد")} title={t("المزيد")}><Ellipsis className="size-4" /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={p.onNew}><FilePlus2 className="size-4" />{t("خريطة جديدة")}</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={p.onExport}><Download className="size-4" />{t("تصدير JSON")}</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => fileRef.current?.click()}><Upload className="size-4" />{t("استيراد JSON")}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <input ref={fileRef} aria-label={t("استيراد JSON")} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) p.onImport(f); e.target.value = ""; }} />
      </div>
      </div>

      <AlertDialog open={confirmDel} onOpenChange={setConfirmDel}>
        <AlertDialogContent dir={dir}>
          <AlertDialogHeader className="text-start"><AlertDialogTitle>{t("حذف")} «{p.title}»؟</AlertDialogTitle>
            <AlertDialogDescription>{t("سيتم حذف جميع العناصر والعلاقات والصور في هذه الخريطة نهائياً. لا يمكن التراجع عن هذا الإجراء.")}</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:justify-start">
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={p.onDelete}>{t("حذف")}</AlertDialogAction>
            <AlertDialogCancel>{t("إلغاء")}</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
}

function SaveBadge({ status }: { status: SaveStatus }) {
  const { dir } = useLocale();
  const map = {
    idle: { t: t("محفوظ"), i: <Check className="size-3.5" />, c: "text-muted-foreground" },
    saved: { t: t("تم الحفظ"), i: <Check className="size-3.5" />, c: "text-success" },
    saving: { t: t("جارٍ الحفظ"), i: <Loader2 className="size-3.5 animate-spin" />, c: "text-muted-foreground" },
    error: { t: t("فشل الحفظ"), i: <CloudOff className="size-3.5" />, c: "text-destructive" },
  }[status];
  return <span role="status" className={`ms-1 inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold ${map.c}`}>{map.i}{t(map.t)}</span>;
}
