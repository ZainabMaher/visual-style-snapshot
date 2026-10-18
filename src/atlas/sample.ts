import type { AtlasMap, AtlasNodeData, NodeKind, RelationshipType, StoredEdge, StoredNode } from "./types";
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

/** An independent, editable learning map; opening it never changes another map. */
export function createAutomationMap(): AtlasMap {
  const now = Date.now();
  const node = (id: string, kind: NodeKind, x: number, y: number, title: string, extra: Partial<AtlasNodeData> = {}): StoredNode => ({ id, type: kind, position: { x, y }, data: { ...extra, kind, title } });
  const edge = (source: string, target: string, label: string, relationshipType: RelationshipType, explanation: string, example: string, sourceHandle = "b", targetHandle = "t"): StoredEdge => ({ id: uid("e"), source, target, sourceHandle, targetHandle, label, relationshipType, direction: "directed", explanation, example, confidence: 85, lineStyle: "solid", arrowStyle: "closed", createdAt: now, updatedAt: now });
  return {
    id: uid("map"), title: "مثال: الذكاء الاصطناعي والأتمتة", createdAt: now, updatedAt: now,
    nodes: [
      node("ai", "idea", 390, 0, "الذكاء الاصطناعي", { description: "أنظمة تتعلّم الأنماط وتستخدمها للتنبؤ والتوليد ودعم القرارات؛ نتائجها تحتاج إلى تقييم.", notes: "الذكاء الاصطناعي ليس مرادفاً للأتمتة: يمكن أتمتة قواعد ثابتة دون نموذج ذكي." }),
      node("automation", "idea", 780, 0, "الأتمتة", { description: "تنفيذ خطوات العمل تلقائياً عبر قواعد ومحفّزات وتكاملات، مع تصعيد الحالات الاستثنائية للإنسان." }),
      node("data", "resource", 0, 300, "بيانات موثوقة", { description: "بيانات مناسبة للمهمة، مسموح استخدامها، ومراجَعة للجودة والخصوصية.", resourceType: "مستند", notes: "مثال تعليمي: رسائل دعم مجهولة الهوية، لا بيانات عملاء حقيقية." }),
      node("ml", "idea", 390, 300, "تعلّم الآلة", { description: "تعلّم العلاقات من البيانات بدلاً من كتابة قاعدة لكل حالة؛ مثل تصنيف رسائل الدعم." }),
      node("workflow", "project", 780, 300, "سير عمل ذكي لخدمة العملاء", { description: "رسالة واردة ← تصنيف ← مسودة رد ← مراجعة ← إرسال وتسجيل النتيجة.", status: "قيد التنفيذ", notes: "مثال افتراضي قابل للتعديل، وليس نظاماً متصلاً بخدمات خارجية." }),
      node("genai", "idea", 390, 600, "الذكاء الاصطناعي التوليدي", { description: "إنشاء نصوص وصور ومحتوى جديد؛ قد يقدّم معلومات غير صحيحة بثقة." }),
      node("trigger", "custom", 780, 600, "١. استقبال الرسالة", { description: "عند وصول طلب دعم، يُسجَّل ويُصنَّف حسب الموضوع والاستعجال.", icon: "zap" }),
      node("draft", "custom", 780, 880, "٢. اقتراح الرد", { description: "يسترجع النظام معلومات معتمدة ثم يولّد مسودة مرتبطة بمصادرها." }),
      node("review", "person", 1140, 880, "٣. المراجع البشري", { role: "موظف خدمة العملاء", description: "يتحقق من الدقة واللغة والخصوصية ويوافق على الرد أو يعدّله." }),
      node("send", "custom", 1140, 1180, "٤. إرسال وتوثيق", { description: "بعد الموافقة فقط، يُرسَل الرد وتُحفَظ النتيجة وتُرصد الأخطاء." }),
      node("risk", "problem", 0, 600, "الأخطاء والتحيّز والخصوصية", { description: "هلوسة المعلومات، قرارات متحيّزة أو كشف بيانات حساسة.", priority: "عالية", notes: "الحماية: تقليل البيانات، صلاحيات محدودة، اختبار دوري ومراجعة بشرية." }),
      node("goal", "goal", 390, 1180, "خدمة أسرع بجودة ثابتة", { description: "هدف تجريبي: تقليل زمن معالجة الطلبات مع الحفاظ على دقة الردود ورضا العملاء.", status: "قيد التقدم", notes: "قارن زمن الرد ونسبة التصحيح ورضا العملاء قبل التجربة وبعدها؛ لا تفترض تحسناً مسبقاً." }),
      node("question", "question", 0, 1180, "متى نترك القرار للإنسان؟", { description: "عند ارتفاع المخاطر، ضعف الأدلة، وجود بيانات حساسة أو احتمال تأثير مالي أو صحي." }),
      node("reference", "resource", 0, 0, "إطار إدارة مخاطر الذكاء الاصطناعي", { resourceType: "مستند", url: "https://www.nist.gov/itl/ai-risk-management-framework", description: "مرجع NIST لإدارة مخاطر أنظمة الذكاء الاصطناعي." }),
    ],
    edges: [
      edge("ai", "automation", "يدعم الأتمتة الذكية", "supports", "يضيف الفهم والتنبؤ للخطوات الآلية، ولا يلغي الحاجة إلى قواعد واضحة.", "تصنيف رسالة قبل توجيهها إلى القسم المناسب.", "r", "l"),
      edge("ml", "ai", "جزء من", "partOf", "تعلّم الآلة أحد مجالات الذكاء الاصطناعي.", "نموذج يتنبأ بموضوع طلب الدعم.", "t", "b"),
      edge("ml", "data", "يعتمد على", "dependsOn", "جودة البيانات تؤثر في جودة التعلّم والتقييم.", "رسائل تدريب ممثلة لمختلف أنواع الطلبات.", "l", "r"),
      edge("genai", "ml", "يستند إلى", "dependsOn", "الأنظمة التوليدية الحديثة تتعلم أنماطاً من البيانات.", "نموذج لغوي يقترح مسودة رد.", "t", "b"),
      edge("automation", "workflow", "ينظّم التنفيذ", "supports", "الأتمتة تصل الأدوات وتنفذ الخطوات عند تحقق الشروط.", "بدء المعالجة عند وصول رسالة جديدة."),
      edge("workflow", "trigger", "يبدأ بـ", "custom", "الحدث الوارد يبدأ سير العمل.", "وصول بريد دعم."),
      edge("trigger", "draft", "يؤدي إلى", "leadsTo", "الطلب المصنّف يمر إلى خطوة إعداد الرد.", "سؤال عن الإرجاع يستدعي سياسة الإرجاع المعتمدة."),
      edge("genai", "draft", "يولّد المسودة", "supports", "التوليد يقترح محتوى، لا يعتمد الرد النهائي تلقائياً.", "اقتراح رد مع رابط السياسة.", "r", "l"),
      edge("draft", "review", "يحتاج موافقة", "dependsOn", "تُراجع المسودة قبل إرسالها في هذا المثال.", "تصحيح معلومة غير موثقة.", "r", "l"),
      edge("review", "send", "يوافق على الإرسال", "leadsTo", "الإرسال مشروط بالموافقة البشرية.", "اعتماد رد دقيق وخالٍ من البيانات الحساسة."),
      edge("send", "goal", "يساهم في", "supports", "سير العمل قد يقلل الوقت؛ يُتحقق من الجودة بقياسات فعلية.", "مقارنة متوسط زمن الرد ونسبة التصحيح.", "l", "r"),
      edge("risk", "genai", "يقيّد الاستخدام", "influences", "المخاطر تحدد حدود الاستخدام والاختبارات المطلوبة.", "رفض توليد رد يحتوي معلومات شخصية.", "r", "l"),
      edge("question", "review", "يوجّه التصعيد", "influences", "الحالات عالية المخاطر تحتاج قراراً بشرياً.", "طلب يتضمن نزاعاً مالياً.", "r", "b"),
      edge("reference", "risk", "يساعد على إدارة المخاطر", "supports", "إطار مرجعي لتنظيم التقييم والمتابعة.", "توثيق المخاطر وطرق الحد منها."),
    ],
  };
}
