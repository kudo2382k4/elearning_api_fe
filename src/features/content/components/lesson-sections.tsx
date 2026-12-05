"use client";

import * as React from "react";
import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Lightbulb,
  ListChecks,
  Paperclip,
  Route,
  Sparkles,
  Target,
  XCircle,
} from "lucide-react";
import { Markdown } from "@/components/common/markdown";
import { cn } from "@/lib/utils/cn";
import { IMAGE_PLACEHOLDER, LEVEL_LABEL, type SectionItemView } from "../lesson-sections";

export type SectionBlockKey =
  | "SUMMARY"
  | "OBJECTIVES"
  | "KNOWLEDGE"
  | "METHODS"
  | "EXAMPLES"
  | "MISTAKES"
  | "TIPS"
  | "QUICK_CHECK"
  | "REFERENCES";

/** Kieu co dinh cua tung khoi (giong nhau o trang hoc sinh va trang duyet ban nhap). */
export const SECTION_META: Record<SectionBlockKey, { icon: typeof Target; accent: string; soft: string }> = {
  SUMMARY: { icon: Sparkles, accent: "text-primary", soft: "bg-primary-soft" },
  OBJECTIVES: { icon: Target, accent: "text-emerald-700", soft: "bg-emerald-50" },
  KNOWLEDGE: { icon: BookMarked, accent: "text-blue-700", soft: "bg-blue-50" },
  METHODS: { icon: Route, accent: "text-indigo-700", soft: "bg-indigo-50" },
  EXAMPLES: { icon: ListChecks, accent: "text-sky-700", soft: "bg-sky-50" },
  MISTAKES: { icon: AlertTriangle, accent: "text-red-700", soft: "bg-red-50" },
  TIPS: { icon: Lightbulb, accent: "text-amber-700", soft: "bg-amber-50" },
  QUICK_CHECK: { icon: ClipboardCheck, accent: "text-emerald-700", soft: "bg-emerald-50" },
  REFERENCES: { icon: Paperclip, accent: "text-slate-700", soft: "bg-slate-100" },
};

const LEVEL_STYLE: Record<string, string> = {
  RECOGNITION: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  COMPREHENSION: "bg-sky-50 text-sky-700 ring-sky-200",
  APPLICATION: "bg-amber-50 text-amber-800 ring-amber-200",
  HIGH_APPLICATION: "bg-rose-50 text-rose-700 ring-rose-200",
};

export function LevelBadge({ level }: { level?: string }) {
  if (!level || !LEVEL_LABEL[level]) return null;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1",
        LEVEL_STYLE[level],
      )}
    >
      {LEVEL_LABEL[level]}
    </span>
  );
}

/**
 * Noi dung Markdown; o "[Can hinh: ...]" duoc ve bang renderPlaceholder (trang duyet: nut tai anh),
 * mac dinh la khung net dut.
 */
