import { t, useLocale } from "./i18n";
import { useEffect, useState } from "react";
import { Map as MapIcon, Moon, Settings2, Sun } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

export type BgStyle = "dots" | "lines" | "cross" | "none";
export interface BoardPrefs { theme: "light" | "dark"; background: BgStyle; minimap: boolean; labels: boolean }
const KEY = "atlas:settings";
const DEFAULTS: BoardPrefs = { theme: "light", background: "dots", minimap: true, labels: true };

export function useBoardPrefs() {
  const [prefs, setPrefs] = useState<BoardPrefs>(DEFAULTS);
  useEffect(() => {
    try { setPrefs({ ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }); } catch { /* defaults */ }
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", prefs.theme === "dark");
  }, [prefs.theme]);
  const update = (p: Partial<BoardPrefs>) => setPrefs((s) => {
    const n = { ...s, ...p };
    try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* ignore */ }
    return n;
  });
  return [prefs, update] as const;
}

const BG: { v: BgStyle; label: string }[] = [
  { v: "dots", label: t("نقاط") }, { v: "lines", label: t("شبكة") }, { v: "cross", label: t("تقاطع") }, { v: "none", label: t("سادة") },
];

const dot = "size-9 rounded-full text-muted-foreground hover:text-foreground";

export function BoardSettingsBar({ prefs, update }: { prefs: BoardPrefs; update: (p: Partial<BoardPrefs>) => void }) {
  const { dir } = useLocale();
  return (
    <div dir={dir} className="flex items-center gap-1 rounded-full border bg-card p-1 shadow-node">
      <Button variant="ghost" size="icon" className={dot} aria-label={prefs.theme === "dark" ? t("الوضع الفاتح") : t("الوضع الداكن")} title={prefs.theme === "dark" ? t("الوضع الفاتح") : t("الوضع الداكن")}
        onClick={() => update({ theme: prefs.theme === "dark" ? "light" : "dark" })}>
        {prefs.theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
      </Button>
      <Button variant="ghost" size="icon" className={`${dot} ${prefs.minimap ? "text-primary" : ""}`} aria-label={t("إظهار أو إخفاء الخريطة المصغّرة")} title={t("الخريطة المصغّرة")} onClick={() => update({ minimap: !prefs.minimap })}>
        <MapIcon className="size-4" />
      </Button>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" className={dot} aria-label={t("إعدادات اللوحة")} title={t("إعدادات اللوحة")}><Settings2 className="size-4" /></Button>
        </PopoverTrigger>
        <PopoverContent dir={dir} side="top" className="w-64">
          <h3 className="text-sm font-bold">{t("إعدادات اللوحة")}</h3>
          <div className="mt-3 text-xs font-semibold text-muted-foreground">{t("شكل الخلفية")}</div>
          <div className="mt-1.5 grid grid-cols-4 gap-1.5">
            {BG.map((b) => (
              <Button variant="ghost" size="sm" key={b.v} onClick={() => update({ background: b.v })}
                className={`rounded-md border px-1 py-1.5 text-xs font-semibold transition ${prefs.background === b.v ? "border-primary bg-accent text-accent-foreground" : "hover:bg-secondary"}`}>{t(b.label)}</Button>
            ))}
          </div>
          <label className="mt-4 flex items-center justify-between text-sm font-semibold">
            {t("الخريطة المصغّرة")} <Switch checked={prefs.minimap} onCheckedChange={(v) => update({ minimap: v })} />
          </label>
          <label className="mt-3 flex items-center justify-between text-sm font-semibold">{t("إظهار تسميات العلاقات")} <Switch checked={prefs.labels} onCheckedChange={labels => update({ labels })} /></label>
          <label className="mt-3 flex items-center justify-between text-sm font-semibold">
            {t("الوضع الداكن")} <Switch checked={prefs.theme === "dark"} onCheckedChange={(v) => update({ theme: v ? "dark" : "light" })} />
          </label>
        </PopoverContent>
      </Popover>
    </div>
  );
}
