import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, EyeOff, Loader2, ArrowLeft, Mail, LockKeyhole } from "lucide-react";
import { AccountLayout } from "@/atlas/AccountLayout";
import { t, useLocale } from "@/atlas/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول — أطلس المفاهيم" },
      { name: "description", content: "سجّل الدخول أو أنشئ حساباً لحفظ خرائطك في حسابك." },
      { property: "og:title", content: "تسجيل الدخول — أطلس المفاهيم" },
      { property: "og:description", content: "احفظ خرائط المفاهيم في حسابك وافتحها من أي جهاز." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "in" | "up" | "forgot";

function AuthPage() { return <AccountLayout><AuthForm /></AccountLayout>; }

function AuthForm() {
  useLocale();
  const [visible, setVisible] = useState(false);
  const nav = useNavigate();
  const [mode, setMode] = useState<Mode>("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        nav({ to: "/maps" });
      } else if (mode === "up") {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + "/maps", data: { display_name: name } } });
        if (error) throw error;
        if (data.session) nav({ to: "/maps" });
        else toast.success("تحقّق من بريدك لتأكيد الحساب");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + "/reset-password" });
        if (error) throw error;
        toast.success("أرسلنا رابط إعادة تعيين كلمة المرور إلى بريدك");
      }
    } catch (err: any) {
      toast.error(err?.message ?? "حدث خطأ");
    } finally { setBusy(false); }
  }

  return (
      <form onSubmit={submit} className="space-y-6">
        <div className="mb-8">
          <span className="mb-5 flex size-12 items-center justify-center rounded-lg border bg-card text-primary"><LockKeyhole className="size-5" /></span>
          <h1 className="text-3xl font-bold text-foreground">{t(mode === "in" ? "أهلاً بعودتك" : mode === "up" ? "إنشاء حساب" : "استعادة كلمة المرور")}</h1>
          <p className="mt-3 text-sm text-muted-foreground">{t("مساحتك، وأفكارك، في مكان واحد.")}</p>
        </div>
        {mode === "up" && <div className="space-y-2"><Label htmlFor="account-name">{t("الاسم")}</Label><Input id="account-name" autoComplete="name" className="h-11 bg-card" value={name} onChange={(e) => setName(e.target.value)} /></div>}
        <div className="space-y-2"><Label htmlFor="account-email">{t("البريد الإلكتروني")}</Label><div className="relative"><Mail className="pointer-events-none absolute start-3 top-3.5 size-4 text-muted-foreground" /><Input id="account-email" className="h-11 bg-card ps-10" type="email" autoComplete="email" required placeholder="name@example.com" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} /></div></div>
        {mode !== "forgot" && <div className="space-y-2"><div className="flex items-center justify-between"><Label htmlFor="account-password">{t("كلمة المرور")}</Label>{mode === "in" && <Button variant="link" type="button" className="h-auto p-0 text-xs" onClick={() => setMode("forgot")}>{t("نسيت كلمة المرور؟")}</Button>}</div><div className="relative"><Input id="account-password" className="h-11 bg-card pe-12" type={visible ? "text" : "password"} autoComplete={mode === "up" ? "new-password" : "current-password"} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /><Button variant="ghost" size="icon" type="button" className="absolute end-1 top-1" aria-label={t(visible ? "إخفاء كلمة المرور" : "إظهار كلمة المرور")} onClick={() => setVisible(!visible)}>{visible ? <EyeOff /> : <Eye />}</Button></div></div>}
        <Button type="submit" disabled={busy} className="h-11 w-full">{busy ? <Loader2 className="animate-spin" /> : <ArrowLeft />}{t(mode === "in" ? "دخول" : mode === "up" ? "إنشاء الحساب" : "إرسال الرابط")}</Button>
        <div className="flex flex-wrap items-center justify-center gap-3 border-t pt-5 text-sm">
          {mode !== "in" && <Button variant="link" type="button" onClick={() => setMode("in")}>{t("لدي حساب")}</Button>}
          {mode !== "up" && <Button variant="link" type="button" onClick={() => setMode("up")}>{t("حساب جديد")}</Button>}
        </div>
      </form>
  );
}
