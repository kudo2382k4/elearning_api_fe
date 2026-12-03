"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CheckCheck, FileSpreadsheet, MoreHorizontal, Plus, Send, X } from "lucide-react";
import {
  AdminPageHeader,
  ComingSoon,
  ConfirmDialog,
  EmptyFiltered,
  Pagination,
  relativeTime,
} from "@/components/admin/admin-ui";
import { Markdown } from "@/components/common/markdown";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { cn } from "@/lib/utils/cn";
import { formatDateTime, formatNumber } from "@/lib/utils/format";
import { useBulkLifecycle, useQuestions, useStatusCounts } from "../../api";
import { DIFFICULTIES, PAGE_SIZES, STATUSES, STATUS_META } from "../../config";
import { useTopicIndex } from "../../hooks/use-topic-index";
import type {
  Difficulty,
  QuestionFilters,
  QuestionSource,
  QuestionStatus,
  QuestionSummary,
  QuestionType,
} from "../../types";
import { DifficultyChip, SourceBadge, StatusBadge, TypeTag } from "./badges";
import { ACTION_LABEL, actionsFor, useQuestionActions, type ActionKind } from "./question-actions";
import { QuestionFilterBar, type FilterValues } from "./question-filter-bar";
import { QuestionQuickView } from "./question-quick-view";

const num = (v: string | null) => (v && /^\d+$/.test(v) ? Number(v) : undefined);
const oneOf = <T extends string>(v: string | null, list: readonly T[]) =>
  v && (list as readonly string[]).includes(v) ? (v as T) : undefined;

/** Doc / ghi bo loc tu URL query (chia se link, quay lai giu nguyen). */
function useFiltersFromUrl() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const filters: QuestionFilters = {
    status: oneOf<QuestionStatus>(sp.get("status"), STATUSES),
    subjectId: num(sp.get("subjectId")),
    topicId: num(sp.get("topicId")),
    type: oneOf<QuestionType>(sp.get("type"), ["MCQ_4", "FILL_IN"]),
    difficulty: oneOf<Difficulty>(sp.get("difficulty"), DIFFICULTIES),
    grade: num(sp.get("grade")),
    passageId: num(sp.get("passageId")),
    source: oneOf<QuestionSource>(sp.get("source"), ["INTERNAL", "AI_GENERATED"]),
    page: num(sp.get("page")) ?? 1,
    size: (PAGE_SIZES as readonly number[]).includes(num(sp.get("size")) ?? 0) ? num(sp.get("size"))! : 20,
  };
  const viewId = num(sp.get("xem")) ?? null;

  const update = (patch: Record<string, string | number | undefined | null>, resetPage = true) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v == null || v === "") next.delete(k);
      else next.set(k, String(v));
    }
    if (resetPage && !("page" in patch)) next.delete("page");
    if (next.get("page") === "1") next.delete("page");
    if (next.get("size") === "20") next.delete("size");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  return { filters, viewId, update };
}

