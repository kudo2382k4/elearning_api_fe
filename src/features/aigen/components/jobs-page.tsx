"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { MoreHorizontal, RefreshCw, Sparkles } from "lucide-react";
import { AdminPageHeader, ConfirmDialog, Pagination, relativeTime } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { DIFFICULTY_META, TYPE_META } from "@/features/questionbank/config";
import { useTopicIndex } from "@/features/questionbank/hooks/use-topic-index";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";
import { useCancelJob, useCancelling, useJobs, useRetryJob } from "../api";
import { JOB_STATUSES, JOB_STATUS_META, formatUsd, isActive } from "../config";
import type { JobStatus, JobSummary } from "../types";
import { JobProgress, JobStatusBadge, ModeChip, useUserLabel } from "./ai-ui";

const num = (v: string | null) => (v && /^\d+$/.test(v) ? Number(v) : undefined);

/** C10 — Danh sach yeu cau sinh + tien do. Tab trang thai dong bo URL (?status=&page=). */
export function JobsPage() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const status = (JOB_STATUSES as string[]).includes(sp.get("status") ?? "")
    ? (sp.get("status") as JobStatus)
    : undefined;
  const page = num(sp.get("page")) ?? 1;
  const update = (patch: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v == null || v === "") next.delete(k);
      else next.set(k, String(v));
    }
    if (!("page" in patch)) next.delete("page");
    if (next.get("page") === "1") next.delete("page");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const list = useJobs(status, page, 20);
  const index = useTopicIndex();
  const userLabel = useUserLabel();
  const cancel = useCancelJob();
  const retry = useRetryJob();
  const [confirmCancel, setConfirmCancel] = React.useState<JobSummary | null>(null);
  const cancelling = useCancelling((st) => st.ids);
  const markCancelling = useCancelling((st) => st.add);
  const items = list.data?.items ?? [];
  const polling = items.some((j) => isActive(j.status));

  return (
    <>
      <AdminPageHeader
        crumbs={[{ label: "AI sinh đề" }, { label: "Yêu cầu sinh" }]}
        title="Yêu cầu sinh câu hỏi"
        actions={
          <Button asChild size="sm" className="h-9">
            <Link href="/admin/ai/tao">
              <Sparkles /> Tạo yêu cầu
            </Link>
          </Button>
        }
      />

      <div className="mb-3 flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100/70 p-1">
        <div role="tablist" aria-label="Trạng thái yêu cầu" className="flex flex-wrap gap-1">
          {([undefined, ...JOB_STATUSES] as (JobStatus | undefined)[]).map((s) => {
            const active = status === s;
            return (
              <button
                key={s ?? "ALL"}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => update({ status: s })}
                className={cn(
                  "rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors",
                  active ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900",
                )}
              >
                {s ? JOB_STATUS_META[s].label : "Tất cả"}
                {active && list.data && (
                  <span className="ml-1.5 rounded bg-slate-100 px-1.5 text-[11px] text-slate-600 tabular-nums">
                    {list.data.totalElements}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {polling && (
          <span className="ml-auto flex items-center gap-1.5 pr-2 text-xs text-slate-500" aria-live="polite">
            <RefreshCw className="size-3.5 animate-spin [animation-duration:3s]" aria-hidden /> Tự động cập
            nhật mỗi 5 giây
          </span>
        )}
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1150px] table-fixed border-collapse text-[13px]">
            <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
              <tr className="border-b border-slate-200">
                <Th className="w-[52px]">#</Th>
                <Th>Tài liệu</Th>
                <Th className="w-[170px]">Chuyên đề</Th>
                <Th className="w-[44px] text-center">Lớp</Th>
                <Th className="w-[128px]">Loại / mức độ</Th>
                <Th className="w-[124px]">Trạng thái</Th>
                <Th className="w-[136px]">Tiến độ</Th>
                <Th className="w-[104px] text-right">Chi phí</Th>
                <Th className="w-[112px]">Người tạo</Th>
                <Th className="w-[88px]">Tạo lúc</Th>
                <Th className="w-[44px]">
                  <span className="sr-only">Thao tác</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {list.isPending ? (
                Array.from({ length: 6 }, (_, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    <td colSpan={11} className="px-3 py-3">
                      <Skeleton className="h-8" />
                    </td>
                  </tr>
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={11}>
                    <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
                      <span className="flex size-14 items-center justify-center rounded-2xl bg-[#F5F3FF] text-[#7C3AED]">
                        <Sparkles className="size-6" aria-hidden />
                      </span>
                      <p className="text-sm font-medium text-slate-700">
                        {status
                          ? `Không có yêu cầu nào ở trạng thái “${JOB_STATUS_META[status].label}”`
                          : "Chưa có yêu cầu nào"}
                      </p>
                      <div className="flex gap-2">
                        <Button asChild size="sm" className="h-9">
                          <Link href="/admin/ai/tao">
                            <Sparkles /> Tạo yêu cầu
                          </Link>
                        </Button>
                        <Button asChild variant="secondary" size="sm" className="h-9">
                          <Link href="/admin/ai/tai-lieu">Tải tài liệu trước</Link>
                        </Button>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                items.map((j) => {
                  const href = `/admin/ai/yeu-cau/${j.id}`;
                  const topics = j.topicIds.map((t) => index.byId.get(t)?.name ?? `#${t}`);
                  const canRetry =
                    (j.status === "FAILED" || j.status === "CANCELLED") && (j.savedCount ?? 0) === 0;
                  return (
                    <tr
                      key={j.id}
                      onClick={() => router.push(href)}
                      className={cn(
                        "cursor-pointer border-b border-slate-100 align-middle hover:bg-[#F8FAFC]",
                        j.status === "FAILED" && "bg-red-50/40",
                      )}
                    >
                      <td className="px-3 py-3 font-mono text-xs text-slate-500">#{j.id}</td>
                      <td className="px-3 py-3">
                        <Link
                          href={href}
                          onClick={(e) => e.stopPropagation()}
                          className="hover:text-primary line-clamp-2 leading-snug font-medium text-slate-900 hover:underline"
                          title={j.documentTitle ?? undefined}
                        >
                          {j.documentTitle ?? `Tài liệu #${j.documentId}`}
                        </Link>
                        <div className="mt-1 flex min-w-0 items-center gap-2">
                          <ModeChip mode={j.mode} />
                          {j.status === "FAILED" && j.error && (
                            <span className="truncate text-xs text-red-600" title={j.error}>
                              {j.error}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1">
                          {topics.slice(0, 2).map((t) => (
                            <span
                              key={t}
                              className="max-w-[160px] truncate rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700"
                            >
                              {t}
                            </span>
                          ))}
                          {topics.length > 2 && (
                            <span
                              className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-500"
                              title={topics.slice(2).join(", ")}
                            >
                              +{topics.length - 2}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 text-center tabular-nums">{j.grade}</td>
                      <td className="px-3 text-slate-700">
                        {!j.questionType && !j.difficulty
                          ? "Tùy AI"
                          : [
                              j.questionType ? TYPE_META[j.questionType].short : "Tùy AI",
                              j.difficulty ? DIFFICULTY_META[j.difficulty].label : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                      </td>
                      <td className="px-3">
                        <JobStatusBadge
                          status={j.status}
                          cancelling={cancelling.includes(j.id) && isActive(j.status)}
                        />
                      </td>
                      <td className="px-3">
                        {isActive(j.status) ? (
                          <JobProgress
                            status={j.status}
                            done={j.progressDone}
                            total={j.progressTotal}
                            compact
                          />
                        ) : j.status === "DONE" ? (
                          <span className="text-[13px] font-medium">
                            <span className="text-[#16A34A]">{j.acceptedCount} đạt</span>
                            <span className="text-slate-400"> · </span>
                            <span className="text-[#DC2626]">{j.rejectedCount} loại</span>
                            <span className="block text-xs font-normal text-slate-500">
                              {(j.savedCount ?? 0) > 0 ? `${j.savedCount} đã vào ngân hàng` : "Chờ duyệt"}
                            </span>
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-3 text-right tabular-nums">
                        <span className="font-medium text-slate-900">{formatUsd(j.costUsd)}</span>
                        <span className="block text-[11px] text-slate-500">
                          ước tính {formatUsd(j.estimatedCostUsd)}
                        </span>
                      </td>
                      <td className="truncate px-3 text-slate-700">{userLabel(j.requestedBy)}</td>
                      <td className="px-3 text-slate-600" title={formatDateTime(j.createdAt)}>
                        {relativeTime(j.createdAt)}
                      </td>
                      <td className="px-2" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            aria-label={`Thao tác yêu cầu #${j.id}`}
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <MoreHorizontal className="size-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem onSelect={() => router.push(href)}>
                              Xem kết quả
                            </DropdownMenuItem>
                            {isActive(j.status) && (
                              <DropdownMenuItem className="text-red-600" onSelect={() => setConfirmCancel(j)}>
                                Hủy yêu cầu
                              </DropdownMenuItem>
                            )}
                            {canRetry && (
                              <DropdownMenuItem onSelect={() => retry.mutate(j.id)}>
                                Chạy lại
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {list.data && list.data.totalElements > 0 && (
          <Pagination
            page={page}
            size={20}
            total={list.data.totalElements}
            totalPages={list.data.totalPages}
            onPage={(p) => update({ page: p })}
          />
        )}
      </div>

      <CancelJobDialog
        job={confirmCancel}
        pending={cancel.isPending}
        onClose={() => setConfirmCancel(null)}
        onConfirm={(j) =>
          cancel.mutate(j.id, {
            onSuccess: (d) => {
              if (isActive(d.job.status)) markCancelling(j.id);
              setConfirmCancel(null);
            },
          })
        }
      />
    </>
  );
}

export function CancelJobDialog({
  job,
  pending,
  onClose,
  onConfirm,
}: {
  job: Pick<JobSummary, "id"> | null;
  pending: boolean;
  onClose: () => void;
  onConfirm: (job: Pick<JobSummary, "id">) => void;
}) {
  return (
    <ConfirmDialog
      open={!!job}
      onOpenChange={(v) => !v && onClose()}
      title="Hủy yêu cầu này?"
      description="Câu đã sinh nhưng chưa lưu sẽ bị bỏ. Chi phí đã phát sinh vẫn được tính."
      confirmLabel="Hủy yêu cầu"
      destructive
      pending={pending}
      onConfirm={() => job && onConfirm(job)}
    />
  );
}

function Th({ className, children }: { className?: string; children?: React.ReactNode }) {
  return <th className={cn("px-3 py-2.5 font-semibold tracking-wide uppercase", className)}>{children}</th>;
}
