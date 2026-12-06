"use client";

import Link from "next/link";
import { CircleSlash, Clock, Eye, History, Loader, Play, RotateCcw, TimerOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { formatDay, formatScore, formatTime } from "@/lib/utils/format";
import { examRoomHref, resultHref, reviewHref, useBlueprints } from "../api";
import { MAX_SCORE, type AttemptSummary } from "../types";
import { AttemptStatusBadge } from "./attempt-status-badge";

/** Thoi gian lam bai (phut) tu luc bat dau toi luc nop / hien tai. */
function usedMinutes(a: AttemptSummary) {
  const end = a.finishedAt ? new Date(a.finishedAt).getTime() : Date.now();
  return Math.max(0, Math.round((end - new Date(a.startedAt).getTime()) / 60_000));
}

/** Tong thoi gian cua tung ma tran de (phut) de hien "188 phut / 195". */
function useBlueprintMinutes() {
  const { data } = useBlueprints();
  return new Map((data ?? []).map((b) => [b.code, b.parts.reduce((s, p) => s + p.durationMinutes, 0)]));
}

function DurationCell({ a, total }: { a: AttemptSummary; total?: number }) {
  const Icon =
    a.status === "IN_PROGRESS"
      ? Loader
      : a.status === "AUTO_SUBMITTED"
        ? TimerOff
        : a.status === "ABANDONED"
          ? CircleSlash
          : Clock;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 tabular-nums",
        a.status === "AUTO_SUBMITTED" && "text-red-700",
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      {usedMinutes(a)} phút{total ? ` / ${total} phút` : ""}
    </span>
  );
}

function ScoreCell({ a, max = MAX_SCORE }: { a: AttemptSummary; max?: number }) {
  const finished = a.status === "SUBMITTED" || a.status === "AUTO_SUBMITTED";
  return (
    <span className="whitespace-nowrap tabular-nums">
      <span className={cn("text-2xl font-bold", finished ? "text-foreground" : "text-muted-foreground")}>
        {finished ? formatScore(a.score) : "--"}
      </span>
      <span className="text-muted-foreground text-sm">/{max}</span>
    </span>
  );
}

function Actions({ a }: { a: AttemptSummary }) {
  if (a.status === "IN_PROGRESS") {
    return (
      <Button asChild size="sm">
        <Link href={examRoomHref(a.attemptId)}>
          <Play aria-hidden /> Tiếp tục
        </Link>
      </Button>
    );
  }
  if (a.status === "ABANDONED")
    return <span className="text-muted-foreground text-sm">Không có kết quả</span>;
  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Button
        asChild
        size="sm"
        variant="secondary"
        className="text-primary bg-primary-soft border-transparent"
      >
        <Link href={resultHref(a.attemptId)}>
          <Eye aria-hidden /> Kết quả
        </Link>
      </Button>
      <Button asChild size="sm" variant="ghost">
        <Link href={reviewHref(a.attemptId)}>
          <RotateCcw aria-hidden /> Xem lại bài
        </Link>
      </Button>
    </div>
  );
}

/** Bang lich su thi (desktop) / danh sach the (mobile). */
export function HistoryTable({ items }: { items: AttemptSummary[] }) {
  const minutes = useBlueprintMinutes();
  if (!items.length) {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
        <History className="text-muted-foreground size-10" aria-hidden />
        <p className="font-medium">Bạn chưa thi thử lần nào</p>
        <Button asChild>
          <Link href="/thi-thu">Thi thử ngay</Link>
        </Button>
      </div>
    );
  }
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Lịch sử thi thử</caption>
          <thead className="bg-primary-soft/60 text-foreground/80 text-[13px] font-semibold tracking-wide uppercase">
            <tr>
              <th scope="col" className="px-5 py-3.5">
                Ngày thi
              </th>
              <th scope="col" className="px-5 py-3.5">
                Đề thi
              </th>
              <th scope="col" className="px-5 py-3.5">
                Thời gian làm bài
              </th>
              <th scope="col" className="px-5 py-3.5">
                Điểm số
              </th>
              <th scope="col" className="px-5 py-3.5">
                Trạng thái
              </th>
              <th scope="col" className="px-5 py-3.5 text-right">
                Hành động
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {items.map((a) => (
              <tr key={a.attemptId} className="align-middle">
                <td className="px-5 py-4 whitespace-nowrap">
                  <span className="block font-medium tabular-nums">{formatDay(a.startedAt)}</span>
                  <span className="text-muted-foreground text-[13px] tabular-nums">
                    {formatTime(a.startedAt)}
                  </span>
                </td>
                <td
                  className={cn(
                    "px-5 py-4 font-medium",
                    a.status === "ABANDONED" && "text-muted-foreground line-through",
                  )}
                >
                  {a.blueprintName}
                  {a.totalQuestions != null && (
                    <span className="text-muted-foreground block text-[13px] font-normal no-underline">
                      {a.totalQuestions} câu hỏi
                    </span>
                  )}
                </td>
                <td className="px-5 py-4 whitespace-nowrap">
                  <DurationCell a={a} total={minutes.get(a.blueprintCode)} />
                </td>
                <td className="px-5 py-4">
                  <ScoreCell a={a} />
                </td>
                <td className="px-5 py-4">
                  <AttemptStatusBadge status={a.status} />
                </td>
                <td className="px-5 py-4 text-right">
                  <Actions a={a} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y md:hidden">
        {items.map((a) => (
          <li key={a.attemptId} className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p
                  className={cn(
                    "font-semibold",
                    a.status === "ABANDONED" && "text-muted-foreground line-through",
                  )}
                >
                  {a.blueprintName}
                </p>
                <p className="text-muted-foreground text-[13px] tabular-nums">
                  {formatDay(a.startedAt)} · {formatTime(a.startedAt)}
                </p>
              </div>
              <ScoreCell a={a} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <AttemptStatusBadge status={a.status} />
              <DurationCell a={a} total={minutes.get(a.blueprintCode)} />
            </div>
            <div className="flex justify-end">
              <Actions a={a} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
