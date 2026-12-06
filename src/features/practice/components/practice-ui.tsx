"use client";

import * as React from "react";
import { BookOpen, CircleAlert, CircleCheck, CircleX, Clock3, Lightbulb, Timer } from "lucide-react";
import { Markdown } from "@/components/common/markdown";
import { cn } from "@/lib/utils/cn";
import { MODE_META, STATUS_META, formatDurationVi } from "../config";
import type { OptionLabel, PracticeMode, PracticeQuestion, PracticeStatus } from "../types";

export function ModeChip({ mode, className }: { mode: PracticeMode; className?: string }) {
  const Icon = mode === "LEARN" ? BookOpen : Timer;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        MODE_META[mode].className,
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {MODE_META[mode].label}
    </span>
  );
}

export function StatusChip({ status, auto }: { status: PracticeStatus; auto?: boolean }) {
  const meta = STATUS_META[status === "COMPLETED" && auto ? "AUTO" : status];
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        meta.className,
      )}
    >
      {meta.label}
    </span>
  );
}

type OptionState = "idle" | "selected" | "correct" | "wrong" | "dim";

/** Nut phuong an lon (>= 52px), chu cai trong o tron. */
export function OptionButton({
  label,
  content,
  state,
  disabled,
  onClick,
  compact = false,
}: {
  label: OptionLabel;
  content: string;
  state: OptionState;
  disabled?: boolean;
  onClick?: () => void;
  compact?: boolean;
}) {
  const styles: Record<OptionState, string> = {
    idle: "border-border bg-card hover:border-primary/50 hover:bg-primary-soft/40",
    selected: "border-primary bg-primary-soft ring-1 ring-primary",
    correct: "border-[#86EFAC] bg-[#DCFCE7]",
    wrong: "border-[#FCA5A5] bg-[#FEE2E2]",
    dim: "border-transparent bg-muted/60 opacity-60",
  };
  const badge: Record<OptionState, string> = {
    idle: "bg-primary-soft text-primary",
    selected: "bg-primary text-white",
    correct: "bg-[#16A34A] text-white",
    wrong: "bg-[#DC2626] text-white",
    dim: "bg-primary-soft text-primary/70",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={state === "selected"}
      className={cn(
        "focus-visible:ring-primary/40 flex w-full items-center gap-3 rounded-xl border px-4 text-left text-[15px] transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:cursor-default",
        compact ? "min-h-11 py-2" : "min-h-[52px] py-2.5",
        styles[state],
      )}
    >
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
          compact && "size-7 text-xs",
          badge[state],
        )}
      >
        {label}
      </span>
      <span className={cn("min-w-0 flex-1", (state === "correct" || state === "wrong") && "font-semibold")}>
        <Markdown inline>{content}</Markdown>
      </span>
      {state === "correct" && (
        <CircleCheck className="size-5 shrink-0 text-[#16A34A]" aria-label="Đáp án đúng" />
      )}
      {state === "wrong" && (
        <CircleX className="size-5 shrink-0 text-[#DC2626]" aria-label="Lựa chọn của bạn (sai)" />
      )}
    </button>
  );
}

/** Trang thai tung phuong an cua mot cau da cham (hoac dang chon). */
export function optionState(
  q: PracticeQuestion,
  label: OptionLabel,
  selected: OptionLabel | null,
): OptionState {
  const fb = q.feedback;
  if (!fb) return selected === label ? "selected" : "idle";
  if (fb.correctOption === label) return "correct";
  if ((q.chosen ?? selected) === label) return "wrong";
  return "dim";
}

