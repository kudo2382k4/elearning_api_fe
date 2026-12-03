"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  ExternalLink,
  RotateCcw,
  SearchX,
  Sparkles,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader, Chip, ConfirmDialog, relativeTime } from "@/components/admin/admin-ui";
import { Markdown } from "@/components/common/markdown";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DIFFICULTY_META, OPTION_LABELS, TYPE_META } from "@/features/questionbank/config";
import { useTopicIndex } from "@/features/questionbank/hooks/use-topic-index";
import type { Difficulty, QuestionType } from "@/features/questionbank/types";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";
import { useCancelJob, useCancelling, useJob, useKeepItem, useRetryJob } from "../api";
import {
  ITEM_STATUS_META,
  MODE_META,
  REJECT_STATUSES,
  canKeep,
  formatSpan,
  formatTokens,
  formatUsd,
  humanizeWarning,
  isActive,
  isKept,
} from "../config";
import { AiErrorCode, type GenerationItem, type ItemStatus, type JobDetail } from "../types";
import {
  AiTag,
  CheckPipeline,
  ItemStatusBadge,
  JobProgress,
  JobStatusBadge,
  ModeChip,
  SourceQuote,
  useUserLabel,
} from "./ai-ui";
import { CancelJobDialog } from "./jobs-page";

type ItemFilter = "all" | "accepted" | "rejected" | "warning" | ItemStatus;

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
        toast.success(`Hoàn tất: ${j.acceptedCount} câu đạt, ${j.rejectedCount} câu bị loại`);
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
  const canRetry = (j.status === "FAILED" || j.status === "CANCELLED") && j.acceptedCount === 0;
  const isCancelling = active && cancelling.includes(j.id);

  const counts = countItems(d.items);
  const shown = d.items.filter((i) => matches(i, filter));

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
          j.status === "DONE" && j.acceptedCount > 0 ? (
            <Button asChild size="sm" className="h-9">
              <Link href="/admin/cau-hoi?source=AI_GENERATED&status=DRAFT">
                Mở trong Ngân hàng câu hỏi <ExternalLink />
              </Link>
            </Button>
          ) : null
        }
      />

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
            {counts.accepted} đạt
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
                  ["accepted", `Đạt (${counts.accepted})`],
                  ["rejected", `Bị loại (${d.items.length - counts.accepted})`],
                  ["warning", `Có cảnh báo (${counts.warning})`],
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
              <span className="ml-auto pr-2 text-xs text-slate-500">Sắp xếp: thứ tự sinh</span>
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
                <ItemCard key={it.id} item={it} jobId={j.id} jobFinished={!active} />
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
  let accepted = 0;
  let warning = 0;
  for (const i of items) {
    if (i.questionId != null) accepted++;
    else byStatus[i.status] = (byStatus[i.status] ?? 0) + 1;
    if (i.warnings.length) warning++;
  }
  return { byStatus, accepted, warning };
}

