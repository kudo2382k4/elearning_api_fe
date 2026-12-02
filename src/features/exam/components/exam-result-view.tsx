"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpenText,
  CircleCheck,
  Clock,
  FileWarning,
  FlaskConical,
  Lightbulb,
  NotebookPen,
  RotateCcw,
  Sigma,
  TimerOff,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ProgressBar, ProgressRing } from "@/components/common/progress";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { partStyle } from "@/config/subjects";
import { practiceHref, useRecommendations, wrongBookPracticeHref } from "@/features/learning/api";
import { MASTERY_STYLE, MasteryChip } from "@/features/learning/components/mastery-chip";
import { SubjectChip } from "@/features/learning/components/recommendation-list";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import {
  formatDay,
  formatScore,
  formatSecondsCompact,
  formatSecondsLong,
  formatTime,
} from "@/lib/utils/format";
import { examRoomHref, reviewHref, useExamResult, useExamReview, useExamState } from "../api";
import { ExamErrorCode, MAX_SCORE, type ExamResult } from "../types";
import { ScoreDelta } from "./score-delta";

const PART_ICON = { 1: Sigma, 2: BookOpenText, 3: FlaskConical } as const;
const vnPercent = (p: number) =>
  `${new Intl.NumberFormat("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(p)}%`;

