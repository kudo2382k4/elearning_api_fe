import { PenLine, Sparkles, TextCursorInput, User } from "lucide-react";
import { Chip } from "@/components/admin/admin-ui";
import { cn } from "@/lib/utils/cn";
import { CHANGE_META, DIFFICULTY_META, SOURCE_META, STATUS_META, TYPE_META } from "../../config";
import type { ChangeType, Difficulty, QuestionSource, QuestionStatus, QuestionType } from "../../types";

export function StatusBadge({ status, className }: { status: QuestionStatus; className?: string }) {
  const m = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        m.className,
        className,
      )}
    >
      {m.label}
    </span>
  );
}

export function DifficultyChip({ difficulty, short = false }: { difficulty: Difficulty; short?: boolean }) {
  const m = DIFFICULTY_META[difficulty];
  return (
    <Chip className={m.className} title={m.label}>
      {short ? m.short : m.label}
    </Chip>
  );
}

export function SourceBadge({ source }: { source: QuestionSource }) {
  const ai = source === "AI_GENERATED";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs whitespace-nowrap",
        ai ? "font-medium text-[#7C3AED]" : "text-slate-600",
      )}
    >
      {ai ? <Sparkles className="size-3.5" aria-hidden /> : <User className="size-3.5" aria-hidden />}
      {SOURCE_META[source].label}
    </span>
  );
}

/** Icon loai cau: ABCD (trac nghiem) / o dien. */
export function TypeTag({ type, withLabel = false }: { type: QuestionType; withLabel?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-slate-600" title={TYPE_META[type].label}>
      {type === "MCQ_4" ? (
        <span className="rounded border border-slate-300 px-1 font-mono text-[10px] leading-4 font-semibold tracking-tight text-slate-700">
          ABCD
        </span>
      ) : (
        <TextCursorInput className="size-4 text-slate-500" aria-hidden />
      )}
      {withLabel ? TYPE_META[type].short : <span className="sr-only">{TYPE_META[type].short}</span>}
    </span>
  );
}

export function ChangeBadge({ change }: { change: ChangeType }) {
  const m = CHANGE_META[change];
  return (
    <Chip className={m.className}>
      {change === "HUMAN_EDITED" && <PenLine className="size-3" aria-hidden />}
      {change === "AI_GENERATED" && <Sparkles className="size-3" aria-hidden />}
      {m.label}
    </Chip>
  );
}