export function RichText({
  text,
  className,
  renderPlaceholder,
}: {
  text: string;
  className?: string;
  renderPlaceholder?: (label: string, index: number) => React.ReactNode;
}) {
  const parts = React.useMemo(() => {
    const out: { kind: "md" | "img"; value: string }[] = [];
    let last = 0;
    for (const m of text.matchAll(IMAGE_PLACEHOLDER)) {
      if (m.index! > last) out.push({ kind: "md", value: text.slice(last, m.index) });
      out.push({ kind: "img", value: m[0].replace(/^\[Cần hình:\s*/, "").replace(/\]$/, "") });
      last = m.index! + m[0].length;
    }
    if (last < text.length) out.push({ kind: "md", value: text.slice(last) });
    return out;
  }, [text]);
  let imgIndex = -1;
  return (
    <div className={className}>
      {parts.map((p, i) => {
        if (p.kind === "md") return p.value.trim() ? <Markdown key={i}>{p.value}</Markdown> : null;
        imgIndex++;
        return (
          <React.Fragment key={i}>
            {renderPlaceholder ? (
              renderPlaceholder(p.value, imgIndex)
            ) : (
              <div className="my-3 rounded-lg border-2 border-dashed border-slate-300 p-4 text-center text-sm text-slate-500">
                Hình minh họa: {p.value}
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

/**
 * Ve mot khoi theo khung. itemExtra: phan them duoi moi y (trang duyet: nguon, canh bao).
 * solutionsOpen: mo san loi giai (trang duyet); hoc sinh bam de mo.
 */
export function SectionBlock({
  blockKey,
  items,
  itemExtra,
  solutionsOpen = false,
  renderPlaceholder,
}: {
  blockKey: SectionBlockKey;
  items: SectionItemView[];
  itemExtra?: (index: number) => React.ReactNode;
  solutionsOpen?: boolean;
  renderPlaceholder?: (label: string, itemIndex: number, slot: number) => React.ReactNode;
}) {
  const ph = (i: number) =>
    renderPlaceholder ? (label: string, slot: number) => renderPlaceholder(label, i, slot) : undefined;
  if (!items.length) {
    return <p className="rounded-lg border border-dashed p-4 text-sm text-slate-500">Khối này đang trống.</p>;
  }
  switch (blockKey) {
    case "SUMMARY":
      return (
        <div className="space-y-2">
          {items.map((it, i) => (
            <div key={i}>
              <RichText text={it.content} className="text-[15px] leading-relaxed" renderPlaceholder={ph(i)} />
              {itemExtra?.(i)}
            </div>
          ))}
        </div>
      );
    case "OBJECTIVES":
      return (
        <ul className="space-y-2.5">
          {items.map((it, i) => (
            <li key={i} className="flex gap-3">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" aria-hidden />
              <div className="min-w-0 flex-1">
                {it.heading && (
                  <Markdown inline className="font-semibold">
                    {it.heading}
                  </Markdown>
                )}
                <RichText text={it.content} renderPlaceholder={ph(i)} />
                {itemExtra?.(i)}
              </div>
            </li>
          ))}
        </ul>
      );
    case "KNOWLEDGE":
      return (
        <div className="space-y-3">
          {items.map((it, i) => (
            <div key={i} className="rounded-xl border-l-4 border-blue-500 bg-blue-50/60 px-5 py-4">
              <p className="mb-1.5 flex items-center gap-2 text-[12px] font-semibold tracking-wide text-blue-700 uppercase">
                <BookMarked className="size-3.5" aria-hidden /> Ghi nhớ
              </p>
              {it.heading && (
                <h3 className="mb-1.5 text-[15.5px] font-semibold text-slate-900">
                  <Markdown inline>{it.heading}</Markdown>
                </h3>
              )}
              <RichText text={it.content} renderPlaceholder={ph(i)} />
              {itemExtra?.(i)}
            </div>
          ))}
        </div>
      );
    case "METHODS":
      return (
        <div className="space-y-3">
          {items.map((it, i) => (
            <div key={i} className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="mb-2 flex items-center gap-2.5 font-semibold">
                <span className="flex size-6 items-center justify-center rounded-md bg-indigo-100 text-xs font-bold text-indigo-700">
                  {i + 1}
                </span>
                <Markdown inline>{it.heading || `Dạng ${i + 1}`}</Markdown>
              </h3>
              <RichText text={it.content} renderPlaceholder={ph(i)} />
              {itemExtra?.(i)}
            </div>
          ))}
        </div>
      );
    case "EXAMPLES":
      return (
        <div className="space-y-3">
          {items.map((it, i) => (
            <ExampleCard key={i} index={i} item={it} open={solutionsOpen} placeholder={ph(i)}>
              {itemExtra?.(i)}
            </ExampleCard>
          ))}
        </div>
      );
    case "MISTAKES":
      return (
        <div className="space-y-3">
          {items.map((it, i) => (
            <div key={i} className="rounded-xl border border-red-100 bg-red-50/60 p-4">
              {/* div, khong dung <p>: Markdown render ra <div> (p > div lam loi hydration) */}
              <div className="flex gap-2 text-[14.5px] text-red-800">
                <XCircle className="mt-1 size-4 shrink-0" aria-hidden />
                <div className="flex min-w-0 flex-wrap items-baseline gap-x-1">
                  <span className="font-semibold">Sai:</span>
                  <Markdown inline>{it.heading}</Markdown>
                </div>
              </div>
              <div className="mt-2 flex gap-2 text-[14.5px]">
                <CheckCircle2 className="mt-1 size-4 shrink-0 text-emerald-600" aria-hidden />
                <div className="min-w-0">
                  <p className="font-semibold text-emerald-700">Đúng</p>
                  <RichText text={it.content} renderPlaceholder={ph(i)} />
                </div>
              </div>
              {itemExtra?.(i)}
            </div>
          ))}
        </div>
      );
    case "TIPS":
      return (
        <ul className="space-y-2">
          {items.map((it, i) => (
            <li key={i} className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden />
              <div className="min-w-0 flex-1 text-[14.5px]">
                {it.heading && (
                  <Markdown inline className="font-semibold">
                    {it.heading}
                  </Markdown>
                )}
                <RichText text={it.content} renderPlaceholder={ph(i)} />
                {itemExtra?.(i)}
              </div>
            </li>
          ))}
        </ul>
      );
    default:
      return (
        <div className="space-y-3">
          {items.map((it, i) => (
            <div key={i}>
              {it.heading && (
                <h3 className="mb-1 font-semibold">
                  <Markdown inline>{it.heading}</Markdown>
                </h3>
              )}
              <RichText text={it.content} renderPlaceholder={ph(i)} />
              {itemExtra?.(i)}
            </div>
          ))}
        </div>
      );
  }
}

function ExampleCard({
  index,
  item,
  open,
  placeholder,
  children,
}: {
  index: number;
  item: SectionItemView;
  open: boolean;
  placeholder?: (label: string, slot: number) => React.ReactNode;
  children?: React.ReactNode;
}) {
  const [show, setShow] = React.useState(open);
  const id = React.useId();
  const hasSolution = !!(item.solution || item.answer);
  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-2.5">
        <span className="text-[13px] font-bold text-sky-700">Ví dụ {index + 1}</span>
        {item.heading && (
          <div className="flex gap-1 text-[13.5px] font-medium text-slate-700">
            · <Markdown inline>{item.heading}</Markdown>
          </div>
        )}
        <span className="flex-1" />
        <LevelBadge level={item.level} />
      </div>
      <div className="px-4 py-3">
        <RichText text={item.content} renderPlaceholder={placeholder} />
        {hasSolution && (
          <div className="mt-3">
            <button
              type="button"
              aria-expanded={show}
              aria-controls={id}
              onClick={() => setShow((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] font-semibold text-sky-700 hover:bg-sky-50"
            >
              <ChevronDown className={cn("size-4 transition-transform", show && "rotate-180")} aria-hidden />
              {show ? "Ẩn lời giải" : "Xem lời giải"}
            </button>
            {show && (
              <div id={id} className="mt-2 rounded-lg bg-slate-50 px-4 py-3 text-[14.5px]">
                {item.solution && <RichText text={item.solution} renderPlaceholder={placeholder} />}
                {item.answer && (
                  <p className="mt-2 font-semibold">
                    Đáp số: <span className="text-sky-800">{item.answer}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

/** Tieu de khoi (dung chung trang hoc sinh / trang duyet). */
export function SectionHeading({
  blockKey,
  title,
  id,
  children,
}: {
  blockKey: SectionBlockKey;
  title: string;
  id?: string;
  children?: React.ReactNode;
}) {
  const meta = SECTION_META[blockKey];
  const Icon = meta.icon;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <span className={cn("flex size-8 items-center justify-center rounded-lg", meta.soft, meta.accent)}>
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <h2 id={id} className="text-xl font-semibold">
        {title}
      </h2>
      {children}
    </div>
  );
}
