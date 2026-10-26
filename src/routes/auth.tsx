import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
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

function AuthPage() {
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

  const input = "w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground";
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-xl border border-border bg-card p-6 shadow-sm">
        <h1 className="text-xl font-bold text-foreground">
          {mode === "in" ? "تسجيل الدخول" : mode === "up" ? "إنشاء حساب" : "استعادة كلمة المرور"}
        </h1>
        {mode === "up" && <input className={input} placeholder="الاسم" value={name} onChange={(e) => setName(e.target.value)} />}
        <input className={input} type="email" required placeholder="البريد الإلكتروني" value={email} onChange={(e) => setEmail(e.target.value)} />
        {mode !== "forgot" && <input className={input} type="password" required minLength={6} placeholder="كلمة المرور" value={password} onChange={(e) => setPassword(e.target.value)} />}
        <button disabled={busy} className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">
          {busy ? "..." : mode === "in" ? "دخول" : mode === "up" ? "إنشاء الحساب" : "إرسال الرابط"}
        </button>
        <div className="flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
          {mode !== "in" && <button type="button" onClick={() => setMode("in")} className="underline">لدي حساب</button>}
          {mode !== "up" && <button type="button" onClick={() => setMode("up")} className="underline">حساب جديد</button>}
          {mode !== "forgot" && <button type="button" onClick={() => setMode("forgot")} className="underline">نسيت كلمة المرور؟</button>}
        </div>
        <Link to="/" className="block text-center text-sm text-muted-foreground underline">العودة إلى اللوحة</Link>
      </form>
    </div>
  );
}
