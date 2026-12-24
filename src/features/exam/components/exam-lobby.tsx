"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck2,
  ChevronDown,
  CirclePlay,
  History,
  Info,
  Network,
  Timer,
  Zap,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { partStyle } from "@/config/subjects";
import { cn } from "@/lib/utils/cn";
import { formatScore } from "@/lib/utils/format";
import {
  currentPartInfo,
  examInstructionHref,
  examRoomHref,
  useBlueprints,
  useCurrentExam,
  useExamHistory,
} from "../api";
import { MAX_SCORE, type Blueprint } from "../types";
import { HistoryTable } from "./history-table";
import { Part3OptionsDialog } from "./part3-options-dialog";
import { formatCountdown, useRemaining } from "./resume-exam-banner";

const PART_SUB: Record<number, string> = {
  1: "Tư duy định lượng",
  2: "Tư duy định tính",
  3: "Tự chọn tổ hợp",
};
const PART_BORDER: Record<number, string> = {
  1: "border-b-part-1",
  2: "border-b-part-2",
  3: "border-b-part-3",
};
const PART_GRADIENT: Record<number, string> = {
  1: "from-blue-50/80",
  2: "from-purple-50/80",
  3: "from-teal-50/80",
};

export function ExamLobby() {
  const blueprints = useBlueprints();
  const history = useExamHistory(1, 50);
  const finished = (history.data?.items ?? []).filter(
    (a) => a.status === "SUBMITTED" || a.status === "AUTO_SUBMITTED",
  );
  const best = finished.reduce<number | null>(
    (m, a) => (a.score != null && (m == null || Number(a.score) > m) ? Number(a.score) : m),
    null,
  );

  return (
    <>
      <PageHeader
        eyebrow="Phòng thi chuẩn hóa HSA"
        title="Thi thử"
        description="Mô phỏng bài thi đánh giá năng lực HSA: làm tuần tự 3 phần, có giờ, tự nộp khi hết giờ."
        actions={
          <Card className="flex divide-x px-1 py-3">
            <div className="flex items-center gap-3 px-4">
              <CalendarCheck2 className="text-primary size-5" aria-hidden />
              <div className="text-sm">
                <p className="text-muted-foreground text-xs">Đã hoàn thành</p>
                <p className="font-semibold">{history.isPending ? "…" : `${finished.length} đề thi`}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-4">
              <Zap className="size-5 text-emerald-600" aria-hidden />
              <div className="text-sm">
                <p className="text-muted-foreground text-xs">Điểm cao nhất</p>
                <p className="font-semibold text-emerald-700">
                  {best == null ? "–" : `${formatScore(best)} / ${MAX_SCORE}`}
                </p>
              </div>
            </div>
          </Card>
        }
      />

      {blueprints.isPending ? (
        <Skeleton className="h-96" />
      ) : blueprints.isError ? (
        <Card className="text-destructive p-5 text-sm" role="alert">
          Không tải được danh sách đề thi. Vui lòng tải lại trang.
        </Card>
      ) : !blueprints.data?.length ? (
        <Card className="text-muted-foreground p-8 text-center text-sm">
          Hiện chưa có đề thi thử nào được mở.
        </Card>
      ) : (
        <div className="space-y-6">
          {blueprints.data.map((b) => (
            <BlueprintCard key={b.code} blueprint={b} />
          ))}
        </div>
      )}

      <div className="mt-6 flex gap-4 rounded-xl border border-amber-200 bg-amber-50 p-5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-400 text-white">
          <Info className="size-5" aria-hidden />
        </span>
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold tracking-wide text-amber-900 uppercase">
            Lưu ý phòng thi
            <span className="rounded bg-amber-200 px-1.5 py-0.5 text-[11px] normal-case">Quan trọng</span>
          </p>
          <p className="mt-1 text-[15px] leading-relaxed text-amber-900/90">
            Nên dùng <strong>máy tính để bàn hoặc laptop</strong>, đường truyền ổn định và đủ{" "}
            <strong>3 giờ 15 phút</strong> tập trung. Bạn có thể tạm thoát ra và quay lại; đồng hồ đếm ngược
            vẫn chạy trên máy chủ.
          </p>
        </div>
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-5 sm:px-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <History className="text-primary size-5" aria-hidden /> Lịch sử thi gần nhất
          </h2>
          <Link
            href="/thi-thu/lich-su"
            className="text-primary inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
          >
            Xem tất cả lịch sử thi <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
        {history.isPending ? (
          <div className="space-y-2 p-5">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        ) : (
          <HistoryTable items={(history.data?.items ?? []).slice(0, 5)} />
        )}
      </Card>
    </>
  );
}

