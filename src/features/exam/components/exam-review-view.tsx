"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronDown,
  CircleCheck,
  CircleX,
  Clock,
  FileWarning,
  Grid3x3,
  Lightbulb,
  List,
  MinusCircle,
  RotateCcw,
  ScrollText,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Markdown } from "@/components/common/markdown";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { partStyle, subjectShort, subjectStyle } from "@/config/subjects";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { formatDay, formatScore, formatSecondsLong } from "@/lib/utils/format";
import { examRoomHref, resultHref, useExamResult, useExamReview } from "../api";
import { ExamErrorCode, MAX_SCORE, type ReviewFilter, type ReviewQuestion } from "../types";

const FILTERS: { value: ReviewFilter; label: string; icon: typeof List; cls: string }[] = [
  { value: "ALL", label: "Tất cả", icon: List, cls: "bg-primary text-primary-foreground border-primary" },
  { value: "WRONG", label: "Câu sai", icon: CircleX, cls: "bg-red-50 text-red-700 border-red-300" },
  {
    value: "BLANK",
    label: "Bỏ trống",
    icon: MinusCircle,
    cls: "bg-slate-100 text-slate-700 border-slate-300",
  },
  {
    value: "FLAGGED",
    label: "Đã đánh dấu",
    icon: Bookmark,
    cls: "bg-orange-50 text-orange-800 border-orange-300",
  },
];

const matches = (q: ReviewQuestion, f: ReviewFilter) =>
  f === "ALL" ||
  (f === "WRONG" && q.answered && !q.correct) ||
  (f === "BLANK" && !q.answered) ||
  (f === "FLAGGED" && q.flagged);

const status = (q: ReviewQuestion) => (!q.answered ? "blank" : q.correct ? "correct" : "wrong");

