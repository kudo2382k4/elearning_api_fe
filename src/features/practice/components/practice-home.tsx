"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQueries } from "@tanstack/react-query";
import { ArrowRight, BookmarkX, Flame, Play, RotateCcw, Shapes, Sparkles, Zap } from "lucide-react";
import { ConfirmDialog, Pagination } from "@/components/admin/admin-ui";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { ProgressRing } from "@/components/common/progress";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  practiceHref,
  useOverview,
  useRecommendations,
  wrongBookPracticeHref,
} from "@/features/learning/api";
import { MasteryChip } from "@/features/learning/components/mastery-chip";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";
import { fetchPractice, practiceKeys, useAbandonPractice, usePracticeHistory } from "../api";
import { formatClock, practiceTitle, toNumber } from "../config";
import { useServerCountdown } from "../hooks";
import type { PracticeState, PracticeSummary } from "../types";
import { ModeChip, StatusChip } from "./practice-ui";

/** C1 — Trang chu luyen tap: 3 the hanh dong, luot dang lam do, lich su. */
export function PracticeHome() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const page = Math.max(1, Number(sp.get("trang")) || 1);
  const overview = useOverview();
  const recs = useRecommendations(1);
  const history = usePracticeHistory(page, 10);
  const recent = usePracticeHistory(1, 20);
  const abandon = useAbandonPractice();
  const [cancelId, setCancelId] = React.useState<number | null>(null);

  const inProgressIds = (recent.data?.items ?? [])
    .filter((p) => p.status === "IN_PROGRESS")
    .slice(0, 3)
    .map((p) => p.practiceId);
  const states = useQueries({
    queries: inProgressIds.map((id) => ({
      queryKey: practiceKeys.detail(id),
      queryFn: () => fetchPractice(id),
    })),
  });
  const inProgress = states
    .map((s) => s.data)
    .filter((s): s is PracticeState => !!s && s.status === "IN_PROGRESS");

  const rec = recs.data?.[0];
  const wrongActive = overview.data?.wrongBookActive ?? 0;

  return (
    <>
      <PageHeader
        eyebrow="HSA Practice"
        title="Luyện tập"
        description="Luyện theo chuyên đề hoặc ôn lại câu sai. Câu bạn chưa làm bao giờ sẽ được ưu tiên."
        actions={
          overview.data && overview.data.streakDays > 0 ? (
            <div className="bg-primary-soft/60 flex items-center gap-2.5 rounded-xl px-4 py-3">
              <Flame className="size-5 text-orange-500" aria-hidden />
              <div className="leading-tight">
                <p className="text-sm font-semibold">Chuỗi {overview.data.streakDays} ngày</p>
                <p className="text-muted-foreground text-xs">
                  {overview.data.answeredLast7Days} câu trong 7 ngày qua
                </p>
              </div>
            </div>
          ) : null
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <ActionCard
          icon={Shapes}
          iconClass="bg-blue-50 text-primary"
          title="Luyện theo chuyên đề"
          description="Chọn chuyên đề và mức độ muốn luyện"
          action={
            <Button asChild className="w-full">
              <Link href="/luyen-tap/moi?type=TOPIC">
                Bắt đầu <ArrowRight />
              </Link>
            </Button>
          }
        />
        <ActionCard
          icon={BookmarkX}
          iconClass="bg-emerald-50 text-emerald-600"
          title="Ôn sổ câu sai"
          badge={
            wrongActive > 0 ? (
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                {wrongActive} câu chờ
              </span>
            ) : null
          }
          description={
            overview.isPending
              ? "…"
              : wrongActive > 0
                ? `${wrongActive} câu đang chờ ôn · làm đúng 2 lần liên tiếp để thuộc`
                : "Sổ câu sai đang trống 🎉"
          }
          muted={!overview.isPending && wrongActive === 0}
          action={
            wrongActive > 0 ? (
              <Button asChild variant="secondary" className="bg-primary-soft text-primary w-full border-0">
                <Link href={wrongBookPracticeHref(undefined, 10)}>
                  Ôn ngay <RotateCcw />
                </Link>
              </Button>
            ) : (
              <Button variant="secondary" className="w-full" disabled>
                Ôn ngay
              </Button>
            )
          }
        />
        <ActionCard
          icon={Sparkles}
          iconClass="bg-red-50 text-red-600"
          title="Gợi ý cho bạn"
          badge={
            rec?.recentCorrectRate != null ? (
              <ProgressRing
                value={toNumber(rec.recentCorrectRate)}
                size={48}
                stroke={5}
                trackClassName="stroke-red-100"
                barClassName="stroke-red-500"
                label={`Tỉ lệ đúng gần đây ${Math.round(toNumber(rec.recentCorrectRate) * 100)}%`}
              >
                <span className="text-[11px] font-semibold">
                  {Math.round(toNumber(rec.recentCorrectRate) * 100)}%
                </span>
              </ProgressRing>
            ) : null
          }
          description={
            recs.isPending ? (
              "…"
            ) : rec ? (
              <span className="flex flex-wrap items-center gap-2">
                {rec.topicName}
                <MasteryChip level={rec.masteryLevel} />
              </span>
            ) : (
              "Làm thêm vài lượt để hệ thống tìm ra chỗ cần ôn."
            )
          }
          action={
            rec ? (
              <Button asChild className="w-full">
                <Link
                  href={`${practiceHref({ ...rec.suggestedPractice, subject: rec.subjectCode })}&lydo=${encodeURIComponent(rec.reason)}`}
                >
                  Luyện {rec.suggestedPractice.count} câu <Zap />
                </Link>
              </Button>
            ) : (
              <Button variant="secondary" className="w-full" disabled>
                Chưa có gợi ý
              </Button>
            )
          }
        />
      </div>

      {inProgress.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
            Đang làm dở
            <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-semibold text-orange-700">
              {inProgress.length} lượt
            </span>
          </h2>
          <div className="space-y-3">
            {inProgress.map((s) => (
              <InProgressCard key={s.practiceId} state={s} onCancel={() => setCancelId(s.practiceId)} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 className="text-xl font-bold">Lịch sử luyện tập</h2>
          <span className="text-muted-foreground text-xs">Mới nhất ở trên cùng</span>
        </div>
        {history.isPending ? (
          <Skeleton className="h-64 rounded-xl" />
        ) : !history.data?.items.length ? (
          <EmptyState
            icon={Play}
            title="Chưa có lượt luyện tập nào — bắt đầu với 10 câu nhé!"
            action={
              <Button asChild>
                <Link href="/luyen-tap/moi?type=TOPIC&count=10">Luyện 10 câu</Link>
              </Button>
            }
          />
        ) : (
          <Card className="overflow-hidden rounded-xl">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-primary-soft/50 text-left">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Ngày</th>
                    <th className="px-3 py-3 font-semibold">Loại</th>
                    <th className="px-3 py-3 font-semibold">Chế độ</th>
                    <th className="px-3 py-3 font-semibold">Kết quả</th>
                    <th className="px-3 py-3 font-semibold">Trạng thái</th>
                    <th className="px-5 py-3 text-right font-semibold">
                      <span className="sr-only">Thao tác</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {history.data.items.map((p) => (
                    <HistoryRow key={p.practiceId} p={p} />
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={history.data.page}
              size={history.data.size}
              total={history.data.totalElements}
              totalPages={history.data.totalPages}
              onPage={(n) => router.replace(n > 1 ? `${pathname}?trang=${n}` : pathname, { scroll: false })}
            />
          </Card>
        )}
      </section>

      <ConfirmDialog
        open={cancelId != null}
        onOpenChange={(v) => !v && setCancelId(null)}
        title="Hủy lượt luyện tập?"
        description="Các câu đã làm trong lượt này sẽ không được tính vào năng lực và sổ câu sai."
        confirmLabel="Hủy lượt"
        destructive
        pending={abandon.isPending}
        onConfirm={() => cancelId && abandon.mutate(cancelId, { onSuccess: () => setCancelId(null) })}
      />
    </>
  );
}

function ActionCard({
  icon: Icon,
  iconClass,
  title,
  description,
  badge,
  action,
  muted,
}: {
  icon: React.ComponentType<{ className?: string }>;
  iconClass: string;
  title: string;
  description: React.ReactNode;
  badge?: React.ReactNode;
  action: React.ReactNode;
  muted?: boolean;
}) {
  return (
    <Card className={cn("flex flex-col rounded-2xl p-6", muted && "opacity-70")}>
      <div className="flex items-start justify-between gap-3">
        <span className={cn("flex size-12 items-center justify-center rounded-xl", iconClass)}>
          <Icon className="size-6" aria-hidden />
        </span>
        {badge}
      </div>
      <h2 className="mt-5 text-xl font-bold">{title}</h2>
      <div className="text-foreground/75 mt-2 flex-1 text-[15px] leading-relaxed">{description}</div>
      <div className="mt-6">{action}</div>
    </Card>
  );
}

function InProgressCard({ state: s, onCancel }: { state: PracticeState; onCancel: () => void }) {
  const timed = s.mode === "TIMED" && !!s.deadline;
  const left = useServerCountdown(timed ? s.deadline : null, s.serverTime);
  return (
    <Card className="flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          {practiceTitle(s.practiceId, s.type)}
          <ModeChip mode={s.mode} />
        </p>
        <p className="text-muted-foreground mt-1.5 text-[15px]">
          Đã làm {s.answeredCount}/{s.questionCount} câu
          {timed && left != null && (
            <>
              {" · "}
              <span className={cn("font-semibold", left < 60_000 ? "text-red-600" : "text-orange-700")}>
                {left > 0 ? `còn ${formatClock(left)}` : "hết giờ — đang nộp"}
              </span>
            </>
          )}
        </p>
        <div className="bg-primary-soft mt-3 h-2 max-w-md overflow-hidden rounded-full">
          <div
            className="bg-primary h-full rounded-full"
            style={{ width: `${(s.answeredCount / Math.max(1, s.questionCount)) * 100}%` }}
          />
        </div>
      </div>
      <div className="flex gap-2">
        <Button variant="secondary" onClick={onCancel}>
          Hủy
        </Button>
        <Button asChild>
          <Link href={`/luyen-tap/${s.practiceId}`}>
            Tiếp tục <Play />
          </Link>
        </Button>
      </div>
    </Card>
  );
}

function HistoryRow({ p }: { p: PracticeSummary }) {
  const done = p.status === "COMPLETED";
  const pct = done && p.questionCount ? Math.round(((p.correctCount ?? 0) / p.questionCount) * 100) : null;
  return (
    <tr className="border-t">
      <td className="text-muted-foreground px-5 py-3.5 text-[13px] whitespace-nowrap tabular-nums">
        {formatDateTime(p.startedAt)}
      </td>
      <td className="px-3 py-3.5 font-medium">{practiceTitle(p.practiceId, p.type)}</td>
      <td className="px-3 py-3.5">
        <ModeChip mode={p.mode} />
      </td>
      <td className="px-3 py-3.5 font-semibold tabular-nums">
        {done ? (
          `${p.correctCount ?? 0}/${p.questionCount} · ${pct}%`
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </td>
      <td className="px-3 py-3.5">
        <StatusChip status={p.status} />
      </td>
      <td className="px-5 py-3.5 text-right">
        {p.status === "IN_PROGRESS" ? (
          <Button asChild size="sm" variant="ghost">
            <Link href={`/luyen-tap/${p.practiceId}`}>Tiếp tục</Link>
          </Button>
        ) : done ? (
          <Button asChild size="sm" variant="ghost">
            <Link href={`/luyen-tap/${p.practiceId}/ket-qua`}>Xem lại</Link>
          </Button>
        ) : null}
      </td>
    </tr>
  );
}
