import { t, useLocale } from "./i18n";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { RelationshipEditor } from "./RelationshipEditor";
import type { StoredEdge } from "./types";
export function RelationDialog({ open, onCancel, onConfirm }: { open: boolean; onCancel: () => void; onConfirm: (edge: StoredEdge) => void }) {
  const { dir } = useLocale();
  return <Dialog open={open} onOpenChange={o => !o && onCancel()}><DialogContent dir={dir} className="max-h-[90vh] overflow-y-auto sm:max-w-md"><DialogHeader><DialogTitle>{t("علاقة جديدة")}</DialogTitle><DialogDescription>{t("صف طبيعة العلاقة بين العنصرين.")}</DialogDescription></DialogHeader>{open && <RelationshipEditor initial={{ id: "", source: "", target: "", label: t("مرتبط بـ") }} onSave={onConfirm} onCancel={onCancel} />}</DialogContent></Dialog>;
}
