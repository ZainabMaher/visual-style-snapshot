import type { AtlasMap } from "./types";
import { uid } from "./storage";

export function createSampleMap(): AtlasMap {
  const now = Date.now();
  const n = (id: string, kind: any, x: number, y: number, title: string, extra: Record<string, string> = {}) =>
    ({ id, type: kind, position: { x, y }, data: { kind, title, ...extra } });
  const e = (s: string, t: string, label: string, color?: string) => ({ id: uid("e"), source: s, target: t, sourceHandle: null, targetHandle: null, label, color });
  return {
    id: uid("map"), title: "مثال: الحرية والمسؤولية", createdAt: now, updatedAt: now,
    nodes: [
      n("freedom", "idea", 0, 0, "الحرية", { description: "قدرة الإنسان على الفعل وفق إرادته.", color: "#2563eb" }),
      n("resp", "idea", 420, 0, "المسؤولية", { description: "تحمّل نتائج الأفعال والقرارات.", color: "#1e3a5f" }),
      n("choice", "idea", 210, 220, "الاختيار", { description: "اللحظة التي تتحول فيها الحرية إلى فعل.", color: "#0e7490" }),
      n("society", "idea", -40, 440, "المجتمع", { description: "الإطار الذي تتقاطع فيه الحريات.", color: "#475569" }),
      n("values", "idea", 460, 440, "القيم الشخصية", { description: "المعايير التي توجّه الاختيار.", color: "#15803d" }),
      n("q", "question", 210, -220, "هل توجد حرية بلا مسؤولية؟", { description: "سؤال محوري للنقاش." }),
      n("sartre", "person", -320, 180, "جان بول سارتر", { role: "فيلسوف وجودي" }),
      n("quote", "quote", 760, 200, "الإنسان محكوم عليه بأن يكون حراً.", { author: "سارتر", source: "الوجودية مذهب إنساني" }),
      n("book", "book", -320, -200, "الوجود والعدم", { author: "جان بول سارتر", year: "1943", color: "#1e3a5f" }),
    ],
    edges: [
      e("freedom", "choice", "يؤدي إلى", "#2563eb"),
      e("choice", "resp", "يستلزم", "#1e3a5f"),
      e("resp", "freedom", "يحدّ من", "#b91c1c"),
      e("values", "choice", "يوجّه", "#15803d"),
      e("society", "freedom", "يقيّد ويحمي", "#64748b"),
      e("society", "values", "يشكّل", "#64748b"),
      e("q", "freedom", "يتساءل عن"),
      e("q", "resp", "يتساءل عن"),
      e("sartre", "book", "ألّف"),
      e("sartre", "freedom", "نظّر في", "#a16207"),
      e("quote", "resp", "يدعم", "#15803d"),
    ],
  };
}
