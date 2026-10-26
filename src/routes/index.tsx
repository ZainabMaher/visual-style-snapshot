import { createFileRoute, ClientOnly, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import { LocaleProvider } from "@/atlas/i18n";
import { Workspace } from "@/atlas/Workspace";
import { startCloudSync } from "@/atlas/cloud";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "أطلس المفاهيم — مساحة التفكير البصري" },
      { name: "description", content: "مساحة بصرية حرة لإنشاء الأفكار والأشخاص والكتب وربطها بعلاقات ذات معنى." },
      { property: "og:title", content: "أطلس المفاهيم — مساحة التفكير البصري" },
      { property: "og:description", content: "أنشئ خرائط مفاهيم مترابطة بعلاقات مخصّصة، محفوظة في متصفحك أو حسابك." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <ClientOnly fallback={<div className="flex h-screen items-center justify-center text-muted-foreground">جارٍ التحميل...</div>}>
      <LocaleProvider><Workspace /></LocaleProvider>
      <AccountButton />
    </ClientOnly>
  ),
});

function AccountButton() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSignedIn(!!s));
    const stop = startCloudSync();
    return () => { sub.subscription.unsubscribe(); stop(); };
  }, []);
  return (
    <Link
      to={signedIn ? "/maps" : "/auth"}
      className="fixed bottom-20 end-4 z-40 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-sm text-foreground shadow-md"
    >
      <UserRound className="h-4 w-4" />
      {signedIn ? "خرائطي" : "تسجيل الدخول"}
    </Link>
  );
}
