import { t, useLocale } from "./i18n";
import { ElementNode } from "./CanvasElements";
import { NodeResizer, type NodeProps, type Node } from "@xyflow/react";
import { memo, useEffect, useRef, useState, type ReactNode, type ComponentType } from "react";
import { RelationshipHandles } from "./NodeControls";
import { ExternalLink, Paperclip, Quote as QuoteIcon } from "lucide-react";
import type { AtlasNodeData, NodeKind } from "./types";
import { CUSTOM_ICONS, KINDS } from "./config";
import { useFileUrl } from "./useFileUrl";

type P = NodeProps<Node<AtlasNodeData>>;

const color = (d: AtlasNodeData) => d.color || (KINDS[d.kind as NodeKind]?.defaultColor ?? "var(--primary)");

function Meta({ d }: { d: AtlasNodeData }) {
  const { dir } = useLocale();
  if (!d.url && !d.attachments?.length) return null;
  return (
    <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
      {d.url && <span className="inline-flex items-center gap-1"><ExternalLink className="size-3" />{t("رابط")}</span>}
      {!!d.attachments?.length && <span className="inline-flex items-center gap-1"><Paperclip className="size-3" />{d.attachments.length}</span>}
    </div>
  );
}

function Shell({ children, className = "" }: { children: ReactNode; className?: string }) {
  const { dir } = useLocale();
  return <div dir={dir} className={`relative ${className}`}>{children}</div>;
}

