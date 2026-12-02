"use client";

import Link from "next/link";
import { ChevronRight, ClipboardList } from "lucide-react";
import { ProgressBar, SectionTitle } from "@/components/common/progress";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { partStyle } from "@/config/subjects";
import { formatDay, formatScore } from "@/lib/utils/format";
import { resultHref, useExamHistory, useExamResult } from "../api";
import { MAX_SCORE } from "../types";
import { ScoreDelta } from "./score-delta";

/** Card "Bai thi thu gan nhat" o Tong quan (lan thi da hoan thanh gan nhat). */
export function LatestExamCard() {
  const history = useExamHistory(1, 10);
  const latest = history.data?.items.find((a) => a.status === "SUBMITTED" || a.status === "AUTO_SUBMITTED");
  const result = useExamResult(latest?.attemptId ?? null);

  return (
    <Card className="p-6">
      <SectionTitle aside={latest?.finishedAt ? `Ngày thi: ${formatDay(latest.finishedAt)}` : undefined}>
        Bài thi thử gần nhất
      </SectionTitle>
      {history.isPending || (latest && result.isPending) ? (
        <div className="mt-6 space-y-4">
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-24" />
        </div>
      ) : !latest || !result.data ? (
        <div className="mt-6 flex flex-col items-start gap-3">
          <p className="text-foreground/75 text-sm">Bạn chưa hoàn thành bài thi thử nào.</p>
          <Button asChild size="sm">
            <Link href="/thi-thu">
              <ClipboardList aria-hidden />
              Thi thử ngay
            </Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="flex items-baseline gap-2">
              <span className="text-primary text-[40px] leading-none font-bold tabular-nums">
                {formatScore(result.data.score)}
              </span>
              <span className="text-muted-foreground text-2xl">/ {MAX_SCORE}</span>
            </p>
            {result.data.comparison && <ScoreDelta delta={Number(result.data.comparison.delta)} />}
          </div>
          <ul className="mt-6 space-y-4">
            {result.data.parts.map((p) => (
              <li key={p.partNo}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                  <span className="truncate">
                    Phần {p.partNo}: {p.title}
                  </span>
                  <span className={`shrink-0 font-semibold tabular-nums ${partStyle(p.partNo).text}`}>
                    {p.correctCount} / {p.questionCount}
                  </span>
                </div>
                <ProgressBar
                  value={p.questionCount ? p.correctCount / p.questionCount : 0}
                  barClassName={partStyle(p.partNo).bg}
                  label={`Phần ${p.partNo}`}
                />
              </li>
            ))}
          </ul>
          <div className="mt-6 flex justify-end">
            <Button asChild>
              <Link href={resultHref(result.data.attemptId)}>
                Xem kết quả <ChevronRight aria-hidden />
              </Link>
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}
