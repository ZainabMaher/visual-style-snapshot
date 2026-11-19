import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Map, ArrowUpRight, Search, CloudUpload, LogOut, Grid2X2, List, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LocaleProvider, t, useLocale } from "@/atlas/i18n";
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

function MapsPage() { return <LocaleProvider><MapsLibrary /></LocaleProvider>; }

function MapsLibrary() {
  const { dir, language, setLanguage } = useLocale();
  const [query, setQuery] = useState("");
  const [grid, setGrid] = useState(true);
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

  const filtered = rows?.filter(row => row.title.toLowerCase().includes(query.trim().toLowerCase()));
  return <div dir={dir} className="min-h-dvh bg-background">
    <header className="flex min-h-20 flex-wrap items-center justify-between gap-3 border-b bg-card px-5 py-4 sm:px-10">
      <Link to="/" className="flex items-center gap-3 text-lg font-bold"><span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Map className="size-5" /></span>{t("أطلس المفاهيم")}</Link>
      <div className="flex items-center gap-2"><Button variant="ghost" size="sm" onClick={() => setLanguage(language === "ar" ? "en" : "ar")}>{language === "ar" ? "EN" : "عربي"}</Button><Button asChild variant="outline"><Link to="/">{t("اللوحة")}<ArrowUpRight /></Link></Button><Button variant="ghost" size="icon" title={t("تسجيل الخروج")} aria-label={t("تسجيل الخروج")} onClick={signOut}><LogOut /></Button></div>
    </header>
    <main className="mx-auto max-w-6xl px-5 py-10 sm:px-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="mb-2 text-sm text-muted-foreground" dir="auto">{user.email}</p><h1 className="text-3xl font-bold">{t("خرائطي")}</h1><p className="mt-3 text-sm text-muted-foreground">{rows?.length ?? 0} {t("المحفوظة في حسابك")}</p></div><Button asChild><Link to="/">{t("العودة إلى اللوحة")}<ArrowUpRight /></Link></Button></div>
      {localCount > 0 && <section className="mt-8 flex flex-wrap items-center justify-between gap-4 border-y py-5"><div className="flex items-center gap-3"><CloudUpload className="size-6 text-primary" /><div><p className="text-sm font-semibold">{localCount} {t("خرائط")} {t("محفوظة في هذا المتصفح")}</p><p className="mt-1 text-xs text-muted-foreground">{t("النسخ المحلية باقية")}</p></div></div><Button variant="outline" disabled={busy} onClick={uploadLocal}>{t(busy ? "جارٍ النقل..." : "نقلها إلى حسابي")}</Button></section>}
      <div className="my-7 flex items-center justify-between gap-4"><div className="relative w-full max-w-sm"><Search className="absolute start-3 top-3 size-4 text-muted-foreground" /><Input className="h-10 bg-card ps-10" aria-label={t("بحث")} placeholder={t("ابحث في خرائطك...")} value={query} onChange={e => setQuery(e.target.value)} /></div><div className="flex shrink-0 gap-1 rounded-md border bg-card p-1"><Button size="icon" variant={grid ? "secondary" : "ghost"} aria-label={t("عرض شبكي")} onClick={() => setGrid(true)}><Grid2X2 /></Button><Button size="icon" variant={!grid ? "secondary" : "ghost"} aria-label={t("عرض قائمة")} onClick={() => setGrid(false)}><List /></Button></div></div>
      {rows === null ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0,1,2].map(i => <div key={i} className="h-48 animate-pulse rounded-lg border bg-muted" />)}</div> : !filtered?.length ? <div className="py-16 text-center"><Map className="mx-auto mb-4 size-10 text-muted-foreground" /><p className="text-muted-foreground">{t(rows.length ? "لا توجد نتائج" : "لا توجد خرائط في حسابك بعد.")}</p></div> : <ul className={grid ? "grid gap-5 sm:grid-cols-2 lg:grid-cols-3" : "space-y-3"}>{filtered.map(r => <li key={r.id} className={grid ? "group overflow-hidden rounded-lg border bg-card transition-shadow hover:shadow-node" : "flex items-center gap-4 rounded-lg border bg-card p-4"}>
        {grid && <div className="flex h-28 items-center justify-center border-b bg-accent/50"><Map className="size-9 text-primary" /></div>}
        <div className={grid ? "p-5" : "min-w-0 flex-1"}><h2 className="truncate text-base font-bold" title={r.title}>{r.title}</h2><p className="mt-2 text-xs text-muted-foreground">{t("آخر تحديث")} · {new Date(r.updated_at).toLocaleDateString(language === "ar" ? "ar" : "en", { month: "short", day: "numeric", year: "numeric" })}</p><div className="mt-5 flex items-center justify-between"><Button size="sm" variant="outline" onClick={() => open(r.id)}>{t("فتح")}<ArrowUpRight /></Button><Button size="icon" variant="ghost" className="text-muted-foreground hover:text-destructive" aria-label={t("حذف") + " " + r.title} title={t("حذف")} onClick={() => remove(r.id, r.title)}><Trash2 /></Button></div></div>
      </li>)}</ul>}
    </main>
  </div>;
}
