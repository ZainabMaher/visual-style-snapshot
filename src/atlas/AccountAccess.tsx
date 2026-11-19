import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { t, useLocale } from "./i18n";

export function AccountAccess() {
  useLocale();
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(!!session));
    return () => data.subscription.unsubscribe();
  }, []);
  return <Button asChild variant="outline" size="sm" className="h-9 shrink-0">
    <Link to={signedIn ? "/maps" : "/auth"} aria-label={t(signedIn ? "خرائطي" : "تسجيل الدخول")}><UserRound className="size-4" /><span className="hidden sm:inline">{t(signedIn ? "خرائطي" : "تسجيل الدخول")}</span></Link>
  </Button>;
}
