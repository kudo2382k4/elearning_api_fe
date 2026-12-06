"use client";

import * as React from "react";
import { Bold, Image as ImageIcon, Italic, Sigma, SquareFunction, Table } from "lucide-react";
import { Markdown } from "@/components/common/markdown";
import { cn } from "@/lib/utils/cn";

type Wrap = { before: string; after?: string; placeholder: string; block?: boolean };

const TOOLS: { key: string; label: string; icon: React.ComponentType<{ className?: string }>; wrap: Wrap }[] =
  [
    {
      key: "b",
      label: "Đậm (Ctrl+B)",
      icon: Bold,
      wrap: { before: "**", after: "**", placeholder: "chữ đậm" },
    },
    {
      key: "i",
      label: "Nghiêng (Ctrl+I)",
      icon: Italic,
      wrap: { before: "*", after: "*", placeholder: "chữ nghiêng" },
    },
    {
      key: "m",
      label: "Công thức trong dòng (Ctrl+M)",
      icon: Sigma,
      wrap: { before: "$", after: "$", placeholder: "x^2" },
    },
    {
      key: "M",
      label: "Công thức khối",
      icon: SquareFunction,
      wrap: { before: "$$\n", after: "\n$$", placeholder: "\\frac{a}{b}", block: true },
    },
    {
      key: "t",
      label: "Bảng",
      icon: Table,
      wrap: {
        before: "| Cột 1 | Cột 2 |\n| --- | --- |\n| ",
        after: " |  |",
        placeholder: "giá trị",
        block: true,
      },
    },
    {
      key: "img",
      label: "Ảnh (dán đường dẫn)",
      icon: ImageIcon,
      wrap: { before: "![mô tả](", after: ")", placeholder: "https://" },
    },
  ];

/**
 * Trinh soan Markdown + LaTeX 2 cot "Soan | Xem truoc" (KaTeX). compact: o nho cho phuong an.
 * Textarea thuan (khong them thu vien) — du cho noi dung de thi; xem truoc dung cung renderer voi hoc sinh.
 */
export function MarkdownEditor({
  id,
  value,
  onChange,
  placeholder,
  compact = false,
  minRows,
  invalid,
  describedBy,
  label,
  preview = "side",
  className,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  compact?: boolean;
  minRows?: number;
  invalid?: boolean;
  describedBy?: string;
  label?: string;
  /** side: 2 cot; below: xem truoc ben duoi (o hep); none: khong xem truoc. */
  preview?: "side" | "below" | "none";
  className?: string;
}) {
  const ref = React.useRef<HTMLTextAreaElement>(null);

  const apply = (w: Wrap) => {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const selected = value.slice(s, e) || w.placeholder;
    const needsNl = w.block && s > 0 && value[s - 1] !== "\n" ? "\n" : "";
    const insert = `${needsNl}${w.before}${selected}${w.after ?? ""}`;
    const next = value.slice(0, s) + insert + value.slice(e);
    onChange(next);
    const start = s + needsNl.length + w.before.length;
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start, start + selected.length);
    });
  };

  const rows = minRows ?? (compact ? 2 : 6);
  const textarea = (
    <textarea
      ref={ref}
      id={id}
      value={value}
      rows={rows}
      placeholder={placeholder}
      aria-label={label}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      spellCheck={false}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (!(e.ctrlKey || e.metaKey)) return;
        const k = e.key.toLowerCase();
        const tool = k === "b" ? TOOLS[0] : k === "i" ? TOOLS[1] : k === "m" ? TOOLS[2] : null;
        if (tool) {
          e.preventDefault();
          apply(tool.wrap);
        }
      }}
      className={cn(
        "block w-full resize-y bg-white px-3 py-2 font-mono text-[13px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus-visible:outline-none",
        compact ? "min-h-14" : "min-h-36",
      )}
    />
  );

  return (
    <div
      className={cn(
        "overflow-hidden rounded-md border bg-white focus-within:ring-2",
        invalid
          ? "border-red-500 focus-within:ring-red-200"
          : "focus-within:border-primary focus-within:ring-primary/20 border-slate-300",
        className,
      )}
    >
      <div className="flex items-center gap-0.5 border-b border-slate-200 bg-slate-50 px-1.5 py-1">
        {(compact ? TOOLS.slice(0, 4) : TOOLS).map((t) => (
          <button
            key={t.key}
            type="button"
            title={t.label}
            aria-label={t.label}
            onClick={() => apply(t.wrap)}
            className="focus-visible:ring-primary/40 rounded p-1.5 text-slate-600 hover:bg-white hover:text-slate-900 focus-visible:ring-2 focus-visible:outline-none"
          >
            <t.icon className="size-3.5" />
          </button>
        ))}
        {preview !== "none" && (
          <span className="ml-auto pr-1 text-[11px] text-slate-400">Markdown · LaTeX trong $…$</span>
        )}
      </div>
      {preview === "side" ? (
        <div className="grid grid-cols-2 divide-x divide-slate-200">
          <div className="min-w-0">{textarea}</div>
          <PreviewPane value={value} compact={compact} />
        </div>
      ) : (
        <>
          {textarea}
          {preview === "below" && value.trim() && (
            <div className="border-t border-dashed border-slate-200">
              <PreviewPane value={value} compact />
            </div>
          )}
        </>
      )}
    </div>
  );
}

function PreviewPane({ value, compact }: { value: string; compact: boolean }) {
  const deferred = React.useDeferredValue(value);
  return (
    <div
      className={cn(
        "min-w-0 overflow-auto bg-slate-50/50 px-3 py-2 text-sm",
        compact ? "max-h-40" : "max-h-[420px]",
      )}
      aria-label="Xem trước"
    >
      {deferred.trim() ? (
        <Markdown>{deferred}</Markdown>
      ) : (
        <p className="text-[13px] text-slate-400 italic">Xem trước sẽ hiện ở đây</p>
      )}
    </div>
  );
}
