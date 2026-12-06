"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { SUBJECT_META, isSubjectCode, subjectStyle } from "@/config/subjects";
import { cn } from "@/lib/utils/cn";
import { useSubjects } from "../api";

/**
 * Thanh chon mon dang chip cuon ngang (cham mau theo phan thi). value null = "Tat ca mon" (khi allowAll).
 * Dung role tablist / tab; nhan dang day du (Toan hoc va Xu li so lieu...).
 */
export function SubjectTabs({
  value,
  onChange,
  allowAll = false,
  allCount,
  counts,
  variant = "full",
  label = "Chọn môn",
}: {
  value: string | null;
  onChange: (code: string | null) => void;
  allowAll?: boolean;
  allCount?: number;
  counts?: Partial<Record<string, number>>;
  /** full: ten day du + cham mau; short: ten ngan, khong cham. */
  variant?: "full" | "short";
  label?: string;
}) {
  const { data, isPending } = useSubjects();
  if (isPending) return <Skeleton className="h-12 w-full rounded-full" />;
  const subjects = data ?? [];

  const chip = (code: string | null, text: string, count?: number) => {
    const active = value === code;
    return (
      <button
        key={code ?? "ALL"}
        type="button"
        role="tab"
        aria-selected={active}
        onClick={() => onChange(code)}
        className={cn(
          "focus-visible:ring-ring flex shrink-0 items-center gap-2.5 rounded-full border px-5 py-2.5 text-[15px] font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:outline-none",
          active
            ? code === null || variant === "short"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-primary/20 bg-primary-soft text-primary shadow-[0_2px_8px_-2px_rgba(6,71,196,0.25)]"
            : "bg-card hover:border-primary/40 border-transparent shadow-[0_1px_3px_rgba(15,23,42,0.08)]",
        )}
      >
        {variant === "full" && code && (
          <span className={cn("size-2.5 rounded-full", subjectStyle(code).bg)} aria-hidden />
        )}
        {text}
        {count !== undefined && (
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-xs font-semibold",
              active ? "bg-white/20" : "bg-primary-soft text-primary",
            )}
          >
            {count}
          </span>
        )}
      </button>
    );
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      className="-mx-4 flex [scrollbar-width:none] gap-3 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0"
    >
      {allowAll && chip(null, "Tất cả môn", allCount)}
      {subjects.map((s) =>
        chip(
          s.code,
          variant === "short" && isSubjectCode(s.code) ? SUBJECT_META[s.code].short : s.name,
          counts?.[s.code],
        ),
      )}
    </div>
  );
}
