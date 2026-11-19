import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2, LockKeyhole } from "lucide-react";
import { AccountLayout } from "@/atlas/AccountLayout";
import { t, useLocale } from "@/atlas/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "كلمة مرور جديدة — أطلس المفاهيم" },
      { name: "description", content: "عيّن كلمة مرور جديدة لحسابك في أطلس المفاهيم." },
      { property: "og:title", content: "كلمة مرور جديدة — أطلس المفاهيم" },
      { property: "og:description", content: "عيّن كلمة مرور جديدة لحسابك." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPage,
});

function ResetPage() { return <AccountLayout><ResetForm /></AccountLayout>; }
function ResetForm() {
  useLocale();
  const nav = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("تم تغيير كلمة المرور");
    nav({ to: "/maps" });
  }
  return <form onSubmit={submit} className="space-y-6">
    <span className="flex size-12 items-center justify-center rounded-lg border bg-card text-primary"><LockKeyhole className="size-5" /></span>
    <h1 className="text-3xl font-bold">{t("كلمة مرور جديدة")}</h1>
    <div className="space-y-2"><Label htmlFor="new-password">{t("كلمة المرور الجديدة")}</Label><Input id="new-password" type="password" autoComplete="new-password" className="h-11 bg-card" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
    <Button type="submit" disabled={busy} className="h-11 w-full">{busy && <Loader2 className="animate-spin" />}{t("حفظ")}</Button>
  </form>;
}
