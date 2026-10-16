import { useEffect, useState } from "react";
import { Map as MapIcon, Moon, Settings2, Sun } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";

export type BgStyle = "dots" | "lines" | "cross" | "none";
export interface BoardPrefs { theme: "light" | "dark"; background: BgStyle; minimap: boolean }
const KEY = "atlas:settings";
const DEFAULTS: BoardPrefs = { theme: "light", background: "dots", minimap: true };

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
  { v: "dots", label: "نقاط" }, { v: "lines", label: "شبكة" }, { v: "cross", label: "علامات +" }, { v: "none", label: "سادة" },
];

const dot = "flex size-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground";

export function BoardSettingsBar({ prefs, update }: { prefs: BoardPrefs; update: (p: Partial<BoardPrefs>) => void }) {
  return (
    <div dir="rtl" className="flex items-center gap-1 rounded-full border bg-card p-1 shadow-node">
      <button className={dot} aria-label={prefs.theme === "dark" ? "الوضع الفاتح" : "الوضع الداكن"} title={prefs.theme === "dark" ? "الوضع الفاتح" : "الوضع الداكن"}
        onClick={() => update({ theme: prefs.theme === "dark" ? "light" : "dark" })}>
        {prefs.theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
      </button>
      <button className={`${dot} ${prefs.minimap ? "text-primary" : ""}`} aria-label="إظهار أو إخفاء الخريطة المصغّرة" title="الخريطة المصغّرة" onClick={() => update({ minimap: !prefs.minimap })}>
        <MapIcon className="size-4" />
      </button>
      <Popover>
        <PopoverTrigger asChild>
          <button className={dot} aria-label="إعدادات اللوحة" title="إعدادات اللوحة"><Settings2 className="size-4" /></button>
        </PopoverTrigger>
        <PopoverContent dir="rtl" side="top" className="w-64">
          <h3 className="text-sm font-bold">إعدادات اللوحة</h3>
          <div className="mt-3 text-xs font-semibold text-muted-foreground">شكل الخلفية</div>
          <div className="mt-1.5 grid grid-cols-4 gap-1.5">
            {BG.map((b) => (
              <button key={b.v} onClick={() => update({ background: b.v })}
                className={`rounded-lg border px-1 py-1.5 text-xs font-semibold transition ${prefs.background === b.v ? "border-primary bg-accent text-accent-foreground" : "hover:bg-secondary"}`}>{b.label}</button>
            ))}
          </div>
          <label className="mt-4 flex items-center justify-between text-sm font-semibold">
            الخريطة المصغّرة <Switch checked={prefs.minimap} onCheckedChange={(v) => update({ minimap: v })} />
          </label>
          <label className="mt-3 flex items-center justify-between text-sm font-semibold">
            الوضع الداكن <Switch checked={prefs.theme === "dark"} onCheckedChange={(v) => update({ theme: v ? "dark" : "light" })} />
          </label>
        </PopoverContent>
      </Popover>
    </div>
  );
}
