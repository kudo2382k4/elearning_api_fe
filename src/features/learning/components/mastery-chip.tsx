import { cn } from "@/lib/utils/cn";
import { MASTERY_LABEL, type MasteryLevel } from "../types";

export const MASTERY_STYLE: Record<MasteryLevel, { dot: string; chip: string; bar: string; text: string }> = {
  SOLID: {
    dot: "bg-mastery-solid",
    chip: "bg-mastery-solid-bg text-mastery-solid",
    bar: "bg-mastery-solid",
    text: "text-mastery-solid",
  },
  NEEDS_WORK: {
    dot: "bg-mastery-needs-work",
    chip: "bg-mastery-needs-work-bg text-mastery-needs-work",
    bar: "bg-mastery-needs-work",
    text: "text-mastery-needs-work",
  },
  WEAK: {
    dot: "bg-mastery-weak",
    chip: "bg-mastery-weak-bg text-mastery-weak",
    bar: "bg-mastery-weak",
    text: "text-mastery-weak",
  },
  INSUFFICIENT_DATA: {
    dot: "bg-mastery-none",
    chip: "bg-mastery-none-bg text-mastery-none border border-dashed border-mastery-none/50",
    bar: "bg-mastery-none",
    text: "text-mastery-none",
  },
};

/** Chip muc nang luc: luon co chu (khong chi mau). compact = chi cham mau + chu an cho trinh doc man hinh. */
export function MasteryChip({
  level,
  compact = false,
  className,
}: {
  level: MasteryLevel;
  compact?: boolean;
  className?: string;
}) {
  const s = MASTERY_STYLE[level];
  if (compact) {
    return (
      <span className={cn("inline-flex items-center", className)} title={MASTERY_LABEL[level]}>
        <span className={cn("size-2 rounded-full", s.dot)} aria-hidden />
        <span className="sr-only">{MASTERY_LABEL[level]}</span>
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        s.chip,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", s.dot)} aria-hidden />
      {MASTERY_LABEL[level]}
    </span>
  );
}