export function ExamResultView() {
  const router = useRouter();
  const id = Number(useParams<{ attemptId: string }>().attemptId) || null;
  const result = useExamResult(id);
  const state = useExamState(id);
  const review = useExamReview(result.data ? id : null);
  const recs = useRecommendations(3);

  const notFinished = isApiError(result.error) && result.error.code === ExamErrorCode.EXAM_NOT_FINISHED;
  useEffect(() => {
    if (notFinished && id) router.replace(examRoomHref(id));
  }, [notFinished, id, router]);

  if (result.isPending || notFinished) {
    return (
      <div className="space-y-6" aria-busy="true">
        <Skeleton className="h-64" />
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      </div>
    );
  }
  if (result.isError || !result.data) {
    return (
      <EmptyState
        icon={FileWarning}
        title="Không xem được kết quả"
        description={isApiError(result.error) ? result.error.message : undefined}
        action={
          <Button asChild>
            <Link href="/thi-thu/lich-su">Về lịch sử thi</Link>
          </Button>
        }
      />
    );
  }

  const r = result.data;
  const minutesOf = new Map(state.data?.parts.map((p) => [p.partNo, p.durationMinutes]) ?? []);
  const totalSeconds = r.parts.reduce((s, p) => s + (p.durationSeconds ?? 0), 0);
  const blank = review.data ? review.data.filter((q) => !q.answered).length : null;

  return (
    <div className="space-y-8">
      <nav aria-label="Vị trí" className="text-muted-foreground flex items-center gap-2 text-sm">
        <Link href="/thi-thu/lich-su" className="hover:text-foreground inline-flex items-center gap-1.5">
          <ArrowLeft className="size-4" aria-hidden /> Danh sách thi thử
        </Link>
        <span aria-hidden>/</span>
        <span className="text-foreground font-medium">Kết quả chi tiết</span>
      </nav>

      <Hero r={r} totalSeconds={totalSeconds} blank={blank} />

      <section aria-labelledby="parts-title">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="parts-title" className="text-xl font-semibold">
              Phân tích từng phần thi
            </h2>
            <p className="text-muted-foreground text-[13px]">Độ chính xác và thời gian trên từng phần</p>
          </div>
          <p className="text-primary text-sm font-semibold">
            {r.parts.length} phần · {r.totalQuestions} câu
          </p>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {r.parts.map((p) => {
            const st = partStyle(p.partNo);
            const Icon = PART_ICON[p.partNo as 1 | 2 | 3] ?? Sigma;
            const limit = minutesOf.get(p.partNo);
            const saved = limit != null && p.durationSeconds != null ? limit * 60 - p.durationSeconds : null;
            return (
              <Card
                key={p.partNo}
                className={cn(
                  "overflow-hidden border-t-4 p-5",
                  p.partNo === 1 ? "border-t-part-1" : p.partNo === 2 ? "border-t-part-2" : "border-t-part-3",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className={cn("text-xs font-bold tracking-wider uppercase", st.text)}>
                      Phần {p.partNo}
                    </p>
                    <p className="mt-0.5 font-semibold">{p.title}</p>
                  </div>
                  <span
                    className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", st.soft)}
                  >
                    <Icon className="size-5" aria-hidden />
                  </span>
                </div>
                <div className="mt-5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-muted-foreground text-sm">Kết quả đạt</p>
                    <p className="mt-1">
                      <span className={cn("text-3xl font-bold tabular-nums", st.text)}>{p.correctCount}</span>
                      <span className="text-muted-foreground"> / {p.questionCount}</span>
                    </p>
                    <p className={cn("text-sm font-medium", st.text)}>
                      {vnPercent(Number(p.percent))} chính xác
                    </p>
                  </div>
                  <ProgressRing
                    value={Number(p.percent) / 100}
                    size={72}
                    stroke={8}
                    barClassName={st.ring}
                    trackClassName="stroke-slate-100"
                    label={`${vnPercent(Number(p.percent))} chính xác`}
                  >
                    <span className="text-xs font-semibold tabular-nums">
                      {Math.round(Number(p.percent))}%
                    </span>
                  </ProgressRing>
                </div>
                <div className="bg-background mt-5 rounded-lg p-3.5">
                  <div className="text-muted-foreground flex items-center justify-between text-[13px]">
                    <span className="flex items-center gap-1.5">
                      <Clock className="size-3.5" aria-hidden /> Thời gian
                    </span>
                    <span className="text-foreground font-medium tabular-nums">
                      {formatSecondsCompact(p.durationSeconds)}
                      {limit != null && ` / ${limit}p`}
                    </span>
                  </div>
                  {limit != null && p.durationSeconds != null && (
                    <ProgressBar
                      value={p.durationSeconds / (limit * 60)}
                      className="mt-2 h-1.5"
                      barClassName={st.bg}
                      label="Thời gian đã dùng"
                    />
                  )}
                  {p.autoSubmitted ? (
                    <span className="mt-2.5 inline-flex items-center gap-1 rounded bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-800">
                      <TimerOff className="size-3.5" aria-hidden /> Tự nộp khi hết giờ
                    </span>
                  ) : (
                    saved != null &&
                    saved > 0 && (
                      <p className={cn("mt-2.5 text-xs font-medium", st.text)}>
                        Tiết kiệm {formatSecondsLong(saved)}
                      </p>
                    )
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      <Card className="bg-primary-soft/40 p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
              <Lightbulb className="size-6" aria-hidden />
            </span>
            <div>
              <h2 className="text-xl font-semibold">Bước tiếp theo</h2>
              <p className="text-muted-foreground text-[13px]">
                Gợi ý ôn tập từ bản đồ năng lực (đã cập nhật sau bài thi này)
              </p>
            </div>
          </div>
          <Button asChild size="lg">
            <Link href={wrongBookPracticeHref()}>
              <NotebookPen aria-hidden /> Ôn sổ câu sai
            </Link>
          </Button>
        </div>
        <ul className="mt-6 space-y-3">
          {recs.isPending ? (
            <Skeleton className="h-20" />
          ) : !recs.data?.length ? (
            <li className="text-muted-foreground bg-card rounded-xl p-4 text-sm">Chưa có gợi ý ôn tập.</li>
          ) : (
            recs.data.map((rec) => (
              <li
                key={rec.topicId}
                className="bg-card flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{rec.topicName}</span>
                    <SubjectChip code={rec.subjectCode} />
                    <MasteryChip level={rec.masteryLevel} />
                  </div>
                  <p className={cn("mt-1 text-sm", MASTERY_STYLE[rec.masteryLevel].text)}>{rec.reason}</p>
                </div>
                <Button
                  asChild
                  variant="secondary"
                  size="sm"
                  className="text-primary bg-primary-soft shrink-0 border-transparent"
                >
                  <Link href={practiceHref({ ...rec.suggestedPractice, mode: "LEARN" })}>
                    Luyện {rec.suggestedPractice.count} câu ngay <ArrowRight aria-hidden />
                  </Link>
                </Button>
              </li>
            ))
          )}
        </ul>
        <p className="bg-card/70 text-muted-foreground mt-4 flex items-center gap-2 rounded-lg px-4 py-2.5 text-[13px]">
          <RotateCcw className="size-3.5" aria-hidden />
          Các câu làm sai trong bài thi đã được tự động đưa vào{" "}
          <strong className="text-foreground">Sổ câu sai</strong>.
        </p>
      </Card>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button asChild variant="ghost" className="text-foreground">
          <Link href="/bang-dieu-khien">
            <ArrowLeft aria-hidden /> Về tổng quan
          </Link>
        </Button>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            asChild
            variant="secondary"
            size="lg"
            className="text-primary bg-primary-soft border-transparent"
          >
            <Link href="/thi-thu">
              <RotateCcw aria-hidden /> Thi lại
            </Link>
          </Button>
          <Button asChild size="lg">
            <Link href={reviewHref(r.attemptId)}>
              Xem lại bài làm chi tiết <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function Hero({ r, totalSeconds, blank }: { r: ExamResult; totalSeconds: number; blank: number | null }) {
  const auto = r.status === "AUTO_SUBMITTED";
  return (
    <Card className="overflow-hidden bg-gradient-to-br from-white via-white to-emerald-50/60 p-6 sm:p-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold",
                auto ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800",
              )}
            >
              {auto ? (
                <TimerOff className="size-4" aria-hidden />
              ) : (
                <CircleCheck className="size-4" aria-hidden />
              )}
              {auto ? "Tự nộp khi hết giờ" : "Đã nộp bài thành công"}
            </span>
            {r.finishedAt && (
              <span className="text-muted-foreground text-[13px]">
                Hoàn thành lúc {formatTime(r.finishedAt)} • {formatDay(r.finishedAt)}
              </span>
            )}
          </div>
          <h1 className="mt-5 text-2xl leading-tight font-bold tracking-tight sm:text-[32px]">
            Kết quả: {r.blueprintName}
          </h1>
          <p className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-primary text-6xl leading-none font-extrabold tabular-nums sm:text-7xl">
              {formatScore(r.score)}
            </span>
            <span className="text-muted-foreground text-2xl">/ {MAX_SCORE}</span>
            <span className="text-foreground/75 text-lg">({vnPercent(Number(r.percent))} câu đúng)</span>
          </p>
          {r.comparison && (
            <p className="mt-5">
              <ScoreDelta
                delta={Number(r.comparison.delta)}
                suffix={`điểm so với lần trước (${formatScore(r.comparison.previousScore)} điểm)`}
              />
            </p>
          )}
          <p className="text-muted-foreground mt-6 max-w-2xl text-[13px] leading-relaxed">
            * Điểm ước lượng theo số câu đúng. Điểm HSA thật được quy đổi theo độ khó và độ phân biệt của từng
            câu.
          </p>
        </div>
        <div className="bg-primary-soft/60 rounded-2xl p-6">
          <ProgressRing
            value={r.totalQuestions ? r.totalCorrect / r.totalQuestions : 0}
            size={168}
            stroke={14}
            className="mx-auto flex"
            label={`${r.totalCorrect} trên ${r.totalQuestions} câu đúng`}
          >
            <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              Tổng quan
            </span>
            <span className="text-2xl font-bold tabular-nums">
              {formatScore(r.score)}/{MAX_SCORE}
            </span>
            <span className="text-xs font-medium text-emerald-700">
              {r.totalCorrect}/{r.totalQuestions} câu đúng
            </span>
          </ProgressRing>
          <dl className="bg-card mt-6 grid grid-cols-2 divide-x rounded-xl py-3 text-center text-sm">
            <div>
              <dt className="text-muted-foreground text-xs">Thời gian thi</dt>
              <dd className="mt-0.5 font-semibold tabular-nums">
                {totalSeconds ? formatSecondsCompact(totalSeconds) : "–"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Số câu chưa làm</dt>
              <dd className="mt-0.5 font-semibold tabular-nums">{blank == null ? "…" : `${blank} câu`}</dd>
            </div>
          </dl>
        </div>
      </div>
    </Card>
  );
}
