"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, BookmarkX, Clock3, Play, RotateCcw, SearchX, TrendingUp } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ProgressRing } from "@/components/common/progress";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { practiceHref, useAbilities, useOverview, wrongBookPracticeHref } from "@/features/learning/api";
import { MasteryChip } from "@/features/learning/components/mastery-chip";
import { cn } from "@/lib/utils/cn";
import { usePractice } from "../api";
import { TYPE_LABEL, encouragement, formatDurationVi, loadPracticeMeta, percentOf } from "../config";
import { GradedQuestion, ModeChip } from "./practice-ui";

type Filter = "all" | "wrong" | "blank";

/** C5 — Ket qua luyen tap + xem lai tung cau. */
export function PracticeResult() {
  const params = useParams<{ practiceId: string }>();
  const id = Number(params.practiceId) || null;
  const router = useRouter();
  const q = usePractice(id);
  const [filter, setFilter] = React.useState<Filter>("all");
  const [meta] = React.useState(() => (id ? loadPracticeMeta(id) : null));
  const abilities = useAbilities(null);
  const overview = useOverview();
  const inProgress = q.data?.status === "IN_PROGRESS";

  React.useEffect(() => {
    if (inProgress) router.replace(`/luyen-tap/${id}`);
  }, [inProgress, id, router]);

  if (q.isError)
    return (
      <EmptyState
        icon={SearchX}
        title="Không tìm thấy lượt luyện tập"
        action={
          <Button asChild>
            <Link href="/luyen-tap">Về trang luyện tập</Link>
          </Button>
        }
      />
    );
  if (!q.data || inProgress)
    return (
      <div className="space-y-4">
        <Skeleton className="h-44 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );

  const s = q.data;
  const abandoned = s.status === "ABANDONED";
  const pct = percentOf(s);
  const wrong = s.questions.filter((x) => x.answered && x.feedback && !x.feedback.correct);
  const blank = s.questions.filter((x) => !x.answered);
  const shown = filter === "wrong" ? wrong : filter === "blank" ? blank : s.questions;

  // ---- so lieu FE tu tinh (backend khong tra truc tiep) ----
  const changes = meta?.abilityBefore
    ? Object.entries(meta.abilityBefore).map(([tid, before]) => ({
        id: Number(tid),
        name: before.name,
        before: before.level,
        after: abilities.data?.find((a) => a.topicId === Number(tid))?.masteryLevel,
      }))
    : [];
  const wb =
    meta?.wrongBookBefore && overview.data
      ? {
          mastered: Math.max(0, overview.data.wrongBookMastered - meta.wrongBookBefore.mastered),
          added: Math.max(
            0,
            overview.data.wrongBookActive -
              meta.wrongBookBefore.active +
              (overview.data.wrongBookMastered - meta.wrongBookBefore.mastered),
          ),
        }
      : null;
  const ringClass = pct >= 80 ? "stroke-[#16A34A]" : pct >= 50 ? "stroke-[#15803D]" : "stroke-orange-500";
  const again = meta?.topicIds?.length
    ? practiceHref({
        type: "TOPIC",
        topicIds: meta.topicIds,
        count: 10,
        mode: s.mode,
        subject: meta.subjectCode,
      })
    : s.type === "WRONG_BOOK"
      ? wrongBookPracticeHref(meta?.subjectCode, 10)
      : "/luyen-tap/moi";

  return (
    <div className="mx-auto max-w-4xl">
      <Card className="relative flex flex-col items-center gap-6 overflow-hidden rounded-2xl p-6 sm:flex-row sm:p-8">
        <ProgressRing
          value={pct / 100}
          size={140}
          stroke={12}
          barClassName={ringClass}
          label={`Đúng ${pct}%`}
        >
          <span className="text-4xl font-bold tabular-nums">{abandoned ? "—" : `${pct}%`}</span>
          <span className="text-muted-foreground text-[11px]">Độ chính xác</span>
        </ProgressRing>
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <p className="text-primary text-xs font-semibold tracking-wider uppercase">
            Luyện tập · {meta?.label?.replace(/^Theo chuyên đề: /, "") ?? TYPE_LABEL[s.type]} ·{" "}
            {abandoned ? "Đã hủy" : "Hoàn thành"}
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
            {abandoned ? "Lượt luyện tập đã hủy" : `${s.correctCount ?? 0}/${s.questionCount} câu đúng`}
          </h1>
          {!abandoned && <p className="text-foreground/75 mt-1.5">{encouragement(pct)}</p>}
          <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
            <span className="bg-primary-soft/60 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium">
              <Clock3 className="size-3.5" aria-hidden /> Thời gian: {formatDurationVi(s.durationSeconds)}
            </span>
            <ModeChip mode={s.mode} />
            {s.autoCompleted && (
              <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                Tự nộp khi hết giờ
              </span>
            )}
          </div>
        </div>
      </Card>

      {!abandoned && (changes.length > 0 || wb) && (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {changes.length > 0 && (
            <Card className="rounded-2xl p-5">
              <h2 className="flex items-center justify-between text-sm font-semibold">
                Ảnh hưởng tới năng lực <TrendingUp className="text-primary size-4" aria-hidden />
              </h2>
              <ul className="mt-3 space-y-2">
                {changes.slice(0, 4).map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-foreground/80">{c.name}:</span>
                    <MasteryChip level={c.before} />
                    {c.after && c.after !== c.before ? (
                      <>
                        <ArrowRight className="text-muted-foreground size-3.5" aria-label="thành" />
                        <MasteryChip level={c.after} />
                      </>
                    ) : (
                      <span className="text-muted-foreground text-xs">chưa đổi</span>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {wb && (
            <Card className="rounded-2xl p-5">
              <h2 className="flex items-center justify-between text-sm font-semibold">
                Sổ câu sai <BookmarkX className="size-4 text-red-500" aria-hidden />
              </h2>
              <div className="mt-3 flex flex-wrap gap-2 text-sm">
                <span className="rounded-full bg-red-50 px-3 py-1 font-medium text-red-700">
                  +{wb.added} câu mới vào sổ
                </span>
                <span className="rounded-full bg-green-50 px-3 py-1 font-medium text-green-700">
                  {wb.mastered} câu đã thuộc
                </span>
              </div>
              <p className="text-muted-foreground mt-2 text-xs">Đúng 2 lần liên tiếp để đánh dấu đã thuộc.</p>
            </Card>
          )}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button asChild>
          <Link href={again}>
            <Play /> Luyện tiếp 10 câu
          </Link>
        </Button>
        {wrong.length > 0 && (
          <Button asChild variant="secondary" className="bg-primary-soft text-primary border-0">
            <Link href={wrongBookPracticeHref(meta?.subjectCode, Math.min(50, Math.max(5, wrong.length)))}>
              <RotateCcw /> Ôn các câu sai vừa làm
            </Link>
          </Button>
        )}
        <Button asChild variant="link">
          <Link href="/luyen-tap">Về trang luyện tập</Link>
        </Button>
      </div>

      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Xem lại bài làm</h2>
          <div role="tablist" aria-label="Lọc câu" className="flex gap-2">
            {(
              [
                ["all", `Tất cả (${s.questions.length})`],
                ["wrong", `Câu sai (${wrong.length})`],
                ["blank", `Bỏ trống (${blank.length})`],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={filter === v}
                onClick={() => setFilter(v)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-sm font-medium",
                  filter === v ? "bg-primary text-white" : "bg-primary-soft/50 hover:bg-primary-soft",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {shown.length === 0 ? (
          <p className="text-muted-foreground rounded-xl border border-dashed p-8 text-center text-sm">
            {filter === "wrong" ? "Không có câu sai — tuyệt vời!" : "Không có câu bỏ trống."}
          </p>
        ) : (
          <div className="space-y-4">
            {shown.map((x) => (
              <GradedQuestion key={x.questionId} q={x} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