export function FillInBox({
  value,
  onChange,
  disabled,
  onEnter,
  state = "idle",
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  onEnter?: () => void;
  state?: "idle" | "correct" | "wrong";
  autoFocus?: boolean;
}) {
  return (
    <div>
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        autoFocus={autoFocus}
        aria-label="Nhập đáp án"
        value={value}
        disabled={disabled}
        maxLength={50}
        placeholder="Nhập đáp án (vd 0,5 hoặc 1/2)"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onEnter?.();
          }
        }}
        className={cn(
          "focus-visible:ring-primary/30 h-13 w-full rounded-xl border px-4 text-[16px] focus-visible:ring-2 focus-visible:outline-none disabled:opacity-100",
          state === "correct"
            ? "border-[#86EFAC] bg-[#F0FDF4] font-semibold"
            : state === "wrong"
              ? "border-[#FCA5A5] bg-[#FEF2F2] font-semibold"
              : "border-border bg-card focus-visible:border-primary",
        )}
      />
      <p className="text-muted-foreground mt-1.5 text-xs">
        Hỗ trợ số nguyên, số thập phân hoặc phân số tối giản.
      </p>
    </div>
  );
}

export function FeedbackBanner({
  correct,
  answer,
  praise,
  note,
}: {
  correct: boolean;
  answer: string;
  praise: string;
  note?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-4 py-3",
        correct ? "border-[#86EFAC] bg-[#F0FDF4]" : "border-[#FCA5A5] bg-[#FEF2F2]",
      )}
    >
      {correct ? (
        <CircleCheck className="mt-0.5 size-5 shrink-0 text-[#16A34A]" aria-hidden />
      ) : (
        <CircleAlert className="mt-0.5 size-5 shrink-0 text-[#DC2626]" aria-hidden />
      )}
      <div>
        <p className={cn("font-semibold", correct ? "text-[#15803D]" : "text-[#B91C1C]")}>
          {correct ? praise : `Chưa đúng — đáp án là ${answer}`}
        </p>
        {note && (
          <p className={cn("text-[13px]", correct ? "text-[#15803D]/80" : "text-[#B91C1C]/80")}>{note}</p>
        )}
      </div>
    </div>
  );
}

