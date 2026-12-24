"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BadgeCheck, CircleAlert, ExternalLink, RotateCcw, SearchX, Sparkles, XCircle } from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader, relativeTime } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DIFFICULTY_META, TYPE_META } from "@/features/questionbank/config";
import { useTopicIndex } from "@/features/questionbank/hooks/use-topic-index";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";
import { useCancelJob, useCancelling, useJob, useRetryJob, useSaveItems } from "../api";
import {
  ITEM_STATUS_META,
  MODE_META,
  REJECT_STATUSES,
  isApproved,
  readyToSave,
  formatSpan,
  formatTokens,
  formatUsd,
  isActive,
} from "../config";
import { AiErrorCode, type GenerationItem, type ItemStatus, type JobDetail } from "../types";
import { JobProgress, JobStatusBadge, ModeChip, useUserLabel } from "./ai-ui";
import { ReviewItemCard } from "./review-item-card";
import { CancelJobDialog } from "./jobs-page";

type ItemFilter =
  "all" | "accepted" | "pending" | "approved" | "rejected" | "warning" | "saved" | "discarded" | ItemStatus;

/** C11 — Ket qua mot yeu cau sinh + duyet tung cau AI. Poll 3s toi khi xong. */
export function JobDetailPage() {
  const params = useParams<{ jobId: string }>();
  const jobId = Number(params.jobId) || null;
  const q = useJob(jobId);
  const cancel = useCancelJob();
  const retry = useRetryJob();
  const cancelling = useCancelling((s) => s.ids);
  const markCancelling = useCancelling((s) => s.add);
  const [confirmCancel, setConfirmCancel] = React.useState(false);
  const [filter, setFilter] = React.useState<ItemFilter>("all");
  const saveItems = useSaveItems(jobId ?? 0);
  const [saveResult, setSaveResult] = React.useState<{ itemNo: number; message: string }[]>([]);

  // Toast khi yeu cau vua chay xong trong luc dang mo trang
  const prevStatus = React.useRef<string | null>(null);
  const status = q.data?.job.status;
  React.useEffect(() => {
    if (!q.data || !status) return;
    const prev = prevStatus.current;
    prevStatus.current = status;
    if (prev && prev !== status && (prev === "RUNNING" || prev === "VALIDATING" || prev === "QUEUED")) {
      const j = q.data.job;
      if (status === "DONE")
        toast.success(
          `Hoàn tất: ${j.acceptedCount} câu đạt, ${j.rejectedCount} câu bị loại — hãy duyệt trước khi lưu`,
        );
      else if (status === "FAILED") toast.error("Yêu cầu sinh bị lỗi");
      else if (status === "CANCELLED") toast.info("Đã hủy yêu cầu");
    }
  }, [status, q.data]);

  if (isApiError(q.error) && q.error.code === AiErrorCode.JOB_NOT_FOUND) {
    return (
      <div className="flex flex-col items-center gap-3 py-24 text-center">
        <SearchX className="size-10 text-slate-300" aria-hidden />
        <p className="text-lg font-semibold text-slate-900">Không tìm thấy yêu cầu</p>
        <Button asChild variant="secondary" size="sm" className="h-9">
          <Link href="/admin/ai/yeu-cau">Về danh sách yêu cầu</Link>
        </Button>
      </div>
    );
  }
  if (!q.data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16" />
        <div className="grid grid-cols-[minmax(0,1fr)_340px] gap-5">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  const d = q.data;
  const j = d.job;
  const active = isActive(j.status);
  const canRetry = (j.status === "FAILED" || j.status === "CANCELLED") && (j.savedCount ?? 0) === 0;
  const isCancelling = active && cancelling.includes(j.id);

  const counts = countItems(d.items);
  const shown = d.items.filter((i) => matches(i, filter));
  const toSave = d.items.filter(readyToSave).length;
  const regenerating = d.itemJobs?.some((x) => isActive(x.status)) ?? false;
  const save = () =>
    saveItems.mutate(undefined, {
      onSuccess: (r) => {
        setSaveResult(r.failures);
        if (r.saved) toast.success(`Đã lưu ${r.saved} câu vào ngân hàng ở trạng thái Nháp`);
        if (r.failures.length)
          toast.error(`${r.failures.length} câu bị ngân hàng từ chối — xem chi tiết ở đầu trang`);
      },
      onError: (e) => toast.error(isApiError(e) ? e.message : "Không lưu được"),
    });

  return (
    <>
      <AdminPageHeader
        crumbs={[
          { label: "AI sinh đề", href: "/admin/ai/yeu-cau" },
          { label: "Yêu cầu sinh", href: "/admin/ai/yeu-cau" },
          { label: `Yêu cầu #${j.id}` },
        ]}
        title={
          <>
            {j.documentTitle ?? `Tài liệu #${j.documentId}`}
            <ModeChip mode={j.mode} />
            <JobStatusBadge status={j.status} cancelling={isCancelling} />
          </>
        }
        actions={
          j.status === "DONE" ? (
            <>
              {(j.savedCount ?? 0) > 0 && (
                <Button asChild variant="secondary" size="sm" className="h-9">
                  <Link href="/admin/cau-hoi?source=AI_GENERATED&status=DRAFT">
                    Mở trong Ngân hàng câu hỏi <ExternalLink />
                  </Link>
                </Button>
              )}
              <Button size="sm" className="h-9" disabled={!toSave || saveItems.isPending} onClick={save}>
                <BadgeCheck />{" "}
                {saveItems.isPending ? "Đang lưu…" : `Lưu ${toSave} câu đã duyệt vào ngân hàng`}
              </Button>
            </>
          ) : null
        }
      />

      {j.status === "DONE" && d.items.length > 0 && (
        <div className="-mt-2 mb-3 flex items-start gap-3 rounded-xl border border-[#DDD6FE] bg-[#F5F3FF]/60 px-4 py-3 text-[13px] text-slate-700">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-[#7C3AED]" aria-hidden />
          <p className="flex-1">
            Câu AI sinh <b>chưa vào ngân hàng</b>: bấm <b>Giữ</b>, <b>Sửa</b> hoặc <b>Sinh lại</b> từng câu
            (câu bị loại cũng sửa được), rồi <b>Lưu vào ngân hàng</b>. Đã duyệt{" "}
            <b className="tabular-nums">
              {counts.approved + counts.saved}/{d.items.length - counts.discarded}
            </b>{" "}
            câu · <b className="tabular-nums">{counts.saved}</b> đã vào ngân hàng
            {counts.discarded > 0 && <> · {counts.discarded} đã bỏ</>}
            {regenerating && <> · đang sinh lại…</>}
          </p>
        </div>
      )}

      {saveResult.length > 0 && (
        <div
          role="alert"
          className="mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800"
        >
          <p className="font-semibold">
            Ngân hàng câu hỏi từ chối {saveResult.length} câu (vẫn ở trang duyệt, hãy sửa rồi lưu lại):
          </p>
          <ul className="mt-1 list-disc pl-5">
            {saveResult.map((f) => (
              <li key={f.itemNo}>
                Câu {f.itemNo}: {f.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {j.status === "DONE" && d.items.length > 0 && (
        <div
          className="-mt-2 mb-4 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Tóm tắt kết quả"
        >
          <SummaryPill
            active={filter === "all"}
            onClick={() => setFilter("all")}
            className="bg-[#2563EB] text-white"
            activeClass="ring-[#2563EB]"
          >
            {d.items.length} câu
          </SummaryPill>
          <SummaryPill
            active={filter === "accepted"}
            onClick={() => setFilter("accepted")}
            dot="bg-[#16A34A]"
            activeClass="ring-[#16A34A]"
          >
            {counts.accepted} đạt kiểm tra
          </SummaryPill>
          {REJECT_STATUSES.filter((s) => counts.byStatus[s]).map((s) => (
            <SummaryPill
              key={s}
              active={filter === s}
              onClick={() => setFilter(s)}
              dot={
                s === "DUPLICATE" ? "bg-slate-400" : s === "REJECTED_SOURCE" ? "bg-[#EA580C]" : "bg-[#DC2626]"
              }
              activeClass="ring-slate-400"
            >
              {counts.byStatus[s]} {ITEM_STATUS_META[s].short}
            </SummaryPill>
          ))}
        </div>
      )}

      {active && (
        <div className="mb-4 rounded-xl border border-[#DDD6FE] bg-white p-5">
          <JobProgress status={j.status} done={j.progressDone} total={j.progressTotal} />
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <p className="text-[13px] text-slate-500">
              {isCancelling
                ? "Đang dừng ở mốc kiểm tra tiếp theo…"
                : "Bạn có thể rời trang, yêu cầu vẫn chạy tiếp. Trang tự cập nhật mỗi 3 giây."}
            </p>
            {!isCancelling && (
              <Button
                variant="secondary"
                size="sm"
                className="h-8 text-red-600"
                onClick={() => setConfirmCancel(true)}
              >
                <XCircle /> Hủy yêu cầu
              </Button>
            )}
          </div>
        </div>
      )}

      {j.status === "FAILED" && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-4"
        >
          <CircleAlert className="mt-0.5 size-5 shrink-0 text-red-600" aria-hidden />
          <div className="flex-1">
            <p className="font-semibold text-red-800">Yêu cầu sinh bị lỗi</p>
            <p className="mt-0.5 text-[13px] text-red-700">{j.error ?? "Không rõ nguyên nhân."}</p>
          </div>
          {canRetry && (
            <Button size="sm" className="h-9" disabled={retry.isPending} onClick={() => retry.mutate(j.id)}>
              <RotateCcw /> Chạy lại
            </Button>
          )}
        </div>
      )}
      {j.status === "CANCELLED" && (
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3.5 text-[13px] text-slate-600">
          Yêu cầu đã bị hủy.
          {canRetry && (
            <Button
              variant="secondary"
              size="sm"
              className="ml-auto h-8"
              disabled={retry.isPending}
              onClick={() => retry.mutate(j.id)}
            >
              <RotateCcw /> Chạy lại
            </Button>
          )}
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          {d.items.length > 0 && (
            <div
              className="mb-3 flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1"
              role="tablist"
              aria-label="Lọc câu"
            >
              {(
                [
                  ["all", `Tất cả (${d.items.length})`],
                  ["pending", `Chờ duyệt (${counts.pending})`],
                  ["approved", `Đã duyệt (${counts.approved})`],
                  ["rejected", `Bị loại (${counts.rejected})`],
                  ["warning", `Có cảnh báo (${counts.warning})`],
                  ["saved", `Đã lưu (${counts.saved})`],
                  ["discarded", `Đã bỏ (${counts.discarded})`],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={filter === v}
                  onClick={() => setFilter(v)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-[13px] font-medium",
                    filter === v ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-100",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {active && d.items.length === 0 ? (
            <div className="space-y-3" aria-hidden>
              {[0, 1, 2].map((i) => (
                <div key={i} className="rounded-xl border border-slate-200 bg-white p-5 opacity-70">
                  <Skeleton className="mb-3 h-5 w-64" />
                  <Skeleton className="mb-2 h-4" />
                  <Skeleton className="mb-4 h-4 w-3/4" />
                  <div className="grid grid-cols-2 gap-2">
                    {[0, 1, 2, 3].map((k) => (
                      <Skeleton key={k} className="h-10" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : d.items.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">
              {j.status === "DONE"
                ? "AI không trả về câu nào từ tài liệu này."
                : "Chưa có câu nào được sinh."}
            </div>
          ) : shown.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">
              Không có câu nào khớp bộ lọc.
            </div>
          ) : (
            <div className="space-y-3">
              {shown.map((it) => (
                <ReviewItemCard
                  key={it.id}
                  item={it}
                  job={j}
                  itemJob={d.itemJobs?.find((x) => x.itemId === it.id)}
                  passageText={
                    it.passageKey
                      ? (d.items.find((x) => x.passageKey === it.passageKey && x.passageText)?.passageText ??
                        null)
                      : null
                  }
                  pageFrom={d.pageFrom}
                  pageTo={d.pageTo}
                />
              ))}
            </div>
          )}
        </div>

        <JobInfoPanel detail={d} />
      </div>

      <CancelJobDialog
        job={confirmCancel ? j : null}
        pending={cancel.isPending}
        onClose={() => setConfirmCancel(false)}
        onConfirm={() =>
          cancel.mutate(j.id, {
            onSuccess: (r) => {
              if (isActive(r.job.status)) markCancelling(j.id);
              setConfirmCancel(false);
            },
          })
        }
      />
    </>
  );
}

function countItems(items: GenerationItem[]) {
  const byStatus: Partial<Record<ItemStatus, number>> = {};
  const c = { accepted: 0, warning: 0, pending: 0, approved: 0, rejected: 0, saved: 0, discarded: 0 };
  for (const i of items) {
    if (i.status === "ACCEPTED") c.accepted++;
    else byStatus[i.status] = (byStatus[i.status] ?? 0) + 1;
    if (i.status !== "ACCEPTED" && i.questionId == null && i.reviewState !== "DISCARDED") c.rejected++;
    if (i.warnings.length) c.warning++;
    if (i.questionId != null) c.saved++;
    else if (i.reviewState === "DISCARDED") c.discarded++;
    else if (isApproved(i)) c.approved++;
    else c.pending++;
  }
  return { byStatus, ...c };
}

function matches(i: GenerationItem, f: ItemFilter) {
  if (f === "all") return true;
  if (f === "pending") return i.questionId == null && i.reviewState === "PENDING";
  if (f === "approved") return i.questionId == null && isApproved(i);
  if (f === "rejected")
    return i.status !== "ACCEPTED" && i.questionId == null && i.reviewState !== "DISCARDED";
  if (f === "warning") return i.warnings.length > 0;
  if (f === "saved") return i.questionId != null;
  if (f === "discarded") return i.questionId == null && i.reviewState === "DISCARDED";
  if (f === "accepted") return i.status === "ACCEPTED";
  return i.status === f;
}

function SummaryPill({
  active,
  onClick,
  dot,
  className,
  activeClass,
  children,
}: {
  active: boolean;
  onClick: () => void;
  dot?: string;
  className?: string;
  activeClass?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium",
        className ?? "bg-white text-slate-700 ring-1 ring-slate-200",
        active && cn("ring-2 ring-offset-1", activeClass),
      )}
    >
      {dot && <span className={cn("size-2 rounded-full", dot)} aria-hidden />}
      {children}
    </button>
  );
}

// ---------------- cot phai ----------------

function JobInfoPanel({ detail: d }: { detail: JobDetail }) {
  const j = d.job;
  const index = useTopicIndex();
  const userLabel = useUserLabel();
  const topics = j.topicIds.map((t) => index.byId.get(t)?.name ?? `#${t}`);
  return (
    <aside className="sticky top-20 space-y-4">
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-slate-900">Thông tin yêu cầu</h2>
          <span className="font-mono text-xs text-slate-400">#{j.id}</span>
        </div>
        <dl className="space-y-2.5 text-[13px]">
          <Row label="Tài liệu nguồn">
            <Link href="/admin/ai/tai-lieu" className="text-right text-[#2563EB] hover:underline">
              {j.documentTitle ?? `#${j.documentId}`}
            </Link>
          </Row>
          <Row label="Khoảng trang">
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
              {d.pageFrom ? `Trang ${d.pageFrom}–${d.pageTo}` : "Toàn bộ"}
            </span>
          </Row>
          <Row label="Chế độ">
            <span className="text-[#7C3AED]">{MODE_META[j.mode].label}</span>
          </Row>
          <Row label="Chuyên đề">
            <span className="text-right">{topics.join(", ")}</span>
          </Row>
          <Row label="Lớp">Lớp {j.grade}</Row>
          <Row label="Loại câu">{j.questionType ? TYPE_META[j.questionType].short : "Tùy AI"}</Row>
          <Row label="Mức độ">{j.difficulty ? DIFFICULTY_META[j.difficulty].label : "Phân bố tự nhiên"}</Row>
          <Row label="Số câu yêu cầu">
            <b>{j.requestedCount} câu</b>
          </Row>
        </dl>
        {d.note && (
          <div className="mt-4 rounded-lg bg-slate-50 px-3.5 py-3">
            <p className="mb-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              Ghi chú cho AI
            </p>
            <p className="text-[13px] leading-relaxed text-slate-700 italic">“{d.note}”</p>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-[15px] font-semibold text-slate-900">Mô hình &amp; chi phí</h2>
        <div className="mb-3 flex items-center justify-between rounded-lg bg-[#F5F3FF] px-3 py-2.5 text-[13px]">
          <span className="flex items-center gap-2 font-medium text-slate-800">
            <Sparkles className="size-4 text-[#7C3AED]" aria-hidden />
            {j.model}
          </span>
          <span className="text-xs text-[#7C3AED]">Prompt {d.promptVersion}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-blue-50 px-3 py-2.5">
            <p className="text-xs text-slate-600">Chi phí thật</p>
            <p className="text-xl font-bold text-[#2563EB] tabular-nums">{formatUsd(j.costUsd)}</p>
          </div>
          <div className="rounded-lg bg-slate-50 px-3 py-2.5">
            <p className="text-xs text-slate-600">Ước tính</p>
            <p className="text-xl font-bold text-slate-800 tabular-nums">{formatUsd(j.estimatedCostUsd)}</p>
          </div>
        </div>
        <dl className="mt-3 space-y-1.5 text-[13px]">
          <Row label="Token đầu vào">{formatTokens(d.inputTokens)}</Row>
          <Row label="Token đầu ra">{formatTokens(d.outputTokens)}</Row>
          <Row label="Đọc cache">{formatTokens(d.cacheReadTokens)}</Row>
          <Row label="Ghi cache">{formatTokens(d.cacheWriteTokens)}</Row>
        </dl>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <dl className="space-y-1.5 text-[13px]">
          <Row label="Người tạo">{userLabel(j.requestedBy)}</Row>
          <Row label="Tạo lúc">
            <span title={formatDateTime(j.createdAt)}>{relativeTime(j.createdAt)}</span>
          </Row>
          <Row label="Bắt đầu">{j.startedAt ? formatDateTime(j.startedAt) : "—"}</Row>
          <Row label="Kết thúc">{j.finishedAt ? formatDateTime(j.finishedAt) : "—"}</Row>
          <Row label="Thời lượng">{formatSpan(j.startedAt, j.finishedAt)}</Row>
        </dl>
      </section>
    </aside>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className="min-w-0 text-right text-slate-800 tabular-nums">{children}</dd>
    </div>
  );
}
