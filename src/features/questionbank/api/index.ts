"use client";

import * as React from "react";
import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api/client";
import { isApiError, type PageResponse } from "@/lib/api/types";
import { STATUSES, STATUS_META } from "../config";
import {
  QuestionErrorCode,
  type CreateQuestionRequest,
  type Passage,
  type PassageRequest,
  type QuestionContent,
  type QuestionDetail,
  type QuestionFilters,
  type QuestionStatus,
  type QuestionSummary,
  type ReviewRequest,
  type UpdateQuestionRequest,
  type VersionSummary,
} from "../types";

const BASE = "/api/v1/admin";

export const qbKeys = {
  all: ["qb"] as const,
  lists: ["qb", "list"] as const,
  list: (f: QuestionFilters) => ["qb", "list", f] as const,
  counts: (f: Omit<QuestionFilters, "status" | "page" | "size">) => ["qb", "count", f] as const,
  detail: (id: number) => ["qb", "detail", id] as const,
  versions: (id: number) => ["qb", "versions", id] as const,
  version: (id: number, no: number) => ["qb", "version", id, no] as const,
  passages: ["qb", "passages"] as const,
  passageList: (subjectId: number | undefined, page: number, size: number) =>
    ["qb", "passages", "list", subjectId ?? null, page, size] as const,
  passage: (id: number) => ["qb", "passages", "detail", id] as const,
};

/** Bo cac khoa rong de URL / query key gon. */
function clean<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== ""),
  ) as Partial<T>;
}

export function useQuestions(filters: QuestionFilters) {
  return useQuery({
    queryKey: qbKeys.list(filters),
    queryFn: () => apiGet<PageResponse<QuestionSummary>>(`${BASE}/questions`, clean(filters)),
    placeholderData: keepPreviousData,
  });
}

/**
 * So luong theo tung trang thai cho cac tab. Backend chua co API dem -> moi trang thai goi
 * danh sach voi size=1 va doc totalElements.
 */
export function useStatusCounts(filters: Omit<QuestionFilters, "status" | "page" | "size">) {
  const base = clean(filters);
  const results = useQueries({
    queries: [undefined, ...STATUSES].map((status) => ({
      queryKey: [...qbKeys.counts(base as QuestionFilters), status ?? "ALL"],
      queryFn: () =>
        apiGet<PageResponse<QuestionSummary>>(`${BASE}/questions`, { ...base, status, page: 1, size: 1 }),
      staleTime: 15_000,
    })),
  });
  const counts: Partial<Record<QuestionStatus | "ALL", number>> = {};
  ([undefined, ...STATUSES] as (QuestionStatus | undefined)[]).forEach((s, i) => {
    const total = results[i]?.data?.totalElements;
    if (total != null) counts[s ?? "ALL"] = total;
  });
  return counts;
}

/** So cau cho duyet (badge sidebar). */
export function usePendingReviewCount() {
  return useQuery({
    queryKey: [...qbKeys.counts({}), "IN_REVIEW"],
    queryFn: () =>
      apiGet<PageResponse<QuestionSummary>>(`${BASE}/questions`, { status: "IN_REVIEW", page: 1, size: 1 }),
    select: (p) => p.totalElements,
    staleTime: 15_000,
  });
}

export function useQuestion(id: number | null | undefined) {
  return useQuery({
    queryKey: qbKeys.detail(id ?? 0),
    queryFn: () => apiGet<QuestionDetail>(`${BASE}/questions/${id}`),
    enabled: !!id,
  });
}

export function useVersions(id: number | null | undefined) {
  return useQuery({
    queryKey: qbKeys.versions(id ?? 0),
    queryFn: () => apiGet<VersionSummary[]>(`${BASE}/questions/${id}/versions`),
    enabled: !!id,
  });
}

export function useVersion(id: number, no: number | null) {
  return useQuery({
    queryKey: qbKeys.version(id, no ?? 0),
    queryFn: () => apiGet<QuestionContent>(`${BASE}/questions/${id}/versions/${no}`),
    enabled: !!no,
    staleTime: Infinity, // phien ban da tao khong doi
  });
}