function BlueprintCard({ blueprint: b }: { blueprint: Blueprint }) {
  const router = useRouter();
  const current = useCurrentExam();
  const info = current.data ? currentPartInfo(current.data) : null;
  const remaining = useRemaining(info?.deadline ?? null, info?.skewMs ?? 0);
  const totalMinutes = b.parts.reduce((s, p) => s + p.durationMinutes, 0);
  const fixed = b.parts.reduce((s, p) => s + (p.questionCount ?? 0), 0);
  const choice = b.parts.find((p) => p.questionCount == null && p.options?.length);
  const counts = choice?.options?.map((o) => o.questionCount) ?? [];
  const totalQ = choice
    ? `${fixed + Math.min(...counts)}${Math.max(...counts) !== Math.min(...counts) ? `–${fixed + Math.max(...counts)}` : ""}`
    : String(fixed);

  return (
    <Card className="p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <span className="bg-primary text-primary-foreground inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
            <BadgeCheck className="size-3.5" aria-hidden /> Đề thi chuẩn hóa
          </span>
          <h2 className="mt-3 text-xl font-bold tracking-tight sm:text-2xl">{b.name}</h2>
          {b.description && <p className="text-foreground/75 mt-1 text-sm">{b.description}</p>}
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {b.parts.map((p) => {
          const st = partStyle(p.partNo);
          return (
            <div
              key={p.partNo}
              className={cn(
                "rounded-xl border border-b-4 bg-gradient-to-br to-white p-4",
                PART_BORDER[p.partNo],
                PART_GRADIENT[p.partNo],
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="flex items-start gap-2.5 text-[15px] font-semibold">
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-md text-sm text-white",
                      st.bg,
                    )}
                  >
                    {p.partNo}
                  </span>
                  {p.title}
                </p>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold text-white",
                    st.bg,
                  )}
                >
                  {p.durationMinutes} phút
                </span>
              </div>
              <p className="text-foreground/75 mt-3 text-sm">
                {p.questionCount != null
                  ? `${p.questionCount} câu hỏi`
                  : `${Math.min(...(p.options?.map((o) => o.questionCount) ?? [0]))}–${Math.max(...(p.options?.map((o) => o.questionCount) ?? [0]))} câu hỏi · chọn 1 trong ${p.options?.length ?? 0} tổ hợp khi tới phần thi`}
              </p>
              <div className="text-foreground/70 mt-4 flex items-center justify-between text-[13px]">
                <span>{PART_SUB[p.partNo] ?? ""}</span>
                <span className={cn("font-semibold", st.text)}>0 → 50 điểm</span>
              </div>
            </div>
          );
        })}
      </div>

      <p className="bg-primary-soft/50 text-foreground/85 mt-5 flex flex-wrap items-center gap-2 rounded-xl px-4 py-3.5 text-[15px]">
        <Timer className="text-primary size-5" aria-hidden />
        <strong>Tổng thời gian: {totalMinutes} phút</strong> · {totalQ} câu hỏi · Nghỉ {b.breakSeconds} giây
        giữa các phần
        {b.fixed && (
          <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-700">
            Đề nguyên bản — mọi lượt thi cùng một bộ câu
          </span>
        )}
      </p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {current.data ? (
          <Button asChild size="lg" className="bg-[#b45309] hover:bg-[#92400e]">
            <Link href={examRoomHref(current.data.attemptId)}>
              <CirclePlay aria-hidden />
              Tiếp tục bài đang làm (Phần {info?.part.partNo}
              {remaining != null ? `, còn ${formatCountdown(remaining)}` : ""})
            </Link>
          </Button>
        ) : (
          <Button
            size="lg"
            disabled={current.isPending}
            onClick={() => router.push(examInstructionHref(b.code))}
          >
            <CirclePlay aria-hidden /> Bắt đầu thi ngay
          </Button>
        )}
        {choice?.options && (
          <Part3OptionsDialog
            options={choice.options}
            trigger={
              <Button
                size="lg"
                variant="secondary"
                className="text-primary bg-primary-soft h-auto min-h-12 justify-between border-transparent text-left whitespace-normal"
              >
                <span className="flex items-center gap-2">
                  <Network aria-hidden />
                  Xem các tổ hợp Phần {choice.partNo} ({choice.options.length} tổ hợp:{" "}
                  {choice.options
                    .slice(0, 2)
                    .map((o) => o.label.replace(" (TỰ CHỌN)", ""))
                    .join(", ")}
                  …)
                </span>
                <ChevronDown aria-hidden />
              </Button>
            }
          />
        )}
      </div>
    </Card>
  );
}
