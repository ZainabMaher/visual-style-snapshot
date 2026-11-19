import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { useEffect } from "react";
import { LocaleProvider } from "@/atlas/i18n";
import { Workspace } from "@/atlas/Workspace";
import { startCloudSync } from "@/atlas/cloud";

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
      <CloudSync />
    </ClientOnly>
  ),
});

function CloudSync() {
  useEffect(() => startCloudSync(), []);
  return null;
}