function useInvalidateQuestion() {
  const qc = useQueryClient();
  return (id?: number) => {
    void qc.invalidateQueries({ queryKey: qbKeys.lists });
    void qc.invalidateQueries({ queryKey: ["qb", "count"] });
    void qc.invalidateQueries({ queryKey: qbKeys.passages });
    if (id) {
      void qc.invalidateQueries({ queryKey: qbKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: qbKeys.versions(id) });
    }
  };
}

export function useCreateQuestion() {
  const invalidate = useInvalidateQuestion();
  return useMutation({
    mutationFn: (body: CreateQuestionRequest) => apiPost<QuestionDetail>(`${BASE}/questions`, body),
    onSuccess: (q) => invalidate(q.id),
  });
}

export function useUpdateQuestion(id: number) {
  const qc = useQueryClient();
  const invalidate = useInvalidateQuestion();
  return useMutation({
    mutationFn: (body: UpdateQuestionRequest) => apiPut<QuestionDetail>(`${BASE}/questions/${id}`, body),
    onSuccess: (q) => {
      qc.setQueryData(qbKeys.detail(id), q);
      invalidate(id);
    },
  });
}

export type LifecycleAction =
  | { kind: "submit" }
  | { kind: "withdraw" }
  | { kind: "approve"; note?: string }
  | { kind: "reject"; note: string }
  | { kind: "retire" }
  | { kind: "delete" };

const ACTION_TARGET: Record<LifecycleAction["kind"], QuestionStatus | null> = {
  submit: "IN_REVIEW",
  withdraw: "DRAFT",
  approve: "APPROVED",
  reject: "REJECTED",
  retire: "RETIRED",
  delete: null,
};

const ACTION_DONE: Record<LifecycleAction["kind"], string> = {
  submit: "Đã gửi duyệt",
  withdraw: "Đã rút về nháp",
  approve: "Đã duyệt câu hỏi",
  reject: "Đã từ chối câu hỏi",
  retire: "Đã ngừng lưu hành",
  delete: "Đã xóa câu hỏi",
};

function callLifecycle(id: number, a: LifecycleAction) {
  switch (a.kind) {
    case "submit":
      return apiPost<QuestionDetail>(`${BASE}/questions/${id}/submit-review`);
    case "withdraw":
      return apiPost<QuestionDetail>(`${BASE}/questions/${id}/withdraw`);
    case "approve":
      return apiPost<QuestionDetail>(`${BASE}/questions/${id}/review`, {
        decision: "APPROVE",
        note: a.note?.trim() || null,
      } satisfies ReviewRequest);
    case "reject":
      return apiPost<QuestionDetail>(`${BASE}/questions/${id}/review`, {
        decision: "REJECT",
        note: a.note.trim(),
      } satisfies ReviewRequest);
    case "retire":
      return apiPost<QuestionDetail>(`${BASE}/questions/${id}/retire`);
    case "delete":
      return apiDelete<null>(`${BASE}/questions/${id}`);
  }
}

/**
 * Hanh dong vong doi: cap nhat lac quan dong trong cac trang danh sach + chi tiet, toast;
 * loi -> hoan tac; 3009 (trang thai da doi o tab khac) -> tai lai cau.
 */