const Desc = ({ text, lines = 3 }: { text?: string | undefined; lines?: number }) =>
  text ? <p className="mt-1 text-xs leading-relaxed text-muted-foreground break-words" style={{ display: "-webkit-box", WebkitLineClamp: lines, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{text}</p> : null;

const PersonNode = memo(({ data }: P) => {
  useLocale();
  const img = useFileUrl(data.imageId);
  const Icon = KINDS.person.icon;
  return (
    <Shell className="w-48 rounded-2xl border bg-card px-4 pb-4 pt-5 text-center shadow-node">
      {img ? (
        <div className="mx-auto overflow-hidden rounded-xl border-2" style={{ borderColor: color(data) }}>
          <img src={img} alt={data.title} className="block h-auto w-full" />
        </div>
      ) : (
        <div className="mx-auto flex size-16 items-center justify-center rounded-full border-2" style={{ borderColor: color(data), background: `${color(data)}14` }}>
          <Icon className="size-8" style={{ color: color(data) }} />
        </div>
      )}
      <div className="mt-3 text-sm font-bold leading-snug break-words">{data.title}</div>
      {data.role && <div className="text-xs font-semibold" style={{ color: color(data) }}>{data.role}</div>}
      <Desc text={data.description} lines={2} />
      <Meta d={data} />
    </Shell>
  );
});

const BookNode = memo(({ data }: P) => {
  useLocale();
  const img = useFileUrl(data.imageId);
  const c = color(data);
  const Icon = KINDS.book.icon;
  return (
    <Shell className="w-36">
      <div className={`relative overflow-hidden rounded-e-md rounded-s-sm shadow-node ${img ? "" : "h-52"}`} style={{ background: c }}>
        <div className="absolute inset-y-0 start-0 w-3 bg-scrim/25" />
        <div className="absolute inset-y-0 start-3 w-px bg-on-color/30" />
        {img ? (
          <>
            <img src={img} alt={data.title} className="block h-auto w-full" />
            <div className="absolute inset-x-0 bottom-0 bg-scrim/70 p-2 ps-5 text-xs font-bold leading-snug text-on-color break-words">{data.title}</div>
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-between p-3 ps-6 text-center text-on-color">
            <Icon className="size-5 opacity-70" />
            <div className="text-sm font-extrabold leading-snug break-words" style={{ display: "-webkit-box", WebkitLineClamp: 5, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{data.title}</div>
            <div className="w-full border-t border-on-color/30 pt-1 text-[11px] opacity-85 break-words">{data.author || " "}</div>
          </div>
        )}
      </div>
      {(data.year || (img && data.author)) && <div className="mt-1 text-center text-[11px] text-muted-foreground">{[img ? data.author : null, data.year].filter(Boolean).join(" · ")}</div>}
    </Shell>
  );
});

const IdeaNode = memo(({ data }: P) => {
  useLocale();
  const img = useFileUrl(data.imageId);
  const c = color(data); const Icon = KINDS.idea.icon;
  return (
    <Shell className="w-56 rounded-xl border bg-card shadow-node">
      <div className="h-1.5 rounded-t-xl" style={{ background: c }} />
      {img && <img src={img} alt="" className="block h-auto w-full" />}
      <div className="p-3">
        <div className="flex items-start gap-2">
          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg" style={{ background: `${c}18`, color: c }}><Icon className="size-4" /></span>
          <div className="text-sm font-bold leading-snug break-words">{data.title}</div>
        </div>
        <Desc text={data.description} />
        <Meta d={data} />
      </div>
    </Shell>
  );
});

const QuestionNode = memo(({ data }: P) => {
  useLocale();
  const c = color(data);
  return (
    <Shell className="w-56 rounded-3xl border-2 border-dashed bg-card p-4 shadow-node" >
      <div className="absolute -top-4 start-4 flex size-8 items-center justify-center rounded-full text-lg font-black text-on-color" style={{ background: c }}>؟</div>
      <div className="pt-2 text-sm font-bold leading-snug break-words" style={{ color: c }}>{data.title}</div>
      <Desc text={data.description} />
      <Meta d={data} />
    </Shell>
  );
});

const ProjectNode = memo(({ data }: P) => {
  useLocale();
  const img = useFileUrl(data.imageId);
  const c = color(data); const Icon = KINDS.project.icon;
  return (
    <Shell className="w-60 pt-4">
      <div className="absolute top-0 start-0 h-5 w-24 rounded-t-lg" style={{ background: c }} />
      <div className="relative rounded-xl rounded-ss-none border-t-4 bg-card p-3 shadow-node" style={{ borderColor: c }}>
        <div className="flex items-center gap-2"><Icon className="size-4 shrink-0" style={{ color: c }} /><div className="text-sm font-bold break-words">{data.title}</div></div>
        {img && <img src={img} alt="" className="mt-2 block h-auto w-full rounded-md" />}
        <Desc text={data.description} />
        {data.status && <span className="mt-2 inline-block rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">{data.status}</span>}
        <Meta d={data} />
      </div>
    </Shell>
  );
});

const GoalNode = memo(({ data }: P) => {
  useLocale();
  const c = color(data); const Icon = KINDS.goal.icon;
  const done = data.status === "تحقق";
  return (
    <Shell className="flex w-48 flex-col items-center rounded-[2rem] border bg-card p-4 text-center shadow-node">
      <div className="flex size-12 items-center justify-center rounded-full border-4" style={{ borderColor: `${c}40`, color: c }}><Icon className="size-6" /></div>
      <div className="mt-2 text-sm font-bold leading-snug break-words">{data.title}</div>
      <Desc text={data.description} lines={2} />
      {data.status && <span className="mt-2 rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: done ? c : `${c}18`, color: done ? "var(--on-color)" : c }}>{data.status}</span>}
    </Shell>
  );
});

const QuoteNode = memo(({ data }: P) => {
  useLocale();
  const c = color(data);
  return (
    <Shell className="w-64 rounded-lg border bg-secondary/60 p-4 shadow-node" >
      <QuoteIcon className="size-7 opacity-40" style={{ color: c }} />
      <blockquote className="mt-1 text-[15px] font-semibold leading-relaxed break-words">«{data.title}»</blockquote>
      {(data.author || data.source) && <div className="mt-2 border-t pt-2 text-xs text-muted-foreground">— {[data.author, data.source].filter(Boolean).join("، ")}</div>}
      <Meta d={data} />
    </Shell>
  );
});

const PRIO_COLOR: Record<string, string> = { "منخفضة": "#64748b", "متوسطة": "#a16207", "عالية": "#b45309", "حرجة": "#b91c1c" };
const ProblemNode = memo(({ data }: P) => {
  useLocale();
  const c = color(data); const Icon = KINDS.problem.icon;
  return (
    <Shell className="w-56 rounded-xl border border-s-4 bg-card p-3 shadow-node" >
      <div className="absolute inset-y-0 start-0 w-1 rounded-s-xl" style={{ background: c }} />
      <div className="flex items-start gap-2"><Icon className="mt-0.5 size-4 shrink-0" style={{ color: c }} /><div className="text-sm font-bold leading-snug break-words">{data.title}</div></div>
      <Desc text={data.description} />
      {data.priority && <span className="mt-2 inline-block rounded px-2 py-0.5 text-[11px] font-bold text-on-color" style={{ background: PRIO_COLOR[data.priority] || c }}>{t("أولوية")} {data.priority}</span>}
    </Shell>
  );
});

const ResourceNode = memo(({ data }: P) => {
  useLocale();
  const c = color(data); const Icon = KINDS.resource.icon;
  let host = "";
  try { host = data.url ? new URL(data.url).hostname : ""; } catch { /* */ }
  return (
    <Shell className="flex w-60 items-center gap-3 rounded-lg border bg-card p-2.5 shadow-node">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-secondary" style={{ color: c }}><Icon className="size-5" /></div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-bold leading-snug break-words">{data.title}</div>
        <div className="truncate text-[11px] text-muted-foreground" dir="auto">{[data.resourceType, host].filter(Boolean).join(" · ")}</div>
        {!!data.attachments?.length && <div className="text-[11px] text-muted-foreground"><Paperclip className="inline size-3" /> {data.attachments.length} مرفق</div>}
      </div>
    </Shell>
  );
});

const CustomNode = memo(({ data }: P) => {
  useLocale();
  const c = color(data); const Icon = CUSTOM_ICONS[data.icon || "shapes"] || KINDS.custom.icon;
  return (
    <Shell className="w-52 rounded-2xl p-3 shadow-node" >
      <div className="absolute inset-0 rounded-2xl border-2 bg-card" style={{ borderColor: `${c}55` }} />
      <div className="relative">
        <div className="flex items-center gap-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl text-on-color" style={{ background: c }}><Icon className="size-4" /></span>
          <div className="text-sm font-bold leading-snug break-words">{data.title}</div>
        </div>
        <Desc text={data.description} />
        <Meta d={data} />
      </div>
    </Shell>
  );
});

function resizable(Content: ComponentType<P>) {
  return memo(function ResizableNode(props: P) {
    const content = useRef<HTMLDivElement>(null);
    const [natural, setNatural] = useState({ width: 0, height: 0 });
    useEffect(() => {
      const el = content.current; if (!el) return;
      const observer = new ResizeObserver(() => setNatural({ width: el.offsetWidth, height: el.offsetHeight }));
      observer.observe(el);
      return () => observer.disconnect();
    }, []);
    const width = props.width ?? natural.width;
    const scale = natural.width ? width / natural.width : 1;
    const height = props.height ?? natural.height * scale;
    return <div className="atlas-resizable-node relative" style={natural.width ? { width, height } : undefined}>
      <NodeResizer isVisible={props.selected} keepAspectRatio minWidth={40} minHeight={40} />
      <RelationshipHandles />
      <div ref={content} className="w-max origin-top-left" style={natural.width ? { position: "absolute", top: 0, left: 0, transform: `scale(${Math.min(scale, height / natural.height)})` } : undefined}><Content {...props} /></div>
    </div>;
  });
}

export const nodeTypes: Record<string, ComponentType<P>> = {
  shape: ElementNode, floatingImage: ElementNode,
  person: resizable(PersonNode), book: resizable(BookNode), idea: resizable(IdeaNode), question: resizable(QuestionNode), project: resizable(ProjectNode),
  goal: resizable(GoalNode), quote: resizable(QuoteNode), problem: resizable(ProblemNode), resource: resizable(ResourceNode), custom: resizable(CustomNode),
};
