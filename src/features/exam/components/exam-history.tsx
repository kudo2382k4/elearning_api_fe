"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CircleCheck,
  ClipboardCheck,
  Medal,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useStudyProfile } from "@/features/account/api";
import { formatDay, formatScore } from "@/lib/utils/format";
import { useExamHistory } from "../api";
import { MAX_SCORE, type AttemptSummary } from "../types";
import { HistoryTable } from "./history-table";

const PAGE_SIZE = 10;
const isFinished = (a: AttemptSummary) => a.status === "SUBMITTED" || a.status === "AUTO_SUBMITTED";

export function ExamHistory() {
  const [page, setPage] = useState(1);
  const list = useExamHistory(page, PAGE_SIZE);
  // So lieu tong hop + bieu do: toi da 50 lan gan nhat (gioi han cua API)
  const recent = useExamHistory(1, 50);
  const study = useStudyProfile();

  const finished = (recent.data?.items ?? []).filter(isFinished).filter((a) => a.score != null);
  const scores = finished.map((a) => Number(a.score));
  const best = scores.length ? Math.max(...scores) : null;
  const avg = scores.length ? scores.reduce((s, x) => s + x, 0) / scores.length : null;
  const target = study.data?.targetTotal ?? null;
  const chart = [...finished]
    .sort(
      (a, b) =>
        new Date(a.finishedAt ?? a.startedAt).getTime() - new Date(b.finishedAt ?? b.startedAt).getTime(),
    )
    .map((a, i) => ({
      name: `Lần ${i + 1}`,
      date: formatDay(a.finishedAt ?? a.startedAt),
      score: Number(a.score),
      exam: a.blueprintName,
    }));

  const data = list.data;
  const from = data && data.totalElements ? (data.page - 1) * data.size + 1 : 0;
  const to = data ? Math.min(data.page * data.size, data.totalElements) : 0;

  return (
    <>
      <PageHeader
        eyebrow="Lưu trữ kết quả"
        title="Lịch sử thi thử"
        description="Theo dõi tiến độ điểm số và kết quả các bài thi thử đã tham gia."
        actions={
          <Button asChild variant="secondary" className="text-primary">
            <Link href="/thi-thu">
              <ArrowLeft aria-hidden /> Về sảnh thi thử
            </Link>
          </Button>
        }
      />

      <Card className="p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <Summary
            label="Điểm cao nhất"
            value={best}
            icon={Medal}
            sub={
              best != null && target != null
                ? best >= target
                  ? "Đã đạt điểm mục tiêu"
                  : `Còn ${formatScore(target - best)} điểm tới mục tiêu`
                : undefined
            }
          />
          <Summary
            label="Điểm trung bình"
            value={avg}
            icon={TrendingUp}
            sub={scores.length ? `Trên ${scores.length} bài đã hoàn thành` : undefined}
          />
          <Summary
            label="Tổng số đề đã hoàn thành"
            value={scores.length}
            unit="đề thi"
            icon={ClipboardCheck}
            raw
          />
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-semibold">
            Điểm qua các lần thi
            <span className="bg-primary-soft text-primary rounded-md px-2 py-0.5 text-xs font-semibold">
              Thang {MAX_SCORE}
            </span>
          </h2>
          <div className="text-muted-foreground flex items-center gap-4 text-[13px]">
            <span className="flex items-center gap-1.5">
              <span className="bg-primary size-2.5 rounded-full" aria-hidden /> Điểm đạt được
            </span>
            {target != null && (
              <span className="flex items-center gap-1.5">
                <span className="h-0.5 w-4 border-t-2 border-dashed border-emerald-500" aria-hidden /> Mục
                tiêu của bạn ({target}đ)
              </span>
            )}
          </div>
        </div>

        <div className="bg-background mt-4 rounded-xl p-2 sm:p-4">
          {recent.isPending ? (
            <Skeleton className="h-64" />
          ) : chart.length === 0 ? (
            <p className="text-muted-foreground py-16 text-center text-sm">
              Hoàn thành bài thi đầu tiên để xem biểu đồ điểm.
            </p>
          ) : (
            <>
              <div className="h-64 sm:h-72" aria-hidden>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chart} margin={{ top: 24, right: 16, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="score-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.22} />
                        <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12, fill: "#64748b" }}
                      tickLine={false}
                      axisLine={{ stroke: "#cbd5e1" }}
                    />
                    <YAxis
                      domain={[0, MAX_SCORE]}
                      ticks={[0, 50, 100, 150]}
                      tick={{ fontSize: 12, fill: "#64748b" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    {target != null && <ReferenceLine y={target} stroke="#10b981" strokeDasharray="6 4" />}
                    <Tooltip
                      cursor={{ stroke: "var(--primary)", strokeDasharray: "4 4" }}
                      content={({ active, payload }) => {
                        const p = active && payload?.[0]?.payload;
                        if (!p) return null;
                        return (
                          <div className="rounded-lg bg-slate-900 px-3 py-2 text-xs text-white shadow-lg">
                            <p className="opacity-80">
                              {p.date} · {p.exam}
                            </p>
                            <p className="mt-0.5 text-sm font-bold">
                              {formatScore(p.score)}/{MAX_SCORE} điểm
                            </p>
                          </div>
                        );
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke="var(--primary)"
                      strokeWidth={3}
                      fill="url(#score-fill)"
                      dot={{ r: 5, strokeWidth: 2.5, fill: "#fff", stroke: "var(--primary)" }}
                      activeDot={{ r: 7 }}
                      isAnimationActive={false}
                      label={{ position: "top", fontSize: 12, fontWeight: 600, fill: "#0f172a", offset: 10 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <table className="sr-only">
                <caption>Điểm qua các lần thi</caption>
                <tbody>
                  {chart.map((c) => (
                    <tr key={c.name}>
                      <th scope="row">
                        {c.name} ({c.date})
                      </th>
                      <td>{formatScore(c.score)} điểm</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      </Card>

      <Card className="mt-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            Chi tiết các bài thi đã làm
            {data && (
              <span className="bg-primary-soft text-primary rounded-md px-2 py-0.5 text-xs font-semibold">
                {data.totalElements} lượt thi
              </span>
            )}
          </h2>
        </div>
        {list.isPending ? (
          <div className="space-y-2 p-5">
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
          </div>
        ) : list.isError ? (
          <p className="text-destructive p-5 text-sm" role="alert">
            Không tải được lịch sử thi.
          </p>
        ) : (
          <>
            <HistoryTable items={data?.items ?? []} />
            {data && data.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-4 text-sm">
                <p className="text-muted-foreground">
                  Hiển thị {from} - {to} trong tổng số{" "}
                  <strong className="text-foreground">{data.totalElements}</strong> bài thi
                </p>
                <nav className="flex items-center gap-2" aria-label="Phân trang">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <ArrowLeft aria-hidden /> Trước
                  </Button>
                  <span className="text-primary px-2 font-semibold" aria-current="page">
                    Trang {data.page}{" "}
                    <span className="text-muted-foreground font-normal">/ {data.totalPages}</span>
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= data.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Sau <ArrowRight aria-hidden />
                  </Button>
                </nav>
              </div>
            )}
          </>
        )}
      </Card>

      <Card className="from-primary-soft mt-6 flex flex-col gap-4 bg-gradient-to-r to-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-4">
          <span className="bg-card text-primary flex size-12 shrink-0 items-center justify-center rounded-xl border">
            <Award className="size-6" aria-hidden />
          </span>
          <div>
            <p className="font-semibold">
              {target != null ? `Bứt phá mục tiêu ${target}+ điểm` : "Luyện đều để tăng điểm"}
            </p>
            <p className="text-foreground/75 text-sm">
              Làm thêm đề tổng hợp để quen phân bổ thời gian giữa 3 phần.
            </p>
          </div>
        </div>
        <Button asChild size="lg">
          <Link href="/thi-thu">
            Vào phòng thi mới <Sparkles aria-hidden />
          </Link>
        </Button>
      </Card>
    </>
  );
}

function Summary({
  label,
  value,
  unit,
  sub,
  icon: Icon,
  raw = false,
}: {
  label: string;
  value: number | null;
  unit?: string;
  sub?: string;
  icon: typeof Medal;
  raw?: boolean;
}) {
  return (
    <div className="bg-primary-soft/40 flex items-start justify-between gap-3 rounded-xl p-5">
      <div>
        <p className="text-foreground/80 text-sm">{label}</p>
        <p className="mt-1 flex items-baseline gap-1.5">
          <span className="text-primary text-3xl font-bold tabular-nums">
            {value == null ? "–" : raw ? value : formatScore(value)}
          </span>
          <span className="text-muted-foreground text-sm">
            {unit ?? (value == null ? "" : `/${MAX_SCORE}`)}
          </span>
        </p>
        {sub && (
          <p className="mt-1.5 flex items-center gap-1 text-[13px] text-emerald-700">
            <CircleCheck className="size-3.5" aria-hidden /> {sub}
          </p>
        )}
      </div>
      <span className="bg-card text-primary flex size-11 shrink-0 items-center justify-center rounded-lg">
        <Icon className="size-5" aria-hidden />
      </span>
    </div>
  );
}
