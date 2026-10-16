import {
  User, BookOpen, Lightbulb, HelpCircle, FolderKanban, Target, Quote, AlertTriangle, Link2, Shapes,
  Star, Heart, Flag, Globe, Music, Camera, Code, Compass, Feather, Leaf, Sparkles, Zap, type LucideIcon,
} from "lucide-react";
import type { NodeKind } from "./types";

export const PALETTE = ["#1e3a5f", "#2563eb", "#0e7490", "#15803d", "#a16207", "#b45309", "#b91c1c", "#9d174d", "#475569", "#334155"];

export const CUSTOM_ICONS: Record<string, LucideIcon> = {
  shapes: Shapes, star: Star, heart: Heart, flag: Flag, globe: Globe, music: Music, camera: Camera,
  code: Code, compass: Compass, feather: Feather, leaf: Leaf, sparkles: Sparkles, zap: Zap,
};

export type FieldType = "text" | "textarea" | "url" | "select" | "color" | "icon" | "image" | "attachments" | "year";
export interface FieldDef { key: string; label: string; type: FieldType; required?: boolean; options?: string[]; placeholder?: string }

export const PROJECT_STATUS = ["فكرة", "قيد التنفيذ", "متوقف", "مكتمل"];
export const GOAL_STATUS = ["لم يبدأ", "قيد التقدم", "تحقق"];
export const PRIORITIES = ["منخفضة", "متوسطة", "عالية", "حرجة"];
export const RESOURCE_TYPES = ["مقال", "فيديو", "موقع", "مستند", "دورة", "أداة", "أخرى"];

export interface KindConfig { label: string; icon: LucideIcon; defaultColor: string; fields: FieldDef[] }

const t = (label: string): FieldDef => ({ key: "title", label, type: "text", required: true });
const d = (label = "الوصف"): FieldDef => ({ key: "description", label, type: "textarea" });
const u = (label = "رابط مرجعي"): FieldDef => ({ key: "url", label, type: "url", placeholder: "https://" });

export const KINDS: Record<NodeKind, KindConfig> = {
  person: { label: "شخص", icon: User, defaultColor: "#1e3a5f", fields: [t("الاسم"), { key: "imageId", label: "الصورة الشخصية", type: "image" }, { key: "role", label: "الدور أو المهنة", type: "text" }, d(), u("رابط الملف الشخصي")] },
  book: { label: "كتاب", icon: BookOpen, defaultColor: "#1e3a5f", fields: [t("عنوان الكتاب"), { key: "author", label: "المؤلف", type: "text" }, { key: "imageId", label: "صورة الغلاف", type: "image" }, { key: "year", label: "سنة النشر", type: "year" }, { key: "color", label: "لون الغلاف", type: "color" }, d("الملخص أو الملاحظات"), u("رابط الكتاب أو الناشر")] },
  idea: { label: "فكرة / مفهوم", icon: Lightbulb, defaultColor: "#2563eb", fields: [t("العنوان"), d(), { key: "color", label: "اللون", type: "color" }, { key: "imageId", label: "صورة مرجعية", type: "image" }, u()] },
  question: { label: "سؤال", icon: HelpCircle, defaultColor: "#0e7490", fields: [t("السؤال"), d("السياق أو الملاحظات"), u()] },
  project: { label: "مشروع", icon: FolderKanban, defaultColor: "#334155", fields: [t("اسم المشروع"), d(), { key: "status", label: "الحالة", type: "select", options: PROJECT_STATUS }, { key: "imageId", label: "صورة مرجعية", type: "image" }, u("الرابط")] },
  goal: { label: "هدف", icon: Target, defaultColor: "#15803d", fields: [t("الهدف"), d(), { key: "status", label: "الحالة", type: "select", options: GOAL_STATUS }] },
  quote: { label: "اقتباس", icon: Quote, defaultColor: "#a16207", fields: [{ key: "title", label: "نص الاقتباس", type: "textarea", required: true }, { key: "author", label: "القائل", type: "text" }, { key: "source", label: "المصدر", type: "text" }, u()] },
  problem: { label: "مشكلة", icon: AlertTriangle, defaultColor: "#b91c1c", fields: [t("المشكلة"), d(), { key: "priority", label: "الأولوية", type: "select", options: PRIORITIES }, { key: "notes", label: "ملاحظات", type: "textarea" }] },
  resource: { label: "مورد", icon: Link2, defaultColor: "#475569", fields: [t("العنوان"), { key: "resourceType", label: "نوع المورد", type: "select", options: RESOURCE_TYPES }, u("الرابط"), { key: "attachments", label: "مرفقات", type: "attachments" }, d()] },
  custom: { label: "مخصص", icon: Shapes, defaultColor: "#9d174d", fields: [t("العنوان"), d(), { key: "icon", label: "الأيقونة", type: "icon" }, { key: "color", label: "اللون", type: "color" }, u("الرابط"), { key: "attachments", label: "مرفقات", type: "attachments" }] },
};

export const RELATION_PRESETS = ["يؤدي إلى", "يسبب", "يناقض", "يدعم", "جزء من", "مستوحى من", "يعتمد على", "مرتبط بـ"];
export const RELATION_COLORS = ["#64748b", "#2563eb", "#15803d", "#b91c1c", "#a16207", "#1e3a5f"];

export function isValidUrl(v: string) {
  try { const x = new URL(v); return x.protocol === "http:" || x.protocol === "https:"; } catch { return false; }
}

/** Text fields considered by search */
export const SEARCH_KEYS = ["title", "description", "author", "role", "notes", "source", "status", "resourceType"];
