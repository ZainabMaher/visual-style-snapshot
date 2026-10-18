import { t, useLocale } from "./i18n";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RELATION_PRESETS } from "./config";

export function RelationDialog({ open, onCancel, onConfirm }: { open: boolean; onCancel: () => void; onConfirm: (label: string) => void }) {
  const { dir } = useLocale();
  const [label, setLabel] = useState(t("مرتبط بـ"));
  useEffect(() => { if (open) setLabel(t("مرتبط بـ")); }, [open]);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent dir={dir} className="sm:max-w-md">
        <DialogHeader className="text-start"><DialogTitle>{t("علاقة جديدة")}</DialogTitle><DialogDescription>{t("صف طبيعة العلاقة بين العنصرين.")}</DialogDescription></DialogHeader>
        <Input autoFocus value={label} onChange={(e) => setLabel(e.target.value)} onKeyDown={(e) => e.key === "Enter" && onConfirm(label.trim())} />
        <div className="flex flex-wrap gap-1.5">
          {RELATION_PRESETS.map((p) => <button key={p} onClick={() => setLabel(p)} className={`rounded-full border px-3 py-1 text-xs font-semibold ${label === p ? "border-primary bg-primary text-primary-foreground" : "hover:bg-secondary"}`}>{t(p)}</button>)}
        </div>
        <DialogFooter className="gap-2 sm:justify-start">
          <Button onClick={() => onConfirm(label.trim())}>{t("ربط")}</Button>
          <Button variant="outline" onClick={onCancel}>{t("إلغاء")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