export function ExamReviewView() {
  const router = useRouter();
  const params = useSearchParams();
  const id = Number(useParams<{ attemptId: string }>().attemptId) || null;
  const review = useExamReview(id);
  const result = useExamResult(id);
  const [filter, setFilter] = useState<ReviewFilter>("ALL");

  const parts = useMemo(() => [...new Set((review.data ?? []).map((q) => q.partNo))].sort(), [review.data]);
  const part = Number(params.get("phan")) || parts[0] || 1;
  const inPart = useMemo(
    () => (review.data ?? []).filter((q) => q.partNo === part).sort((a, b) => a.number - b.number),
    [review.data, part],
  );
  const shown = inPart.filter((q) => matches(q, filter));
  const counts = Object.fromEntries(
    FILTERS.map((f) => [f.value, inPart.filter((q) => matches(q, f.value)).length]),
  ) as Record<ReviewFilter, number>;

  const notFinished = isApiError(review.error) && review.error.code === ExamErrorCode.EXAM_NOT_FINISHED;
  useEffect(() => {
    if (notFinished && id) router.replace(examRoomHref(id));
  }, [notFinished, id, router]);

  const setPart = (p: number) => {
    setFilter("ALL");
    router.replace(`?phan=${p}`, { scroll: false });
  };

  const jumpTo = (n: number) => {
    const go = () =>
      document.getElementById(`cau-${n}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (!shown.some((q) => q.number === n)) {
      setFilter("ALL");
      window.setTimeout(go, 50);
    } else go();
  };

  if (review.isPending || notFinished) {
    return (
      <div className="space-y-6" aria-busy="true">
        <Skeleton className="h-36" />
        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          <Skeleton className="h-80" />
          <Skeleton className="h-[480px]" />
        </div>
      </div>
    );
  }
  if (review.isError || !review.data) {
    return (
      <EmptyState
        icon={FileWarning}
        title="Không xem lại được bài làm"
        description={isApiError(review.error) ? review.error.message : undefined}
        action={
          <Button asChild>
            <Link href="/thi-thu/lich-su">Về lịch sử thi</Link>
          </Button>
        }
      />
    );
  }

  const r = result.data;
  const partResult = (p: number) => r?.parts.find((x) => x.partNo === p);
  const passageShown = new Set<number>();

  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="text-muted-foreground flex flex-wrap items-center gap-2 text-[13px]">
              <span className="bg-primary-soft text-primary rounded-md px-2 py-0.5 font-semibold tracking-wide uppercase">
                Xem lại bài làm
              </span>
              {r?.finishedAt && <span>Ngày thi: {formatDay(r.finishedAt)}</span>}
            </p>
            <h1 className="mt-2 text-xl leading-snug font-bold tracking-tight sm:text-2xl">
              {r?.blueprintName ?? "Bài thi thử"}
            </h1>
          </div>
          {r && (
            <div className="bg-primary-soft/60 flex shrink-0 items-center gap-6 rounded-xl px-5 py-3">
              <div>
                <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                  Tổng điểm đạt được
                </p>
                <p>
                  <span className="text-primary text-3xl font-bold tabular-nums">{formatScore(r.score)}</span>
                  <span className="text-muted-foreground text-sm">/{MAX_SCORE}</span>
                </p>
              </div>
              <p className="text-muted-foreground text-right text-xs">
                {r.totalCorrect}/{r.totalQuestions} câu đúng
              </p>
            </div>
          )}
        </div>

        <div role="tablist" aria-label="Phần thi" className="mt-5 grid gap-3 sm:grid-cols-3">
          {parts.map((p) => {
            const pr = partResult(p);
            const active = p === part;
            const st = partStyle(p);
            return (
              <button
                key={p}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPart(p)}
                className={cn(
                  "focus-visible:ring-ring flex items-center gap-3 rounded-xl border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none",
                  active ? "border-primary/30 bg-primary-soft" : "bg-card hover:bg-secondary",
                )}
              >
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold",
                    active ? "bg-primary text-white" : st.soft,
                  )}
                >
                  P{p}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate text-sm font-semibold", active && "text-primary")}>
                    Phần {p}
                    {pr ? `: ${pr.title}` : ""}
                  </span>
                  {pr && (
                    <span className="text-muted-foreground text-xs">
                      Chính xác: {pr.correctCount}/{pr.questionCount} câu
                    </span>
                  )}
                </span>
                {pr && (
                  <span className="bg-card rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums">
                    {Math.round(Number(pr.percent))}%
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Lọc câu hỏi" className="flex flex-wrap gap-2">
          {FILTERS.map(({ value, label, icon: Icon, cls }) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={cn(
                "focus-visible:ring-ring inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none",
                filter === value ? cls : "bg-card hover:bg-secondary",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {label} ({counts[value]})
            </button>
          ))}
        </div>
        <ul className="text-muted-foreground flex gap-4 text-[13px]" aria-label="Chú thích màu">
          <li className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm bg-emerald-700" aria-hidden /> Đúng
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm bg-red-600" aria-hidden /> Sai
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm bg-slate-300" aria-hidden /> Bỏ trống
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-orange-500" aria-hidden /> Đánh dấu
          </li>
        </ul>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[264px_minmax(0,1fr)]">
        <Card className="p-4 lg:sticky lg:top-6">
          <p className="mb-3 flex items-center justify-between text-sm font-semibold">
            <span className="flex items-center gap-2">
              <Grid3x3 className="size-4" aria-hidden /> Lưới số câu ({inPart.length})
            </span>
          </p>
          <ol className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:grid lg:grid-cols-5 lg:overflow-visible">
            {inPart.map((q) => {
              const s = status(q);
              const dim = !matches(q, filter);
              return (
                <li key={q.number}>
                  <button
                    type="button"
                    onClick={() => jumpTo(q.number)}
                    aria-label={`Câu ${q.number}: ${s === "correct" ? "đúng" : s === "wrong" ? "sai" : "bỏ trống"}${q.flagged ? ", đã đánh dấu" : ""}`}
                    className={cn(
                      "focus-visible:ring-ring relative flex size-10 shrink-0 items-center justify-center rounded-md text-sm font-semibold tabular-nums focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:outline-none",
                      s === "correct"
                        ? "bg-emerald-700 text-white"
                        : s === "wrong"
                          ? "bg-red-600 text-white"
                          : "bg-slate-200 text-slate-700",
                      dim && "opacity-35",
                    )}
                  >
                    {q.number}
                    {q.flagged && (
                      <span
                        className="absolute -top-1 -right-1 size-3 rounded-full border-2 border-white bg-orange-500"
                        aria-hidden
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </Card>

        <div className="space-y-5">
          {shown.length === 0 ? (
            <Card className="text-muted-foreground p-10 text-center text-sm">
              Không có câu nào ở bộ lọc này.
            </Card>
          ) : (
            shown.map((q) => {
              const showPassage = !!q.passageId && !!q.passageContent && !passageShown.has(q.passageId);
              if (q.passageId) passageShown.add(q.passageId);
              return <QuestionCard key={q.number} q={q} showPassage={showPassage} />;
            })
          )}
          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <Button asChild variant="ghost" className="text-foreground">
              <Link href={id ? resultHref(id) : "/thi-thu"}>
                <ArrowLeft aria-hidden /> Quay lại kết quả
              </Link>
            </Button>
            <Button asChild>
              <Link href="/thi-thu">
                Thi lại <RotateCcw aria-hidden />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function QuestionCard({ q, showPassage }: { q: ReviewQuestion; showPassage: boolean }) {
  const s = status(q);
  const [solutionOpen, setSolutionOpen] = useState(s !== "correct");
  const [passageOpen, setPassageOpen] = useState(true);

  return (
    <Card id={`cau-${q.number}`} className="scroll-mt-6 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-lg font-bold">Câu {q.number}</h2>
          <span
            className={cn("rounded-md px-2 py-0.5 text-xs font-medium", subjectStyle(q.subjectCode).soft)}
          >
            {subjectShort(q.subjectCode)}
            {q.type === "FILL_IN" ? " · Điền đáp án" : ""}
          </span>
          <span className="text-muted-foreground inline-flex items-center gap-1 text-[13px]">
            <Clock className="size-3.5" aria-hidden /> {formatSecondsLong(q.timeMs / 1000)}
          </span>
        </div>
        <div className="flex gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold",
              s === "correct"
                ? "bg-emerald-50 text-emerald-700"
                : s === "wrong"
                  ? "bg-red-50 text-red-700"
                  : "bg-slate-100 text-slate-600",
            )}
          >
            {s === "correct" ? (
              <CircleCheck className="size-3.5" aria-hidden />
            ) : s === "wrong" ? (
              <CircleX className="size-3.5" aria-hidden />
            ) : (
              <MinusCircle className="size-3.5" aria-hidden />
            )}
            {s === "correct" ? "Đúng" : s === "wrong" ? "Sai" : "Bỏ trống"}
          </span>
          {q.flagged && (
            <span className="inline-flex items-center gap-1 rounded-md bg-orange-50 px-2 py-1 text-xs font-semibold text-orange-800">
              <Bookmark className="size-3.5" aria-hidden /> Đã đánh dấu
            </span>
          )}
        </div>
      </div>

      {showPassage && (
        <div className="mt-4 rounded-xl border border-purple-200 bg-purple-50/50">
          <button
            type="button"
            aria-expanded={passageOpen}
            onClick={() => setPassageOpen((v) => !v)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-purple-800"
          >
            <span className="flex items-center gap-2">
              <ScrollText className="size-4" aria-hidden /> {q.passageTitle || "Ngữ liệu chung"}
            </span>
            <ChevronDown
              className={cn("size-4 transition-transform", passageOpen && "rotate-180")}
              aria-hidden
            />
          </button>
          {passageOpen && (
            <div className="border-t border-purple-200 px-4 py-3">
              <Markdown className="text-[15px] italic">{q.passageContent!}</Markdown>
            </div>
          )}
        </div>
      )}

      <Markdown className="mt-4">{q.stem}</Markdown>

      {q.type === "MCQ_4" && q.options ? (
        <ul className="mt-5 grid gap-3 sm:grid-cols-1">
          {q.options.map((o) => {
            const isCorrect = o.label === q.correctOption;
            const isChosenWrong = o.label === q.chosen && !isCorrect;
            return (
              <li
                key={o.label}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-4 py-3",
                  isCorrect && "border-emerald-300 bg-emerald-50",
                  isChosenWrong && "border-red-300 bg-red-50",
                )}
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-md text-sm font-bold",
                    isCorrect
                      ? "bg-emerald-700 text-white"
                      : isChosenWrong
                        ? "bg-red-600 text-white"
                        : "bg-background border",
                  )}
                >
                  {o.label}
                </span>
                <Markdown inline className="min-w-0 flex-1">
                  {o.content}
                </Markdown>
                {isCorrect && (
                  <span className="hidden shrink-0 items-center gap-1 rounded-md bg-white px-2 py-0.5 text-xs font-medium text-emerald-700 sm:inline-flex">
                    <Check className="size-3.5" aria-hidden /> Đáp án chính xác
                  </span>
                )}
                {isChosenWrong && (
                  <span className="hidden shrink-0 items-center gap-1 rounded-md bg-white px-2 py-0.5 text-xs font-medium text-red-700 sm:inline-flex">
                    <X className="size-3.5" aria-hidden /> Bạn đã chọn
                  </span>
                )}
                <span className="sr-only">
                  {isCorrect ? "(đáp án đúng)" : ""}
                  {o.label === q.chosen ? " (bạn chọn)" : ""}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <div
          className={cn(
            "mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4",
            s === "correct" ? "border-emerald-200 bg-emerald-50/60" : "bg-background",
          )}
        >
          <div>
            <p className="text-muted-foreground text-xs">Bạn nhập</p>
            <p className="mt-0.5 flex items-center gap-2 text-lg font-bold tabular-nums">
              {q.filled ?? <span className="text-muted-foreground text-base font-normal">(bỏ trống)</span>}
              {q.answered &&
                (q.correct ? (
                  <span className="text-sm font-medium text-emerald-700">✓ Khớp đáp án</span>
                ) : (
                  <span className="text-sm font-medium text-red-700">✗ Chưa đúng</span>
                ))}
            </p>
          </div>
          <div className="bg-card rounded-lg border px-4 py-2 text-right">
            <p className="text-muted-foreground text-xs">Đáp án</p>
            <p className="font-bold tabular-nums">{q.answerValue ?? "–"}</p>
          </div>
        </div>
      )}

      {q.solution && (
        <div className="mt-5 rounded-r-xl border-l-4 border-emerald-500 bg-emerald-50/40">
          <button
            type="button"
            aria-expanded={solutionOpen}
            onClick={() => setSolutionOpen((v) => !v)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-emerald-800"
          >
            <span className="flex items-center gap-2">
              <Lightbulb className="size-4" aria-hidden /> Lời giải chi tiết
            </span>
            <ChevronDown
              className={cn("size-4 transition-transform", solutionOpen && "rotate-180")}
              aria-hidden
            />
          </button>
          {solutionOpen && (
            <div className="px-4 pb-4">
              <Markdown className="text-sm">{q.solution}</Markdown>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
