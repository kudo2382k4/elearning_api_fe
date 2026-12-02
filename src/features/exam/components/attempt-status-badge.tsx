import { cn } from "@/lib/utils/cn";
import type { AttemptStatus } from "../types";

const STYLE: Record<AttemptStatus, { label: string; cls: string; dot: string }> = {
  SUBMITTED: { label: "Đã nộp", cls: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-600" },
  AUTO_SUBMITTED: { label: "Tự nộp khi hết giờ", cls: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  IN_PROGRESS: { label: "Đang làm", cls: "bg-primary-soft text-primary", dot: "bg-primary" },
  ABANDONED: { label: "Đã hủy", cls: "bg-slate-100 text-slate-600", dot: "bg-slate-400" },
};

export const attemptStatusLabel = (s: AttemptStatus) => STYLE[s].label;

export function AttemptStatusBadge({ status, className }: { status: AttemptStatus; className?: string }) {
  const s = STYLE[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        s.cls,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", s.dot)} aria-hidden />
      {s.label}
    </span>
  );
}