function matches(i: GenerationItem, f: ItemFilter) {
  if (f === "all") return true;
  if (f === "accepted") return i.questionId != null;
  if (f === "rejected") return i.questionId == null;
  if (f === "warning") return i.warnings.length > 0;
  return i.questionId == null && i.status === f;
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

// ---------------- the cau ----------------

function ItemCard({
  item,
  jobId,
  jobFinished,
}: {
  item: GenerationItem;
  jobId: number;
  jobFinished: boolean;
}) {
  const index = useTopicIndex();
  const keep = useKeepItem(jobId);
  const [open, setOpen] = React.useState(false);
  const [confirm, setConfirm] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const q = item.question;
  const kept = isKept(item);
  const accepted = item.status === "ACCEPTED";
  const type = q?.questionType as QuestionType | undefined;
  const level = q?.difficulty as Difficulty | undefined;
  const topic = q?.topicId ? index.byId.get(q.topicId) : undefined;
  const key = q ? (q.questionType === "MCQ_4" ? q.correctOption : q.answerValue) : null;
  const verifyOk =
    item.verifyAnswer != null && key != null && item.verifyAnswer.toUpperCase() === key.toUpperCase();
  const tone = item.status === "REJECTED_SOURCE" ? "orange" : item.status === "DUPLICATE" ? "slate" : "red";

  return (
    <article
      aria-labelledby={`item-${item.id}`}
      className={cn(
        "rounded-xl border bg-white p-5",
        accepted || kept ? "border-slate-200" : "border-slate-200 bg-white",
      )}
    >
      <header className="flex flex-wrap items-center gap-2">
        <Chip id={`item-${item.id}`} className="bg-slate-100 px-2 py-1 text-slate-700">
          Câu {item.itemNo}
        </Chip>
        <ItemStatusBadge item={item} />
        {kept && (
          <Chip className="bg-[#F5F3FF] px-2 py-1 text-[#7C3AED]">
            <BadgeCheck className="size-3.5" aria-hidden /> Admin đã giữ lại
          </Chip>
        )}
        <CheckPipeline item={item} />
        {(accepted || kept) && <AiTag />}
        <span className="ml-auto">
          {item.questionId != null ? (
            <Link
              href={`/admin/cau-hoi/${item.questionId}`}
              className="inline-flex items-center gap-1 text-[13px] font-medium text-[#2563EB] hover:underline"
            >
              Mở câu #{item.questionId} <ArrowRight className="size-3.5" />
            </Link>
          ) : canKeep(item) && jobFinished ? (
            <Button
              variant="secondary"
              size="sm"
              className="h-8"
              onClick={() => setConfirm(true)}
              disabled={keep.isPending}
            >
              Vẫn giữ câu này
            </Button>
          ) : null}
        </span>
      </header>

      {q && (
        <p className="mt-3 flex flex-wrap items-center gap-1.5 text-[12.5px] text-slate-600">
          <span className="rounded bg-slate-100 px-2 py-0.5">
            {[
              type ? TYPE_META[type].short : q.questionType,
              level && DIFFICULTY_META[level] ? DIFFICULTY_META[level].label : q.difficulty,
              topic?.name ?? (q.topicId ? `Chuyên đề #${q.topicId}` : null),
              q.grade ? `Lớp ${q.grade}` : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </p>
      )}

      {!accepted && !kept && item.rejectReason && (
        <div
          className={cn(
            "mt-3 flex items-start gap-2.5 rounded-lg px-4 py-3",
            tone === "orange" ? "bg-[#FFEDD5]/70" : tone === "slate" ? "bg-slate-100" : "bg-red-50",
          )}
        >
          <TriangleAlert
            className={cn(
              "mt-0.5 size-4 shrink-0",
              tone === "orange" ? "text-[#EA580C]" : tone === "slate" ? "text-slate-500" : "text-red-600",
            )}
            aria-hidden
          />
          <div className="text-[13px]">
            <p
              className={cn(
                "font-semibold",
                tone === "orange" ? "text-[#9A3412]" : tone === "slate" ? "text-slate-700" : "text-red-800",
              )}
            >
              Lý do hệ thống loại tự động
            </p>
            <p
              className={cn(
                tone === "orange" ? "text-[#C2410C]" : tone === "slate" ? "text-slate-600" : "text-red-700",
              )}
            >
              {item.rejectReason}
            </p>
            {item.status === "REJECTED_RULES" && (
              <p className="mt-1 text-xs text-slate-500">Câu thiếu dữ liệu bắt buộc, không thể lưu.</p>
            )}
          </div>
        </div>
      )}

      {q ? (
        <>
          <div className="mt-3 text-[15px] leading-relaxed text-slate-900">
            <Markdown>{q.stem}</Markdown>
          </div>
          {q.questionType === "MCQ_4" && q.options && q.options.length > 0 ? (
            <ul className="mt-3 grid grid-cols-2 gap-2">
              {q.options.map((o, i) => {
                const label = OPTION_LABELS[i] ?? String(i + 1);
                const correct = label === q.correctOption;
                return (
                  <li
                    key={label}
                    className={cn(
                      "flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-[14px]",
                      correct ? "border-[#86EFAC] bg-[#F0FDF4]" : "border-slate-200 bg-slate-50",
                    )}
                  >
                    <span className={cn("font-semibold", correct ? "text-[#15803D]" : "text-slate-500")}>
                      {label}.
                    </span>
                    <span className="min-w-0 flex-1">
                      <Markdown inline>{o}</Markdown>
                    </span>
                    {correct && (
                      <CircleCheck
                        className="mt-0.5 size-4 shrink-0 text-[#16A34A]"
                        aria-label="Đáp án AI chọn"
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            q.answerValue && (
              <p className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#86EFAC] bg-[#F0FDF4] px-3.5 py-2 text-[14px]">
                <span className="text-slate-600">Đáp án:</span>
                <b className="text-[#15803D]">{q.answerValue}</b>
              </p>
            )
          )}

          {item.sourceQuote && (
            <div className="mt-4">
              <SourceQuote quote={item.sourceQuote} page={item.sourcePage} />
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {item.verifyAnswer != null ? (
              <Chip
                className={cn(
                  "px-2.5 py-1.5 text-[12.5px]",
                  verifyOk ? "bg-blue-50 text-blue-700" : "bg-red-50 text-red-700",
                )}
              >
                {verifyOk ? (
                  <CircleCheck className="size-3.5" aria-hidden />
                ) : (
                  <XCircle className="size-3.5" aria-hidden />
                )}
                {verifyOk
                  ? `Giải lại độc lập: ${item.verifyAnswer} ✓ khớp`
                  : `Giải lại độc lập ra ${item.verifyAnswer}, AI soạn ghi ${key ?? "—"}`}
              </Chip>
            ) : (
              (accepted || kept) && (
                <Chip className="bg-slate-100 px-2.5 py-1.5 text-[12.5px] text-slate-600">
                  Chưa giải lại được
                </Chip>
              )
            )}
            {item.warnings.map((w) => (
              <Chip
                key={w}
                className="max-w-full bg-[#FEF9C3] px-2.5 py-1.5 text-[12.5px] whitespace-normal text-[#A16207]"
              >
                <TriangleAlert className="size-3.5 shrink-0" aria-hidden /> {humanizeWarning(w)}
              </Chip>
            ))}
          </div>

          {(q.solution || (q.distractorNotes && q.distractorNotes.length > 0)) && (
            <div className="mt-3 border-t border-slate-100 pt-3">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className="flex items-center gap-1 text-[13px] font-medium text-slate-600 hover:text-slate-900"
              >
                <ChevronDown
                  className={cn("size-4 transition-transform", open && "rotate-180")}
                  aria-hidden
                />
                {open ? "Ẩn lời giải" : "Xem lời giải"}
              </button>
              {open && (
                <div className="mt-2 space-y-3 text-[14px] text-slate-700">
                  {q.solution && (
                    <div className="rounded-lg bg-slate-50 px-4 py-3">
                      <Markdown>{q.solution}</Markdown>
                    </div>
                  )}
                  {q.distractorNotes && q.distractorNotes.length > 0 && (
                    <div>
                      <p className="mb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                        Ghi chú phương án nhiễu
                      </p>
                      <ul className="list-disc space-y-0.5 pl-5 text-[13px]">
                        {q.distractorNotes.map((n) => (
                          <li key={n}>
                            <Markdown inline>{n}</Markdown>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <p className="mt-3 text-[13px] text-slate-500">Dữ liệu câu hỏi không đọc được.</p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-3 flex items-start gap-1.5 rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700"
        >
          <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Vẫn giữ câu này?"
        description={
          <>
            Câu sẽ vào ngân hàng ở trạng thái Nháp kèm cảnh báo “Admin lưu thủ công dù bị loại ở bước kiểm tra
            tự động”. Người duyệt cần kiểm tra kỹ:{" "}
            <b>{item.rejectReason ?? ITEM_STATUS_META[item.status].label}</b>.
          </>
        }
        confirmLabel="Giữ lại câu"
        pending={keep.isPending}
        onConfirm={() =>
          keep.mutate(item.id, {
            onSuccess: () => {
              setError(null);
              setConfirm(false);
            },
            onError: (e) => {
              setConfirm(false);
              setError(isApiError(e) ? e.message : "Không giữ lại được câu này, vui lòng thử lại.");
            },
          })
        }
      />
    </article>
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
