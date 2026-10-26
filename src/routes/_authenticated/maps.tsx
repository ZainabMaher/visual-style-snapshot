import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { deleteCloudMap, listCloudMaps, openCloudMap, uploadAllLocal } from "@/atlas/cloud";
import { loadIndex } from "@/atlas/storage";

export const Route = createFileRoute("/_authenticated/maps")({
  head: () => ({
    meta: [
      { title: "خرائطي — أطلس المفاهيم" },
      { name: "description", content: "كل خرائط المفاهيم المحفوظة في حسابك." },
      { property: "og:title", content: "خرائطي — أطلس المفاهيم" },
      { property: "og:description", content: "كل خرائط المفاهيم المحفوظة في حسابك." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MapsPage,
});

type Row = { id: string; title: string; updated_at: string };

function MapsPage() {
  const { user } = Route.useRouteContext();
  const nav = useNavigate();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [localCount, setLocalCount] = useState(0);
  const [busy, setBusy] = useState(false);

  const refresh = () => listCloudMaps().then(setRows).catch((e) => toast.error(e.message));
  useEffect(() => { refresh(); setLocalCount(loadIndex().length); }, []);

  async function uploadLocal() {
    setBusy(true);
    try {
      const n = await uploadAllLocal(user.id);
      toast.success(`تم نقل ${n} خريطة إلى حسابك (النسخ المحلية باقية)`);
      await refresh();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  }
  async function open(id: string) {
    try { await openCloudMap(id); nav({ to: "/" }); } catch (e: any) { toast.error(e.message); }
  }
  async function remove(id: string, title: string) {
    if (!confirm(`حذف «${title}» من حسابك؟ لن تُحذف النسخة المحلية.`)) return;
    try { await deleteCloudMap(id); await refresh(); } catch (e: any) { toast.error(e.message); }
  }
  async function signOut() {
    await supabase.auth.signOut();
    nav({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-foreground">خرائطي</h1>
          <div className="flex gap-2">
            <Link to="/" className="rounded-md border border-input px-3 py-2 text-sm text-foreground">اللوحة</Link>
            <button onClick={signOut} className="rounded-md border border-input px-3 py-2 text-sm text-foreground">تسجيل الخروج</button>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">{user.email} — أي تعديل تجريه على اللوحة يُحفظ في حسابك تلقائياً.</p>
        {localCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
            <span className="text-sm text-foreground">لديك {localCount} خريطة محفوظة في هذا المتصفح.</span>
            <button disabled={busy} onClick={uploadLocal} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">
              {busy ? "جارٍ النقل..." : "نقلها إلى حسابي"}
            </button>
          </div>
        )}
        {rows === null ? <p className="text-muted-foreground">جارٍ التحميل...</p> : rows.length === 0 ? (
          <p className="text-muted-foreground">لا توجد خرائط في حسابك بعد.</p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-card">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <div className="font-medium text-foreground">{r.title}</div>
                  <div className="text-xs text-muted-foreground">{new Date(r.updated_at).toLocaleString("ar")}</div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => open(r.id)} className="rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground">فتح</button>
                  <button onClick={() => remove(r.id, r.title)} className="rounded-md border border-input px-3 py-1.5 text-sm text-destructive">حذف</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
