"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Hourglass,
  Info,
  Wallet,
  Zap,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import { formatNumber } from "@/lib/utils/format";
import { useUsage } from "../api";
import { formatTokens, formatUsd, toNumber } from "../config";
import { initials, useUserLabel } from "./ai-ui";

const pad = (n: number) => String(n).padStart(2, "0");
const thisMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
const shift = (month: string, delta: number) => {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
const label = (month: string) => {
  const [y, m] = month.split("-");
  return `Tháng ${Number(m)}/${y}`;
};

/** C12 — Chi phi AI theo thang (?month=yyyy-MM). */
export function UsagePage() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const current = thisMonth();
  const raw = sp.get("month");
  const month = raw && /^\d{4}-\d{2}$/.test(raw) && raw <= current ? raw : current;
  const go = (m: string) =>
    router.replace(m === current ? pathname : `${pathname}?month=${m}`, { scroll: false });
  const usage = useUsage(month);
  const userLabel = useUserLabel();
  const u = usage.data;

  const spent = toNumber(u?.spentUsd);
  const budget = toNumber(u?.budgetUsd);
  const pct = budget > 0 ? (spent / budget) * 100 : 0;
  const perQuestion = u && u.acceptedCount > 0 ? spent / u.acceptedCount : null;
  const totalCost = (u?.byUser ?? []).reduce((n, x) => n + toNumber(x.costUsd), 0);

  return (
    <>
      <AdminPageHeader
        crumbs={[{ label: "AI sinh đề", href: "/admin/ai/yeu-cau" }, { label: "Chi phí" }]}
        title="Chi phí AI"
        meta={
          <span className="text-slate-500">Theo dõi ngân sách và mức dùng AI sinh câu hỏi theo tháng.</span>
        }
        actions={
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
            <button
              type="button"
              aria-label="Tháng trước"
              onClick={() => go(shift(month, -1))}
              className="rounded p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span
              className="flex min-w-36 items-center justify-center gap-2 px-2 text-[14px] font-semibold text-slate-900"
              aria-live="polite"
            >
              <CalendarDays className="size-4 text-[#2563EB]" aria-hidden />
              {label(month)}
            </span>
            <button
              type="button"
              aria-label="Tháng sau"
              disabled={month >= current}
              onClick={() => go(shift(month, 1))}
              className="rounded p-1.5 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        }
      />

      {!u ? (
        <div className="grid grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-4 gap-4">
            <Stat
              icon={Wallet}
              iconClass="bg-blue-50 text-[#2563EB]"
              label="Đã chi"
              value={
                <>
                  {formatUsd(spent)}{" "}
                  <span className="text-base font-medium text-slate-500">/ {formatUsd(budget)}</span>
                </>
              }
            >
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600">Ngân sách tháng</span>
                <span
                  className={cn(
                    "font-semibold tabular-nums",
                    pct >= 100 ? "text-red-600" : pct > 80 ? "text-orange-600" : "text-[#2563EB]",
                  )}
                >
                  {new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(pct)}%
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={cn(
                    "h-full rounded-full",
                    pct >= 100 ? "bg-red-500" : pct > 80 ? "bg-orange-500" : "bg-[#2563EB]",
                  )}
                  style={{ width: `${Math.min(100, pct)}%` }}
                />
              </div>
            </Stat>
            <Stat
              icon={Hourglass}
              iconClass="bg-[#F5F3FF] text-[#7C3AED]"
              label="Đang chờ chạy (ước tính)"
              value={formatUsd(u.pendingEstimateUsd)}
            >
              <p className="text-xs text-slate-500">Ước tính của các yêu cầu đang chờ / đang chạy</p>
            </Stat>
            <Stat
              icon={Zap}
              iconClass="bg-sky-50 text-sky-600"
              label="Số yêu cầu"
              value={formatNumber(u.jobCount)}
            >
              <p className="text-xs text-slate-500">Trong {label(month).toLowerCase()}</p>
            </Stat>
            <Stat
              icon={BadgeCheck}
              iconClass="bg-green-50 text-[#16A34A]"
              label="Câu đạt vào ngân hàng"
              value={formatNumber(u.acceptedCount)}
            >
              <p className="text-xs text-slate-500">
                {perQuestion != null ? (
                  <span className="rounded bg-blue-50 px-1.5 py-0.5 text-blue-700">
                    ≈ {formatUsd(perQuestion)} / câu
                  </span>
                ) : (
                  "Chưa có câu đạt"
                )}
              </p>
            </Stat>
          </div>

          {u.lessonSpentUsd != null && (
            <div className="mt-4 grid grid-cols-2 gap-3" aria-label="Chi phí theo loại việc">
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[13px]">
                <span className="text-slate-600">
                  Sinh câu hỏi · {formatNumber(u.questionJobCount ?? 0)} yêu cầu
                </span>
                <b className="font-semibold text-slate-900 tabular-nums">
                  {formatUsd(u.questionSpentUsd ?? 0)}
                </b>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-violet-200 bg-[#F5F3FF] px-4 py-2.5 text-[13px]">
                <span className="text-[#6D28D9]">
                  Soạn bài (khu Kiến thức) · {formatNumber(u.lessonJobCount ?? 0)} yêu cầu
                </span>
                <b className="font-semibold text-[#6D28D9] tabular-nums">{formatUsd(u.lessonSpentUsd)}</b>
              </div>
            </div>
          )}

          <p className="mt-4 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[13px] text-slate-600">
            <Cpu className="size-4 text-[#2563EB]" aria-hidden />
            Token tháng này: <b className="font-medium text-slate-800">
              Vào {formatTokens(u.inputTokens)}
            </b> · <b className="font-medium text-slate-800">Ra {formatTokens(u.outputTokens)}</b>
          </p>

          <section className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
                Chi phí theo người tạo
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                  {u.byUser.length} người
                </span>
              </h2>
              <span className="text-xs text-slate-500">Sắp xếp theo chi phí giảm dần</span>
            </div>
            {u.jobCount === 0 ? (
              <p className="border-t border-slate-100 px-5 py-12 text-center text-sm text-slate-500">
                Chưa có yêu cầu nào trong tháng này
              </p>
            ) : (
              <table className="w-full border-collapse text-[13px]">
                <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600 uppercase">
                  <tr className="border-y border-slate-200">
                    <th className="px-5 py-2.5 tracking-wide">Người tạo</th>
                    <th className="w-[140px] px-3 py-2.5 text-right tracking-wide">Số yêu cầu</th>
                    <th className="w-[120px] px-3 py-2.5 text-right tracking-wide">Chi phí</th>
                    <th className="w-[40%] px-5 py-2.5 tracking-wide">% tổng</th>
                  </tr>
                </thead>
                <tbody>
                  {[...u.byUser]
                    .sort((a, b) => toNumber(b.costUsd) - toNumber(a.costUsd))
                    .map((x, i) => {
                      const name = userLabel(x.userId);
                      const share = totalCost > 0 ? (toNumber(x.costUsd) / totalCost) * 100 : 0;
                      return (
                        <tr key={x.userId} className="border-b border-slate-100 last:border-0">
                          <td className="px-5 py-3">
                            <span className="flex items-center gap-2.5">
                              <span
                                className={cn(
                                  "flex size-7 items-center justify-center rounded-full text-[11px] font-semibold text-white",
                                  ["bg-[#2563EB]", "bg-[#7C3AED]", "bg-slate-600", "bg-sky-600"][i % 4],
                                )}
                                aria-hidden
                              >
                                {initials(name)}
                              </span>
                              <span className="font-medium text-slate-900">{name}</span>
                            </span>
                          </td>
                          <td className="px-3 text-right text-slate-600 tabular-nums">
                            {x.jobCount} yêu cầu
                          </td>
                          <td className="px-3 text-right font-semibold text-slate-900 tabular-nums">
                            {formatUsd(x.costUsd)}
                          </td>
                          <td className="px-5">
                            <span className="flex items-center gap-3">
                              <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                                <span
                                  className={cn(
                                    "block h-full rounded-full",
                                    ["bg-[#2563EB]", "bg-[#7C3AED]", "bg-slate-600", "bg-sky-500"][i % 4],
                                  )}
                                  style={{ width: `${share}%` }}
                                />
                              </span>
                              <span className="w-12 text-right text-xs text-slate-600 tabular-nums">
                                {new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(share)}%
                              </span>
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            )}
          </section>

          <p className="mt-4 flex items-start gap-2 text-xs text-slate-500">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            Ngân sách và giới hạn số yêu cầu mỗi giờ được cấu hình trên máy chủ (hsa.ai.monthly-budget-usd,
            hsa.ai.max-jobs-per-hour).
          </p>
        </>
      )}
    </>
  );
}

function Stat({
  icon: Icon,
  iconClass,
  label,
  value,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  iconClass: string;
  label: string;
  value: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] text-slate-600">{label}</p>
          <p className="mt-1 text-[28px] font-bold tracking-tight text-slate-900 tabular-nums">{value}</p>
        </div>
        <span
          className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", iconClass)}
          aria-hidden
        >
          <Icon className="size-5" />
        </span>
      </div>
      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}
