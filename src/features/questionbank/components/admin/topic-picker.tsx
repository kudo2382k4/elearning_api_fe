"use client";

import * as React from "react";
import { Popover } from "radix-ui";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { TopicNode } from "@/features/content/types";
import type { TopicIndex } from "../../hooks/use-topic-index";

const fold = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

interface Row {
  node: TopicNode;
  depth: number;
  subjectName?: string;
}

/**
 * O chon chuyen de co cay + tim kiem (khong dau). subjectId: chi hien cay cua mon do;
 * khong co thi hien tat ca mon (nhom theo mon). multiple: chon nhieu (chuyen de phu).
 */
export function TopicPicker({
  id,
  index,
  value,
  onChange,
  subjectId,
  multiple = false,
  max,
  exclude = [],
  placeholder = "Chọn chuyên đề",
  invalid,
  describedBy,
  className,
  allowClear = true,
  triggerLabel,
}: {
  id?: string;
  index: TopicIndex;
  value: number[];
  onChange: (ids: number[]) => void;
  subjectId?: number | null;
  multiple?: boolean;
  max?: number;
  exclude?: number[];
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
  className?: string;
  allowClear?: boolean;
  triggerLabel?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");

  const rows: Row[] = [];
  const subjects = subjectId ? index.subjects.filter((s) => s.id === subjectId) : index.subjects;
  const needle = fold(q.trim());
  const matches = (n: TopicNode): boolean =>
    !needle || fold(n.name).includes(needle) || (n.children ?? []).some(matches);
  for (const s of subjects) {
    const nodes = index.bySubject.get(s.id) ?? [];
    const before = rows.length;
    const walk = (ns: TopicNode[], depth: number) =>
      ns.forEach((n) => {
        if (!matches(n)) return;
        rows.push({ node: n, depth });
        walk(n.children ?? [], depth + 1);
      });
    walk(nodes, 0);
    if (!subjectId && rows.length > before) rows[before] = { ...rows[before]!, subjectName: s.name };
  }

  const toggle = (nid: number) => {
    if (!multiple) {
      onChange([nid]);
      setOpen(false);
      return;
    }
    if (value.includes(nid)) onChange(value.filter((v) => v !== nid));
    else if (!max || value.length < max) onChange([...value, nid]);
  };

  const selected = value.map((v) => index.byId.get(v)).filter(Boolean);
  const label = multiple
    ? value.length
      ? `${value.length} chuyên đề`
      : placeholder
    : selected[0]
      ? selected[0].name
      : placeholder;

  return (
    <Popover.Root open={open} onOpenChange={(v) => (setOpen(v), v || setQ(""))}>
      <div className={cn("relative", className)}>
        <Popover.Trigger asChild>
          <button
            id={id}
            type="button"
            aria-label={triggerLabel}
            data-invalid={invalid || undefined}
            aria-describedby={describedBy}
            className={cn(
              "flex h-9 w-full items-center gap-2 rounded-md border bg-white px-2.5 text-left text-sm focus-visible:ring-2 focus-visible:outline-none",
              invalid
                ? "border-red-500 focus-visible:ring-red-200"
                : "focus-visible:border-primary focus-visible:ring-primary/25 border-slate-300",
              allowClear && value.length > 0 && "pr-14",
            )}
          >
            <span className={cn("min-w-0 flex-1 truncate", !value.length && "text-slate-400")}>{label}</span>
            <ChevronDown className="size-4 shrink-0 text-slate-400" aria-hidden />
          </button>
        </Popover.Trigger>
        {allowClear && value.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            aria-label="Bỏ chọn chuyên đề"
            className="absolute top-1/2 right-7 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          className="z-50 w-[min(420px,90vw)] rounded-lg border border-slate-200 bg-white shadow-xl focus:outline-none"
        >
          <div className="relative border-b border-slate-200 p-2">
            <Search className="pointer-events-none absolute top-1/2 left-4.5 size-4 -translate-y-1/2 text-slate-400" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm chuyên đề (gõ không dấu cũng được)"
              aria-label="Tìm chuyên đề"
              className="focus-visible:border-primary h-8 w-full rounded-md border border-slate-200 bg-slate-50 pr-2 pl-8 text-[13px] focus-visible:bg-white focus-visible:outline-none"
            />
          </div>
          <ul role="listbox" aria-multiselectable={multiple} className="max-h-80 overflow-y-auto py-1">
            {rows.length === 0 && (
              <li className="px-3 py-6 text-center text-[13px] text-slate-500">Không có chuyên đề phù hợp</li>
            )}
            {rows.map(({ node, depth, subjectName }) => {
              const isSel = value.includes(node.id);
              const disabled =
                exclude.includes(node.id) || (multiple && !isSel && !!max && value.length >= max);
              return (
                <React.Fragment key={node.id}>
                  {subjectName && (
                    <li className="px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                      {subjectName}
                    </li>
                  )}
                  <li
                    role="option"
                    aria-selected={isSel}
                    aria-disabled={disabled || undefined}
                    tabIndex={disabled ? -1 : 0}
                    onClick={() => !disabled && toggle(node.id)}
                    onKeyDown={(e) => {
                      if ((e.key === "Enter" || e.key === " ") && !disabled) {
                        e.preventDefault();
                        toggle(node.id);
                      }
                    }}
                    style={{ paddingLeft: 12 + depth * 16 }}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 py-1.5 pr-3 text-[13px] outline-none hover:bg-slate-50 focus-visible:bg-slate-100",
                      depth === 0 && "font-medium",
                      isSel && "text-primary",
                      disabled && "cursor-not-allowed opacity-40",
                      !node.isActive && "text-slate-400",
                    )}
                  >
                    <span className="flex-1">
                      {node.name}
                      {!node.isActive && <span className="ml-1.5 text-[11px]">(ẩn)</span>}
                    </span>
                    {isSel && <Check className="size-4" aria-hidden />}
                  </li>
                </React.Fragment>
              );
            })}
          </ul>
          {multiple && (
            <div className="flex items-center justify-between border-t border-slate-200 px-3 py-2 text-xs text-slate-500">
              <span>
                Đã chọn {value.length}
                {max ? `/${max}` : ""}
              </span>
              <button type="button" className="text-primary font-medium" onClick={() => setOpen(false)}>
                Xong
              </button>
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
