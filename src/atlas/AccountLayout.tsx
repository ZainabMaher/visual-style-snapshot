import { Link } from "@tanstack/react-router";
import { ArrowRight, Map, Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LocaleProvider, t, useLocale } from "./i18n";
import type { ReactNode } from "react";

function Layout({ children }: { children: ReactNode }) {
  const { dir, language, setLanguage } = useLocale();
  return <div dir={dir} className="min-h-dvh bg-background">
    <header className="flex min-h-20 items-center justify-between gap-4 border-b bg-card px-5 sm:px-10">
      <Link to="/" className="flex items-center gap-3 font-bold"><span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Map className="size-5" /></span><span className="text-lg">{t("أطلس المفاهيم")}</span></Link>
      <Button variant="ghost" size="sm" onClick={() => setLanguage(language === "ar" ? "en" : "ar")}><Languages className="size-4" />{language === "ar" ? "English" : "العربية"}</Button>
    </header>
    <main className="mx-auto max-w-md px-6 pb-16 pt-10 sm:pt-20">
      <Button asChild variant="ghost" size="sm" className="mb-10 -ms-3 text-muted-foreground"><Link to="/"><ArrowRight className={dir === "ltr" ? "rotate-180" : ""} />{t("العودة إلى اللوحة")}</Link></Button>
      {children}
    </main>
  </div>;
}
export function AccountLayout({ children }: { children: ReactNode }) {
  return <LocaleProvider><Layout>{children}</Layout></LocaleProvider>;
}