export function useLifecycle() {
  const qc = useQueryClient();
  const invalidate = useInvalidateQuestion();
  return useMutation({
    mutationFn: ({ id, action }: { id: number; action: LifecycleAction }) => callLifecycle(id, action),
    onMutate: async ({ id, action }) => {
      await qc.cancelQueries({ queryKey: qbKeys.lists });
      const lists = qc.getQueriesData<PageResponse<QuestionSummary>>({ queryKey: qbKeys.lists });
      const detail = qc.getQueryData<QuestionDetail>(qbKeys.detail(id));
      const target = ACTION_TARGET[action.kind];
      qc.setQueriesData<PageResponse<QuestionSummary>>({ queryKey: qbKeys.lists }, (page) =>
        page
          ? {
              ...page,
              items: target
                ? page.items.map((q) => (q.id === id ? { ...q, status: target } : q))
                : page.items.filter((q) => q.id !== id),
            }
          : page,
      );
      if (detail && target) qc.setQueryData(qbKeys.detail(id), { ...detail, status: target });
      return { lists, detail };
    },
    onError: (e, { id }, ctx) => {
      ctx?.lists.forEach(([key, data]) => qc.setQueryData(key, data));
      if (ctx?.detail) qc.setQueryData(qbKeys.detail(id), ctx.detail);
      if (isApiError(e) && e.code === QuestionErrorCode.STATUS_INVALID) {
        toast.error("Trạng thái câu hỏi đã thay đổi ở nơi khác. Đã tải lại câu hỏi.");
      } else {
        toast.error(isApiError(e) ? e.message : "Thao tác không thành công, vui lòng thử lại.");
      }
      invalidate(id);
    },
    onSuccess: (data, { id, action }) => {
      if (data && action.kind !== "delete") qc.setQueryData(qbKeys.detail(id), data);
      if (action.kind === "delete") qc.removeQueries({ queryKey: qbKeys.detail(id) });
      toast.success(
        `${ACTION_DONE[action.kind]} · Câu #${id}${data && "status" in data ? ` → ${STATUS_META[data.status].label}` : ""}`,
      );
      invalidate(action.kind === "delete" ? undefined : id);
    },
  });
}

export interface BulkResult {
  ok: number[];
  failed: { id: number; message: string }[];
}

/**
 * Chay mot hanh dong vong doi (gui duyet / duyet) cho nhieu cau, lan luot tung cau (backend chi co API
 * tung cau). Loi o mot cau khong dung ca loat; tra ve cau thanh cong / that bai de bao lai.
 */
export function useBulkLifecycle() {
  const qc = useQueryClient();
  const [progress, setProgress] = React.useState<{ done: number; total: number } | null>(null);
  const mutation = useMutation({
    mutationFn: async ({ ids, action }: { ids: number[]; action: LifecycleAction }): Promise<BulkResult> => {
      const result: BulkResult = { ok: [], failed: [] };
      setProgress({ done: 0, total: ids.length });
      for (const [i, id] of ids.entries()) {
        try {
          await callLifecycle(id, action);
          result.ok.push(id);
        } catch (e) {
          result.failed.push({ id, message: isApiError(e) ? e.message : "Thao tác không thành công" });
        }
        setProgress({ done: i + 1, total: ids.length });
      }
      return result;
    },
    onSettled: (_r, _e, { ids }) => {
      setProgress(null);
      void qc.invalidateQueries({ queryKey: qbKeys.lists });
      void qc.invalidateQueries({ queryKey: ["qb", "count"] });
      ids.forEach((id) => void qc.invalidateQueries({ queryKey: qbKeys.detail(id) }));
    },
  });
  return { ...mutation, progress };
}

// ---- Ngu lieu ----

export function usePassages(subjectId: number | undefined, page: number, size: number) {
  return useQuery({
    queryKey: qbKeys.passageList(subjectId, page, size),
    queryFn: () => apiGet<PageResponse<Passage>>(`${BASE}/passages`, clean({ subjectId, page, size })),
    placeholderData: keepPreviousData,
  });
}

export function usePassage(id: number | null | undefined) {
  return useQuery({
    queryKey: qbKeys.passage(id ?? 0),
    queryFn: () => apiGet<Passage>(`${BASE}/passages/${id}`),
    enabled: !!id,
  });
}

export function useSavePassage(id: number | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PassageRequest) =>
      id ? apiPut<Passage>(`${BASE}/passages/${id}`, body) : apiPost<Passage>(`${BASE}/passages`, body),
    onSuccess: (p) => {
      qc.setQueryData(qbKeys.passage(p.id), (old: Passage | undefined) => ({
        ...p,
        questions: p.questions ?? old?.questions ?? [],
      }));
      void qc.invalidateQueries({ queryKey: [...qbKeys.passages, "list"] });
    },
  });
}

export function useDeletePassage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiDelete<null>(`${BASE}/passages/${id}`),
    onSuccess: (_d, id) => {
      qc.removeQueries({ queryKey: qbKeys.passage(id) });
      void qc.invalidateQueries({ queryKey: [...qbKeys.passages, "list"] });
    },
  });
}