export function SolutionPanel({ solution }: { solution: string | null }) {
  return (
    <div className="rounded-r-xl border-l-[3px] border-[#16A34A] bg-[#FAFAFA] px-4 py-3">
      <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-[#15803D]">
        <Lightbulb className="size-4" aria-hidden /> Lời giải
      </p>
      {solution ? (
        <div className="text-[15px] leading-relaxed">
          <Markdown>{solution}</Markdown>
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">Câu này chưa có lời giải chi tiết.</p>
      )}
    </div>
  );
}

/** Day cham tien do che do Hoc: xam chua lam, xanh la dung, do sai, vien xanh duong dang lam. */
export function ProgressDots({
  questions,
  current,
}: {
  questions: Pick<PracticeQuestion, "feedback">[];
  current: number;
}) {
  return (
    <ol className="flex flex-wrap items-center justify-center gap-2" aria-label="Tiến độ">
      {questions.map((q, i) => {
        const state = q.feedback
          ? q.feedback.correct
            ? "đúng"
            : "sai"
          : i === current
            ? "đang làm"
            : "chưa làm";
        return (
          <li
            key={i}
            aria-label={`Câu ${i + 1}: ${state}`}
            className={cn(
              "size-2.5 rounded-full",
              q.feedback
                ? q.feedback.correct
                  ? "bg-[#16A34A]"
                  : "bg-[#DC2626]"
                : i === current
                  ? "bg-primary ring-primary/30 ring-4"
                  : "bg-primary-soft",
            )}
          />
        );
      })}
    </ol>
  );
}

/** Luoi so cau che do Tinh gio: xam chua lam, xanh da tra loi, vien den dang xem. */
export function QuestionNavGrid({
  count,
  answered,
  current,
  onJump,
}: {
  count: number;
  answered: (i: number) => boolean;
  current: number;
  onJump: (i: number) => void;
}) {
  return (
    <nav aria-label="Danh sách câu" className="bg-primary-soft/50 rounded-xl p-3">
      <ol className="grid grid-cols-5 gap-2 sm:grid-cols-10">
        {Array.from({ length: count }, (_, i) => (
          <li key={i}>
            <button
              type="button"
              onClick={() => onJump(i)}
              aria-current={i === current ? "step" : undefined}
              aria-label={`Câu ${i + 1}${answered(i) ? ", đã trả lời" : ", chưa làm"}`}
              className={cn(
                "h-10 w-full rounded-lg text-sm font-semibold tabular-nums transition-colors",
                answered(i)
                  ? "bg-primary text-white"
                  : "bg-primary-soft text-foreground/80 hover:bg-primary-soft/70",
                i === current && "ring-foreground ring-2 ring-offset-2",
              )}
            >
              {i + 1}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Dong ho dem len nho cho tung cau. */
export function SmallClock({ ms }: { ms: number }) {
  const s = Math.floor(ms / 1000);
  return (
    <span className="bg-muted inline-flex items-center gap-1 rounded-md px-2 py-1 text-[13px] font-semibold tabular-nums">
      <Clock3 className="size-3.5" aria-hidden />
      {String(Math.floor(s / 60)).padStart(2, "0")}:{String(s % 60).padStart(2, "0")}
    </span>
  );
}

/** Ngu lieu chum (thu gon duoc). */
export function PassageBox({ passage }: { passage: NonNullable<PracticeQuestion["passage"]> }) {
  const [open, setOpen] = React.useState(true);
  return (
    <div className="bg-muted/50 mb-4 rounded-xl border px-4 py-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="text-primary text-sm font-semibold"
      >
        {open ? "Thu gọn ngữ liệu" : `Xem ngữ liệu${passage.title ? `: ${passage.title}` : ""}`}
      </button>
      {open && (
        <div className="mt-2 max-h-72 overflow-y-auto text-[15px] leading-relaxed">
          {passage.title && <p className="mb-1 font-semibold">{passage.title}</p>}
          <Markdown>{passage.content}</Markdown>
        </div>
      )}
    </div>
  );
}

/** The cau da cham (man ket qua / xem lai). */
export function GradedQuestion({ q }: { q: PracticeQuestion }) {
  const fb = q.feedback;
  const blank = !q.answered;
  return (
    <article className="bg-card rounded-xl border p-5" aria-labelledby={`q-${q.number}`}>
      <header className="mb-3 flex items-center gap-2">
        <span id={`q-${q.number}`} className="text-sm font-semibold">
          Câu {q.number}
        </span>
        {fb &&
          (blank ? (
            <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs font-semibold">
              Bỏ trống
            </span>
          ) : fb.correct ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-xs font-semibold text-[#15803D]">
              <CircleCheck className="size-3" aria-hidden /> Đúng
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEE2E2] px-2 py-0.5 text-xs font-semibold text-[#B91C1C]">
              <CircleX className="size-3" aria-hidden /> Sai
            </span>
          ))}
        <span className="text-muted-foreground ml-auto inline-flex items-center gap-1 text-xs">
          <Clock3 className="size-3.5" aria-hidden /> {formatDurationVi(q.timeMs / 1000)}
        </span>
      </header>
      {q.passage && <PassageBox passage={q.passage} />}
      <div className="mb-4 text-[15px] leading-relaxed">
        <Markdown>{q.stem}</Markdown>
      </div>
      {q.type === "MCQ_4" && q.options ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {q.options.map((o) => (
            <OptionButton
              key={o.label}
              label={o.label}
              content={o.content}
              state={fb ? optionState(q, o.label, null) : q.chosen === o.label ? "selected" : "idle"}
              disabled
              compact
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2 text-[15px]">
          <span
            className={cn(
              "rounded-lg border px-3 py-2",
              !fb
                ? "bg-muted"
                : fb.correct
                  ? "border-[#86EFAC] bg-[#F0FDF4]"
                  : "border-[#FCA5A5] bg-[#FEF2F2]",
            )}
          >
            Bạn điền: <b>{q.filled || "—"}</b>
          </span>
          {fb && !fb.correct && (
            <span className="rounded-lg border border-[#86EFAC] bg-[#F0FDF4] px-3 py-2">
              Đáp án: <b>{fb.answerValue}</b>
            </span>
          )}
        </div>
      )}
      {fb && (
        <div className="mt-4">
          <SolutionPanel solution={fb.solution} />
        </div>
      )}
    </article>
  );
}