export function QuestionsPage() {
  const { filters, viewId, update } = useFiltersFromUrl();
  const index = useTopicIndex();
  const list = useQuestions(filters);
  const rest: FilterValues = {
    subjectId: filters.subjectId,
    topicId: filters.topicId,
    type: filters.type,
    difficulty: filters.difficulty,
    grade: filters.grade,
    passageId: filters.passageId,
    source: filters.source,
  };
  const counts = useStatusCounts(rest);
  const actions = useQuestionActions();
  const items = list.data?.items ?? [];
  const hasFilter = Object.values(rest).some((v) => v != null);

  // ---- chon nhieu cau (tren trang hien tai); doi bo loc / trang thi bo chon ----
  const [selected, setSelected] = React.useState<number[]>([]);
  const filterKey = JSON.stringify(filters);
  const [selKey, setSelKey] = React.useState(filterKey);
  if (selKey !== filterKey) {
    setSelKey(filterKey);
    setSelected([]);
  }
  const bulk = useBulkLifecycle();
  const [confirmApprove, setConfirmApprove] = React.useState(false);
  const pageIds = items.map((q) => q.id);
  const chosen = items.filter((q) => selected.includes(q.id));
  const toSubmit = chosen.filter((q) => q.status === "DRAFT" || q.status === "REJECTED").map((q) => q.id);
  const toApprove = chosen.filter((q) => q.status === "IN_REVIEW").map((q) => q.id);
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.includes(id));
  const someOnPage = !allOnPage && pageIds.some((id) => selected.includes(id));
  const toggle = (id: number) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const runBulk = (ids: number[], kind: "submit" | "approve") =>
    bulk.mutate(
      { ids, action: { kind } },
      {
        onSuccess: ({ ok, failed }) => {
          setConfirmApprove(false);
          setSelected((s) => s.filter((id) => !ok.includes(id)));
          const verb = kind === "submit" ? "Đã gửi duyệt" : "Đã duyệt";
          if (ok.length) toast.success(`${verb} ${ok.length} câu`);
          if (failed.length)
            toast.error(`${failed.length} câu không thực hiện được`, {
              description: failed
                .slice(0, 3)
                .map((f) => `#${f.id}: ${f.message}`)
                .join(" · "),
              duration: 10_000,
            });
        },
      },
    );

  const onAction = (q: QuestionSummary, kind: ActionKind) => {
    if (kind === "view") update({ xem: q.id }, false);
    else if (kind !== "edit") actions.run(q.id, kind);
  };

  return (
    <>
      <AdminPageHeader
        crumbs={[{ label: "Quản trị" }, { label: "Ngân hàng câu hỏi" }]}
        title="Ngân hàng câu hỏi"
        actions={
          <>
            <Button variant="secondary" size="sm" className="h-9" disabled title="Chưa có API nhập hàng loạt">
              <FileSpreadsheet /> Nhập Excel / LaTeX <ComingSoon />
            </Button>
            <Button asChild size="sm" className="h-9">
              <Link href="/admin/cau-hoi/moi">
                <Plus /> Soạn câu hỏi
              </Link>
            </Button>
          </>
        }
      />

      <div role="tablist" aria-label="Trạng thái" className="mb-3 flex gap-1 border-b border-slate-200">
        {([undefined, ...STATUSES] as (QuestionStatus | undefined)[]).map((s) => {
          const active = filters.status === s;
          const count = counts[s ?? "ALL"];
          return (
            <button
              key={s ?? "ALL"}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => update({ status: s })}
              className={cn(
                "-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2 text-[13px] font-medium transition-colors",
                active
                  ? "border-primary text-primary"
                  : "border-transparent text-slate-600 hover:text-slate-900",
              )}
            >
              {s ? STATUS_META[s].label : "Tất cả"}
              <span
                className={cn(
                  "rounded-full px-1.5 text-[11px] tabular-nums",
                  active ? "bg-primary/10 text-primary" : "bg-slate-100 text-slate-600",
                )}
              >
                {count == null ? "…" : formatNumber(count)}
              </span>
            </button>
          );
        })}
      </div>

      <QuestionFilterBar
        index={index}
        value={rest}
        onChange={(patch: Partial<FilterValues>) => update(patch)}
      />

      {selected.length > 0 && (
        <div
          role="region"
          aria-label="Thao tác với các câu đã chọn"
          className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-[13px]"
        >
          <span className="font-medium text-blue-900">Đã chọn {selected.length} câu</span>
          {bulk.progress && (
            <span className="text-blue-700 tabular-nums" aria-live="polite">
              · đang xử lý {bulk.progress.done}/{bulk.progress.total}
            </span>
          )}
          <span className="ml-auto flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              className="h-8"
              disabled={!toSubmit.length || bulk.isPending}
              title={toSubmit.length ? undefined : "Chỉ gửi duyệt được câu Nháp hoặc Bị từ chối"}
              onClick={() => runBulk(toSubmit, "submit")}
            >
              <Send /> Gửi duyệt ({toSubmit.length})
            </Button>
            <Button
              size="sm"
              className="h-8"
              disabled={!toApprove.length || bulk.isPending}
              title={toApprove.length ? undefined : "Chỉ duyệt được câu Chờ duyệt"}
              onClick={() => setConfirmApprove(true)}
            >
              <CheckCheck /> Duyệt ({toApprove.length})
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 text-slate-600"
              disabled={bulk.isPending}
              onClick={() => setSelected([])}
            >
              <X /> Bỏ chọn
            </Button>
          </span>
        </div>
      )}

      <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="max-h-[calc(100dvh-300px)] overflow-auto">
          <table className="w-full min-w-[1100px] table-fixed border-collapse text-[13px]">
            <thead className="sticky top-0 z-10 bg-slate-50 text-left text-xs font-semibold text-slate-600">
              <tr className="border-b border-slate-200">
                <Th className="w-[36px] pr-0">
                  <input
                    type="checkbox"
                    aria-label="Chọn tất cả câu trên trang"
                    className="accent-primary size-4 cursor-pointer align-middle"
                    checked={allOnPage}
                    ref={(el) => {
                      if (el) el.indeterminate = someOnPage;
                    }}
                    disabled={!pageIds.length}
                    onChange={() =>
                      setSelected((s) =>
                        allOnPage
                          ? s.filter((id) => !pageIds.includes(id))
                          : [...new Set([...s, ...pageIds])],
                      )
                    }
                  />
                </Th>
                <Th className="w-[68px]">ID · bản</Th>
                <Th>Đề bài</Th>
                <Th className="w-[52px]">Loại</Th>
                <Th className="w-[76px]">Môn</Th>
                <Th className="w-[150px]">Chuyên đề chính</Th>
                <Th className="w-[44px] text-center">Lớp</Th>
                <Th className="w-[100px]">Mức độ</Th>
                <Th className="w-[112px]">Trạng thái</Th>
                <Th className="w-[76px]">Nguồn</Th>
                <Th className="w-[92px]">Chùm</Th>
                <Th className="w-[92px]">Cập nhật</Th>
                <Th className="sticky right-0 w-[40px] bg-slate-50">
                  <span className="sr-only">Thao tác</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {list.isPending
                ? Array.from({ length: 8 }, (_, i) => (
                    <tr key={i} className="border-b border-slate-100">
                      <td colSpan={13} className="px-3 py-2.5">
                        <Skeleton className="h-6" />
                      </td>
                    </tr>
                  ))
                : items.map((q) => {
                    const topic = index.byId.get(q.primaryTopicId);
                    const subject = index.subjectById.get(q.subjectId);
                    const busy = actions.isPending && actions.variables?.id === q.id;
                    return (
                      <tr
                        key={q.id}
                        onClick={() => update({ xem: q.id }, false)}
                        aria-busy={busy || undefined}
                        className={cn(
                          "group h-11 cursor-pointer border-b border-slate-100 hover:bg-[#F8FAFC]",
                          viewId === q.id && "bg-blue-50/60",
                          selected.includes(q.id) && "bg-blue-50/40",
                          busy && "opacity-60",
                        )}
                      >
                        <td className="pr-0 pl-3" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            aria-label={`Chọn câu #${q.id}`}
                            className="accent-primary size-4 cursor-pointer align-middle"
                            checked={selected.includes(q.id)}
                            onChange={() => toggle(q.id)}
                          />
                        </td>
                        <td className="px-3 font-mono text-xs text-slate-500">
                          <Link
                            href={`/admin/cau-hoi/${q.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="hover:text-primary hover:underline"
                          >
                            #{q.id}
                          </Link>
                          <span className="block text-[11px] text-slate-400">v{q.currentVersion}</span>
                        </td>
                        <td className="px-3 py-1.5">
                          <div className="line-clamp-2 leading-snug text-slate-800">
                            <Markdown inline>{q.stemPreview.replace(/\\dfrac/g, "\\tfrac")}</Markdown>
                          </div>
                        </td>
                        <td className="px-3">
                          <TypeTag type={q.questionType} />
                        </td>
                        <td className="truncate px-3 text-slate-700">
                          {subjectLabel(subject?.code) ?? `#${q.subjectId}`}
                        </td>
                        <td className="truncate px-3 text-slate-700" title={topic?.path.join(" › ")}>
                          {topic?.name ?? `#${q.primaryTopicId}`}
                        </td>
                        <td className="px-3 text-center tabular-nums">{q.grade}</td>
                        <td className="px-3">
                          <DifficultyChip difficulty={q.difficulty} />
                        </td>
                        <td className="px-3">
                          <StatusBadge status={q.status} />
                        </td>
                        <td className="px-3">
                          <SourceBadge source={q.source} />
                        </td>
                        <td className="px-3 text-xs text-slate-600">
                          {q.passageId ? (
                            <Link
                              href={`/admin/ngu-lieu/${q.passageId}`}
                              onClick={(e) => e.stopPropagation()}
                              className="hover:text-primary hover:underline"
                            >
                              Chùm #{q.passageId}
                              {q.clusterOrder ? (
                                <span className="block text-[11px] text-slate-400">câu {q.clusterOrder}</span>
                              ) : null}
                            </Link>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td
                          className="truncate px-3 text-xs text-slate-500"
                          title={formatDateTime(q.updatedAt)}
                        >
                          {relativeTime(q.updatedAt)}
                        </td>
                        <td
                          className="sticky right-0 bg-white px-1 group-hover:bg-[#F8FAFC]"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <RowMenu q={q} onAction={onAction} />
                        </td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>
          {!list.isPending && items.length === 0 && (
            <EmptyFiltered
              message={
                hasFilter || filters.status ? "Không có câu nào khớp bộ lọc" : "Ngân hàng chưa có câu hỏi"
              }
              onClear={
                hasFilter
                  ? () =>
                      update({
                        subjectId: undefined,
                        topicId: undefined,
                        type: undefined,
                        difficulty: undefined,
                        grade: undefined,
                        passageId: undefined,
                        source: undefined,
                      })
                  : undefined
              }
            />
          )}
          {list.isError && (
            <p role="alert" className="px-4 py-6 text-center text-sm text-red-600">
              Không tải được danh sách câu hỏi. Vui lòng thử lại.
            </p>
          )}
        </div>
        {list.data && list.data.totalElements > 0 && (
          <Pagination
            page={list.data.page}
            size={list.data.size}
            total={list.data.totalElements}
            totalPages={list.data.totalPages}
            onPage={(p) => update({ page: p }, false)}
            onSize={(s) => update({ size: s })}
            sizes={PAGE_SIZES}
          />
        )}
      </div>

      <QuestionQuickView
        id={viewId}
        ids={items.map((q) => q.id)}
        index={index}
        onNavigate={(id) => update({ xem: id }, false)}
        onClose={() => update({ xem: undefined }, false)}
      />
      {actions.dialogs}
      <ConfirmDialog
        open={confirmApprove}
        onOpenChange={setConfirmApprove}
        title={`Duyệt ${toApprove.length} câu?`}
        description="Câu đã duyệt có thể được đưa vào đề luyện tập và thi thử. Chỉ duyệt khi đã đọc kỹ đề, đáp án và lời giải."
        confirmLabel={`Duyệt ${toApprove.length} câu`}
        pending={bulk.isPending}
        onConfirm={() => runBulk(toApprove, "approve")}
      />
    </>
  );
}

function Th({ className, children }: { className?: string; children?: React.ReactNode }) {
  return (
    <th scope="col" className={cn("px-3 py-2.5 font-semibold", className)}>
      {children}
    </th>
  );
}

const SUBJECT_SHORT: Record<string, string> = {
  MATH: "Toán",
  LITERATURE: "Văn",
  PHYSICS: "Vật lí",
  CHEMISTRY: "Hóa học",
  BIOLOGY: "Sinh học",
  HISTORY: "Lịch sử",
  GEOGRAPHY: "Địa lí",
  ENGLISH: "Tiếng Anh",
};
export const subjectLabel = (code?: string | null) => (code ? (SUBJECT_SHORT[code] ?? code) : null);

function RowMenu({
  q,
  onAction,
}: {
  q: QuestionSummary;
  onAction: (q: QuestionSummary, k: ActionKind) => void;
}) {
  const kinds = actionsFor(q.status);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Thao tác câu #${q.id}`}
        className="focus-visible:ring-primary/40 rounded p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 focus-visible:ring-2 focus-visible:outline-none"
      >
        <MoreHorizontal className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 text-[13px]">
        {kinds.map((k) => (
          <React.Fragment key={k}>
            {k === "delete" && <DropdownMenuSeparator />}
            {k === "edit" ? (
              <DropdownMenuItem asChild>
                <Link href={`/admin/cau-hoi/${q.id}/sua`}>
                  {q.status === "APPROVED" ? "Sửa (tạo phiên bản mới)" : ACTION_LABEL.edit}
                </Link>
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                onSelect={() => onAction(q, k)}
                className={cn(
                  (k === "delete" || k === "reject" || k === "retire") && "text-red-600 focus:text-red-700",
                )}
              >
                {ACTION_LABEL[k]}
              </DropdownMenuItem>
            )}
          </React.Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
